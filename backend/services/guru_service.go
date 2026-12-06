package services

import (
	"context"
	"crypto/rand"
	"math/big"
	"net/mail"
	"strings"

	"classin/api/models"
	"classin/api/repositories"
)

type GuruService struct {
	repo repositories.GuruRepository
}

func NewGuruService(repo repositories.GuruRepository) *GuruService {
	return &GuruService{repo: repo}
}

func generateInitialPassword(length int) (string, error) {
	const charset = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$"
	out := make([]byte, length)
	for i := range out {
		n, err := rand.Int(rand.Reader, big.NewInt(int64(len(charset))))
		if err != nil {
			return "", err
		}
		out[i] = charset[n.Int64()]
	}
	return string(out), nil
}

func validateGuruFields(nama, email, nip string) error {
	if len(strings.TrimSpace(nama)) < 3 {
		return ValidationField("nama", "Nama lengkap minimal 3 karakter")
	}
	em := strings.TrimSpace(email)
	if em == "" {
		return ValidationField("email", "Email wajib diisi")
	}
	if _, err := mail.ParseAddress(em); err != nil || !strings.Contains(em, ".") {
		return ValidationField("email", "Format email tidak valid")
	}
	n := strings.TrimSpace(nip)
	if n != "" && n != "-" && len(n) < 5 {
		return ValidationField("nip", "NIP minimal 5 karakter jika diisi")
	}
	return nil
}

func (s *GuruService) List(ctx context.Context, q models.GuruListQuery) ([]models.GuruItem, models.GuruListMeta, error) {
	return s.repo.ListGuru(ctx, q)
}

func (s *GuruService) Get(ctx context.Context, id string) (*models.GuruItem, error) {
	item, err := s.repo.GetGuru(ctx, id)
	if err != nil {
		return nil, err
	}
	if item == nil {
		return nil, NotFound("Data guru tidak ditemukan")
	}
	return item, nil
}

func (s *GuruService) Create(ctx context.Context, actorID, ip string, in models.GuruCreateInput) (*models.GuruCreateResult, error) {
	if err := validateGuruFields(in.Nama, in.Email, in.Nip); err != nil {
		return nil, err
	}

	if dup, err := s.repo.ExistsEmail(ctx, in.Email, ""); err != nil {
		return nil, err
	} else if dup {
		return nil, ConflictCode("EMAIL_DUPLIKAT", "email", "Email sudah terdaftar, gunakan email lain", nil)
	}

	if dup, err := s.repo.ExistsNip(ctx, in.Nip, ""); err != nil {
		return nil, err
	} else if dup {
		return nil, ConflictCode("NIP_DUPLIKAT", "nip", "NIP sudah terdaftar pada guru lain", nil)
	}

	pw, err := generateInitialPassword(12)
	if err != nil {
		return nil, err
	}

	created, err := s.repo.CreateGuru(ctx, in, pw)
	if err != nil {
		return nil, err
	}

	_ = s.repo.WriteAudit(ctx, actorID, "create", created.IDGuru, nil, created, ip)
	return &models.GuruCreateResult{
		Guru:            *created,
		InitialPassword: pw,
	}, nil
}

func (s *GuruService) Update(ctx context.Context, actorID, ip, id string, in models.GuruUpdateInput) (*models.GuruItem, error) {
	cur, err := s.repo.GetGuru(ctx, id)
	if err != nil {
		return nil, err
	}
	if cur == nil {
		return nil, NotFound("Data guru tidak ditemukan")
	}

	if err := validateGuruFields(in.Nama, in.Email, in.Nip); err != nil {
		return nil, err
	}

	if dup, err := s.repo.ExistsEmail(ctx, in.Email, cur.IDUser); err != nil {
		return nil, err
	} else if dup {
		return nil, ConflictCode("EMAIL_DUPLIKAT", "email", "Email sudah terdaftar, gunakan email lain", nil)
	}

	if dup, err := s.repo.ExistsNip(ctx, in.Nip, cur.IDGuru); err != nil {
		return nil, err
	} else if dup {
		return nil, ConflictCode("NIP_DUPLIKAT", "nip", "NIP sudah terdaftar pada guru lain", nil)
	}

	if in.StatusAktif != nil && !*in.StatusAktif && cur.StatusAktif {
		penugasan, err := s.repo.ActiveAssignments(ctx, cur.IDUser)
		if err != nil {
			return nil, err
		}
		if len(penugasan) > 0 {
			return nil, ConflictCode("GURU_MASIH_BERTUGAS", "status_aktif", "Guru masih memiliki penugasan aktif dan tidak dapat dinonaktifkan", penugasan)
		}
	}

	updated, err := s.repo.UpdateGuru(ctx, cur.IDGuru, in)
	if err != nil {
		return nil, err
	}

	_ = s.repo.WriteAudit(ctx, actorID, "update", cur.IDGuru, cur, updated, ip)
	return updated, nil
}

func (s *GuruService) SetStatus(ctx context.Context, actorID, ip, id string, active bool) (*models.GuruItem, error) {
	cur, err := s.repo.GetGuru(ctx, id)
	if err != nil {
		return nil, err
	}
	if cur == nil {
		return nil, NotFound("Data guru tidak ditemukan")
	}

	if !active {
		penugasan, err := s.repo.ActiveAssignments(ctx, cur.IDUser)
		if err != nil {
			return nil, err
		}
		if len(penugasan) > 0 {
			return nil, ConflictCode("GURU_MASIH_BERTUGAS", "status_aktif", "Guru masih menjadi pengampu atau wali kelas aktif", penugasan)
		}
	}

	updated, err := s.repo.SetGuruStatus(ctx, cur.IDGuru, active)
	if err != nil {
		return nil, err
	}

	_ = s.repo.WriteAudit(ctx, actorID, "status", cur.IDGuru, cur, updated, ip)
	return updated, nil
}

func (s *GuruService) BulkSetStatus(ctx context.Context, actorID, ip string, in models.GuruBulkStatusInput) ([]models.GuruBulkItemResult, error) {
	if len(in.IDs) == 0 {
		return nil, Validation("Pilih minimal satu guru")
	}
	results := make([]models.GuruBulkItemResult, 0, len(in.IDs))
	for _, id := range in.IDs {
		cur, err := s.repo.GetGuru(ctx, id)
		if err != nil || cur == nil {
			results = append(results, models.GuruBulkItemResult{
				ID:    id,
				OK:    false,
				Kode:  "TIDAK_DITEMUKAN",
				Pesan: "Data guru tidak ditemukan",
			})
			continue
		}

		updated, err := s.SetStatus(ctx, actorID, ip, cur.IDGuru, in.StatusAktif)
		if err != nil {
			res := models.GuruBulkItemResult{
				ID:    cur.IDGuru,
				Nama:  cur.Nama,
				OK:    false,
				Pesan: err.Error(),
			}
			if de, ok := err.(*DomainError); ok {
				res.Kode = de.Code
				if list, ok := de.Details.([]string); ok {
					res.Penugasan = list
				}
			}
			results = append(results, res)
			continue
		}
		results = append(results, models.GuruBulkItemResult{
			ID:   updated.IDGuru,
			Nama: updated.Nama,
			OK:   true,
		})
	}
	return results, nil
}

func (s *GuruService) Delete(ctx context.Context, actorID, ip, id string) (*models.GuruDeleteResult, error) {
	cur, err := s.repo.GetGuru(ctx, id)
	if err != nil {
		return nil, err
	}
	if cur == nil {
		return nil, NotFound("Data guru tidak ditemukan")
	}

	penugasan, err := s.repo.ActiveAssignments(ctx, cur.IDUser)
	if err != nil {
		return nil, err
	}
	if len(penugasan) > 0 {
		return nil, ConflictCode("GURU_MASIH_BERTUGAS", "", "Guru masih menjadi pengampu atau wali kelas aktif", penugasan)
	}

	hasHistory, err := s.repo.HasAcademicHistory(ctx, cur.IDUser)
	if err != nil {
		return nil, err
	}

	res, err := s.repo.DeleteGuru(ctx, cur.IDGuru, hasHistory)
	if err != nil {
		return nil, err
	}

	_ = s.repo.WriteAudit(ctx, actorID, "delete", cur.IDGuru, cur, res, ip)
	return res, nil
}

func (s *GuruService) ResetPassword(ctx context.Context, actorID, ip, id string) (*models.GuruResetPasswordResult, error) {
	cur, err := s.repo.GetGuru(ctx, id)
	if err != nil {
		return nil, err
	}
	if cur == nil {
		return nil, NotFound("Data guru tidak ditemukan")
	}

	pw, err := generateInitialPassword(12)
	if err != nil {
		return nil, err
	}

	res, err := s.repo.ResetPassword(ctx, cur.IDGuru, pw)
	if err != nil {
		return nil, err
	}

	_ = s.repo.WriteAudit(ctx, actorID, "reset_password", cur.IDGuru, nil, map[string]string{"id_user": cur.IDUser}, ip)
	return res, nil
}

func (s *GuruService) Export(ctx context.Context, actorID, ip, q, status string, ids []string) ([]models.GuruItem, error) {
	items, err := s.repo.ExportGuru(ctx, q, status, ids)
	if err != nil {
		return nil, err
	}
	_ = s.repo.WriteAudit(ctx, actorID, "export", "", nil, map[string]interface{}{
		"q":      q,
		"status": status,
		"count":  len(items),
	}, ip)
	return items, nil
}
