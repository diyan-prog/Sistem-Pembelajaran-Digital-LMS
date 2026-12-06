package controllers

import (
	"errors"

	"github.com/labstack/echo/v4"

	"classin/api/services"
	"classin/api/views"
)

func write(c echo.Context, legacy bool, code int, data interface{}, meta interface{}, err error) error {
	if err != nil {
		status, errorCode, field, details := mapError(err)
		if legacy {
			return views.Legacy(c, status, map[string]string{"error": err.Error()})
		}
		return views.FailDetail(c, status, errorCode, field, err.Error(), details)
	}
	if legacy {
		return views.Legacy(c, code, data)
	}
	return views.Success(c, code, data, meta)
}

func mapError(err error) (int, string, string, interface{}) {
	var de *services.DomainError
	if errors.As(err, &de) {
		switch {
		case errors.Is(de.Kind, services.ErrValidation):
			code := de.Code
			if code == "" {
				code = "VALIDASI_GAGAL"
			}
			return 422, code, de.Field, de.Details
		case errors.Is(de.Kind, services.ErrNotFound):
			code := de.Code
			if code == "" {
				code = "TIDAK_DITEMUKAN"
			}
			return 404, code, de.Field, de.Details
		case errors.Is(de.Kind, services.ErrConflict):
			code := de.Code
			if code == "" {
				code = "KONFLIK"
			}
			return 409, code, de.Field, de.Details
		case errors.Is(de.Kind, services.ErrForbidden):
			code := de.Code
			if code == "" {
				code = "DILARANG"
			}
			return 403, code, de.Field, de.Details
		}
	}
	return 500, "internal_error", "", nil
}

func bindError(err error) error {
	return services.Validation(err.Error())
}
