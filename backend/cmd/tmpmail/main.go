package main

import (
	"context"
	"fmt"
	"os"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/joho/godotenv"
)

func main() {
	_ = godotenv.Load(".env")
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	conn, err := pgx.Connect(ctx, os.Getenv("DB_URL"))
	if err != nil {
		panic(err)
	}
	defer conn.Close(ctx)

	email := "yandyn095@gmail.com"
	if len(os.Args) > 1 {
		email = os.Args[1]
	}

	fmt.Println("== profiles ==")
	rows, err := conn.Query(ctx, `select id::text, email, username, nama_lengkap, role, status::text, status_aktif from profiles where lower(email)=lower($1)`, email)
	if err != nil {
		panic(err)
	}
	for rows.Next() {
		var id, em, un, nm, role, st string
		var aktif bool
		rows.Scan(&id, &em, &un, &nm, &role, &st, &aktif)
		fmt.Printf("id=%s email=%s username=%s nama=%s role=%s status=%s aktif=%v\n", id, em, un, nm, role, st, aktif)
	}
	rows.Close()

	fmt.Println("== auth.users ==")
	rows, err = conn.Query(ctx, `select id::text, email, email_confirmed_at, raw_user_meta_data::text from auth.users where lower(email)=lower($1)`, email)
	if err != nil {
		panic(err)
	}
	for rows.Next() {
		var id, em string
		var conf *time.Time
		var meta string
		rows.Scan(&id, &em, &conf, &meta)
		fmt.Printf("id=%s email=%s confirmed=%v meta=%s\n", id, em, conf, meta)
	}
	rows.Close()

	fmt.Println("== siswa rows ==")
	rows, err = conn.Query(ctx, `select s.id::text, s.profile_id::text, s.nis, s.status from siswa s join profiles p on p.id=s.profile_id where lower(p.email)=lower($1)`, email)
	if err != nil {
		fmt.Println("query siswa err:", err)
	} else {
		n := 0
		for rows.Next() {
			var id, pid, nis, st string
			rows.Scan(&id, &pid, &nis, &st)
			fmt.Printf("siswa id=%s profile=%s nis=%s status=%s\n", id, pid, nis, st)
			n++
		}
		rows.Close()
		fmt.Println("count:", n)
	}

	fmt.Println("== NIS check ==")
	rows, err = conn.Query(ctx, `select s.id::text, s.nis, p.email from siswa s join profiles p on p.id=s.profile_id where s.nis='2405019'`)
	if err != nil {
		fmt.Println("err:", err)
	} else {
		for rows.Next() {
			var id, nis, em string
			rows.Scan(&id, &nis, &em)
			fmt.Printf("siswa id=%s nis=%s email=%s\n", id, nis, em)
		}
		rows.Close()
	}
}
