package controllers

import (
	"bytes"
	"encoding/csv"
	"net/http"
	"strconv"
	"strings"

	"github.com/labstack/echo/v4"

	"classin/api/models"
	"classin/api/services"
)

type GuruController struct {
	svc *services.GuruService
}

func NewGuruController(svc *services.GuruService) *GuruController {
	return &GuruController{svc: svc}
}

func actorInfo(c echo.Context) (string, string) {
	uid, _ := c.Get("user_id").(string)
	return uid, c.RealIP()
}

func (ctl *GuruController) List(c echo.Context) error {
	page, _ := strconv.Atoi(c.QueryParam("page"))
	limit, _ := strconv.Atoi(c.QueryParam("limit"))
	q := models.GuruListQuery{
		Q:      c.QueryParam("q"),
		Status: c.QueryParam("status"),
		Sort:   c.QueryParam("sort"),
		Order:  c.QueryParam("order"),
		Page:   page,
		Limit:  limit,
	}
	items, meta, err := ctl.svc.List(c.Request().Context(), q)
	return write(c, false, http.StatusOK, items, meta, err)
}

func (ctl *GuruController) Get(c echo.Context) error {
	item, err := ctl.svc.Get(c.Request().Context(), c.Param("id"))
	return write(c, false, http.StatusOK, item, nil, err)
}

func (ctl *GuruController) Create(c echo.Context) error {
	var in models.GuruCreateInput
	if err := c.Bind(&in); err != nil {
		return write(c, false, 0, nil, nil, bindError(err))
	}
	uid, ip := actorInfo(c)
	res, err := ctl.svc.Create(c.Request().Context(), uid, ip, in)
	return write(c, false, http.StatusCreated, res, nil, err)
}

func (ctl *GuruController) Update(c echo.Context) error {
	var in models.GuruUpdateInput
	if err := c.Bind(&in); err != nil {
		return write(c, false, 0, nil, nil, bindError(err))
	}
	uid, ip := actorInfo(c)
	res, err := ctl.svc.Update(c.Request().Context(), uid, ip, c.Param("id"), in)
	return write(c, false, http.StatusOK, res, nil, err)
}

func (ctl *GuruController) SetStatus(c echo.Context) error {
	var in models.GuruStatusInput
	if err := c.Bind(&in); err != nil {
		return write(c, false, 0, nil, nil, bindError(err))
	}
	uid, ip := actorInfo(c)
	res, err := ctl.svc.SetStatus(c.Request().Context(), uid, ip, c.Param("id"), in.StatusAktif)
	return write(c, false, http.StatusOK, res, nil, err)
}

func (ctl *GuruController) BulkSetStatus(c echo.Context) error {
	var in models.GuruBulkStatusInput
	if err := c.Bind(&in); err != nil {
		return write(c, false, 0, nil, nil, bindError(err))
	}
	uid, ip := actorInfo(c)
	res, err := ctl.svc.BulkSetStatus(c.Request().Context(), uid, ip, in)
	return write(c, false, http.StatusOK, res, nil, err)
}

func (ctl *GuruController) Delete(c echo.Context) error {
	uid, ip := actorInfo(c)
	res, err := ctl.svc.Delete(c.Request().Context(), uid, ip, c.Param("id"))
	return write(c, false, http.StatusOK, res, nil, err)
}

func (ctl *GuruController) ResetPassword(c echo.Context) error {
	uid, ip := actorInfo(c)
	res, err := ctl.svc.ResetPassword(c.Request().Context(), uid, ip, c.Param("id"))
	return write(c, false, http.StatusOK, res, nil, err)
}

func (ctl *GuruController) Export(c echo.Context) error {
	uid, ip := actorInfo(c)
	var ids []string
	if raw := strings.TrimSpace(c.QueryParam("ids")); raw != "" {
		for _, part := range strings.Split(raw, ",") {
			if p := strings.TrimSpace(part); p != "" {
				ids = append(ids, p)
			}
		}
	}
	items, err := ctl.svc.Export(c.Request().Context(), uid, ip, c.QueryParam("q"), c.QueryParam("status"), ids)
	if err != nil {
		return write(c, false, 0, nil, nil, err)
	}

	var buf bytes.Buffer
	// UTF-8 BOM agar Excel membuka karakter Indonesia dengan benar
	buf.Write([]byte{0xEF, 0xBB, 0xBF})
	w := csv.NewWriter(&buf)
	_ = w.Write([]string{"Nama", "Email", "NIP", "Bidang", "Kontak", "Status"})
	for _, it := range items {
		nip := it.Nip
		if nip == "" {
			nip = "-"
		}
		st := "Aktif"
		if !it.StatusAktif {
			st = "Nonaktif"
		}
		_ = w.Write([]string{it.Nama, it.Email, nip, it.Bidang, it.Kontak, st})
	}
	w.Flush()

	c.Response().Header().Set("Content-Disposition", `attachment; filename="data-guru.csv"`)
	return c.Blob(http.StatusOK, "text/csv; charset=utf-8", buf.Bytes())
}
