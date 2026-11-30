package models

// Payload aksi guru/siswa. Semua kolom waktu berupa string ISO-8601 dari
// input datetime-local dan divalidasi di service sebelum dikirim ke database.

type TugasBulkPayload struct {
	IdPengampu   []string `json:"id_pengampu"`
	Judul        string   `json:"judul"`
	Deskripsi    string   `json:"deskripsi"`
	FileLampiran string   `json:"file_lampiran"`
	Deadline     string   `json:"deadline"`
}

type KuisBulkPayload struct {
	IdPengampu   string             `json:"id_pengampu"`
	Judul        string             `json:"judul"`
	DurasiMenit  int                `json:"durasi_menit"`
	Status       string             `json:"status"`
	WaktuMulai   string             `json:"waktu_mulai"`
	WaktuSelesai string             `json:"waktu_selesai"`
	Soal         []SoalKuisPayload  `json:"soal"`
}

type KumpulTugasPayload struct {
	FileJawaban  string `json:"file_jawaban"`
	CatatanSiswa string `json:"catatan_siswa"`
}

type KirimKuisPayload struct {
	Jawaban      map[string]string `json:"jawaban"`
	WaktuMulai   string            `json:"waktu_mulai"`
	WaktuSelesai string            `json:"waktu_selesai"`
}

type PresensiItem struct {
	IdSiswa string `json:"id_siswa"`
	Status  string `json:"status"`
}

// PresensiBulkPayload menyimpan presensi satu pertemuan (satu pengampu dan
// tanggal) untuk banyak siswa dalam satu permintaan.
type PresensiBulkPayload struct {
	IdPengampu string         `json:"id_pengampu"`
	Tanggal    string         `json:"tanggal"`
	Siswa      []PresensiItem `json:"siswa"`
}

type NilaiTugasPayload struct {
	Nilai        *int   `json:"nilai"`
	FeedbackGuru string `json:"feedback_guru"`
}

// SoalKunci dipakai saat menghitung skor kuis di server. Kunci jawaban tidak
// pernah dikirim ke klien; hanya dipakai di sini.
type SoalKunci struct {
	IDSoal string
	Poin   int
	Kunci  string
}
