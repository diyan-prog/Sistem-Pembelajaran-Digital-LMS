package controllers

import (
	"net/http"

	"github.com/labstack/echo/v4"

	"classin/api/models"
	"classin/api/services"
)

// ChatController melayani EduBot. Autentikasi dan kuota diperiksa di sini
// supaya kunci Gemini tidak pernah dipakai tanpa sesi yang sah.
type ChatController struct {
	svc *services.ChatService
}

func NewChatController(svc *services.ChatService) *ChatController {
	return &ChatController{svc: svc}
}

func (ctl *ChatController) Tanya(c echo.Context) error {
	userID, _ := c.Get("user_id").(string)
	if userID == "" {
		return write(c, false, http.StatusUnauthorized, nil, nil, services.Validation("sesi tidak ditemukan"))
	}
	if !ctl.svc.Izinkan(userID) {
		return write(c, false, http.StatusTooManyRequests, nil, nil,
			services.Validation("terlalu banyak pesan. Coba lagi beberapa menit lagi."))
	}

	var payload models.ChatPayload
	if err := c.Bind(&payload); err != nil {
		return write(c, false, 0, nil, nil, bindError(err))
	}

	riwayat := make([]services.GeminiTurn, 0, len(payload.Riwayat))
	for _, t := range payload.Riwayat {
		if t.Peran != "user" && t.Peran != "bot" {
			continue
		}
		riwayat = append(riwayat, services.GeminiTurn{Bot: t.Peran == "bot", Text: t.Teks})
	}

	balasan, ditolak := ctl.svc.Tanya(c.Request().Context(), payload.Pesan, riwayat)
	return write(c, false, http.StatusOK, models.ChatResult{Balasan: balasan, Ditolak: ditolak}, nil, nil)
}
