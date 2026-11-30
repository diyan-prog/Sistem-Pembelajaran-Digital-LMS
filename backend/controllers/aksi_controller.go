package controllers

import (
	"net/http"

	"github.com/labstack/echo/v4"

	"classin/api/models"
	"classin/api/services"
)

type AksiController struct {
	svc *services.AksiService
}

func NewAksiController(svc *services.AksiService) *AksiController {
	return &AksiController{svc: svc}
}

func isLegacy(c echo.Context) bool { return c.Get("legacy") == true }

func userID(c echo.Context) string {
	id, _ := c.Get("user_id").(string)
	return id
}

// ---------- payloads ----------

type kumpulTugasPayload struct {
	FileJawaban  string `json:"file_jawaban"`
	CatatanSiswa string `json:"catatan_siswa"`
}

type kirimKuisPayload struct {
	Jawaban      map[string]string `json:"jawaban"`
	WaktuMulai   string            `json:"waktu_mulai"`
	WaktuSelesai string            `json:"waktu_selesai"`
}

type tugasBulkPayload struct {
	IdPengampu   []string `json:"id_pengampu"`
	Judul        string   `json:"judul"`
	Deskripsi    string   `json:"deskripsi"`
	FileLampiran string   `json:"file_lampiran"`
	Deadline     string   `json:"deadline"`
}

type tugasUpdatePayload struct {
	Judul        string `json:"judul"`
	Deskripsi    string `json:"deskripsi"`
	FileLampiran string `json:"file_lampiran"`
	Deadline     string `json:"deadline"`
}

type soalInput struct {
	Pertanyaan   string `json:"pertanyaan"`
	PilihanA     string `json:"pilihan_a"`
	PilihanB     string `json:"pilihan_b"`
	PilihanC     string `json:"pilihan_c"`
	PilihanD     string `json:"pilihan_d"`
	KunciJawaban string `json:"kunci_jawaban"`
	Poin         int    `json:"poin"`
}

type kuisBulkPayload struct {
	IdPengampu   string      `json:"id_pengampu"`
	Judul        string      `json:"judul"`
	DurasiMenit  int         `json:"durasi_menit"`
	Status       string      `json:"status"`
	WaktuMulai   string      `json:"waktu_mulai"`
	WaktuSelesai string      `json:"waktu_selesai"`
	Soal         []soalInput `json:"soal"`
}

type nilaiTugasPayload struct {
	Nilai        *int   `json:"nilai"`
	FeedbackGuru string `json:"feedback_guru"`
}

type presensiItem struct {
	IdSiswa string `json:"id_siswa"`
	Status  string `json:"status"`
}

type presensiBulkPayload struct {
	IdPengampu string         `json:"id_pengampu"`
	Tanggal    string         `json:"tanggal"`
	Siswa      []presensiItem `json:"siswa"`
}

// ---------- SISWA ----------

func (ctl *AksiController) KumpulTugas(c echo.Context) error {
	var p kumpulTugasPayload
	if err := c.Bind(&p); err != nil {
		return write(c, isLegacy(c), 0, nil, nil, bindError(err))
	}
	data, err := ctl.svc.KumpulTugas(c.Request().Context(), userID(c), c.Param("id"), models.KumpulTugasPayload{
		FileJawaban:  p.FileJawaban,
		CatatanSiswa: p.CatatanSiswa,
	})
	return write(c, isLegacy(c), http.StatusOK, data, nil, err)
}

func (ctl *AksiController) BatalKumpul(c echo.Context) error {
	err := ctl.svc.BatalKumpul(c.Request().Context(), userID(c), c.Param("id"))
	return write(c, isLegacy(c), http.StatusOK, map[string]bool{"ok": true}, nil, err)
}

func (ctl *AksiController) KirimKuis(c echo.Context) error {
	var p kirimKuisPayload
	if err := c.Bind(&p); err != nil {
		return write(c, isLegacy(c), 0, nil, nil, bindError(err))
	}
	data, err := ctl.svc.KirimKuis(c.Request().Context(), userID(c), c.Param("id"), models.KirimKuisPayload{
		Jawaban:      p.Jawaban,
		WaktuMulai:   p.WaktuMulai,
		WaktuSelesai: p.WaktuSelesai,
	})
	return write(c, isLegacy(c), http.StatusOK, data, nil, err)
}

// ---------- GURU ----------

func (ctl *AksiController) BuatTugas(c echo.Context) error {
	var p tugasBulkPayload
	if err := c.Bind(&p); err != nil {
		return write(c, isLegacy(c), 0, nil, nil, bindError(err))
	}
	data, err := ctl.svc.BuatTugas(c.Request().Context(), userID(c), models.TugasBulkPayload{
		IdPengampu:   p.IdPengampu,
		Judul:        p.Judul,
		Deskripsi:    p.Deskripsi,
		FileLampiran: p.FileLampiran,
		Deadline:     p.Deadline,
	})
	return write(c, isLegacy(c), http.StatusCreated, data, nil, err)
}

func (ctl *AksiController) UbahTugas(c echo.Context) error {
	var p tugasUpdatePayload
	if err := c.Bind(&p); err != nil {
		return write(c, isLegacy(c), 0, nil, nil, bindError(err))
	}
	data, err := ctl.svc.UbahTugas(c.Request().Context(), userID(c), c.Param("id"), models.TugasPayload{
		Judul:        p.Judul,
		Deskripsi:    p.Deskripsi,
		FileLampiran: p.FileLampiran,
		Deadline:     p.Deadline,
	})
	return write(c, isLegacy(c), http.StatusOK, data, nil, err)
}

func (ctl *AksiController) HapusTugas(c echo.Context) error {
	err := ctl.svc.HapusTugas(c.Request().Context(), userID(c), c.Param("id"))
	return write(c, isLegacy(c), http.StatusOK, map[string]bool{"deleted": true}, nil, err)
}

func (ctl *AksiController) BuatKuis(c echo.Context) error {
	var p kuisBulkPayload
	if err := c.Bind(&p); err != nil {
		return write(c, isLegacy(c), 0, nil, nil, bindError(err))
	}
	soal := make([]models.SoalKuisPayload, len(p.Soal))
	for i, s := range p.Soal {
		soal[i] = models.SoalKuisPayload{
			Pertanyaan:   s.Pertanyaan,
			PilihanA:     s.PilihanA,
			PilihanB:     s.PilihanB,
			PilihanC:     s.PilihanC,
			PilihanD:     s.PilihanD,
			KunciJawaban: s.KunciJawaban,
			Poin:         s.Poin,
		}
	}
	data, err := ctl.svc.BuatKuis(c.Request().Context(), userID(c), models.KuisBulkPayload{
		IdPengampu:   p.IdPengampu,
		Judul:        p.Judul,
		DurasiMenit:  p.DurasiMenit,
		Status:       p.Status,
		WaktuMulai:   p.WaktuMulai,
		WaktuSelesai: p.WaktuSelesai,
		Soal:         soal,
	})
	return write(c, isLegacy(c), http.StatusCreated, data, nil, err)
}

func (ctl *AksiController) BuatMateri(c echo.Context) error {
	var p models.MateriPayload
	if err := c.Bind(&p); err != nil {
		return write(c, isLegacy(c), 0, nil, nil, bindError(err))
	}
	data, err := ctl.svc.BuatMateri(c.Request().Context(), userID(c), p)
	return write(c, isLegacy(c), http.StatusCreated, data, nil, err)
}

func (ctl *AksiController) UbahMateri(c echo.Context) error {
	var p models.MateriPayload
	if err := c.Bind(&p); err != nil {
		return write(c, isLegacy(c), 0, nil, nil, bindError(err))
	}
	data, err := ctl.svc.UbahMateri(c.Request().Context(), userID(c), c.Param("id"), p)
	return write(c, isLegacy(c), http.StatusOK, data, nil, err)
}

func (ctl *AksiController) HapusMateri(c echo.Context) error {
	err := ctl.svc.HapusMateri(c.Request().Context(), userID(c), c.Param("id"))
	return write(c, isLegacy(c), http.StatusOK, map[string]bool{"deleted": true}, nil, err)
}

func (ctl *AksiController) NilaiTugas(c echo.Context) error {
	var p nilaiTugasPayload
	if err := c.Bind(&p); err != nil {
		return write(c, isLegacy(c), 0, nil, nil, bindError(err))
	}
	data, err := ctl.svc.NilaiTugas(c.Request().Context(), userID(c), c.Param("id"), models.NilaiTugasPayload{
		Nilai:        p.Nilai,
		FeedbackGuru: p.FeedbackGuru,
	})
	return write(c, isLegacy(c), http.StatusOK, data, nil, err)
}

func (ctl *AksiController) SimpanPresensi(c echo.Context) error {
	var p presensiBulkPayload
	if err := c.Bind(&p); err != nil {
		return write(c, isLegacy(c), 0, nil, nil, bindError(err))
	}
	siswa := make([]models.PresensiItem, len(p.Siswa))
	for i, s := range p.Siswa {
		siswa[i] = models.PresensiItem{IdSiswa: s.IdSiswa, Status: s.Status}
	}
	data, err := ctl.svc.SimpanPresensi(c.Request().Context(), userID(c), models.PresensiBulkPayload{
		IdPengampu: p.IdPengampu,
		Tanggal:    p.Tanggal,
		Siswa:      siswa,
	})
	return write(c, isLegacy(c), http.StatusOK, data, nil, err)
}

func (ctl *AksiController) PresensiPengampu(c echo.Context) error {
	data, err := ctl.svc.PresensiPenugasan(c.Request().Context(), userID(c), c.Param("id"))
	return write(c, isLegacy(c), http.StatusOK, data, nil, err)
}

func (ctl *AksiController) PresensiSiswa(c echo.Context) error {
	data, err := ctl.svc.PresensiSiswa(c.Request().Context(), userID(c))
	return write(c, isLegacy(c), http.StatusOK, data, nil, err)
}

// ---------- NOTIFIKASI ----------

func (ctl *AksiController) BacaNotif(c echo.Context) error {
	err := ctl.svc.BacaNotif(c.Request().Context(), userID(c), c.Param("id"))
	return write(c, isLegacy(c), http.StatusOK, map[string]bool{"ok": true}, nil, err)
}

func (ctl *AksiController) BacaSemuaNotif(c echo.Context) error {
	err := ctl.svc.BacaSemuaNotif(c.Request().Context(), userID(c))
	return write(c, isLegacy(c), http.StatusOK, map[string]bool{"ok": true}, nil, err)
}

func intPtr(v int) *int { return &v }