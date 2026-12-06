-- =========================================================================
-- ALIGNMENT (live DB): menyelaraskan foreign key tabel penghubung dengan
-- tabel yang benar-benar dipakai backend Go.
--
-- Kondisi live: kelas/mapel/users adalah tabel lama dari proyek gabungan.
-- API Go memakai classes/subjects/profiles. Tanpa migrasi ini, seed pengampu
-- akan gagal karena FK masih menunjuk ke kelas(id_kelas)/mapel(id_mapel),
-- dan classes.wali_kelas_id menunjuk ke users(id).
--
-- Idempoten & aman: pengampu/classes masih kosong saat migrasi diterapkan.
-- =========================================================================

-- 1. Metadata placeholder untuk nilai pengaturan yang belum ditetapkan sekolah
alter table public.pengaturan add column if not exists placeholder boolean not null default false;

-- 2. classes.wali_kelas_id -> profiles(id)
alter table public.classes drop constraint if exists classes_wali_kelas_id_fkey;
alter table public.classes
  add constraint classes_wali_kelas_id_fkey
  foreign key (wali_kelas_id) references public.profiles(id) on delete set null;

-- 3. pengampu.id_kelas -> classes(id), pengampu.id_mapel -> subjects(id)
alter table public.pengampu drop constraint if exists pengampu_id_kelas_fkey;
alter table public.pengampu drop constraint if exists pengampu_id_mapel_fkey;
alter table public.pengampu
  add constraint pengampu_id_kelas_fkey
  foreign key (id_kelas) references public.classes(id) on delete cascade;
alter table public.pengampu
  add constraint pengampu_id_mapel_fkey
  foreign key (id_mapel) references public.subjects(id) on delete cascade;

-- 4. Bobot penilaian per tahun ajaran/semester/jenis (provisional dari SK)
create table if not exists public.bobot_penilaian (
  id uuid primary key default gen_random_uuid(),
  tahun_ajaran text not null,
  semester text not null,
  jenis text not null check (jenis in ('tugas','kuis','ulangan','uts','uas')),
  bobot integer not null check (bobot between 0 and 100),
  placeholder boolean not null default false,
  created_at timestamptz not null default now(),
  unique (tahun_ajaran, semester, jenis)
);

notify pgrst, 'reload schema';
