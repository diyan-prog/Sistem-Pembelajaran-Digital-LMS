package models

// ChatPayload adalah isi permintaan ke EduBot dari klien.
// Riwayat dikirim terbatas supaya prompt tidak membengkak dan model tidak
// terbawa ke topik lama.
type ChatPayload struct {
	Pesan   string     `json:"pesan"`
	Riwayat []ChatTurn `json:"riwayat"`
}

type ChatTurn struct {
	Peran string `json:"peran"` // "user" | "bot"
	Teks  string `json:"teks"`
}

// ChatResult adalah jawaban EduBot yang sudah melewati penyaring topik.
type ChatResult struct {
	Balasan string `json:"balasan"`
	Ditolak bool   `json:"ditolak"`
}
