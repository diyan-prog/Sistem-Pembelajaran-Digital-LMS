package controllers

import (
	"io"
	"net/http"

	"github.com/labstack/echo/v4"

	"classin/api/services"
)

const maxUploadBytes = 20 << 20 // 20 MB, sama dengan batas bucket "berkas".

type StorageController struct {
	svc *services.StorageService
}

func NewStorageController(svc *services.StorageService) *StorageController {
	return &StorageController{svc: svc}
}

// Upload menerima multipart/form-data dengan field "file" dan field opsional
// "folder" (mis. "materi", "tugas", "avatar").
func (ctl *StorageController) Upload(c echo.Context) error {
	file, err := c.FormFile("file")
	if err != nil {
		return write(c, false, 0, nil, nil, services.Validation("berkas tidak ditemukan pada permintaan"))
	}
	if file.Size > maxUploadBytes {
		return write(c, false, 0, nil, nil, services.Validation("ukuran berkas melebihi 20 MB"))
	}
	src, err := file.Open()
	if err != nil {
		return write(c, false, 0, nil, nil, services.Validation("berkas tidak bisa dibaca"))
	}
	defer src.Close()
	data, err := io.ReadAll(io.LimitReader(src, maxUploadBytes))
	if err != nil {
		return write(c, false, 0, nil, nil, services.Validation("gagal membaca berkas"))
	}
	result, err := ctl.svc.Upload(c.Request().Context(), c.FormValue("folder"), file.Filename, file.Header.Get("Content-Type"), data)
	return write(c, false, http.StatusCreated, result, nil, err)
}
