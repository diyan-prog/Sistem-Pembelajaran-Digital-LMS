package main

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"

	"github.com/jackc/pgx/v5"
)

func seedKelas(ctx context.Context, conn *pgx.Conn, sk *SK, jurusanID map[string]string, taID string, profileID map[string]string) (map[string]string, error) {
	wali := map[string]string{}
	for _, w := range sk.WaliKelas {
		wali[w.NamaRombel] = w.GuruKey
	}

	classID := make(map[string]string, len(sk.Kelas))
	created, updated := 0, 0
	for _, k := range sk.Kelas {
		jid := jurusanID[k.JurusanKode]
		if jid == "" {
			return nil, fmt.Errorf("jurusan %s tidak ditemukan untuk kelas %s", k.JurusanKode, k.NamaRombel)
		}
		waliID := profileID[wali[k.NamaRombel]]
		major := k.JurusanKode

		var cid string
		err := conn.QueryRow(ctx,
			`select id::text from classes where name=$1 and tahun_ajaran_id=$2::uuid limit 1`,
			k.NamaRombel, taID).Scan(&cid)
		switch {
		case err == pgx.ErrNoRows:
			err = conn.QueryRow(ctx, `
				insert into classes
					(name, grade, major, academic_year, tingkat, jurusan_id, tahun_ajaran_id, wali_kelas_id)
				values ($1, $2, $3, $4, $5, $6::uuid, $7::uuid, $8::uuid)
				returning id::text`,
				k.NamaRombel, k.Tingkat, major, k.Tahun, k.Tingkat, jid, taID, uuidArg(waliID)).Scan(&cid)
			if err != nil {
				return nil, fmt.Errorf("insert kelas %s: %w", k.NamaRombel, err)
			}
			created++
		case err != nil:
			return nil, fmt.Errorf("cari kelas %s: %w", k.NamaRombel, err)
		default:
			_, err = conn.Exec(ctx, `
				update classes set grade=$1, major=$2, academic_year=$3, tingkat=$4,
					jurusan_id=$5::uuid, tahun_ajaran_id=$6::uuid, wali_kelas_id=$7::uuid
				where id=$8::uuid`,
				k.Tingkat, major, k.Tahun, k.Tingkat, jid, taID, uuidArg(waliID), cid)
			if err != nil {
				return nil, fmt.Errorf("update kelas %s: %w", k.NamaRombel, err)
			}
			updated++
		}
		classID[k.NamaRombel] = cid
	}
	fmt.Printf("  kelas dibuat: %d, diperbarui: %d, total: %d\n", created, updated, len(classID))
	return classID, nil
}

func seedPengampu(ctx context.Context, conn *pgx.Conn, sk *SK, profileID, mapelID, classID map[string]string, taNama string) {
	bk := map[string]bool{}
	for _, k := range sk.GuruBK {
		bk[k] = true
	}

	created, exists, skipped := 0, 0, 0
	for _, p := range sk.Pengampu {
		if bk[p.GuruKey] {
			skipped++
			continue
		}
		pid := profileID[p.GuruKey]
		sid := mapelID[p.MapelKode]
		cid := classID[p.NamaRombel]
		if pid == "" || sid == "" || cid == "" {
			skipped++
			continue
		}
		ct, err := conn.Exec(ctx, `
			insert into pengampu (id_guru, id_mapel, id_kelas, tahun_ajaran, aktif)
			values ($1::uuid, $2::uuid, $3::uuid, $4, true)
			on conflict (id_guru, id_mapel, id_kelas, tahun_ajaran) do nothing`,
			pid, sid, cid, taNama)
		if err != nil {
			fmt.Printf("  GAGAL pengampu %s/%s/%s: %v\n", p.GuruKey, p.MapelKode, p.NamaRombel, err)
			skipped++
			continue
		}
		if ct.RowsAffected() > 0 {
			created++
		} else {
			exists++
		}
	}
	fmt.Printf("  pengampu dibuat: %d, sudah ada: %d, dilewati: %d\n", created, exists, skipped)

	// Konflik tidak diisikan otomatis; disimpan sebagai laporan untuk TU.
	out := map[string]interface{}{
		"catatan": "Pengampu konflik belum ditetapkan. Pilih kandidat secara manual.",
		"tahun":   taNama,
		"jumlah":  len(sk.Konflik),
		"konflik": sk.Konflik,
	}
	raw, _ := json.MarshalIndent(out, "", "  ")
	path := filepath.Join(os.TempDir(), "classin-pengampu-konflik.json")
	if err := os.WriteFile(path, raw, 0o644); err == nil {
		fmt.Printf("  konflik belum ditetapkan: %d (laporan: %s)\n", len(sk.Konflik), path)
	} else {
		fmt.Printf("  konflik belum ditetapkan: %d\n", len(sk.Konflik))
	}
}

func uuidArg(s string) interface{} {
	if s == "" {
		return nil
	}
	return s
}
