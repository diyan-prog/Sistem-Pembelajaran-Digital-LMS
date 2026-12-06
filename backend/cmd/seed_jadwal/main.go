package main

import (
	"context"
	"fmt"
	"os"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/joho/godotenv"
)

var days = []string{"Senin", "Selasa", "Rabu", "Kamis", "Jumat"}
var slots = [][2]string{
	{"07:00:00", "08:40:00"},
	{"08:40:00", "10:20:00"},
	{"10:40:00", "12:20:00"},
	{"12:40:00", "14:20:00"},
	{"14:20:00", "16:00:00"},
}

type assignment struct {
	classID    string
	pengampuID string
	guruID     string
}

func main() {
	_ = godotenv.Load(".env")
	dbURL := os.Getenv("DB_URL")
	if dbURL == "" {
		panic("DB_URL empty")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 120*time.Second)
	defer cancel()
	conn, err := pgx.Connect(ctx, dbURL)
	if err != nil {
		panic(err)
	}
	defer conn.Close(ctx)

	rows, err := conn.Query(ctx,
		"SELECT id_kelas, id_pengampu, id_guru FROM pengampu ORDER BY id_kelas, id_pengampu")
	if err != nil {
		panic(err)
	}
	var list []assignment
	for rows.Next() {
		var a assignment
		if err := rows.Scan(&a.classID, &a.pengampuID, &a.guruID); err != nil {
			rows.Close()
			panic(err)
		}
		list = append(list, a)
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		panic(err)
	}

	// Bersihkan jadwal lama lalu isi ulang.
	if _, err := conn.Exec(ctx, "DELETE FROM jadwal_pelajaran"); err != nil {
		panic(err)
	}

	cellCount := len(days) * len(slots)
	usedTeacher := map[string]map[int]bool{}
	usedClass := map[string]map[int]bool{}
	inserted, skipped := 0, 0

	for i, a := range list {
		start := i % cellCount
		cell := -1
		for step := 0; step < cellCount; step++ {
			c := (start + step) % cellCount
			if usedTeacher[a.guruID] != nil && usedTeacher[a.guruID][c] {
				continue
			}
			if usedClass[a.classID] != nil && usedClass[a.classID][c] {
				continue
			}
			cell = c
			break
		}
		if cell < 0 {
			skipped++
			continue
		}
		if usedTeacher[a.guruID] == nil {
			usedTeacher[a.guruID] = map[int]bool{}
		}
		if usedClass[a.classID] == nil {
			usedClass[a.classID] = map[int]bool{}
		}
		usedTeacher[a.guruID][cell] = true
		usedClass[a.classID][cell] = true

		day := days[cell/len(slots)]
		slot := slots[cell%len(slots)]
		_, err := conn.Exec(ctx,
			"INSERT INTO jadwal_pelajaran (hari, jam_mulai, jam_selesai, penugasan_id, ruangan) VALUES ($1,$2,$3,$4,$5)",
			day, slot[0], slot[1], a.pengampuID, "")
		if err != nil {
			panic(err)
		}
		inserted++
	}
	fmt.Printf("Inserted=%d Skipped=%d\n", inserted, skipped)
}
