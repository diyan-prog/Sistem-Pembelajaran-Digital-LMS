package repositories

import (
	"context"
	"time"

	"classin/api/models"
)

type AksiRepository interface {
	OwnsPengampu(ctx context.Context, pengampuID, userID string) (bool, error)
	OwnsResource(ctx context.Context, resource, id, userID string) (bool, error)
	KelasPengampu(ctx context.Context, pengampuID string) (string, error)
	SiswaKelas(ctx context.Context, userID string) (string, error)
	SiswaDiKelas(ctx context.Context, userID, kelasID string) (bool, error)
	TugasAkses(ctx context.Context, tugasID string) (map[string]interface{}, error)
	KuisAkses(ctx context.Context, kuisID string) (map[string]interface{}, error)
	SoalKunci(ctx context.Context, kuisID string) ([]models.SoalKunci, error)
	UpsertPengumpulan(ctx context.Context, userID, tugasID, file, catatan, status string) (map[string]interface{}, error)
	HapusPengumpulan(ctx context.Context, userID, tugasID string) error
	SimpanHasil(ctx context.Context, userID, kuisID string, nilai int, mulai, selesai time.Time) (map[string]interface{}, error)
	SimpanPresensi(ctx context.Context, p models.PresensiPayload) error
	TandaiNotif(ctx context.Context, notifID, userID string) error
	TandaiSemuaNotif(ctx context.Context, userID string) error
	TandaiAktivitas(ctx context.Context, userID, aksi, modul, entitas, entitasID string) error
	BuatTugas(ctx context.Context, p models.TugasPayload) (map[string]interface{}, error)
	UbahTugas(ctx context.Context, id string, p models.TugasPayload) (map[string]interface{}, error)
	HapusTugas(ctx context.Context, id string) error
	UbahMateri(ctx context.Context, id string, p models.MateriPayload) (map[string]interface{}, error)
	HapusMateri(ctx context.Context, id string) error
	BuatPertemuan(ctx context.Context, p models.PertemuanPayload) (map[string]interface{}, error)
	HapusPertemuan(ctx context.Context, id string) error
	BuatKuis(ctx context.Context, p models.KuisBulkPayload) (map[string]interface{}, error)
	BuatMateri(ctx context.Context, p models.MateriPayload) (map[string]interface{}, error)
	NilaiPengumpulan(ctx context.Context, id string, nilai int, feedback string) (map[string]interface{}, error)
	NotifyKelas(ctx context.Context, kelasID, judul, isi, jenis, link string) error
	PresensiPengampu(ctx context.Context, pengampuID string) ([]map[string]interface{}, error)
	PresensiSiswa(ctx context.Context, userID string) ([]map[string]interface{}, error)
}