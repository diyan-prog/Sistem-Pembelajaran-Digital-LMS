package main

import (
	"context"
	"fmt"
	"os"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"
)

func main() {
	_ = godotenv.Load(".env", "backend/.env")
	ctx := context.Background()
	pool, err := pgxpool.New(ctx, os.Getenv("DB_URL"))
	if err != nil {
		panic(err)
	}
	defer pool.Close()

	rows, err := pool.Query(ctx, `SELECT t.typname, e.enumlabel FROM pg_type t JOIN pg_enum e ON e.enumtypid=t.oid WHERE t.typname IN ('status_kuis','status_pengumpulan','status_presensi') ORDER BY t.typname, e.enumsortorder`)
	if err != nil {
		panic(err)
	}
	for rows.Next() {
		var t, v string
		_ = rows.Scan(&t, &v)
		fmt.Printf("%s = %s\n", t, v)
	}
	rows.Close()

	for _, q := range []string{
		"SELECT id_pertemuan, id_pengampu, no_pertemuan, judul, tanggal FROM pertemuan LIMIT 1",
		"SELECT id_tugas, deadline FROM tugas LIMIT 1",
	} {
		fmt.Println("---", q)
		rs, err := pool.Query(ctx, q)
		if err != nil {
			fmt.Println("ERR", err)
			continue
		}
		f := rs.FieldDescriptions()
		for rs.Next() {
			v, _ := rs.Values()
			for i := range f {
				fmt.Printf("  %s=%v", f[i].Name, v[i])
			}
			fmt.Println()
		}
		rs.Close()
	}
}
