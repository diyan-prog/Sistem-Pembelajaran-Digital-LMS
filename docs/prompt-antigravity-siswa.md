# PROMPT UNTUK ANTIGRAVITY — Modul Siswa End-to-End (React + Go + Supabase)

## Peran

Kamu senior full-stack engineer yang bekerja langsung di repositori ini. Tugasmu: membuat **seluruh halaman dan fitur siswa berfungsi nyata** — membaca dan menulis ke database Supabase **melalui backend Go** yang sudah ada, bukan lewat data contoh, state lokal, atau `sessionStorage`.

Jangan hanya membuat UI terlihat jalan. Setiap tombol, form, filter, dan angka ringkasan harus punya sumber data dan efek persistensi yang jelas.

---

## 1. Konteks teknis

- **Frontend**: React 19 + Vite + Tailwind CSS v4 di `frontend/src`.
  - Routing: `frontend/src/App.tsx`.
  - Klien API: `frontend/src/services/api-go.ts` (fungsi `request`, `adminList/Create/Update/Delete`), `frontend/src/services/aksi.ts` (aksi siswa), `frontend/src/services/bootstrap.ts` (snapshot awal).
  - Sumber data bersama: `frontend/src/lib/store.ts` (`Snapshot`, `derived`) dan `frontend/src/lib/data/*`.
  - Halaman siswa: `frontend/src/pages/siswa/*`.
- **Backend**: Go + Echo di `backend/`.
  - Wajib mengikuti lapisan `controllers/` → `services/` → `repositories/`.
  - Routing terpusat: `backend/routes/routes.go`.
  - Model request/response: `backend/models/`.
- **Database**: Supabase Postgres. Migrasi SQL: `backend/supabase/migrations/`.
  - Backend terhubung langsung lewat `pgxpool` memakai kredensial service role (`backend/repositories/db.go`, `backend/config/config.go`).
  - **Konsekuensi**: RLS Supabase tidak memfilter query backend. Otorisasi **wajib** ditegakkan eksplisit di service/repository.
- **Auth**: JWT Supabase diverifikasi middleware; `user_id` dan role tersedia di context. RBAC lewat `apimw.RequireRole`.
- **Format respons `/api/v1`**: `{ "success": bool, "data": <payload>, "error": <string|null>, "meta": <objek|null> }`.

---

## 2. Aturan kerja (tidak boleh dilanggar)

1. **Jangan akses Supabase dari browser.** Semua data siswa lewat backend Go.
2. **Jangan memakai endpoint admin untuk siswa.** `services/materi.ts` dan `services/presensi.ts` saat ini memanggil `/admin/*`; ganti ke endpoint siswa yang baru.
3. **Jangan menghitung kebenaran bisnis di klien.** Status "terlambat", nilai, rata-rata, sisa waktu, status pengumpulan dihitung server. Klien hanya menampilkan.
4. **Setiap query repository yang menyentuh data siswa wajib memfilter `id_siswa = userID`.** Jangan andalkan RLS.
5. **Jangan mengubah kontrak respons endpoint yang sudah dipakai halaman lain** tanpa memperbarui pemanggilnya.
6. **Migrasi SQL harus idempoten** (`if not exists`, `create or replace`), ditaruh di `backend/supabase/migrations/` dengan timestamp baru, dan tidak menghapus data.
7. **Jangan commit kunci rahasia.** Gunakan env yang sudah ada.
8. **Tidak ada `TODO`, `mock`, atau data hardcoded** yang tersisa di jalur siswa setelah selesai.
9. Pertahankan gaya kode sekitar: penamaan Indonesia pada domain (`kumpul`, `nilai`, `presensi`), error berbahasa Indonesia untuk pengguna.
10. Jika ada keputusan produk yang ambigu, tulis asumsimu di ringkasan akhir, jangan diam-diam mengarang.

---

## 3. Baseline: kondisi saat ini (verifikasi dulu sebelum mengubah)

| Halaman | Berkas | Sumber data sekarang | Masalah |
|---|---|---|---|
| Beranda | `pages/siswa/beranda.tsx` | snapshot `store` dari `GET /api/v1/akademik/bootstrap` | Ringkasan, tenggat, pengumuman, notifikasi dihitung di klien |
| Kelas | `pages/siswa/kelas.tsx` | snapshot + state lokal | 8 tab; diskusi, komentar, like, arsip kelas tidak persisten |
| Materi | `pages/siswa/materi.tsx` | snapshot / `services/materi.ts` → `/admin/materi` | Salah otorisasi, `tampil` dan progres baca diabaikan |
| Tugas & Kuis | `pages/siswa/tugas-kuis.tsx` | snapshot | Daftar gabungan, status dihitung klien |
| Detail Tugas | `pages/siswa/tugas-detail.tsx` | snapshot + `services/aksi.ts` | Kumpul sudah ke Go; komentar & riwayat sebagian lokal; validasi tenggat di klien |
| Kuis | `pages/siswa/kuis.tsx` | snapshot + `POST /kuis/:id/kirim` | Review jawaban dari `sessionStorage`; soal diambil dari snapshot (berisiko membocorkan kunci) |
| Nilai & Kehadiran | `pages/siswa/nilai.tsx` | snapshot (`nilaiSiswa`, `absensiSiswa`, `sesiOf`) | Rekap dihitung klien; `presensi_sesi` sering kosong; UTS/UAS tidak ada |
| Jadwal | `pages/siswa/jadwal.tsx` | snapshot | Tidak ada endpoint khusus; filter di klien |
| Pengumuman | `pages/siswa/pengumuman.tsx` | snapshot | Tidak ada filter target kelas/role di server |
| Notifikasi | header + `pages/siswa/notifikasi.tsx` | snapshot | Belum ada daftar & jumlah belum dibaca dari server |
| Akun & Pengaturan | `pages/siswa/akun.tsx`, `pengaturan.tsx` | `GET/PUT /api/v1/me` | Preferensi disimpan sebagai JSONB bebas tanpa validasi |

Endpoint siswa yang **sudah ada** dan harus dipertahankan:

- `POST /api/v1/tugas/:id/kumpul`
- `DELETE /api/v1/tugas/:id/kumpul`
- `POST /api/v1/kuis/:id/kirim`
- `GET /api/v1/presensi/saya`
- `POST /api/v1/files`
- `POST /api/v1/notifikasi/:id/read`, `POST /api/v1/notifikasi/read-all`
- `GET /api/v1/me`, `PUT /api/v1/me`
- `GET /api/v1/akademik/bootstrap`

---

## 4. Target kontrak endpoint

Semua endpoint baru didaftarkan di `backend/routes/routes.go` pada grup:

```go
siswa := v1.Group("/siswa", apimw.RequireRole("siswa"))
```

Gunakan `c.Get("user_id").(string)` sebagai identitas. Jangan pernah menerima `id_siswa` dari body/query untuk endpoint siswa.

### 4.1 Endpoint baca baru

| Method | Path | Fungsi | Data penting |
|---|---|---|---|
| GET | `/api/v1/siswa/beranda` | Ringkasan beranda | `kelas`, `jumlah_tugas_belum`, `tugas_terdekat[]`, `kuis_aktif[]`, `pengumuman[]`, `kehadiran_persen`, `rata_nilai` |
| GET | `/api/v1/siswa/kelas` | Daftar kelas diikuti | `id_kelas, nama, tingkat, jurusan, wali_kelas, jumlah_siswa, pengampu[]` |
| GET | `/api/v1/siswa/kelas/:id` | Detail kelas | `anggota[]`, `pengampu[]` (mapel+guru), `jadwal[]`, `statistik` |
| GET | `/api/v1/siswa/kelas/:id/diskusi` | Diskusi kelas | `items[]` dengan `id, isi, penulis, peran, created_at, jumlah_suka, disukai_saya, jumlah_balasan` |
| GET | `/api/v1/siswa/materi?pengampu_id=` | Daftar materi | hanya `tampil = true`, plus `sudah_dibaca` |
| GET | `/api/v1/siswa/materi/:id` | Detail materi | `judul, deskripsi, file_materi, link_video, pertemuan, pengampu, mapel, guru` |
| GET | `/api/v1/siswa/tugas?status=` | Daftar tugas | `id, judul, mapel, guru, deadline, status_kumpul, nilai, terlambat` |
| GET | `/api/v1/siswa/tugas/:id` | Detail tugas | `instruksi, file_lampiran, deadline, pengumpulan_saya, riwayat[]` |
| GET | `/api/v1/siswa/tugas/:id/komentar` | Komentar tugas | `items[]` |
| GET | `/api/v1/siswa/kuis` | Daftar kuis | `id, judul, mapel, durasi, waktu_mulai, waktu_selesai, status, nilai, boleh_dikerjakan` |
| GET | `/api/v1/siswa/kuis/:id` | Detail + soal | soal **tanpa `kunci_jawaban`**; 409 bila di luar jendela waktu atau sudah dikerjakan dan tidak boleh ulang |
| GET | `/api/v1/siswa/kuis/:id/hasil` | Hasil + koreksi | `nilai, jumlah_benar, total_poin, koreksi[]` |
| GET | `/api/v1/siswa/nilai` | Rekap nilai | per pengampu: `rata_tugas, rata_kuis, nilai_akhir, jumlah_tugas, tugas_dinilai` |
| GET | `/api/v1/siswa/kehadiran?pengampu_id=` | Rekap kehadiran | `hadir, izin, sakit, alpa, total_sesi, persentase, detail[]` |
| GET | `/api/v1/siswa/jadwal` | Jadwal pelajaran | hari, jam mulai/selesai, mapel, guru, ruang |
| GET | `/api/v1/pengumuman` | Pengumuman untuk siswa | filter server: `target_role` null/`siswa` dan `target_kelas_id` null/kelas siswa |
| GET | `/api/v1/notifikasi?limit=&cursor=` | Daftar notifikasi | urut `created_at desc`, cursor-based |
| GET | `/api/v1/notifikasi/jumlah-belum-dibaca` | Badge header | `{ "jumlah": n }` |

### 4.2 Endpoint tulis baru

| Method | Path | Body | Efek |
|---|---|---|---|
| POST | `/api/v1/siswa/kelas/:id/diskusi` | `{ "isi": string, "parent_id": uuid? }` | Simpan diskusi/balasan, picu notifikasi ke guru pengampu |
| DELETE | `/api/v1/siswa/diskusi/:id` | – | Soft delete, hanya penulis |
| POST | `/api/v1/siswa/diskusi/:id/suka` | – | Toggle suka, balikan `{ "disukai": bool, "jumlah": int }` |
| POST | `/api/v1/siswa/tugas/:id/komentar` | `{ "isi": string }` | Simpan komentar, picu notifikasi ke guru |
| POST | `/api/v1/siswa/materi/:id/dibaca` | – | Tandai selesai dibaca (idempoten) |
| PUT | `/api/v1/siswa/pengaturan` | `{ ...preferensi }` | Validasi skema preferensi lalu simpan ke `profiles.preferensi` |

Aksi lama tetap dipakai, tetapi diperketat (lihat §7).

### 4.3 Aturan bentuk respons

- Semua daftar mengembalikan `data` berupa array dan `meta` berisi `{ "total": n }` bila ada paginasi.
- Semua waktu memakai ISO-8601 UTC (`timestamptz`), konversi zona waktu dilakukan frontend.
- Nilai `null` dikirim apa adanya; jangan mengubahnya jadi `0` di server.
- Error: `400` validasi, `401` tanpa token, `403` bukan pemilik/bukan siswa, `404` tidak ada, `409` konflik status (tenggat lewat, kuis sudah dikerjakan), `500` tak terduga.
---

## 5. Skema database

### 5.1 Tabel yang sudah ada dan menjadi sumber kebenaran

- `profiles` — identitas, `nama_lengkap`, `nip_nis`, `role`, `preferensi` (JSONB), `foto_profil`.
- `classes`, `subjects`, `jurusan`, `tahun_ajaran` (`is_active`).
- `siswa_kelas` — keanggotaan siswa (`id_siswa`, `id_kelas`, `status`).
- `pengampu` — `id_kelas`, `id_mapel`, `id_guru`.
- `pertemuan` — sesi per pengampu (`id_pertemuan`, `no_pertemuan`, `judul`, `tanggal`).
- `materi` — `judul`, `deskripsi`, `file_materi`, `link_video`, `tanggal_upload`, `tampil`, `id_pertemuan`.
- `tugas` — `judul`, `instruksi`, `deadline`, `file_lampiran`.
- `pengumpulan_tugas` — `file_jawaban`, `catatan_siswa`, `status`, `nilai`, `feedback_guru`, `waktu_kumpul`.
- `kuis` — `judul`, `durasi_menit`, `waktu_mulai`, `waktu_selesai`, `status`.
- `soal_kuis` — `pertanyaan`, `pilihan_a..d`, `kunci_jawaban`, `poin`, `urutan`.
- `hasil_kuis` — `nilai`, `jawaban` (JSONB), `waktu_mulai`, `waktu_selesai`.
- `presensi` — `id_pengampu`, `id_siswa`, `tanggal`, `status`, `dicatat_oleh`.
- `presensi_sesi` — `pengampu_id`, `pertemuan_ke`, `tanggal`, `jam`, `topik`, `status`.
- `pengumuman` — `judul`, `isi`, `kategori`, `penting`, `target_role`, `target_kelas_id`, `dibuat_oleh`.
- `notifikasi` — `user_id`, `judul`, `isi`, `jenis`, `link`, `is_read`.
- `pengaturan` — `key`, `value` (JSONB), dipakai untuk bobot penilaian.
- View: `v_rekap_nilai`, `v_rekap_kehadiran`.

**Periksa dulu kenyataan database**, jangan berasumsi: `pengumuman` dan `notifikasi` pernah didefinisikan dua kali dengan FK ke `public.users` lalu ke `public.profiles`. Pastikan FK mengarah ke `profiles` dan kolom `target_role`/`target_kelas_id` benar-benar ada. Jika tidak, perbaiki lewat migrasi baru (idempoten), jangan mengedit migrasi lama yang sudah dijalankan.

### 5.2 Migrasi baru yang dibutuhkan

Buat satu migrasi baru, misalnya `backend/supabase/migrations/20261205000000_siswa_features.sql`:

1. `diskusi_kelas`
   - `id uuid pk default gen_random_uuid()`
   - `id_pengampu uuid not null references pengampu(id_pengampu) on delete cascade`
   - `id_siswa uuid not null references profiles(id) on delete cascade`
   - `parent_id uuid references diskusi_kelas(id) on delete cascade`
   - `isi text not null check (char_length(isi) between 1 and 2000)`
   - `created_at timestamptz default now()`
   - `deleted_at timestamptz`
   - indeks: `(id_pengampu, created_at desc)`, `(parent_id)`
2. `diskusi_suka`
   - `id_diskusi uuid references diskusi_kelas(id) on delete cascade`
   - `id_siswa uuid references profiles(id) on delete cascade`
   - `created_at timestamptz default now()`
   - `primary key (id_diskusi, id_siswa)`
3. `komentar_tugas`
   - `id uuid pk`, `id_tugas uuid references tugas(id_tugas) on delete cascade`
   - `id_siswa uuid references profiles(id) on delete cascade`
   - `isi text not null check (char_length(isi) between 1 and 2000)`
   - `created_at timestamptz default now()`
4. `materi_baca`
   - `id_materi uuid references materi(id_materi) on delete cascade`
   - `id_siswa uuid references profiles(id) on delete cascade`
   - `dibaca_pada timestamptz default now()`
   - `primary key (id_materi, id_siswa)`
5. **Constraint unik** (pakai `do $$ ... exception when duplicate_object ...` agar idempoten):
   - `pengumpulan_tugas (id_tugas, id_siswa)`
   - `hasil_kuis (id_kuis, id_siswa)`
   - `presensi (id_pengampu, id_siswa, tanggal)`
6. Indeks bantu: `tugas (id_pengampu, deadline)`, `kuis (id_pengampu, waktu_selesai)`, `notifikasi (user_id, is_read)`.
7. Isi `pengaturan` default bila belum ada:
   - key `bobot_penilaian` → `{"tugas":0.4,"kuis":0.3,"uts":0.15,"uas":0.15}`
8. `grant select, insert, update, delete` untuk tabel baru ke `anon, authenticated`, lalu `notify pgrst, 'reload schema';` — konsisten dengan migrasi sebelumnya.

---

## 6. Alur fitur per halaman (detail yang harus diimplementasikan)

### 6.1 Beranda

- `GET /api/v1/siswa/beranda` menyusun satu payload. Hitung di server:
  - kelas aktif siswa (dari `siswa_kelas` + `tahun_ajaran.is_active`),
  - jumlah tugas belum dikumpulkan dan belum lewat tenggat,
  - 3 tugas terdekat (`deadline >= now()`),
  - kuis yang sedang bisa dikerjakan,
  - 3 pengumuman terbaru sesuai target,
  - persentase kehadiran keseluruhan,
  - rata-rata nilai dari `v_rekap_nilai`.
- Frontend berhenti menghitung angka; cukup render.
- Tombol "Kerjakan" mengarah ke rute kuis, "Kumpulkan" ke detail tugas.
- Skeleton loading dan state kosong eksplisit ("Belum ada tugas"), bukan angka `0` palsu.

### 6.2 Kelas (daftar + detail 8 tab)

- Daftar kelas hanya kelas tempat siswa terdaftar (`siswa_kelas.status = 'Aktif'`). Jangan tampilkan semua kelas.
- Tab detail: Ringkasan, Materi, Tugas, Kuis, Diskusi, Anggota, Jadwal, Nilai. Setiap tab mengambil data dari endpoint yang sesuai, bukan dari snapshot gabungan.
- Diskusi: posting, balasan (`parent_id`), hapus milik sendiri, toggle suka. Hitungan suka dan status `disukai_saya` datang dari server.
- Anggota: tampilkan nama, NIS, dan **jangan** bocorkan email/telepon ke sesama siswa.
- Arsip kelas: hanya `tahun_ajaran` yang tidak aktif, read-only. Jangan biarkan siswa menulis (diskusi/komentar) ke kelas arsip — tolak `409` di server.
- Pagination diskusi minimal 20 item dengan tombol "Muat lagi".

### 6.3 Materi

- Hanya materi `tampil = true` untuk siswa.
- Daftar materi difilter per pengampu/kelas; jangan pernah menampilkan materi kelas lain.
- `POST /siswa/materi/:id/dibaca` dipanggil saat preview dibuka; status "Sudah dibaca" berasal dari `materi_baca`.
- Pratinjau file memakai URL bertanda tangan atau `file_materi` yang sudah publik; jangan membuka bucket privat dari klien tanpa otorisasi.
- Jika `file_materi` kosong dan `link_video` ada, tampilkan pemutar video, bukan tautan mati.

### 6.4 Tugas & Kuis (daftar gabungan)

- Data berasal dari dua endpoint (`/siswa/tugas`, `/siswa/kuis`), digabung di klien hanya untuk tampilan. Status, tenggat, dan keterlambatan tetap dari server.
- Filter "Belum dikumpulkan / Sudah / Terlambat / Semua" memakai query `?status=` agar konsisten dengan server.
- Hitung mundur tenggat boleh di klien, tetapi keputusan boleh/tidak mengumpulkan tetap divalidasi server saat submit.

### 6.5 Detail tugas

- `POST /tugas/:id/kumpul` harus:
  - memverifikasi siswa terdaftar di kelas pengampu tugas,
  - menolak bila `now() > deadline` → `409` dengan pesan jelas, kecuali guru mengizinkan (tambahkan kolom `izinkan_terlambat boolean default false` pada `tugas` bila perlu),
  - menyimpan `file_jawaban`, `catatan_siswa`, `status`, `waktu_kumpul`,
  - memakai `insert ... on conflict (id_tugas, id_siswa) do update` agar tidak duplikat,
  - mencatat `activity_log`.
- `DELETE /tugas/:id/kumpul` hanya boleh membatalkan bila belum dinilai (`nilai is null`) dan tenggat belum lewat.
- Riwayat pengumpulan dan komentar diambil dari server. Komentar guru tampil beda gaya, tetapi tetap satu endpoint.
- Setelah submit, UI memperbarui status dari respons server, bukan menebak.

### 6.6 Kuis

- `GET /siswa/kuis/:id` mengembalikan soal tanpa `kunci_jawaban` dan tanpa `poin` bila poin dapat dipakai menebak. Wajib cek:
  - siswa terdaftar di kelas kuis,
  - `status = 'Aktif'`,
  - `now()` di antara `waktu_mulai` dan `waktu_selesai` (null = tanpa batas),
  - belum ada `hasil_kuis`; jika ada dan `boleh_ulang = false` → `409`.
- `POST /kuis/:id/kirim` (sudah ada, perketat):
  - nilai dihitung dari `kunci_jawaban` di server,
  - simpan `jawaban` JSONB + `waktu_mulai`/`waktu_selesai`,
  - tolak kiriman kedua dengan `on conflict do nothing` lalu `409`,
  - tolak bila durasi terlampaui lebih dari toleransi 30 detik,
  - jangan pernah mengembalikan kunci untuk soal yang belum dijawab sebelum kuis selesai.
- Halaman hasil memakai `GET /siswa/kuis/:id/hasil`, bukan `sessionStorage`. Refresh halaman harus tetap menampilkan hasil yang sama.
- Timer kuis di klien hanya tampilan; server tetap penentu.

### 6.7 Nilai & kehadiran

- `GET /siswa/nilai` menghitung dari `v_rekap_nilai` + `bobot_penilaian`, dan mengembalikan `null` untuk komponen tanpa data. Jangan tampilkan `0` seolah siswa mendapat nol.
- Sertakan `jumlah_tugas` dan `tugas_dinilai` agar siswa tahu nilai masih sementara.
- UTS/UAS: belum ada tabelnya. Tampilkan status "Belum tersedia" bila tidak ada data; jangan mengarang angka dari rata-rata tugas.
- Kehadiran: utamakan `presensi_sesi` sebagai daftar sesi; jika kosong, fallback ke `pertemuan`. Hitung persentase di server, tampilkan rincian per pertemuan dan status.
- Ekspor/unduh (jika ada di UI) harus dari data server, bukan hasil render tabel.

### 6.8 Jadwal

- `GET /siswa/jadwal` membaca `jadwal_pelajaran` yang terhubung ke kelas siswa dan `tahun_ajaran.is_active`.
- Kelompokkan per hari di server atau kirim terurut; hari ini ditandai dari waktu server, bukan jam perangkat.
- Perubahan jadwal oleh TU langsung terlihat setelah refetch; sediakan tombol muat ulang.

### 6.9 Pengumuman

- Filter di server: `target_role is null or target_role in ('siswa','semua')` **dan** `target_kelas_id is null or target_kelas_id = kelas siswa`.
- Urut `penting desc, created_at desc`. Tandai `penting` secara visual.
- Halaman detail pengumuman memakai data dari daftar (atau endpoint `GET /pengumuman/:id` bila kamu tambahkan) dengan pemeriksaan target yang sama.

### 6.10 Notifikasi

- Header memanggil `GET /notifikasi/jumlah-belum-dibaca`; polling ringan maksimal 60 detik atau refetch saat fokus jendela.
- Daftar memakai pagination cursor; tombol "Tandai semua" memakai endpoint yang sudah ada.
- Klik notifikasi menandai dibaca **dan** menavigasi ke `link` hanya jika `link` berasal dari domain internal (validasi di klien agar tidak open redirect).
- Notifikasi dibuat server pada kejadian: tugas baru, kuis baru, nilai keluar, pengumuman, balasan diskusi, komentar guru.

### 6.11 Akun & pengaturan

- `GET /me` mengembalikan profil + role + kelas. `PUT /me` hanya boleh mengubah `nama_lengkap`, `hp`, `alamat`, `foto_profil`, `preferensi`.
- Siswa tidak boleh mengubah `role`, `nip_nis`, `status`, atau `id_kelas` lewat endpoint ini. Tolak field terlarang dengan `400`.
- `PUT /siswa/pengaturan` memvalidasi preferensi dengan daftar kunci yang dikenal (mis. `notifikasi_email`, `tema`, `bahasa`); kunci tak dikenal ditolak, bukan disimpan buta.
- Ganti kata sandi (jika ada di UI) dilakukan lewat alur Supabase Auth di klien, bukan lewat backend yang menyimpan sandi.

---

## 7. Aturan otorisasi & validasi (server-side, wajib)

| Aksi | Aturan |
|---|---|
| Baca kelas/materi/tugas/kuis | Siswa harus terdaftar di `siswa_kelas` untuk kelas pengampu resource; jika tidak → `403` |
| Kumpul tugas | Pemilik pengumpulan = `user_id`; tenggat & status diperiksa; satu pengumpulan per tugas |
| Batal kumpul | Hanya sebelum dinilai dan sebelum tenggat |
| Kirim kuis | Satu hasil per kuis; jendela waktu & status kuis diperiksa; nilai dihitung server |
| Lihat hasil kuis | Hanya hasil milik sendiri |
| Diskusi/komentar | Hanya anggota kelas; hapus hanya milik sendiri; tolak kelas arsip |
| Nilai & kehadiran | Hanya baris dengan `id_siswa = user_id` |
| Pengumuman | Filter target_role & target_kelas_id di query, bukan setelah fetch |
| Notifikasi | `user_id = user_id`; `read` hanya milik sendiri |
| Upload file | Validasi ukuran (maks 10 MB), tipe MIME yang diizinkan (pdf, docx, pptx, jpg, png, zip), nama file disanitasi |

Tambahan:

- Semua input teks divalidasi panjang dan di-trim; tolak string kosong.
- UUID divalidasi sebelum masuk query; jangan menyusun SQL dengan konkatenasi nilai pengguna.
- Untuk endpoint tulis, catat `activity_log` (aksi, modul, entitas, entitas_id).
- Rate limit untuk diskusi/komentar (mis. 10 kiriman/menit per pengguna) memakai middleware yang ada; jika belum ada, tambahkan sederhana di service.

---

## 8. Kriteria penerimaan (definition of done)

Setiap butir harus bisa dibuktikan dengan klik di UI + cek baris di database.

**Umum**
1. Refresh halaman tidak menghilangkan data apa pun yang sudah disimpan.
2. Buka dua browser berbeda (dua akun siswa) — data tidak bocor antar siswa.
3. Tidak ada permintaan jaringan dari browser langsung ke `*.supabase.co` pada alur siswa.
4. Tidak ada `localStorage`/`sessionStorage` sebagai sumber data fitur.

**Beranda**
5. Angka tugas belum dikumpulkan, kuis aktif, kehadiran, dan rata-rata nilai cocok dengan isi tabel setelah data uji ditambahkan.

**Kelas**
6. Diskusi yang dikirim muncul setelah refresh, dapat dibalas, dapat disukai, dan jumlah suka konsisten di dua akun.
7. Kelas arsip tidak menampilkan tombol tulis; percobaan POST langsung ke API ditolak `409`.

**Materi**
8. Materi `tampil = false` tidak muncul di daftar maupun dapat diakses lewat ID langsung (`404`).
9. Membuka materi menandai "sudah dibaca" dan bertahan setelah refresh.

**Tugas**
10. Mengumpulkan setelah tenggat lewat ditolak dengan pesan yang jelas; sebelum tenggat berhasil dan muncul sebagai "Sudah dikumpulkan".
11. Mengumpulkan dua kali tidak membuat baris ganda.
12. Membatalkan pengumpulan yang sudah dinilai ditolak.

**Kuis**
13. Respons soal tidak memuat `kunci_jawaban` (periksa payload jaringan).
14. Mengirim dua kali menghasilkan `409` dan tidak menimpa nilai.
15. Halaman hasil tetap benar setelah refresh dan setelah keluar-masuk akun.

**Nilai & kehadiran**
16. Siswa tanpa nilai tugas melihat "Belum ada nilai", bukan `0`.
17. Persentase kehadiran sama dengan hitungan manual dari tabel `presensi`.

**Jadwal, pengumuman, notifikasi**
18. Pengumuman untuk kelas lain tidak terlihat.
19. Badge notifikasi turun setelah dibaca, dan tidak kembali setelah refresh.

**Akun**
20. `PUT /me` dengan `role` atau `id_kelas` di body tidak mengubah apa pun dan mengembalikan `400`.

---

## 9. Jebakan yang harus diperbaiki (jangan diulang)

- `frontend/src/services/materi.ts` dan `presensi.ts` memakai `adminList` — ganti ke endpoint siswa; kalau tidak, siswa akan kena `403` atau malah melihat data kelas lain.
- Snapshot `bootstrap` memuat data seluruh kelas untuk peran tertentu. Jangan menambah data sensitif (email, telepon, nilai siswa lain) ke snapshot; buat endpoint terpisah.
- `hasil_kuis` dan `pengumpulan_tugas` belum tentu punya unique constraint di database live. Tambahkan sebelum mengandalkan upsert.
- `presensi_sesi.pengampu_id` merujuk `pengampu(id_pengampu)`, sedangkan tabel `presensi` memakai `id_pengampu` — konsistenkan nama kolom di query.
- `pengumuman` dan `notifikasi` punya dua definisi historis dengan FK berbeda (`users` vs `profiles`). Cek `information_schema` sebelum menulis query.
- Role di DB adalah `siswa`, `guru`, `wali_kelas`, `kepala_sekolah`, `super_admin`, `tata_usaha`; label UI (`guru_mapel`, `kepsek`, `tu`) adalah istilah tampilan. Jangan mencampurnya di `RequireRole`.
- Zona waktu: `deadline` dan jendela kuis adalah `timestamptz`. Bandingkan dengan `now()` di SQL, bukan dengan jam browser.
- Jangan mengembalikan `[]` dan `null` secara bergantian untuk kondisi yang sama; tetapkan satu bentuk di seluruh endpoint.

---

## 10. Urutan kerja yang diminta

1. **Audit**: jalankan query `information_schema.columns` untuk tabel di §5, catat selisih nyata, tulis ke ringkasan.
2. **Migrasi**: buat satu migrasi idempoten berisi tabel/kolom/constraint/index di §5.2. Jalankan di database pengembangan.
3. **Backend repository**: tambah method baca/tulis baru ke `AksiRepository` + implementasi di `aksi_impl.go` (atau file repository siswa baru bila lebih rapi). Semua query memfilter `user_id`.
4. **Backend service**: logika bisnis di `aksi_service.go` (validasi tenggat, status kuis, perhitungan nilai, pembuatan notifikasi).
5. **Backend controller + route**: handler tipis, binding + validasi, daftarkan di `routes.go` pada grup `siswa`.
6. **Frontend service**: tambah fungsi bertipe di `services/siswa.ts` / `services/aksi.ts`; hapus pemakaian endpoint admin.
7. **Frontend halaman**: ganti pembacaan snapshot dengan data endpoint per halaman; tambahkan loading, error, dan empty state.
8. **Bersihkan**: hapus state lokal pengganti server (`sessionStorage` review kuis, komentar/like lokal, arsip turunan klien).
9. **Uji**: jalankan `go build ./...`, `go vet ./...`, dan build frontend. Uji manual skenario di §8 dengan dua akun siswa.

Perintah verifikasi:

```bash
cd backend && go build ./... && go vet ./...
cd frontend && pnpm install && pnpm build
```

---

## 11. Format jawaban yang diharapkan

Akhiri pekerjaan dengan ringkasan berisi:

1. Daftar berkas yang dibuat/diubah, dikelompokkan per lapisan.
2. Daftar endpoint baru beserta contoh `curl` singkat.
3. Nama migrasi yang ditambahkan dan tabel/kolom yang disentuh.
4. Hasil audit skema: apa yang ternyata berbeda dari asumsi di prompt ini.
5. Asumsi produk yang kamu ambil (mis. aturan boleh ulang kuis).
6. Sisa pekerjaan yang belum selesai, jika ada, beserta alasannya — jangan diklaim selesai bila belum.

Jangan menyerahkan pekerjaan yang hanya mengubah UI tanpa menyambungkannya ke database.


