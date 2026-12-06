package main

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/jackc/pgx/v5"
)

// seedJurusan memetakan kode lama ke kode SK lalu meng-upsert seluruh jurusan.
func seedJurusan(ctx context.Context, conn *pgx.Conn, sk *SK) (map[string]string, error) {
	// Kode lama pada DB live yang tidak sesuai SK.
	renames := map[string]string{
		"APHPI": "APHP",
		"APPL":  "APAPL",
		"TB":    "KUL",
	}
	for oldKode, newKode := range renames {
		var newExists bool
		_ = conn.QueryRow(ctx, `select exists(select 1 from public.jurusan where kode=$1)`, newKode).Scan(&newExists)
		if newExists {
			continue
		}
		ct, err := conn.Exec(ctx, `update public.jurusan set kode=$1 where kode=$2`, newKode, oldKode)
		if err != nil {
			return nil, fmt.Errorf("rename jurusan %s->%s: %w", oldKode, newKode, err)
		}
		if ct.RowsAffected() > 0 {
			fmt.Printf("  rename jurusan %s -> %s\n", oldKode, newKode)
		}
	}

	for _, j := range sk.Jurusan {
		_, err := conn.Exec(ctx, `
			insert into public.jurusan (kode, nama) values ($1, $2)
			on conflict (kode) do update set nama = excluded.nama`,
			j.Kode, j.NamaJurusan)
		if err != nil {
			return nil, fmt.Errorf("upsert jurusan %s: %w", j.Kode, err)
		}
	}

	ids := map[string]string{}
	rows, err := conn.Query(ctx, `select kode, id::text from public.jurusan`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	for rows.Next() {
		var k, id string
		if err := rows.Scan(&k, &id); err != nil {
			return nil, err
		}
		ids[k] = id
	}
	fmt.Printf("  total jurusan: %d\n", len(ids))
	return ids, rows.Err()
}

func seedTahunAjaran(ctx context.Context, conn *pgx.Conn, sk *SK) (string, string, error) {
	var id, nama string
	for _, ta := range sk.TahunAjaran {
		err := conn.QueryRow(ctx, `
			insert into public.tahun_ajaran (nama, semester, is_active)
			values ($1, $2, $3)
			on conflict (nama, semester) do update set is_active = excluded.is_active
			returning id::text, nama`,
			ta.Tahun, ta.Semester, ta.StatusAktif).Scan(&id, &nama)
		if err != nil {
			return "", "", fmt.Errorf("upsert tahun ajaran: %w", err)
		}
		fmt.Printf("  %s %s aktif=%v id=%s\n", ta.Tahun, ta.Semester, ta.StatusAktif, id)
	}
	return id, nama, nil
}

func seedMapel(ctx context.Context, conn *pgx.Conn, sk *SK) (map[string]string, error) {
	for _, m := range sk.MataPelajaran {
		category := "Umum"
		if m.Kategori == "kejuruan" {
			category = "Kejuruan"
		}
		_, err := conn.Exec(ctx, `
			insert into public.subjects (code, name, category, grade, kelompok)
			values ($1, $2, $3, 10, $4)
			on conflict (code) do update set name = excluded.name, category = excluded.category, kelompok = excluded.kelompok`,
			m.Kode, m.NamaMapel, category, m.Kategori)
		if err != nil {
			return nil, fmt.Errorf("upsert mapel %s: %w", m.Kode, err)
		}
	}

	ids := map[string]string{}
	rows, err := conn.Query(ctx, `select code, id::text from public.subjects`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	for rows.Next() {
		var k, id string
		if err := rows.Scan(&k, &id); err != nil {
			return nil, err
		}
		ids[k] = id
	}
	fmt.Printf("  total mapel: %d\n", len(ids))
	return ids, rows.Err()
}

func seedPengaturan(ctx context.Context, conn *pgx.Conn, sk *SK) error {
	for _, p := range sk.Pengaturan {
		// nilai berupa angka disimpan sebagai JSON number bila memungkinkan.
		var v interface{}
		if err := json.Unmarshal([]byte(p.Nilai), &v); err != nil {
			v = p.Nilai
		}
		raw, _ := json.Marshal(v)
		ct, err := conn.Exec(ctx, `
			insert into public.pengaturan (key, value, placeholder)
			values ($1, $2::jsonb, $3)
			on conflict (key) do nothing`,
			p.Kunci, string(raw), p.Placeholder)
		if err != nil {
			return fmt.Errorf("insert pengaturan %s: %w", p.Kunci, err)
		}
		status := "sudah ada, dilewati"
		if ct.RowsAffected() > 0 {
			status = "ditambahkan"
		}
		fmt.Printf("  %-24s %s (%s, placeholder=%v)\n", p.Kunci, p.Nilai, status, p.Placeholder)
	}
	fmt.Println("  catatan: bobot_nilai lama tidak ditimpa karena bobot SK masih provisional.")
	return nil
}

func seedBobot(ctx context.Context, conn *pgx.Conn, sk *SK) error {
	for _, b := range sk.Bobot {
		_, err := conn.Exec(ctx, `
			insert into public.bobot_penilaian (tahun_ajaran, semester, jenis, bobot, placeholder)
			values ($1, $2, $3, $4, $5)
			on conflict (tahun_ajaran, semester, jenis) do update
			set bobot = excluded.bobot, placeholder = excluded.placeholder`,
			b.Tahun, b.Semester, b.Jenis, b.Bobot, b.Placeholder)
		if err != nil {
			return fmt.Errorf("upsert bobot %s/%s/%s: %w", b.Tahun, b.Semester, b.Jenis, err)
		}
		fmt.Printf("  %s %s: %s=%d (placeholder=%v)\n", b.Tahun, b.Semester, b.Jenis, b.Bobot, b.Placeholder)
	}
	return nil
}
