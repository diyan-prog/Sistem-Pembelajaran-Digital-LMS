package main

import (
	"context"
	"fmt"
	"os"
	"sort"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/joho/godotenv"
)

func main() {
	_ = godotenv.Load(".env")
	dbURL := os.Getenv("DB_URL")
	if dbURL == "" {
		panic("DB_URL empty")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 60*time.Second)
	defer cancel()
	conn, err := pgx.Connect(ctx, dbURL)
	if err != nil {
		panic(err)
	}
	defer conn.Close(ctx)

	var ver string
	_ = conn.QueryRow(ctx, "select version()").Scan(&ver)
	fmt.Println("VERSION:", ver)

	mode := "inspect"
	if len(os.Args) > 1 {
		mode = os.Args[1]
	}
	switch mode {
	case "inspect":
		inspect(ctx, conn)
	case "seed":
		runSeed(ctx, conn)
	case "verify":
		runVerify(ctx, conn)
	case "aktivitas":
		runAktivitas(ctx, conn)
	default:
		fmt.Println("unknown mode", mode)
	}
}

func inspect(ctx context.Context, conn *pgx.Conn) {
	tables := []string{"profiles", "guru", "classes", "subjects", "jurusan", "tahun_ajaran", "pengampu", "pengaturan", "siswa", "bobot_penilaian", "siswa_kelas"}
	for _, t := range tables {
		rows, err := conn.Query(ctx, `select column_name, data_type, is_nullable, coalesce(column_default,'')
			from information_schema.columns where table_schema='public' and table_name=$1 order by ordinal_position`, t)
		if err != nil {
			fmt.Printf("\n%s: ERR %v\n", t, err)
			continue
		}
		var cols []string
		for rows.Next() {
			var name, dt, nullable, def string
			if err := rows.Scan(&name, &dt, &nullable, &def); err != nil {
				panic(err)
			}
			s := name + ":" + dt
			if nullable == "NO" {
				s += "!"
			}
			if def != "" {
				s += "=" + def
			}
			cols = append(cols, s)
		}
		rows.Close()
		if len(cols) == 0 {
			fmt.Printf("\n%s: (absent)\n", t)
			continue
		}
		fmt.Printf("\n%s (%d)\n  %s\n", t, len(cols), strings.Join(cols, ", "))
	}

	rows, err := conn.Query(ctx, `select c.relname, con.conname, con.contype::text, pg_get_constraintdef(con.oid)
		from pg_constraint con join pg_class c on c.oid=con.conrelid join pg_namespace n on n.oid=c.relnamespace
		where n.nspname='public' and c.relname = any($1) order by c.relname, con.contype`, tables)
	if err != nil {
		panic(err)
	}
	fmt.Println("\n=== CONSTRAINTS ===")
	for rows.Next() {
		var tbl, name, contype, def string
		if err := rows.Scan(&tbl, &name, &contype, &def); err != nil {
			panic(err)
		}
		fmt.Printf("%-14s %-40s %s\n", tbl, name, def)
	}
	rows.Close()

	fmt.Println("\n=== COUNTS ===")
	for _, t := range tables {
		var n int64
		err := conn.QueryRow(ctx, fmt.Sprintf("select count(*) from public.%s", t)).Scan(&n)
		if err != nil {
			fmt.Printf("%-16s ERR %v\n", t, err)
			continue
		}
		fmt.Printf("%-16s %d\n", t, n)
	}

	fmt.Println("\n=== TRIGGERS ===")
	rows, err = conn.Query(ctx, `select c.relname, t.tgname, pg_get_triggerdef(t.oid)
		from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace
		where n.nspname='public' and not t.tgisinternal and c.relname = any($1) order by c.relname, t.tgname`, tables)
	if err != nil {
		panic(err)
	}
	for rows.Next() {
		var tbl, name, def string
		if err := rows.Scan(&tbl, &name, &def); err != nil {
			panic(err)
		}
		fmt.Printf("%-14s %s\n    %s\n", tbl, name, def)
	}
	rows.Close()

	fmt.Println("\n=== FUNCTIONS ===")
	rows, err = conn.Query(ctx, `select p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' order by p.proname`)
	if err != nil {
		panic(err)
	}
	var fns []string
	for rows.Next() {
		var n string
		if err := rows.Scan(&n); err != nil {
			panic(err)
		}
		fns = append(fns, n)
	}
	rows.Close()
	sort.Strings(fns)
	fmt.Println(strings.Join(fns, ", "))

	fmt.Println("\n=== ENUMS ===")
	rows, err = conn.Query(ctx, `select t.typname, string_agg(e.enumlabel, ',' order by e.enumsortorder)
		from pg_type t join pg_enum e on e.enumtypid=t.oid join pg_namespace n on n.oid=t.typnamespace
		where n.nspname='public' group by t.typname`)
	if err != nil {
		panic(err)
	}
	for rows.Next() {
		var name, vals string
		if err := rows.Scan(&name, &vals); err != nil {
			panic(err)
		}
		fmt.Printf("%-20s %s\n", name, vals)
	}
	rows.Close()
}
