package models

type GuruItem struct {
	IDGuru      string `json:"id_guru"`
	IDUser      string `json:"id_user"`
	Nama        string `json:"nama"`
	Email       string `json:"email"`
	Nip         string `json:"nip"`
	Bidang      string `json:"bidang"`
	Kontak      string `json:"kontak"`
	Foto        string `json:"foto"`
	StatusAktif bool   `json:"status_aktif"`
}

type GuruListMeta struct {
	Total      int `json:"total"`
	Page       int `json:"page"`
	Limit      int `json:"limit"`
	TotalPages int `json:"total_pages"`
}

type GuruListQuery struct {
	Q      string
	Status string
	Sort   string
	Order  string
	Page   int
	Limit  int
}

type GuruCreateInput struct {
	Nama        string `json:"nama"`
	Email       string `json:"email"`
	Nip         string `json:"nip"`
	Bidang      string `json:"bidang"`
	Kontak      string `json:"kontak"`
	Foto        string `json:"foto"`
	StatusAktif *bool  `json:"status_aktif"`
}

type GuruUpdateInput struct {
	Nama        string `json:"nama"`
	Email       string `json:"email"`
	Nip         string `json:"nip"`
	Bidang      string `json:"bidang"`
	Kontak      string `json:"kontak"`
	Foto        string `json:"foto"`
	StatusAktif *bool  `json:"status_aktif"`
}

type GuruStatusInput struct {
	StatusAktif bool `json:"status_aktif"`
}

type GuruBulkStatusInput struct {
	IDs         []string `json:"ids"`
	StatusAktif bool     `json:"status_aktif"`
}

type GuruBulkItemResult struct {
	ID        string   `json:"id"`
	Nama      string   `json:"nama,omitempty"`
	OK        bool     `json:"ok"`
	Kode      string   `json:"kode,omitempty"`
	Pesan     string   `json:"pesan,omitempty"`
	Penugasan []string `json:"penugasan,omitempty"`
}

type GuruCreateResult struct {
	Guru            GuruItem `json:"guru"`
	InitialPassword string   `json:"initial_password"`
}

type GuruResetPasswordResult struct {
	IDUser          string `json:"id_user"`
	InitialPassword string `json:"initial_password"`
}

type GuruDeleteResult struct {
	Deleted     bool   `json:"deleted"`
	SoftDeleted bool   `json:"soft_deleted"`
	Message     string `json:"message"`
}
