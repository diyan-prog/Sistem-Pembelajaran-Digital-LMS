package main

// seed.go mengisi data referensi TU dari SK (sk.json) ke database live.
// Dijalankan lewat: go run ./cmd/tuseed seed
// Sifat aditif + idempoten; tidak menghapus data.

import (
	"context"
	"encoding/json"
	"fmt"
	"os"

	"github.com/jackc/pgx/v5"
)

type tahunAjaranSeed struct {
	Tahun       string `json:"tahun"`
	Semester    string `json:"semester"`
	StatusAktif bool   `json:"status_aktif"`
}

type jurusanSeed struct {
	Kode        string `json:"kode"`
	NamaJurusan string `json:"nama_jurusan"`
}

type kelasSeed struct {
	NamaRombel  string `json:"nama_rombel"`
	Tingkat     int    `json:"tingkat"`
	JurusanKode string `json:"jurusan_kode"`
	Tahun       string `json:"tahun"`
	Semester    string `json:"semester"`
}

type mapelSeed struct {
	Kode      string `json:"kode"`
	NamaMapel string `json:"nama_mapel"`
	Kategori  string `json:"kategori"`
	Dinilai   bool   `json:"dinilai"`
}

type pengaturanSeed struct {
	Kunci       string `json:"kunci"`
	Nilai       string `json:"nilai"`
	Placeholder bool   `json:"placeholder"`
	Sumber      string `json:"sumber"`
}

type bobotSeed struct {
	Tahun       string `json:"tahun"`
	Semester    string `json:"semester"`
	Jenis       string `json:"jenis"`
	Bobot       int    `json:"bobot"`
	Placeholder bool   `json:"placeholder"`
}

type kepsekSeed struct {
	Nama         string `json:"nama"`
	Email        string `json:"email"`
	Role         string `json:"role"`
	NipReferensi string `json:"nip_referensi"`
	Catatan      string `json:"catatan"`
}

type guruSeed struct {
	Key           string `json:"key"`
	NoUrutSK      int    `json:"no_urut_sk"`
	Nama          string `json:"nama"`
	Nip           string `json:"nip"`
	Bidang        string `json:"bidang"`
	TugasTambahan string `json:"tugas_tambahan"`
	Email         string `json:"email"`
	StatusAktif   bool   `json:"status_aktif"`
}

type waliSeed struct {
	GuruKey    string `json:"guru_key"`
	NamaRombel string `json:"nama_rombel"`
}

type pengampuSeed struct {
	GuruKey      string `json:"guru_key"`
	MapelKode    string `json:"mapel_kode"`
	NamaRombel   string `json:"nama_rombel"`
	JamPerMinggu int    `json:"jam_per_minggu"`
}

type kandidatSeed struct {
	GuruKey      string `json:"guru_key"`
	JamPerMinggu int    `json:"jam_per_minggu"`
}

type konflikSeed struct {
	MapelKode  string         `json:"mapel_kode"`
	NamaRombel string         `json:"nama_rombel"`
	Kandidat   []kandidatSeed `json:"kandidat"`
}

type SK struct {
	Meta          map[string]interface{} `json:"_meta"`
	TahunAjaran   []tahunAjaranSeed      `json:"tahun_ajaran"`
	Jurusan       []jurusanSeed          `json:"jurusan"`
	Kelas         []kelasSeed            `json:"kelas"`
	MataPelajaran []mapelSeed            `json:"mata_pelajaran"`
	Pengaturan    []pengaturanSeed       `json:"pengaturan"`
	Bobot         []bobotSeed            `json:"bobot_penilaian"`
	Kepsek        kepsekSeed             `json:"akun_kepala_sekolah"`
	Guru          []guruSeed             `json:"guru"`
	WaliKelas     []waliSeed             `json:"wali_kelas"`
	Pengampu      []pengampuSeed         `json:"pengampu"`
	Konflik       []konflikSeed          `json:"pengampu_konflik"`
	GuruBK        []string               `json:"guru_bk_tidak_diimpor_sebagai_pengampu"`
}

func loadSK() (*SK, error) {
	path := os.Getenv("SK_PATH")
	if path == "" {
		path = "cmd/tuseed/sk.json"
	}
	raw, err := os.ReadFile(path)
	if err != nil {
		return nil, fmt.Errorf("baca %s: %w", path, err)
	}
	var sk SK
	if err := json.Unmarshal(raw, &sk); err != nil {
		return nil, fmt.Errorf("parse %s: %w", path, err)
	}
	return &sk, nil
}

// runSeed menjalankan seluruh tahap seed secara berurutan.
func runSeed(ctx context.Context, conn *pgx.Conn) {
	sk, err := loadSK()
	if err != nil {
		panic(err)
	}

	step("0. DDL penyelarasan skema")
	if err := applyDDL(ctx, conn); err != nil {
		panic(err)
	}

	step("1. Jurusan")
	jurusanID, err := seedJurusan(ctx, conn, sk)
	if err != nil {
		panic(err)
	}

	step("2. Tahun ajaran")
	taID, taNama, err := seedTahunAjaran(ctx, conn, sk)
	if err != nil {
		panic(err)
	}

	step("3. Mata pelajaran")
	mapelID, err := seedMapel(ctx, conn, sk)
	if err != nil {
		panic(err)
	}

	step("4. Pengaturan")
	if err := seedPengaturan(ctx, conn, sk); err != nil {
		panic(err)
	}

	step("5. Bobot penilaian (provisional)")
	if err := seedBobot(ctx, conn, sk); err != nil {
		panic(err)
	}

	step("6. Akun + profil + guru")
	profileID, err := seedAccounts(ctx, conn, sk)
	if err != nil {
		panic(err)
	}

	step("7. Kelas + wali kelas")
	classID, err := seedKelas(ctx, conn, sk, jurusanID, taID, profileID)
	if err != nil {
		panic(err)
	}

	step("8. Pengampu")
	seedPengampu(ctx, conn, sk, profileID, mapelID, classID, taNama)

	step("Selesai")
	fmt.Println("Seed selesai. Periksa ringkasan di atas.")
}

func step(name string) {
	fmt.Printf("\n=== %s ===\n", name)
}

func applyDDL(ctx context.Context, conn *pgx.Conn) error {
	stmts := []string{
		`alter table public.pengaturan add column if not exists placeholder boolean not null default false`,
		`alter table public.classes drop constraint if exists classes_wali_kelas_id_fkey`,
		`alter table public.classes add constraint classes_wali_kelas_id_fkey
			foreign key (wali_kelas_id) references public.profiles(id) on delete set null`,
		`alter table public.pengampu drop constraint if exists pengampu_id_kelas_fkey`,
		`alter table public.pengampu drop constraint if exists pengampu_id_mapel_fkey`,
		`alter table public.pengampu add constraint pengampu_id_kelas_fkey
			foreign key (id_kelas) references public.classes(id) on delete cascade`,
		`alter table public.pengampu add constraint pengampu_id_mapel_fkey
			foreign key (id_mapel) references public.subjects(id) on delete cascade`,
		`create table if not exists public.bobot_penilaian (
			id uuid primary key default gen_random_uuid(),
			tahun_ajaran text not null,
			semester text not null,
			jenis text not null check (jenis in ('tugas','kuis','ulangan','uts','uas')),
			bobot integer not null check (bobot between 0 and 100),
			placeholder boolean not null default false,
			created_at timestamptz not null default now(),
			unique (tahun_ajaran, semester, jenis)
		)`,
		`notify pgrst, 'reload schema'`,
	}
	for _, s := range stmts {
		if _, err := conn.Exec(ctx, s); err != nil {
			return fmt.Errorf("DDL gagal: %v\nSQL: %s", err, s)
		}
	}
	fmt.Println("DDL selesai (FK classes/pengampu, tabel bobot_penilaian, kolom placeholder).")
	return nil
}
