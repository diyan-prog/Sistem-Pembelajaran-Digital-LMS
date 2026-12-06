package services

import (
	"context"
	"errors"
	"strings"
	"testing"

	"classin/api/models"
)

type fakeGuruRepo struct {
	items       map[string]models.GuruItem
	assignments map[string][]string
	history     map[string]bool
	audits      []string
}

func newFakeGuruRepo() *fakeGuruRepo {
	return &fakeGuruRepo{
		items:       make(map[string]models.GuruItem),
		assignments: make(map[string][]string),
		history:     make(map[string]bool),
	}
}

func (f *fakeGuruRepo) ListGuru(ctx context.Context, q models.GuruListQuery) ([]models.GuruItem, models.GuruListMeta, error) {
	var all []models.GuruItem
	for _, it := range f.items {
		if q.Q != "" && !strings.Contains(strings.ToLower(it.Nama+it.Email+it.Nip), strings.ToLower(q.Q)) {
			continue
		}
		if q.Status == "aktif" && !it.StatusAktif {
			continue
		}
		if q.Status == "nonaktif" && it.StatusAktif {
			continue
		}
		all = append(all, it)
	}
	limit := q.Limit
	if limit <= 0 {
		limit = 10
	}
	page := q.Page
	if page <= 0 {
		page = 1
	}
	return all, models.GuruListMeta{Total: len(all), Page: page, Limit: limit, TotalPages: 1}, nil
}

func (f *fakeGuruRepo) GetGuru(ctx context.Context, id string) (*models.GuruItem, error) {
	if it, ok := f.items[id]; ok {
		return &it, nil
	}
	return nil, nil
}

func (f *fakeGuruRepo) ActiveAssignments(ctx context.Context, profileID string) ([]string, error) {
	return f.assignments[profileID], nil
}

func (f *fakeGuruRepo) HasAcademicHistory(ctx context.Context, profileID string) (bool, error) {
	return f.history[profileID], nil
}

func (f *fakeGuruRepo) ExistsEmail(ctx context.Context, email, excludeProfileID string) (bool, error) {
	for _, it := range f.items {
		if strings.EqualFold(it.Email, strings.TrimSpace(email)) && it.IDUser != excludeProfileID {
			return true, nil
		}
	}
	return false, nil
}

func (f *fakeGuruRepo) ExistsNip(ctx context.Context, nip, excludeGuruID string) (bool, error) {
	n := strings.TrimSpace(nip)
	if n == "" || n == "-" {
		return false, nil
	}
	for _, it := range f.items {
		if it.Nip == n && it.IDGuru != excludeGuruID {
			return true, nil
		}
	}
	return false, nil
}

func (f *fakeGuruRepo) CreateGuru(ctx context.Context, in models.GuruCreateInput, pw string) (*models.GuruItem, error) {
	id := "g-" + in.Email
	uid := "u-" + in.Email
	active := true
	if in.StatusAktif != nil {
		active = *in.StatusAktif
	}
	it := models.GuruItem{
		IDGuru:      id,
		IDUser:      uid,
		Nama:        in.Nama,
		Email:       strings.ToLower(in.Email),
		Nip:         in.Nip,
		Bidang:      in.Bidang,
		Kontak:      in.Kontak,
		StatusAktif: active,
	}
	f.items[id] = it
	return &it, nil
}

func (f *fakeGuruRepo) UpdateGuru(ctx context.Context, id string, in models.GuruUpdateInput) (*models.GuruItem, error) {
	it := f.items[id]
	it.Nama = in.Nama
	it.Email = strings.ToLower(in.Email)
	it.Nip = in.Nip
	it.Bidang = in.Bidang
	it.Kontak = in.Kontak
	if in.StatusAktif != nil {
		it.StatusAktif = *in.StatusAktif
	}
	f.items[id] = it
	return &it, nil
}

func (f *fakeGuruRepo) SetGuruStatus(ctx context.Context, id string, active bool) (*models.GuruItem, error) {
	it := f.items[id]
	it.StatusAktif = active
	f.items[id] = it
	return &it, nil
}

func (f *fakeGuruRepo) DeleteGuru(ctx context.Context, id string, softOnly bool) (*models.GuruDeleteResult, error) {
	if softOnly {
		_, _ = f.SetGuruStatus(ctx, id, false)
		return &models.GuruDeleteResult{Deleted: false, SoftDeleted: true, Message: "Dinonaktifkan"}, nil
	}
	delete(f.items, id)
	return &models.GuruDeleteResult{Deleted: true, SoftDeleted: false, Message: "Dihapus"}, nil
}

func (f *fakeGuruRepo) ResetPassword(ctx context.Context, id, pw string) (*models.GuruResetPasswordResult, error) {
	it := f.items[id]
	return &models.GuruResetPasswordResult{IDUser: it.IDUser, InitialPassword: pw}, nil
}

func (f *fakeGuruRepo) ExportGuru(ctx context.Context, q, status string, ids []string) ([]models.GuruItem, error) {
	items, _, err := f.ListGuru(ctx, models.GuruListQuery{Q: q, Status: status, Limit: 100})
	return items, err
}

func (f *fakeGuruRepo) WriteAudit(ctx context.Context, actorID, aksi, entitasID string, dataLama, dataBaru interface{}, ip string) error {
	f.audits = append(f.audits, aksi+":"+entitasID)
	return nil
}

func TestGuruService_Consistency(t *testing.T) {
	ctx := context.Background()
	repo := newFakeGuruRepo()
	svc := NewGuruService(repo)

	// 1. Tambah guru valid -> initial_password dibuat, audit tercatat
	res, err := svc.Create(ctx, "tu-1", "127.0.0.1", models.GuruCreateInput{
		Nama:  "Budi Santoso",
		Email: "budi@smkn2.sch.id",
		Nip:   "198711232012011004",
	})
	if err != nil {
		t.Fatalf("create valid gagal: %v", err)
	}
	if res.InitialPassword == "" {
		t.Fatal("initial_password harus diisi")
	}

	// 2. Duplikat email / NIP -> 409 EMAIL_DUPLIKAT / NIP_DUPLIKAT
	_, err = svc.Create(ctx, "tu-1", "127.0.0.1", models.GuruCreateInput{
		Nama:  "Duplikat Email",
		Email: "budi@smkn2.sch.id",
		Nip:   "198711232012019999",
	})
	var de *DomainError
	if !errors.As(err, &de) || de.Code != "EMAIL_DUPLIKAT" || de.Field != "email" {
		t.Fatalf("expected EMAIL_DUPLIKAT, got: %v", err)
	}

	_, err = svc.Create(ctx, "tu-1", "127.0.0.1", models.GuruCreateInput{
		Nama:  "Duplikat NIP",
		Email: "agus@smkn2.sch.id",
		Nip:   "198711232012011004",
	})
	if !errors.As(err, &de) || de.Code != "NIP_DUPLIKAT" || de.Field != "nip" {
		t.Fatalf("expected NIP_DUPLIKAT, got: %v", err)
	}

	// 3. Nonaktifkan guru yang masih pengampu aktif -> 409 GURU_MASIH_BERTUGAS
	repo.assignments[res.Guru.IDUser] = []string{"Pemrograman Web - XI RPL 1"}
	_, err = svc.SetStatus(ctx, "tu-1", "127.0.0.1", res.Guru.IDGuru, false)
	if !errors.As(err, &de) || de.Code != "GURU_MASIH_BERTUGAS" {
		t.Fatalf("expected GURU_MASIH_BERTUGAS, got: %v", err)
	}

	// 4. Setelah penugasan dilepas, nonaktifkan berhasil
	repo.assignments[res.Guru.IDUser] = nil
	updated, err := svc.SetStatus(ctx, "tu-1", "127.0.0.1", res.Guru.IDGuru, false)
	if err != nil || updated.StatusAktif {
		t.Fatalf("nonaktifkan harus berhasil: %v", err)
	}

	// 5. Hapus guru berriwayat -> soft delete, bukan terhapus permanen
	repo.history[res.Guru.IDUser] = true
	delRes, err := svc.Delete(ctx, "tu-1", "127.0.0.1", res.Guru.IDGuru)
	if err != nil || !delRes.SoftDeleted || delRes.Deleted {
		t.Fatalf("expected soft delete, got: %+v, err=%v", delRes, err)
	}

	// 6. Audit tercatat
	if len(repo.audits) < 3 {
		t.Fatalf("expected >= 3 audit logs, got %d", len(repo.audits))
	}
}
