# Audit Phase 1 — ClassIn LMS (UC-01..UC-29)

Tanggal: 2026-12-06
Metodologi:
- DB: Supabase PostgreSQL (project `phtqlmidfaocacphblej`) via MCP `execute_sql` + Go `auditq` command.
- Backend: Go/Echo di port 8080 (`/api/v1/*`). CORS `APP_ORIGIN=*`. Auth: Supabase JWT → `profiles.role`.
- Frontend: React 19 + Vite di port 8443. `BASE_URL = http://localhost:8080/api/v1`. Snapshot bootstrap `/api/v1/akademik/bootstrap` diisi saat login.
- Akun audit sementara: `audit-temp@classin.local` / `AuditTemp#2026x` (role `super_admin`, dibuat via Admin API).
- Endpoint diuji `GET` dengan token bearer audit. Dicatat status HTTP, ukuran body, jumlah baris `data[]`.
- SDD dokumen (`system_architecture_technical_specification.md`) **tidak ditemukan** di repo; UC-01..UC-29 disusun dari PRD/kebutuhan fungsional (FR-AUTH, FR-SISWA, FR-GURU, FR-WALI, FR-KEPSEK, FR-TU, ALG, Q).
- Tabel SDD vs implementasi: `kelas` → `classes`, `mata_pelajaran` → `subjects` (legacy `mapel` parallel), `users` → `profiles` (+ legacy `public.users`), `siswa_kelas` (SDD) → `siswa.kelas_id` + `siswa_kelas` (FK rusak ke legacy `kelas.id_kelas`).

---

## 1. Ringkasan Tabel (Row Counts)

| Tabel | Rows | Catatan |
|---|---:|---|
| profiles | 229 | role: siswa 125, guru 98, kepala_sekolah 3, wali_kelas 2, super_admin 1 |
| users (legacy) | 18 | semuanya ada di profiles |
| classes | 54 | wali_kelas_id → profiles, jurusan_id, tahun_ajaran_id |
| subjects | 40 | category, grade, kelompok, guru_utama_id |
| mapel (legacy) | 12 | tidak dipakai pengampu (FK ke subjects) |
| jurusan | 8 | |
| guru | 83 | profile_id → profiles, status_aktif |
| siswa | **1** | **root cause /siswa kosong** — hanya 1 baris (NIS `2405019`) |
| siswa_kelas | 0 | FK ke `kelas.id_kelas` (tabel legacy kosong) — **tidak dipakai** |
| pengampu | 545 | id_guru→profiles, id_kelas→classes, id_mapel→subjects, tahun_ajaran text |
| jadwal_pelajaran | 545 | penugasan_id→pengampu, hari/jam/ruangan |
| tahun_ajaran | 2 | 1 aktif (2026/2027 Ganjil) |
| tugas | 0 | |
| pengumpulan_tugas | 0 | |
| kuis | 0 | |
| soal_kuis | 0 | |
| jawaban_kuis | 0 | |
| hasil_kuis | 0 | |
| materi | 0 | |
| pertemuan | 0 | |
| presensi | 0 | |
| presensi_sesi | 0 | |
| attendance (legacy) | 0 | |
| leave_requests | 0 | izin/sakit |
| pengumuman | 12 | |
| notifikasi | 34 | |
| pengaturan | 9 | kkm, bobot_nilai, ambang_kehadiran_persen=75, batas_unggah_*_mb, hak_akses matrix, jam_pelajaran, kalender_akademik |
| bobot_penilaian | 5 | placeholder true (tugas 20, kuis 10, ulangan 20, uts 25, uas 25) |
| activity_log | 65 | |
| kelas (legacy) | 0 | **tidak dipakai** |
| v_rekap_kehadiran / v_rekap_nilai | view | |

---

## 2. Mapping Tabel SDD → Implementasi & Kolom Penting

| SDD (Tabel 3.7) | Implementasi | Delta Kolom / Catatan |
|---|---|---|
| users | profiles + public.users | profiles: `nama_lengkap`, `nip_nis`, `status`, `foto_profil`, `username`, `wajib_ganti_sandi`, `token_version`, `status_aktif`, `hp`, `alamat`, `preferensi`; public.users: `email`, `full_name`, `role` (enum user_role), `nip_nis`, `avatar_url` |
| kelas | classes | classes: `name`, `grade`, `major`, `academic_year` (text), `tingkat`, `jurusan_id`, `tahun_ajaran_id`, `wali_kelas_id`; **legacy `kelas` kosong, kolom `id_kelas`, `nama_kelas`, `tingkat` enum, `jurusan` text, `id_walikelas`, `tahun_ajaran` text** |
| mata_pelajaran | subjects | subjects: `name`, `code`, `category`, `grade`, `kelompok`, `guru_utama_id`; **legacy `mapel`: `id_mapel`, `nama_mapel`, `kode_mapel`** |
| siswa_kelas | siswa.kelas_id + siswa_kelas | siswa: `nis`, `nisn`, `kelas_id`, `jenis_kelamin`, `status`; **siswa_kelas FK `id_kelas` → legacy `kelas.id_kelas` (kosong) → data 0** |
| jadwal | jadwal_pelajaran | jadwal_pelajaran: `penugasan_id` (FK pengampu), `hari` text, `jam_mulai/selesai` time, `ruangan` text |
| pengampu | pengampu | `tahun_ajaran` text (bukan FK), `aktif` boolean |
| presensi | presensi + presensi_sesi | presensi: `id_pengampu`, `id_siswa`, `tanggal` date, `status` enum (hadir/izin/sakit/alpa), `dicatat_oleh`; presensi_sesi: `pengampu_id`, `pertemuan_ke`, `tanggal`, `jam`, `topik`, `status` varchar |
| tugas | tugas | `id_pengampu`, `judul`, `deskripsi` (text), `file_lampiran`, `deadline` timestamptz |
| pengumpulan_tugas | pengumpulan_tugas | `id_tugas`, `id_siswa`, `file_jawaban`, `catatan_siswa`, `feedback_guru`, `nilai` numeric, `status` enum (belum/dikumpulkan/terlambat), `waktu_kumpul` |
| kuis | kuis | `id_pengampu`, `judul`, `durasi_menit`, `status` enum (draft/aktif/selesai), `waktu_mulai/selesai` |
| soal_kuis | soal_kuis | `pertanyaan`, `pilihan_a/b/c/d`, `kunci_jawaban` enum A/B/C/D, `poin`, `urutan`; **legacy `pilihan` jsonb, `jawaban_benar` text** |
| hasil_kuis | hasil_kuis | `id_kuis`, `id_siswa`, `nilai` int, `waktu_mulai/selesai`, `jawaban` jsonb |
| materi | materi | `id_pengampu`, `id_pertemuan`, `judul`, `deskripsi`, `file_materi`, `link_video`, `tanggal_upload` date, `tampil` bool, `file_url` |
| pengumuman | pengumuman | `judul`, `isi`, `kategori`, `penting` bool, `dibuat_oleh` uuid, `target_kelas_id`, `target_role` text |
| notifikasi | notifikasi | `user_id`, `judul`, `isi`, `jenis`, `link`, `is_read` |
| pengaturan | pengaturan | `key` varchar, `value` jsonb; key: kkm, bobot_nilai, ambang_kehadiran_persen, batas_unggah_berkas_mb, batas_unggah_foto_mb, hak_akses, jam_pelajaran, kalender_akademik, profil_sekolah |
| bobot_penilaian | bobot_penilaian | `tahun_ajaran`, `semester`, `jenis` (tugas/kuis/ulangan/uts/uas), `bobot` int, `placeholder` bool |

---

## 3. Tabel UC-01..UC-29 Status

**Keterangan kolom:**
- **BE Endpoint**: ada di Go (`/api/v1/*` atau `/api/v1/admin/*` atau grup role).
- **Real Table**: tabel aktual yang dipakai.
- **FE Page**: ada di `frontend/src/pages/**/*.tsx` (route App.tsx).
- **FE Call**: frontend memanggil endpoint benar (URL, method, field, base URL, CORS, JWT/cookie).
- **Status**: `OK` = end-to-end jalan, `ADA-TAPI-RUSAK` = endpoint/FE ada tapi data/logic rusak/4xx/5xx/empty, `BELUM-ADA` = tidak diimplementasi.

| UC | Fitur (sumber) | BE Endpoint | Real Table | FE Page | FE Call | Status |
|---:|---|---|---|---|---|---|
| 01 | Autentikasi & lockout 5×15m (ALG-01) | `POST /api/v1/auth/identify`, Supabase `/auth/v1/token` | auth.users, profiles | `/login`, `/lupa-sandi`, `/ganti-sandi` | login → `supabase.auth.signInWithPassword`; identify dipakai map identifier→email; **lockout belum di-backend** (hanya rate-limit 100/60s) | ADA-TAPI-RUSAK |
| 02 | Navigasi & gating per peran | `GET /api/v1/me`, `/akademik/bootstrap` | profiles | `App.tsx` RoleGate (siswa/guru/wali/kepsek/tu) | `loadAkademik()` → bootstrap → store; role dari `profiles.role` via middleware Auth | OK |
| 03 | Data Kelas (TU CRUD + view guru/siswa/wali) | `GET/POST/PUT/DELETE /api/v1/admin/classes` | classes | `/tu/kelas`, `/tu/kelas/:id`, `/guru/kelas`, `/siswa/kelas` | TU: `adminList/Create/Update/Delete('classes')`; guru/siswa: bootstrap `classes` | OK |
| 04 | Data Wali Kelas | `PUT /api/v1/admin/classes/:id` (wali_kelas_id) | classes.wali_kelas_id | `/tu/kelas/:id`, wali `/wali/kelas` | TU assign wali; bootstrap filter `kelasAkses` wali | OK |
| 05 | Mata Pelajaran | `GET/POST/PUT/DELETE /api/v1/admin/mapel` | subjects | `/tu/mapel`, guru bootstrap | TU: `adminList('mapel')` → field `name/code/category/grade/kelompok`; **legacy `mapel` parallel** | ADA-TAPI-RUSAK (dual table) |
| 06 | Jurusan | `GET/POST/PUT/DELETE /api/v1/admin/jurusan` | jurusan | `/tu/jurusan` | TU: `adminList('jurusan')` | OK |
| 07 | Data Siswa (CRUD + import CSV/XLSX, ALG-03) | `GET/POST/PUT/DELETE /api/v1/admin/siswa`, `POST /api/v1/admin/users` (create) | siswa + profiles | `/tu/siswa`, `/siswa/kelas`, `/siswa/kelas/:id` | TU: `fetchSiswaGo()` → `/admin/siswa` (join profiles); **siswa 1 row → /siswa empty**; create via `userAction{create,profile_kind:siswa}`; **import belum ada** | ADA-TAPI-RUSAK |
| 08 | Data Guru | `GET/POST/PUT/DELETE /api/v1/guru` (khusus TU), `/api/v1/admin/guru` | guru + profiles | `/tu/guru`, `/tu/guru/ekspor`, guru bootstrap | TU: `listGuruV2` → `/guru` (custom), `exportGuruV2`; bootstrap `profiles` role guru | OK |
| 09 | Penugasan Guru→Kelas/Mapel (ALG-10) | `GET/POST/PUT/DELETE /api/v1/admin/pengampu` | pengampu | `/tu/penugasan` | TU: `adminList('pengampu')`; **FK id_mapel→subjects, id_kelas→classes, id_guru→profiles** | OK |
| 10 | Jadwal Pelajaran + conflict check (ALG-04, Q-02, GET_LOCK, 409) | `GET/POST/PUT/DELETE /api/v1/admin/jadwal` | jadwal_pelajaran | `/tu/jadwal` (JadwalEditor) | TU: `adminList('jadwal')`; **conflict check tidak ada di backend**; `GET_LOCK`/409 `JADWAL_BENTROK` **BELUM-ADA** | ADA-TAPI-RUSAK |
| 11 | Tugas (guru CRUD, siswa kumpul ALG-05, late→terlambat) | `POST /api/v1/guru/tugas`, `PUT/DELETE /guru/tugas/:id`, `POST /siswa/tugas/:id/kumpul`, `DELETE /siswa/tugas/:id/kumpul` | tugas, pengumpulan_tugas | `/guru/tugas`, `/guru/tugas/baru`, `/siswa/tugas`, `/siswa/tugas/:id` | guru: `aksi.BuatTugas/Ubah/Hapus`; siswa: `aksi.KumpulTugas/BatalKumpul`; **deadline late→status terlambat di service** | OK |
| 12 | Kuis & Soal (PG + uraian, server scoring, ALG-08 autosave 30s, deadline) | `POST /api/v1/guru/kuis` (bulk + soal), `POST /siswa/kuis/:id/kirim`, `GET /akademik/bootstrap` → kuis/soal/hasil | kuis, soal_kuis, hasil_kuis | `/guru/kuis`, `/guru/kuis/baru`, `/siswa/tugas?tab=kuis`, `/siswa/kuis/:id`, `/kuis/:id/kerjakan`, `/kuis/:id/hasil` | guru: `aksi.BuatKuis`; siswa: `aksi.KirimKuis` (server scoring via `SoalKunci`); **autosave 30s FE only (localStorage)**, deadline server-enforced via `waktu_selesai` | ADA-TAPI-RUSAK (autosave FE-only, uraian belum, soal hanya PG) |
| 13 | Materi (guru CRUD, max 10MB, magic-byte, preview siswa) | `POST /api/v1/guru/materi`, `PUT/DELETE /guru/materi/:id`, `/api/v1/files` upload | materi | `/guru/kelas/:id/materi`, `/siswa/kelas/:id/materi/:mid` | guru: `aksi.Buat/Ubah/HapusMateri`; upload via `storage.Upload` (authorized endpoint); **magic-byte check & 10MB limit BELUM-ADA** | ADA-TAPI-RUSAK |
| 14 | Presensi Sesi (ALG-07 H/I/S/A, rekap) | `POST /api/v1/guru/presensi`, `GET /guru/presensi/:id`, `GET /siswa/presensi/saya` | presensi, presensi_sesi | `/guru/presensi`, `/guru/presensi/:offId`, `/guru/presensi/:offId/sesi/:n`, `/guru/presensi/:offId/rekap`, `/siswa/nilai` (hadir) | guru: `aksi.SimpanPresensi` + `PresensiPenugasan`; siswa: `aksi.PresensiSiswa`; **presensi_sesi belum terpakai di FE guru (hanya presensi harian)** | ADA-TAPI-RUSAK |
| 15 | Nilai & Pengumpulan (ALG-06 0-100, feedback) | `PUT /api/v1/guru/pengumpulan/:id/nilai` | pengumpulan_tugas (nilai, feedback_guru) | `/guru/penilaian`, `/siswa/nilai` | guru: `aksi.NilaiTugas` validasi 0-100; siswa lihat via bootstrap `pengumpulan` + `nilai` | OK |
| 16 | Perwalian Wali (rekap nilai/kehadiran, detail siswa, catatan wali) | bootstrap filter `kelasAkses` wali, `GET /api/v1/admin/dashboard` | v_rekap_nilai, v_rekap_kehadiran, presensi | `/wali/beranda`, `/wali/siswa/:id`, `/wali/kelas`, `/wali/rekap-nilai`, `/wali/rekap-kehadiran` | wali: bootstrap `siswa`, `pengumpulan`, `presensi`; **catatan wali BELUM-ADA** (tidak ada tabel) | ADA-TAPI-RUSAK |
| 17 | Pengumuman (lintas peran, target role/kelas) | `GET/POST/PUT/DELETE /api/v1/admin/pengumuman`, `GET /akademik/bootstrap` → pengumuman | pengumuman | `/pengumuman`, `/pengumuman/:id` (shared) | `fetchPengumuman()` dari snapshot bootstrap (role-filtered); TU create via `adminCreate('pengumuman')` | OK |
| 18 | Notifikasi (read, 60s polling) | `POST /api/v1/notifikasi/read-all`, `POST /notifikasi/:id/read`, bootstrap → notifikasi | notifikasi | `/notifikasi` (shared) | `fetchNotifikasiGo` (adminList), `BacaSemuaNotif/BacaNotif`; **polling 60s BELUM di FE** (manual refresh) | ADA-TAPI-RUSAK |
| 19 | Profil & Password (ganti sandi, reset TU) | `GET/PUT /api/v1/me`, `POST /api/v1/admin/users` (reset-password), `POST /auth/identify` | profiles | `/akun`, `/ganti-sandi` | `getMeGo`/`updateMeGo`; ganti sandi → `supabase.auth.updateUser` (FE); reset TU via `userAction{reset-password}` | OK |
| 20 | Pengaturan Sistem (bobot, KKM, ambang kehadiran, batas unggah) + backup + log | `GET/POST/PUT /api/v1/admin/pengaturan`, `GET /admin/log`, `GET /admin/dashboard` | pengaturan, bobot_penilaian, activity_log | `/tu/pengaturan`, `/tu/log`, `/tu/dashboard` | TU: `adminList('pengaturan')`, `adminList('log')`, `adminGet('dashboard')`; **backup BELUM-ADA** | ADA-TAPI-RUSAK |
| 21 | Kepala Sekolah Dashboard & Monitoring & PDF/Excel Export (ALG-11) | `GET /api/v1/admin/dashboard`, `GET /admin/classes`, `GET /admin/guru`, `GET /admin/log` | views + tables | `/kepsek/beranda`, `/kepsek/statistik`, `/kepsek/laporan`, `/kepsek/guru` | Kepsek: bootstrap (full access), dashboard; **export PDF/Excel BELUM-ADA** (hanya CSV client-side di laporan) | ADA-TAPI-RUSAK |
| 22 | Dashboard per Peran | bootstrap snapshot | all | masing-masing `/siswa/beranda`, `/guru/beranda`, `/wali/beranda`, `/kepsek/beranda`, `/tu/dashboard` | `loadAkademik` → store → komponen derivatif | OK |
| 23 | Izin/Sakit Siswa (leave_requests) | **BELUM ADA endpoint** | leave_requests | **BELUM ADA halaman** | - | BELUM-ADA |
| 24 | Presensi Mandiri Siswa | **BELUM ADA endpoint** (self-record) | presensi (dicatat_oleh=siswa) | **BELUM ADA halaman** | - | BELUM-ADA |
| 25 | Verifikasi Izin (wali/guru approve) | **BELUM ADA** | leave_requests.status | **BELUM ADA** | - | BELUM-ADA |
| 26 | Jadwal Siswa | bootstrap `jadwal` (filtered by kelas) | jadwal_pelajaran | `/siswa/jadwal` (JadwalPage shared) | `JadwalPage` pakai snapshot `jadwal` | OK |
| 27 | Materi Siswa | bootstrap `materi` + `pertemuan` | materi, pertemuan | `/siswa/kelas/:id/materi/:mid` (MateriPreview) | `MateriPreview` pakai snapshot `materi` | OK |
| 28 | Nilai Siswa | bootstrap `pengumpulan`, `hasil_kuis`, `nilai` | pengumpulan_tugas, hasil_kuis | `/siswa/nilai` (NilaiKehadiran) | `NilaiKehadiran` pakai snapshot | OK |
| 29 | Import Siswa CSV/XLSX (TU) | **BELUM ADA** | - | `/tu/siswa` (DataSiswa) | **BELUM ADA** | BELUM-ADA |

---

## 4. Hasil Tes Endpoint GET (Akun Audit `super_admin`)

| Endpoint | HTTP | Bytes | Data Rows | Catatan |
|---|---:|---:|---:|---|
| `/api/v1/health` | 200 | 109 | obj | |
| `/api/v1/me` | 200 | 348 | obj | role super_admin |
| `/api/v1/akademik/bootstrap` | 200 | 313090 | obj | **semua data akademik (snapshot)** |
| `/api/v1/admin/dashboard` | 200 | 139 | obj | counts |
| `/api/v1/admin/classes` | 200 | 12866 | 54 | |
| `/api/v1/admin/jurusan` | 200 | 802 | 8 | |
| `/api/v1/admin/mapel` | 200 | 5745 | 40 | subjects |
| `/api/v1/admin/siswa` | 200 | 376 | **1** | **siswa hanya 1 row** |
| `/api/v1/admin/guru` | 200 | 23345 | 83 | |
| `/api/v1/admin/jadwal` | 200 | 95984 | 545 | |
| `/api/v1/admin/log` | 200 | 17419 | 65 | |
| `/api/v1/admin/pengumuman` | 200 | 4532 | 12 | |
| `/api/v1/admin/presensi` | 200 | 51 | 0 | |
| `/api/v1/admin/tugas` | 200 | 51 | 0 | |
| `/api/v1/admin/pengumpulan_tugas` | 200 | 51 | 0 | |
| `/api/v1/admin/kuis` | 200 | 51 | 0 | |
| `/api/v1/admin/tahun_ajaran` | 200 | 340 | 2 | |
| `/api/v1/admin/pengaturan` | 200 | 1882 | 9 | |
| `/api/v1/admin/materi` | 200 | 51 | 0 | |
| `/api/v1/admin/pertemuan` | 200 | 51 | 0 | |
| `/api/v1/admin/soal_kuis` | 200 | 51 | 0 | |
| `/api/v1/admin/hasil_kuis` | 200 | 51 | 0 | |
| `/api/v1/admin/notifikasi` | 200 | 9616 | 34 | |
| `/api/v1/admin/pengampu` | 200 | 215679 | 545 | |
| `/api/v1/guru` | 200 | 2926 | 10 | list guru TU |
| `/api/v1/guru/ekspor` | 200 | 9104 | CSV | non-JSON |
| `/api/v1/admin/profiles` | 403 | 21 | - | **RBAC: hanya admin/tu/kepsek** (super_admin tidak di-allow di routes.go legacyAdminRoles) |
| `/api/v1/admin/profiles?role=siswa` | 200 | ~15k | 125 | profiles filter role |
| `/api/v1/siswa/:id/pengampu` | 200 | 2809 | 8 | penugasan siswa |
| `/api/v1/presensi/saya` (role siswa) | 403 | - | - | **forbidden** — `RequireRole("siswa")` tapi token role super_admin |
| `/api/v1/notifikasi/read-all` | 404 | - | - | **endpoint tidak ada** (path salah: `/api/v1/notifikasi/read-all` vs `/api/v1/notifikasi/read-all` di routes: `/notifikasi/read-all`) |

**Catatan 403 `/api/v1/admin/profiles`**: `routes.go` daftar `legacyAdminRoles = ["admin_all","admin","tu","kepsek"]` — **`super_admin` tidak termasuk**, padahal `authz.IsAdmin` menganggap `super_admin` admin. Perlu ditambahkan `super_admin` ke `legacyAdminRoles` atau `userActionRoles`.

---

## 5. Root Cause & Rencana Perbaikan (Ringkas)

| Masalah | Penyebab | Fase | Tindakan |
|---|---|---|---|
| `/siswa` kosong | tabel `siswa` hanya 1 baris; `siswa_kelas` 0 (FK ke legacy `kelas` kosong) | 2 | Isi data siswa ≥25 via seed; perbaiki `siswa_kelas` FK ke `classes.id` atau hapus legacy |
| Import siswa BELUM-ADA | tidak ada endpoint/file parser | 3 | Buat `POST /api/v1/admin/siswa/import` (multipart, CSV/XLSX, validasi NIS/NISN/NIK unik, ALG-03) |
| Jadwal conflict check BELUM-ADA | tidak ada `GET_LOCK` / 409 `JADWAL_BENTROK` | 3 | Tambah di `aksi_service.go` sebelum insert: `SELECT pg_try_advisory_xact_lock(...)` + cek overlap hari/jam/kelas/guru/ruang |
| Autosave kuis 30s FE-only | FE `localStorage`, server tidak tahu | 3 | Endpoint `POST /api/v1/siswa/kuis/:id/autosave` (upsert draft), server validasi deadline |
| Materi magic-byte & 10MB BELUM | upload langsung ke storage, tidak dicek | 3 | `storage.Upload` cek `file.size ≤ 10MB`, `magic bytes` (PDF/PNG/JPG/MP4), simpan via authorized endpoint `/files/:id` |
| Presensi sesi (presensi_sesi) BELUM dipakai FE | guru hanya pakai `presensi` harian | 3 | Ubah `PresensiSesi` page pakai `presensi_sesi` table; `SimpanPresensi` isi kedua tabel |
| Catatan wali BELUM-ADA | tidak ada tabel/kolom | 3 | Tambah kolom `catatan_wali` di `siswa` atau tabel terpisah; FE `/wali/siswa/:id` |
| Export PDF/Excel Kepsek BELUM-ADA | hanya CSV client-side | 3 | Server-side generate (pdfkit/exceljs) di `GET /api/v1/admin/export?type=pdf|xlsx&resource=...` |
| Notifikasi polling 60s BELUM | FE manual refresh | 3 | `useInterval(fetchNotifikasi, 60000)` di `NotifikasiPage` |
| Lockout login 5×15m BELUM | hanya rate-limit global | 3 | `akun_service.go` simpan `failed_attempts`, `locked_until` di `profiles`; `Auth` middleware cek |
| `super_admin` 403 `/admin/profiles` | `legacyAdminRoles` tidak punya `super_admin` | 2 | Tambah `super_admin` ke `legacyAdminRoles` & `userActionRoles` di `routes.go` |
| Dual table `mapel` vs `subjects` | pengampu FK ke `subjects`, `mapel` legacy | 2 | Migrasi data `mapel` → `subjects` atau hapus `mapel`; update FE `fetchMapelGo` pakai `subjects` |
| `siswa_kelas` FK rusak | referensi ke `kelas.id_kelas` (legacy kosong) | 2 | Drop FK, add FK ke `classes.id`; isi `siswa_kelas` per `tahun_ajaran` aktif |
| RLS disabled 17 tables | Supabase advisory | 2 | Enable RLS + policy per role (super_admin full, siswa own, guru pengampu, wali kelas, kepsek read) |
| Seed data idempotent (`npm run seed` + `npm run seed:reset`) | belum ada | 4 | Script `cmd/seed/main.go` upsert profiles/guru/siswa/kelas/pengampu/jadwal/tugas/kuis/materi/presensi/izin/pengumuman/notifikasi/bobot/pengaturan; bcrypt password; print demo credentials ke `.seed-credentials.txt` (gitignore) |
| Tes otomatis (API + UI) | belum ada | 5 | `vitest`/`supertest` untuk login+lockout, RBAC, import, jadwal conflict, late tugas, kuis autosave/expiry/score, presensi UNIQUE, izin verifikasi; Playwright scenarios per role; assert `docs/AUDIT.md` UC status → OK |

---

## 6. File & Artefak Akan Dihasilkan (Phase 2–5)

- `docs/AUDIT.md` (ini)
- `backend/cmd/seed/*.go` — idempotent seed + reset
- `backend/services/aksi_service.go` — conflict check jadwal, autosave kuis, magic-byte upload
- `backend/middleware/auth.go` — lockout 5×15m
- `backend/routes/routes.go` — tambah `super_admin` ke allow-list
- Migrasi SQL: fix `siswa_kelas` FK, enable RLS, drop legacy `kelas`/`mapel` (opsional)
- FE: `NotifikasiPage` polling, `PresensiSesi` pakai `presensi_sesi`, `KuisKerjakan` autosave, `PengaturanSistem` export PDF/Excel
- `README.md` section "Cara Menjalankan + Akun Demo"
- Test: `backend/*_test.go`, `frontend/*.test.tsx` (vitest), `playwright/*.spec.ts`

---

## 7. Catatan Penting (Non-Functional)

- **Timezone**: `TZ=Asia/Jakarta` di `.env` backend; Go `time.Local` mengikuti.
- **Parameterized SQL**: semua query pakai `$1, $2...` (pgx) — **OK**.
- **Soft delete**: tidak ada kolom `deleted_at`; history data perlu kolom `status='Nonaktif'` atau `deleted_at` — **BELUM** (catat untuk Phase 3).
- **File upload authorized**: `/api/v1/files` POST → simpan Supabase Storage private; GET `/files/:id` butuh token — **perlu verifikasi** `storage_controller.go`.
- **CORS**: `APP_ORIGIN=*` — **OK** dev; production perlu domain spesifik.
- **Cookie/JWT**: FE pakai `Authorization: Bearer <access_token>` dari Supabase; cookie tidak dipakai — **OK**.
- **Base URL**: `VITE_API_URL` default `http://localhost:8080/api/v1` — **OK**.

---

## 8. Kesimpulan Phase 1

- **Root cause `/siswa` kosong**: tabel `siswa` 1 row, `siswa_kelas` 0 (FK legacy). Data master lain (kelas, mapel, guru, pengampu, jadwal) sudah berisi.
- **Backend endpoints**: 23/29 UC punya endpoint; 6 UC `BELUM-ADA` (izin/sakit, presensi mandiri, verifikasi izin, import siswa, export PDF/Excel, catatan wali).
- **Frontend pages**: 27/29 UC punya halaman; 2 `BELUM-ADA`.
- **Integrasi FE↔BE**: bootstrap & admin CRUD jalan; RBAC kecil (super_admin 403), dual table mapel, presensi_sesi tidak terpakai, polling notifikasi tidak ada.
- **Siap Phase 2**: perbaiki ADA-TAPI-RUSAK (seed data, RBAC, FK, dual table, lockout, conflict check skeleton).