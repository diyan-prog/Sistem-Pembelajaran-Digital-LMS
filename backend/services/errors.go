package services

import "errors"

var (
	ErrValidation = errors.New("validation error")
	ErrNotFound   = errors.New("not found")
	ErrConflict   = errors.New("conflict")
	ErrForbidden  = errors.New("forbidden")
)

type DomainError struct {
	Kind    error
	Code    string
	Field   string
	Message string
	Details interface{}
}

func (e *DomainError) Error() string { return e.Message }
func (e *DomainError) Unwrap() error { return e.Kind }

func Validation(msg string) error {
	return &DomainError{Kind: ErrValidation, Code: "VALIDASI_GAGAL", Message: msg}
}
func ValidationField(field, msg string) error {
	return &DomainError{Kind: ErrValidation, Code: "VALIDASI_GAGAL", Field: field, Message: msg}
}
func NotFound(msg string) error {
	return &DomainError{Kind: ErrNotFound, Code: "TIDAK_DITEMUKAN", Message: msg}
}
func Conflict(msg string) error {
	return &DomainError{Kind: ErrConflict, Code: "KONFLIK", Message: msg}
}
func ConflictCode(code, field, msg string, details interface{}) error {
	return &DomainError{Kind: ErrConflict, Code: code, Field: field, Message: msg, Details: details}
}
func Forbidden(msg string) error {
	return &DomainError{Kind: ErrForbidden, Code: "DILARANG", Message: msg}
}
