package services

import (
	"context"
	"strings"
	"time"

	"classin/api/models"
)

// AksiRepository adalah operasi tulis yang dilakukan guru/siswa/wali sendiri.
// Semua pemeriksaan kepemilikan data berada di SQL (lihat aksi_repository.go)
// supaya aturan akses tidak bisa dilewati dari klien.
type AksiRepository interface {
	OwnsPengampu(ctx context.Context, pengampuID, userID string) (bool, error)
	OwnsResource(ctx context.Context, resource, id, userID string) (bool, error)
	KelasPengampu(ctx context.Context, pengampuID string) (string, error)
	SiswaKelas(ctx context.Context, userID string) (string, error)
	SiswaDiKelas(ctx context.Context, userID, kelasID string) (bool, error)
	TugasAkses(ctx context.Context, tugasID string) (map[string]interface{}, error)
	KuisAkses(ctx context.Context, kuisID string) (map[string]interface{}, error)
	SoalKunci(ctx context.Context, kuisID string) ([]models.SoalKunci, error)
	UpsertPengumpulan(ctx context.Context, userID, tugasID, file, catatan, status string) (map[string]interface{}, error)
	HapusPengumpulan(ctx context.Context, userID, tugasID string) error
	SimpanHasil(ctx context.Context, userID, kuisID string, nilai int, mulai, selesai time.Time) (map[string]interface{}, error)
	SimpanPresensi(ctx context.Context, p models.PresensiPayload) error
	TandaiNotif(ctx context.Context, notifID, userID string) error
	TandaiSemuaNotif(ctx context.Context, userID string) error
	TandaiAktivitas(ctx context.Context, userID, aksi, modul, entitas, entitasID string) error
	BuatTugas(ctx context.Context, p models.TugasPayload) (map[string]interface{}, error)
	UbahTugas(ctx context.Context, id string, p models.TugasPayload) (map[string]interface{}, error)
	HapusTugas(ctx context.Context, id string) error
	UbahMateri(ctx context.Context, id string, p models.MateriPayload) (map[string]interface{}, error)
	HapusMateri(ctx context.Context, id string) error
	BuatKuis(ctx context.Context, p models.KuisBulkPayload) (map[string]interface{}, error)
	BuatMateri(ctx context.Context, p models.MateriPayload) (map[string]interface{}, error)
	NilaiPengumpulan(ctx context.Context, id string, nilai int, feedback string) (map[string]interface{}, error)
	NotifyKelas(ctx context.Context, kelasID, judul, isi, jenis, link string) error
	PresensiPengampu(ctx context.Context, pengampuID string) ([]map[string]interface{}, error)
	PresensiSiswa(ctx context.Context, userID string) ([]map[string]interface{}, error)
}

// SoalKunci dipakai saat menghitung skor kuis di server.
type AksiService struct {
	repo AksiRepository
}

func NewAksiService(repo AksiRepository) *AksiService {
	return &AksiService{repo: repo}
}

// repoSoalKunci menjadi alias agar tipe dari paket repositories tidak bocor
// ke lapisan controller. Nilainya sama persis dengan models.SoalKunci.

func trim(s string) string { return strings.TrimSpace(s) }

// ---------- SISWA ----------

// KumpulTugas menyimpan jawaban siswa. Siswa hanya boleh mengumpulkan untuk
// kelas yang diikutinya, dan pengumpulan yang sudah dinilai tidak ditimpa.
func (s *AksiService) KumpulTugas(ctx context.Context, userID, tugasID string, payload models.KumpulTugasPayload) (map[string]interface{}, error) {
	if trim(userID) == "" {
		return nil, Forbidden("sesi tidak valid")
	}
	if trim(payload.FileJawaban) == "" && trim(payload.CatatanSiswa) == "" {
		return nil, Validation("unggah berkas atau tulis catatan sebelum mengumpulkan")
	}
	akses, err := s.repo.TugasAkses(ctx, tugasID)
	if err != nil {
		return nil, NotFound("tugas tidak ditemukan")
	}
	kelasID, _ := akses["id_kelas"].(string)
	if kelasID == "" {
		return nil, NotFound("tugas tidak ditemukan")
	}
	ok, err := s.repo.SiswaDiKelas(ctx, userID, kelasID)
	if err != nil {
		return nil, err
	}
	if !ok {
		return nil, Forbidden("tugas ini bukan untuk kelas Anda")
	}
	status := "dikumpulkan"
	if deadline, ok := akses["deadline"].(time.Time); ok && !deadline.IsZero() && time.Now().After(deadline) {
		status = "terlambat"
	}
	row, err := s.repo.UpsertPengumpulan(ctx, userID, tugasID, payload.FileJawaban, payload.CatatanSiswa, status)
	if err != nil {
		// ON CONFLICT ... WHERE nilai IS NULL tidak mengembalikan baris bila
		// tugas sudah dinilai; itu berarti pengumpulan terkunci.
		if strings.Contains(strings.ToLower(err.Error()), "tidak mengembalikan baris") {
			return nil, Conflict("tugas sudah dinilai dan tidak bisa diubah")
		}
		return nil, mapDB(err)
	}
	_ = s.repo.TandaiAktivitas(ctx, userID, "kumpul_tugas", "tugas", "tugas", tugasID)
	return row, nil
}

// BatalKumpul menghapus pengumpulan yang belum dinilai.
func (s *AksiService) BatalKumpul(ctx context.Context, userID, tugasID string) error {
	if err := s.repo.HapusPengumpulan(ctx, userID, tugasID); err != nil {
		return mapDB(err)
	}
	_ = s.repo.TandaiAktivitas(ctx, userID, "batal_kumpul", "tugas", "tugas", tugasID)
	return nil
}

// KirimKuis menghitung skor di server dari kunci jawaban, lalu menyimpannya.
func (s *AksiService) KirimKuis(ctx context.Context, userID, kuisID string, payload models.KirimKuisPayload) (map[string]interface{}, error) {
	if trim(userID) == "" {
		return nil, Forbidden("sesi tidak valid")
	}
	akses, err := s.repo.KuisAkses(ctx, kuisID)
	if err != nil {
		return nil, NotFound("kuis tidak ditemukan")
	}
	kelasID, _ := akses["id_kelas"].(string)
	ok, err := s.repo.SiswaDiKelas(ctx, userID, kelasID)
	if err != nil {
		return nil, err
	}
	if !ok {
		return nil, Forbidden("kuis ini bukan untuk kelas Anda")
	}
	kunci, err := s.repo.SoalKunci(ctx, kuisID)
	if err != nil {
		return nil, err
	}
	if len(kunci) == 0 {
		return nil, Conflict("kuis belum memiliki soal")
	}
	totalPoin := 0
	benar := 0
	koreksi := make([]map[string]string, 0, len(kunci))
	for _, soal := range kunci {
		totalPoin += soal.Poin
		jawab := strings.ToUpper(trim(payload.Jawaban[soal.IDSoal]))
		if jawab != "" && jawab == strings.ToUpper(trim(soal.Kunci)) {
			benar += soal.Poin
		}
		koreksi = append(koreksi, map[string]string{"id_soal": soal.IDSoal, "kunci": strings.ToUpper(trim(soal.Kunci))})
	}
	nilai := 0
	if totalPoin > 0 {
		nilai = benar * 100 / totalPoin
	}
	mulai := parseTime(payload.WaktuMulai)
	if mulai.IsZero() {
		mulai = time.Now()
	}
	selesai := parseTime(payload.WaktuSelesai)
	if selesai.IsZero() {
		selesai = time.Now()
	}
	row, err := s.repo.SimpanHasil(ctx, userID, kuisID, nilai, mulai, selesai)
	if err != nil {
		return nil, mapDB(err)
	}
	_ = s.repo.TandaiAktivitas(ctx, userID, "kirim_kuis", "kuis", "kuis", kuisID)
	row["jumlah_benar"] = benar
	row["total_poin"] = totalPoin
	row["koreksi"] = koreksi
	return row, nil
}

// ---------- GURU ----------

func (s *AksiService) ownPengampu(ctx context.Context, pengampuID, userID string) error {
	ok, err := s.repo.OwnsPengampu(ctx, pengampuID, userID)
	if err != nil {
		return err
	}
	if !ok {
		return Forbidden("penugasan bukan milik Anda")
	}
	return nil
}

// BuatTugas membuat tugas untuk satu atau beberapa penugasan sekaligus.
func (s *AksiService) BuatTugas(ctx context.Context, userID string, payload models.TugasBulkPayload) ([]map[string]interface{}, error) {
	if trim(payload.Judul) == "" {
		return nil, Validation("judul tugas wajib diisi")
	}
	deadline := parseTime(payload.Deadline)
	if deadline.IsZero() {
		return nil, Validation("batas pengumpulan wajib diisi")
	}
	if len(payload.IdPengampu) == 0 {
		return nil, Validation("pilih minimal satu kelas")
	}
	out := make([]map[string]interface{}, 0, len(payload.IdPengampu))
	for _, pengampuID := range payload.IdPengampu {
		if err := s.ownPengampu(ctx, pengampuID, userID); err != nil {
			return nil, err
		}
		row, err := s.repo.BuatTugas(ctx, models.TugasPayload{
			IdPengampu: pengampuID, Judul: payload.Judul, Deskripsi: payload.Deskripsi,
			FileLampiran: payload.FileLampiran, Deadline: deadline.Format(time.RFC3339),
		})
		if err != nil {
			return out, mapDB(err)
		}
		out = append(out, row)
		if kelasID, err := s.repo.KelasPengampu(ctx, pengampuID); err == nil && kelasID != "" {
			_ = s.repo.NotifyKelas(ctx, kelasID, "Tugas baru: "+payload.Judul,
				"Batas pengumpulan "+deadline.Format("02 Jan 2006 15:04"), "tugas", "/siswa/tugas")
		}
	}
	_ = s.repo.TandaiAktivitas(ctx, userID, "buat_tugas", "tugas", "tugas", "")
	return out, nil
}

// BuatKuis membuat kuis beserta soal.
func (s *AksiService) BuatKuis(ctx context.Context, userID string, payload models.KuisBulkPayload) (map[string]interface{}, error) {
	if trim(payload.Judul) == "" {
		return nil, Validation("judul kuis wajib diisi")
	}
	if trim(payload.IdPengampu) == "" {
		return nil, Validation("kelas wajib dipilih")
	}
	if payload.DurasiMenit <= 0 {
		payload.DurasiMenit = 30
	}
	payload.Status = normalizeKuisStatus(payload.Status)
	if err := s.ownPengampu(ctx, payload.IdPengampu, userID); err != nil {
		return nil, err
	}
	if parseTime(payload.WaktuMulai).IsZero() {
		return nil, Validation("waktu mulai wajib diisi")
	}
	if parseTime(payload.WaktuSelesai).IsZero() {
		return nil, Validation("waktu selesai wajib diisi")
	}
	for _, soal := range payload.Soal {
		if trim(soal.Pertanyaan) == "" {
			return nil, Validation("pertanyaan soal wajib diisi")
		}
		switch strings.ToUpper(trim(soal.KunciJawaban)) {
		case "A", "B", "C", "D":
			soal.KunciJawaban = strings.ToUpper(trim(soal.KunciJawaban))
		default:
			return nil, Validation("kunci jawaban harus A, B, C, atau D")
		}
		if soal.Poin <= 0 {
			soal.Poin = 1
		}
	}
	row, err := s.repo.BuatKuis(ctx, payload)
	if err != nil {
		return nil, mapDB(err)
	}
	_ = s.repo.TandaiAktivitas(ctx, userID, "buat_kuis", "kuis", "kuis", "")
	if kelasID, err := s.repo.KelasPengampu(ctx, payload.IdPengampu); err == nil && kelasID != "" {
		_ = s.repo.NotifyKelas(ctx, kelasID, "Kuis baru: "+payload.Judul,
			"Durasi "+itoa(payload.DurasiMenit)+" menit", "kuis", "/siswa/tugas?tab=kuis")
	}
	return row, nil
}

// BuatMateri menambah materi pada penugasan guru.
func (s *AksiService) BuatMateri(ctx context.Context, userID string, payload models.MateriPayload) (map[string]interface{}, error) {
	if trim(payload.Judul) == "" {
		return nil, Validation("judul materi wajib diisi")
	}
	if trim(payload.IdPengampu) == "" {
		return nil, Validation("kelas wajib dipilih")
	}
	if trim(payload.FileMateri) == "" && trim(payload.LinkVideo) == "" {
		return nil, Validation("unggah berkas atau isi tautan video")
	}
	if err := s.ownPengampu(ctx, payload.IdPengampu, userID); err != nil {
		return nil, err
	}
	row, err := s.repo.BuatMateri(ctx, payload)
	if err != nil {
		return nil, mapDB(err)
	}
	_ = s.repo.TandaiAktivitas(ctx, userID, "buat_materi", "materi", "materi", "")
	return row, nil
}

// UbahTugas memperbarui tugas milik guru.
func (s *AksiService) UbahTugas(ctx context.Context, userID, tugasID string, payload models.TugasPayload) (map[string]interface{}, error) {
	if trim(payload.Judul) == "" {
		return nil, Validation("judul tugas wajib diisi")
	}
	deadline := parseTime(payload.Deadline)
	if deadline.IsZero() {
		return nil, Validation("batas pengumpulan wajib diisi")
	}
	ok, err := s.repo.OwnsResource(ctx, "tugas", tugasID, userID)
	if err != nil {
		return nil, err
	}
	if !ok {
		return nil, Forbidden("tugas bukan milik Anda")
	}
	row, err := s.repo.UbahTugas(ctx, tugasID, models.TugasPayload{
		Judul: payload.Judul, Deskripsi: payload.Deskripsi,
		FileLampiran: payload.FileLampiran, Deadline: deadline.Format(time.RFC3339),
	})
	if err != nil {
		return nil, mapDB(err)
	}
	_ = s.repo.TandaiAktivitas(ctx, userID, "ubah_tugas", "tugas", "tugas", tugasID)
	return row, nil
}

// HapusTugas menghapus tugas milik guru beserta pengumpulannya.
func (s *AksiService) HapusTugas(ctx context.Context, userID, tugasID string) error {
	ok, err := s.repo.OwnsResource(ctx, "tugas", tugasID, userID)
	if err != nil {
		return err
	}
	if !ok {
		return Forbidden("tugas bukan milik Anda")
	}
	if err := s.repo.HapusTugas(ctx, tugasID); err != nil {
		return mapDB(err)
	}
	_ = s.repo.TandaiAktivitas(ctx, userID, "hapus_tugas", "tugas", "tugas", tugasID)
	return nil
}

// UbahMateri memperbarui materi milik guru.
func (s *AksiService) UbahMateri(ctx context.Context, userID, materiID string, payload models.MateriPayload) (map[string]interface{}, error) {
	if trim(payload.Judul) == "" {
		return nil, Validation("judul materi wajib diisi")
	}
	ok, err := s.repo.OwnsResource(ctx, "materi", materiID, userID)
	if err != nil {
		return nil, err
	}
	if !ok {
		return nil, Forbidden("materi bukan milik Anda")
	}
	row, err := s.repo.UbahMateri(ctx, materiID, payload)
	if err != nil {
		return nil, mapDB(err)
	}
	_ = s.repo.TandaiAktivitas(ctx, userID, "ubah_materi", "materi", "materi", materiID)
	return row, nil
}

// HapusMateri menghapus materi milik guru.
func (s *AksiService) HapusMateri(ctx context.Context, userID, materiID string) error {
	ok, err := s.repo.OwnsResource(ctx, "materi", materiID, userID)
	if err != nil {
		return err
	}
	if !ok {
		return Forbidden("materi bukan milik Anda")
	}
	if err := s.repo.HapusMateri(ctx, materiID); err != nil {
		return mapDB(err)
	}
	_ = s.repo.TandaiAktivitas(ctx, userID, "hapus_materi", "materi", "materi", materiID)
	return nil
}

// NilaiTugas menyimpan nilai dan umpan balik untuk satu pengumpulan.
func (s *AksiService) NilaiTugas(ctx context.Context, userID, pengumpulanID string, payload models.NilaiTugasPayload) (map[string]interface{}, error) {
	if payload.Nilai == nil || *payload.Nilai < 0 || *payload.Nilai > 100 {
		return nil, Validation("nilai harus di antara 0 dan 100")
	}
	ok, err := s.repo.OwnsResource(ctx, "pengumpulan_tugas", pengumpulanID, userID)
	if err != nil {
		return nil, err
	}
	if !ok {
		return nil, Forbidden("pengumpulan bukan milik kelas yang Anda ampu")
	}
	row, err := s.repo.NilaiPengumpulan(ctx, pengumpulanID, *payload.Nilai, payload.FeedbackGuru)
	if err != nil {
		return nil, mapDB(err)
	}
	if tugasID, ok := row["id_tugas"].(string); ok && tugasID != "" {
		akses, err := s.repo.TugasAkses(ctx, tugasID)
		if err == nil {
			if kelasID, _ := akses["id_kelas"].(string); kelasID != "" {
				_ = s.repo.NotifyKelas(ctx, kelasID, "Nilai tugas sudah keluar",
					"Guru telah menyelesaikan penilaian tugas", "nilai", "/siswa/nilai")
			}
		}
	}
	_ = s.repo.TandaiAktivitas(ctx, userID, "nilai_tugas", "tugas", "pengumpulan", pengumpulanID)
	return row, nil
}

// SimpanPresensi mencatat kehadiran satu kelas untuk satu tanggal.
func (s *AksiService) SimpanPresensi(ctx context.Context, userID string, payload models.PresensiBulkPayload) (map[string]interface{}, error) {
	if trim(payload.IdPengampu) == "" {
		return nil, Validation("penugasan wajib dipilih")
	}
	if trim(payload.Tanggal) == "" {
		return nil, Validation("tanggal wajib diisi")
	}
	if len(payload.Siswa) == 0 {
		return nil, Validation("tidak ada siswa untuk disimpan")
	}
	if err := s.ownPengampu(ctx, payload.IdPengampu, userID); err != nil {
		return nil, err
	}
	kelasID, err := s.repo.KelasPengampu(ctx, payload.IdPengampu)
	if err != nil {
		return nil, err
	}
	saved := 0
	for _, item := range payload.Siswa {
		status := normalizePresensi(item.Status)
		if status == "" {
			return nil, Validation("status presensi tidak dikenal: " + item.Status)
		}
		ok, err := s.repo.SiswaDiKelas(ctx, item.IdSiswa, kelasID)
		if err != nil {
			return nil, err
		}
		if !ok {
			return nil, Validation("siswa bukan anggota kelas ini")
		}
		if err := s.repo.SimpanPresensi(ctx, models.PresensiPayload{
			IdPengampu: payload.IdPengampu, IdSiswa: item.IdSiswa,
			Tanggal: payload.Tanggal, Status: status, DicatatOleh: userID,
		}); err != nil {
			return nil, mapDB(err)
		}
		saved++
	}
	_ = s.repo.TandaiAktivitas(ctx, userID, "simpan_presensi", "presensi", "pengampu", payload.IdPengampu)
	return map[string]interface{}{"tersimpan": saved, "tanggal": payload.Tanggal}, nil
}

// PresensiPenugasan mengembalikan presensi untuk halaman guru.
func (s *AksiService) PresensiPenugasan(ctx context.Context, userID, pengampuID string) ([]map[string]interface{}, error) {
	if err := s.ownPengampu(ctx, pengampuID, userID); err != nil {
		return nil, err
	}
	return s.repo.PresensiPengampu(ctx, pengampuID)
}

// PresensiSiswa mengembalikan riwayat kehadiran siswa yang sedang login.
func (s *AksiService) PresensiSiswa(ctx context.Context, userID string) ([]map[string]interface{}, error) {
	return s.repo.PresensiSiswa(ctx, userID)
}

// ---------- NOTIFIKASI ----------

func (s *AksiService) BacaNotif(ctx context.Context, userID, notifID string) error {
	if err := s.repo.TandaiNotif(ctx, notifID, userID); err != nil {
		return mapDB(err)
	}
	return nil
}

func (s *AksiService) BacaSemuaNotif(ctx context.Context, userID string) error {
	if err := s.repo.TandaiSemuaNotif(ctx, userID); err != nil {
		return mapDB(err)
	}
	return nil
}

// ---------- util ----------

func parseTime(v string) time.Time {
	v = strings.TrimSpace(v)
	if v == "" {
		return time.Time{}
	}
	layouts := []string{time.RFC3339, "2006-01-02T15:04", "2006-01-02 15:04:05", "2006-01-02 15:04", "2006-01-02"}
	for _, layout := range layouts {
		if t, err := time.Parse(layout, v); err == nil {
			return t
		}
	}
	return time.Time{}
}

func normalizeKuisStatus(status string) string {
	switch strings.ToLower(trim(status)) {
	case "aktif", "active", "tersedia", "terbit", "published":
		return "aktif"
	case "selesai", "finished", "closed":
		return "selesai"
	case "", "draft":
		return "draft"
	}
	return "draft"
}

func normalizePresensi(status string) string {
	switch strings.ToLower(trim(status)) {
	case "hadir", "h", "present":
		return "hadir"
	case "izin", "i":
		return "izin"
	case "sakit", "s":
		return "sakit"
	case "alpa", "a", "absen", "alpha":
		return "alpa"
	}
	return ""
}

func itoa(n int) string {
	if n == 0 {
		return "0"
	}
	neg := n < 0
	if neg {
		n = -n
	}
	var buf [20]byte
	i := len(buf)
	for n > 0 {
		i--
		buf[i] = byte('0' + n%10)
		n /= 10
	}
	if neg {
		i--
		buf[i] = '-'
	}
	return string(buf[i:])
}
