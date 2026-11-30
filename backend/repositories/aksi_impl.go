package repositories

import (
	"context"
	"time"

	"classin/api/models"
)

// AksiRepositoryImpl adalah implementasi AksiRepository atas tabel Aktif.
type AksiRepositoryImpl struct {
	db *DB
}

func NewAksiRepositoryImpl(db *DB) *AksiRepositoryImpl { return &AksiRepositoryImpl{db: db} }

func (r *AksiRepositoryImpl) OwnsPengampu(ctx context.Context, pengampuID, userID string) (bool, error) {
	return r.db.Exists(ctx,
		`SELECT EXISTS (SELECT 1 FROM pengampu WHERE id_pengampu = $1::uuid AND id_guru = $2::uuid)`,
		pengampuID, userID)
}

func (r *AksiRepositoryImpl) OwnsResource(ctx context.Context, resource, id, userID string) (bool, error) {
	queries := map[string]string{
		"tugas":     `SELECT EXISTS (SELECT 1 FROM tugas t JOIN pengampu p ON p.id_pengampu = t.id_pengampu WHERE t.id_tugas = $1::uuid AND p.id_guru = $2::uuid)`,
		"kuis":      `SELECT EXISTS (SELECT 1 FROM kuis k JOIN pengampu p ON p.id_pengampu = k.id_pengampu WHERE k.id_kuis = $1::uuid AND p.id_guru = $2::uuid)`,
		"materi":    `SELECT EXISTS (SELECT 1 FROM materi m JOIN pengampu p ON p.id_pengampu = m.id_pengampu WHERE m.id_materi = $1::uuid AND p.id_guru = $2::uuid)`,
		"pertemuan": `SELECT EXISTS (SELECT 1 FROM pertemuan pt JOIN pengampu p ON p.id_pengampu = pt.id_pengampu WHERE pt.id_pertemuan = $1::uuid AND p.id_guru = $2::uuid)`,
		"pengumpulan_tugas": `SELECT EXISTS (
			SELECT 1 FROM pengumpulan_tugas pt
			JOIN tugas t ON t.id_tugas = pt.id_tugas
			JOIN pengampu p ON p.id_pengampu = t.id_pengampu
			WHERE pt.id_pengumpulan = $1::uuid AND p.id_guru = $2::uuid)`,
	}
	query, ok := queries[resource]
	if !ok {
		return false, nil
	}
	return r.db.Exists(ctx, query, id, userID)
}

func (r *AksiRepositoryImpl) KelasPengampu(ctx context.Context, pengampuID string) (string, error) {
	row, err := r.db.One(ctx, `SELECT id_kelas::text AS id_kelas FROM pengampu WHERE id_pengampu = $1::uuid`, pengampuID)
	if err != nil {
		return "", err
	}
	return str(row["id_kelas"]), nil
}

func (r *AksiRepositoryImpl) SiswaKelas(ctx context.Context, userID string) (string, error) {
	row, err := r.db.One(ctx, `SELECT kelas_id::text AS kelas_id FROM siswa WHERE profile_id = $1::uuid`, userID)
	if err != nil {
		return "", err
	}
	return str(row["kelas_id"]), nil
}

func (r *AksiRepositoryImpl) SiswaDiKelas(ctx context.Context, userID, kelasID string) (bool, error) {
	return r.db.Exists(ctx,
		`SELECT EXISTS (SELECT 1 FROM siswa WHERE profile_id = $1::uuid AND kelas_id = $2::uuid)`, userID, kelasID)
}

func (r *AksiRepositoryImpl) TugasAkses(ctx context.Context, tugasID string) (map[string]interface{}, error) {
	return r.db.One(ctx,
		`SELECT t.id_pengampu::text AS id_pengampu, p.id_kelas::text AS id_kelas, t.deadline
		 FROM tugas t JOIN pengampu p ON p.id_pengampu = t.id_pengampu WHERE t.id_tugas = $1::uuid`, tugasID)
}

func (r *AksiRepositoryImpl) KuisAkses(ctx context.Context, kuisID string) (map[string]interface{}, error) {
	return r.db.One(ctx,
		`SELECT k.id_pengampu::text AS id_pengampu, p.id_kelas::text AS id_kelas
		 FROM kuis k JOIN pengampu p ON p.id_pengampu = k.id_pengampu WHERE k.id_kuis = $1::uuid`, kuisID)
}

func (r *AksiRepositoryImpl) SoalKunci(ctx context.Context, kuisID string) ([]models.SoalKunci, error) {
	rows, err := r.db.List(ctx,
		`SELECT id_soal::text AS id_soal, poin, kunci_jawaban::text AS kunci
		 FROM soal_kuis WHERE id_kuis = $1::uuid`, kuisID)
	if err != nil {
		return nil, err
	}
	out := make([]models.SoalKunci, 0, len(rows))
	for _, row := range rows {
		out = append(out, models.SoalKunci{IDSoal: str(row["id_soal"]), Poin: num(row["poin"]), Kunci: str(row["kunci"])})
	}
	return out, nil
}

func (r *AksiRepositoryImpl) UpsertPengumpulan(ctx context.Context, userID, tugasID, file, catatan, status string) (map[string]interface{}, error) {
	return r.db.One(ctx,
		`INSERT INTO pengumpulan_tugas (id_tugas, id_siswa, file_jawaban, catatan_siswa, status, waktu_kumpul)
		 VALUES ($1::uuid, $2::uuid, $3, $4, $5::status_pengumpulan, now())
		 ON CONFLICT (id_tugas, id_siswa) DO UPDATE
		 SET file_jawaban = EXCLUDED.file_jawaban,
		     catatan_siswa = EXCLUDED.catatan_siswa,
		     status = EXCLUDED.status,
		     waktu_kumpul = now()
		 WHERE pengumpulan_tugas.nilai IS NULL
		 RETURNING id_pengumpulan::text, id_tugas::text, id_siswa::text, file_jawaban, catatan_siswa, nilai, status::text, waktu_kumpul`,
		tugasID, userID, nullable(file), nullable(catatan), status)
}

func (r *AksiRepositoryImpl) HapusPengumpulan(ctx context.Context, userID, tugasID string) error {
	return r.db.Exec(ctx,
		`DELETE FROM pengumpulan_tugas WHERE id_tugas = $1::uuid AND id_siswa = $2::uuid AND nilai IS NULL`,
		tugasID, userID)
}

func (r *AksiRepositoryImpl) SimpanHasil(ctx context.Context, userID, kuisID string, nilai int, mulai, selesai time.Time) (map[string]interface{}, error) {
	return r.db.One(ctx,
		`INSERT INTO hasil_kuis (id_kuis, id_siswa, nilai, waktu_mulai, waktu_selesai)
		 VALUES ($1::uuid, $2::uuid, $3, $4, $5)
		 ON CONFLICT (id_kuis, id_siswa) DO UPDATE
		 SET nilai = EXCLUDED.nilai, waktu_mulai = EXCLUDED.waktu_mulai, waktu_selesai = EXCLUDED.waktu_selesai
		 RETURNING id_hasil::text, id_kuis::text, id_siswa::text, nilai, waktu_mulai, waktu_selesai`,
		kuisID, userID, nilai, mulai, selesai)
}

func (r *AksiRepositoryImpl) SimpanPresensi(ctx context.Context, p models.PresensiPayload) error {
	return r.db.Exec(ctx,
		`INSERT INTO presensi (id_pengampu, id_siswa, tanggal, status, dicatat_oleh)
		 VALUES ($1::uuid, $2::uuid, $3::date, $4::status_presensi, $5::uuid)
		 ON CONFLICT (id_pengampu, id_siswa, tanggal) DO UPDATE
		 SET status = EXCLUDED.status, dicatat_oleh = EXCLUDED.dicatat_oleh`,
		p.IdPengampu, p.IdSiswa, p.Tanggal, p.Status, p.DicatatOleh)
}

func (r *AksiRepositoryImpl) TandaiNotif(ctx context.Context, notifID, userID string) error {
	return r.db.Exec(ctx,
		`UPDATE notifikasi SET is_read = true WHERE id = $1::uuid AND (user_id = $2::uuid OR user_id IS NULL)`,
		notifID, userID)
}

func (r *AksiRepositoryImpl) TandaiSemuaNotif(ctx context.Context, userID string) error {
	return r.db.Exec(ctx,
		`UPDATE notifikasi SET is_read = true WHERE user_id = $1::uuid OR user_id IS NULL`, userID)
}

func (r *AksiRepositoryImpl) Log(ctx context.Context, userID, aksi, modul, entitas, entitasID, ip string) error {
	return r.db.Exec(ctx,
		`INSERT INTO activity_log (user_id, aksi, modul, entitas, entitas_id, ip_address) VALUES ($1, $2, $3, $4, $5, $6)`,
		nullable(userID), aksi, nullable(modul), nullable(entitas), nullable(entitasID), nullable(ip))
}

func (r *AksiRepositoryImpl) TandaiAktivitas(ctx context.Context, userID, aksi, modul, entitas, entitasID string) error {
	return r.Log(ctx, userID, aksi, modul, entitas, entitasID, "")
}

func (r *AksiRepositoryImpl) BuatTugas(ctx context.Context, p models.TugasPayload) (map[string]interface{}, error) {
	return r.db.One(ctx,
		`INSERT INTO tugas (id_pengampu, judul, deskripsi, file_lampiran, deadline)
		 VALUES ($1::uuid, $2, $3, $4, $5::timestamptz)
		 RETURNING id_tugas::text, id_pengampu::text, judul, deskripsi, file_lampiran, deadline, created_at`,
		p.IdPengampu, p.Judul, p.Deskripsi, nullable(p.FileLampiran), p.Deadline)
}

func (r *AksiRepositoryImpl) BuatKuis(ctx context.Context, p models.KuisBulkPayload) (map[string]interface{}, error) {
	kuis, err := r.db.One(ctx,
		`INSERT INTO kuis (id_pengampu, judul, durasi_menit, status, waktu_mulai, waktu_selesai)
		 VALUES ($1::uuid, $2, $3, $4::status_kuis, $5::timestamptz, $6::timestamptz)
		 RETURNING id_kuis::text, id_pengampu::text, judul, durasi_menit, status::text, waktu_mulai, waktu_selesai, created_at`,
		p.IdPengampu, p.Judul, p.DurasiMenit, p.Status, p.WaktuMulai, p.WaktuSelesai)
	if err != nil {
		return nil, err
	}
	kuisID := str(kuis["id_kuis"])
	for i, soal := range p.Soal {
		_, err := r.db.One(ctx,
			`INSERT INTO soal_kuis (id_kuis, pertanyaan, pilihan_a, pilihan_b, pilihan_c, pilihan_d, kunci_jawaban, poin, urutan)
			 VALUES ($1::uuid, $2, $3, $4, $5, $6, $7, $8, $9)
			 RETURNING id_soal::text`,
			kuisID, soal.Pertanyaan, soal.PilihanA, soal.PilihanB, soal.PilihanC, soal.PilihanD,
			soal.KunciJawaban, soal.Poin, i+1)
		if err != nil {
			_ = r.db.Exec(ctx, `DELETE FROM soal_kuis WHERE id_kuis = $1::uuid`, kuisID)
			_ = r.db.Exec(ctx, `DELETE FROM kuis WHERE id_kuis = $1::uuid`, kuisID)
			return nil, err
		}
	}
	return kuis, nil
}

func (r *AksiRepositoryImpl) BuatMateri(ctx context.Context, p models.MateriPayload) (map[string]interface{}, error) {
	return r.db.One(ctx,
		`INSERT INTO materi (id_pengampu, id_pertemuan, judul, deskripsi, file_materi, link_video)
		 VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6)
		 RETURNING id_materi::text, id_pengampu::text, id_pertemuan::text, judul, deskripsi, file_materi, link_video, tanggal_upload`,
		p.IdPengampu, nullable(p.IdPertemuan), p.Judul, p.Deskripsi, nullable(p.FileMateri), nullable(p.LinkVideo))
}

func (r *AksiRepositoryImpl) UbahTugas(ctx context.Context, id string, p models.TugasPayload) (map[string]interface{}, error) {
	return r.db.One(ctx,
		`UPDATE tugas SET judul = $2, deskripsi = $3, file_lampiran = $4, deadline = $5::timestamptz
		 WHERE id_tugas = $1::uuid
		 RETURNING id_tugas::text, id_pengampu::text, judul, deskripsi, file_lampiran, deadline, created_at`,
		id, p.Judul, p.Deskripsi, nullable(p.FileLampiran), p.Deadline)
}

func (r *AksiRepositoryImpl) HapusTugas(ctx context.Context, id string) error {
	return r.db.Exec(ctx, `DELETE FROM tugas WHERE id_tugas = $1::uuid`, id)
}

func (r *AksiRepositoryImpl) UbahMateri(ctx context.Context, id string, p models.MateriPayload) (map[string]interface{}, error) {
	return r.db.One(ctx,
		`UPDATE materi SET id_pertemuan = $2::uuid, judul = $3, deskripsi = $4, file_materi = $5, link_video = $6
		 WHERE id_materi = $1::uuid
		 RETURNING id_materi::text, id_pengampu::text, id_pertemuan::text, judul, deskripsi, file_materi, link_video, tanggal_upload`,
		id, nullable(p.IdPertemuan), p.Judul, p.Deskripsi, nullable(p.FileMateri), nullable(p.LinkVideo))
}

func (r *AksiRepositoryImpl) HapusMateri(ctx context.Context, id string) error {
	return r.db.Exec(ctx, `DELETE FROM materi WHERE id_materi = $1::uuid`, id)
}

func (r *AksiRepositoryImpl) NilaiPengumpulan(ctx context.Context, id string, nilai int, feedback string) (map[string]interface{}, error) {
	return r.db.One(ctx,
		`UPDATE pengumpulan_tugas
		 SET nilai = $2, feedback_guru = $3
		 WHERE id_pengumpulan = $1::uuid
		 RETURNING id_pengumpulan::text, id_tugas::text, id_siswa::text, nilai, feedback_guru, status::text`,
		id, nilai, nullable(feedback))
}

func (r *AksiRepositoryImpl) NotifyKelas(ctx context.Context, kelasID, judul, isi, jenis, link string) error {
	return r.db.Exec(ctx,
		`INSERT INTO notifikasi (user_id, judul, isi, jenis, link)
		 SELECT s.profile_id, $1, $2, $3, $4 FROM siswa s WHERE s.kelas_id = $5::uuid`,
		judul, isi, jenis, link, kelasID)
}

func (r *AksiRepositoryImpl) PresensiPengampu(ctx context.Context, pengampuID string) ([]map[string]interface{}, error) {
	return r.db.List(ctx,
		`SELECT p.id_presensi::text, p.id_pengampu::text, p.id_siswa::text, pr.nama_lengkap AS siswa_nama,
		        p.tanggal, p.status::text, p.dicatat_oleh::text
		 FROM presensi p LEFT JOIN profiles pr ON pr.id = p.id_siswa
		 WHERE p.id_pengampu = $1::uuid ORDER BY p.tanggal DESC`, pengampuID)
}

func (r *AksiRepositoryImpl) PresensiSiswa(ctx context.Context, userID string) ([]map[string]interface{}, error) {
	return r.db.List(ctx,
		`SELECT p.id_presensi::text, p.id_pengampu::text, p.id_siswa::text,
		        p.tanggal, p.status::text, s.name AS kelas_nama, sub.name AS mapel_nama
		 FROM presensi p
		 JOIN pengampu pg ON pg.id_pengampu = p.id_pengampu
		 JOIN classes s ON s.id = pg.id_kelas
		 JOIN subjects sub ON sub.id = pg.id_mapel
		 WHERE p.id_siswa = $1::uuid ORDER BY p.tanggal DESC`, userID)
}
