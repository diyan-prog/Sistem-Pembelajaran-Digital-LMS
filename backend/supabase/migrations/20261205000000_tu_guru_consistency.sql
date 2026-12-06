-- =========================================================================
-- MIGRATION: Konsistensi Halaman Tata Usaha > Master Data > Guru
-- Idempoten & aman dijalankan berulang di Supabase PostgreSQL.
-- =========================================================================

-- 1. Helper trigger updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- 2. Penyelarasan tabel profiles (users)
alter table public.profiles add column if not exists hp text;
alter table public.profiles add column if not exists wajib_ganti_sandi boolean not null default false;
alter table public.profiles add column if not exists token_version integer not null default 0;
alter table public.profiles add column if not exists status_aktif boolean not null default true;
alter table public.profiles add column if not exists updated_at timestamptz default now();

update public.profiles
set status_aktif = (lower(coalesce(status, 'aktif')) <> 'nonaktif')
where status_aktif is distinct from (lower(coalesce(status, 'aktif')) <> 'nonaktif');

create unique index if not exists idx_profiles_email_lower on public.profiles (lower(email)) where email is not null;
create index if not exists idx_profiles_nama_lower on public.profiles (lower(coalesce(nama_lengkap, '')));

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 3. Penyelarasan tabel guru
alter table public.guru add column if not exists bidang text;
alter table public.guru add column if not exists status_aktif boolean not null default true;
alter table public.guru add column if not exists updated_at timestamptz default now();

-- Normalisasi '-' atau string kosong menjadi NULL agar constraint UNIQUE nip mengizinkan banyak NULL
update public.guru set nip = null where trim(coalesce(nip, '')) in ('', '-');

update public.guru
set status_aktif = (lower(coalesce(status, 'aktif')) <> 'nonaktif')
where status_aktif is distinct from (lower(coalesce(status, 'aktif')) <> 'nonaktif');

-- Sinkronisasi status <-> status_aktif pada guru
create or replace function public.sync_guru_status()
returns trigger
language plpgsql
as $$
begin
  if new.nip is not null and trim(new.nip) in ('', '-') then
    new.nip := null;
  end if;
  if tg_op = 'INSERT' then
    if new.status is null then
      new.status := case when coalesce(new.status_aktif, true) then 'Aktif' else 'Nonaktif' end;
    else
      new.status_aktif := (lower(new.status) <> 'nonaktif');
    end if;
  else
    if new.status_aktif is distinct from old.status_aktif then
      new.status := case when new.status_aktif then 'Aktif' else 'Nonaktif' end;
    elsif new.status is distinct from old.status then
      new.status_aktif := (lower(coalesce(new.status, 'aktif')) <> 'nonaktif');
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sync_guru_status on public.guru;
create trigger trg_sync_guru_status
  before insert or update on public.guru
  for each row execute function public.sync_guru_status();

drop trigger if exists trg_guru_updated_at on public.guru;
create trigger trg_guru_updated_at
  before update on public.guru
  for each row execute function public.set_updated_at();

create index if not exists idx_guru_status_aktif on public.guru (status_aktif);
create unique index if not exists idx_guru_nip_unique on public.guru (nip) where nip is not null;

-- 4. Pastikan pengampu.aktif ada untuk pemeriksaan GURU_MASIH_BERTUGAS
alter table public.pengampu add column if not exists aktif boolean not null default true;

-- 5. Fungsi atomik cek tugas aktif & nonaktifkan guru
create or replace function public.fn_nonaktifkan_guru(p_id_guru uuid)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_profile_id uuid;
  v_penugasan text[];
begin
  select profile_id into v_profile_id from public.guru where id = p_id_guru;
  if v_profile_id is null then
    return jsonb_build_object('ok', false, 'kode', 'TIDAK_DITEMUKAN', 'pesan', 'Data guru tidak ditemukan');
  end if;

  select coalesce(array_agg(distinct coalesce(s.name, 'Mapel') || ' - ' || coalesce(c.name, 'Kelas')), '{}')
  into v_penugasan
  from (
    select p.id_mapel as subject_id, p.id_kelas as class_id
    from public.pengampu p
    where p.id_guru = v_profile_id and coalesce(p.aktif, true) = true
    union all
    select null::uuid as subject_id, c2.id as class_id
    from public.classes c2
    where c2.wali_kelas_id = v_profile_id
  ) src
  left join public.subjects s on s.id = src.subject_id
  left join public.classes c on c.id = src.class_id;

  if array_length(v_penugasan, 1) > 0 then
    return jsonb_build_object(
      'ok', false,
      'kode', 'GURU_MASIH_BERTUGAS',
      'pesan', 'Guru masih memiliki penugasan aktif dan tidak dapat dinonaktifkan',
      'penugasan', to_jsonb(v_penugasan)
    );
  end if;

  update public.guru set status_aktif = false, status = 'Nonaktif' where id = p_id_guru;
  update public.profiles
  set status_aktif = false,
      status = 'Nonaktif',
      token_version = coalesce(token_version, 0) + 1
  where id = v_profile_id;

  return jsonb_build_object('ok', true);
end;
$$;

-- 6. Pastikan RLS aktif dan deny-all untuk akses langsung anon/authenticated pada tabel guru
-- (akses resmi hanya melalui backend Go dengan service role / koneksi DB server)
alter table public.guru enable row level security;
drop policy if exists "Authenticated select" on public.guru;
drop policy if exists "Super admin manage all" on public.guru;
