package main

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5"
)

// runVerify mencetak pemeriksaan integritas hasil seed.
func runVerify(ctx context.Context, conn *pgx.Conn) {
	q := func(label, sql string, args ...interface{}) {
		rows, err := conn.Query(ctx, sql, args...)
		if err != nil {
			fmt.Printf("%-34s ERR %v\n", label, err)
			return
		}
		defer rows.Close()
		for rows.Next() {
			vals, _ := rows.Values()
			fmt.Printf("%-34s %v\n", label, vals)
		}
		if err := rows.Err(); err != nil {
			fmt.Printf("%-34s ERR %v\n", label, err)
		}
	}

	q("akun classin.local (auth)", `select count(*) from auth.users where email like '%@classin.local'`)
	q("profil classin.local", `select role, count(*) from profiles where email like '%@classin.local' group by role order by role`)
	q("guru aktif / nonaktif", `select status_aktif, count(*) from guru group by status_aktif order by 1`)
	q("guru tanpa NIP", `select count(*) from guru where nip is null`)
	q("guru tanpa bidang", `select count(*) from guru where coalesce(bidang,'')=''`)
	q("kelas tanpa wali", `select count(*) from classes where wali_kelas_id is null`)
	q("kelas tanpa pengampu", `select count(*) from classes c where not exists (select 1 from pengampu p where p.id_kelas=c.id)`)
	q("wali unik", `select count(distinct wali_kelas_id) from classes`)
	q("pengampu per kelas (min/max)", `select min(n), max(n) from (select id_kelas, count(*) n from pengampu group by id_kelas) x`)
	q("pengampu guru unik", `select count(distinct id_guru) from pengampu`)
	q("mapel per kategori", `select category, count(*) from subjects group by category order by category`)
	q("pengampu orphan", `select count(*) from pengampu p where not exists (select 1 from profiles pr where pr.id=p.id_guru) or not exists (select 1 from subjects s where s.id=p.id_mapel) or not exists (select 1 from classes c where c.id=p.id_kelas)`)
	q("BK masuk pengampu", `select count(*) from pengampu p join profiles pr on pr.id=p.id_guru where pr.email in ('guru007@classin.local','guru047@classin.local','guru075@classin.local','guru082@classin.local')`)
	q("kode jurusan", `select string_agg(kode, ',' order by kode) from jurusan`)
	q("sum bobot", `select tahun_ajaran, semester, sum(bobot) from bobot_penilaian group by 1,2`)
	q("pengaturan baru", `select key, placeholder from pengaturan where key in ('kkm','ambang_kehadiran_persen','batas_unggah_foto_mb','batas_unggah_berkas_mb') order by key`)
	q("contoh kelas + wali", `select c.name, c.major, pr.nama_lengkap from classes c left join profiles pr on pr.id=c.wali_kelas_id order by c.name limit 5`)
	q("super admin", `select email, username from profiles where role='super_admin'`)
	q("kepala sekolah", `select email, nama_lengkap from profiles where role='kepala_sekolah' order by email`)
}
