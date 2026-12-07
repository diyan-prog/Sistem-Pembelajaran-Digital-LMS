package main

// seed_aktivitas.go mengisi aktivitas akademik (pertemuan, materi, tugas,
// pengumpulan, kuis, presensi, pengumuman, notifikasi) untuk kelas XII RPL 2
// tempat akun demo siswa DIYAN terdaftar.
//
// Jalankan: go run ./cmd/tuseed aktivitas
// Sifat aditif + idempoten: melewati baris yang sudah ada.

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
)

type pengampuAktif struct {
	ID      string
	Kode    string
	Mapel   string
	GuruID  string
	Guru    string
}

type seedStats struct {
	Pertemuan, Materi, Tugas, Pengumpulan, Kuis, Soal, Sesi, Presensi, Pengumuman, Notif int
}

func runAktivitas(ctx context.Context, conn *pgx.Conn) {
	st := &seedStats{}
	kelasID, diyanID, waliID, err := resolveDemoClass(ctx, conn)
	if err != nil {
		panic(err)
	}
	list, err := loadPengampuKelas(ctx, conn, kelasID)
	if err != nil {
		panic(err)
	}
	fmt.Printf("Kelas demo: %s (%s)\n", "XII RPL 2", kelasID)
	fmt.Printf("Siswa demo: DIYAN (%s)\n", diyanID)
	fmt.Printf("Pengampu: %d mapel\n", len(list))

	// Tanggal acuan semester ganjil 2026/2027.
	pertemuanTanggal := []string{"2026-09-01", "2026-09-15", "2026-10-06", "2026-10-20"}
	topik := map[string][]string{
		"BIG":   {"Descriptive Text: Historical Places", "Recount Text: Personal Experience", "Procedure Text: Manuals", "Review: Song Lyrics & Meaning"},
		"BIN":   {"Teks Laporan Hasil Observasi", "Teks Eksposisi dan Argumentasi", "Cerpen: Unsur Intrinsik", "Karya Ilmiah Sederhana"},
		"KIK":   {"Ideasi Produk Digital", "Riset Pasar dan Validasi", "Prototipe Aplikasi", "Presentasi Pitch Deck"},
		"MP":    {"Pengenalan Mapel Pilihan", "Studi Kasus Industri", "Perancangan Proyek", "Evaluasi Proyek"},
		"MTK":   {"Barisan dan Deret", "Limit Fungsi Aljabar", "Turunan Fungsi", "Aplikasi Turunan"},
		"MULOK": {"Muatan Lokal: Sejarah Indramayu", "Budaya Pesisir Indramayu", "Praktik Kearifan Lokal", "Refleksi Muatan Lokal"},
		"PAI":   {"Berpikir Kritis Menurut Islam", "Etika Digital dalam Islam", "Studi Kasus Akhlak", "Evaluasi Materi PAI"},
		"PPKN":  {"Hak dan Kewajiban Warga Negara", "Demokrasi dan Partisipasi", "NKRI dan Bhinneka Tunggal Ika", "Studi Kasus Pancasila"},
	}

	for _, p := range list {
		judul := topik[p.Kode]
		if len(judul) == 0 {
			judul = []string{"Pertemuan 1", "Pertemuan 2", "Pertemuan 3", "Pertemuan 4"}
		}
		pertemuanIDs := make([]string, 0, len(judul))
		for i, tgl := range pertemuanTanggal {
			id, created, err := ensurePertemuan(ctx, conn, p.ID, i+1, judul[i], tgl)
			if err != nil {
				panic(err)
			}
			if created {
				st.Pertemuan++
			}
			pertemuanIDs = append(pertemuanIDs, id)
		}

		// Materi: 2 butir per pertemuan (dokumen + video pada pertemuan pertama).
		for i, pid := range pertemuanIDs {
			materi := []struct {
				Judul, Desk, File, Video string
			}{
				{judul[i] + " - Ringkasan Materi", "Rangkuman materi pertemuan " + fmt.Sprint(i+1) + " untuk " + p.Mapel + ".", "materi/" + p.Kode + "-ringkasan-" + fmt.Sprint(i+1) + ".pdf", ""},
				{judul[i] + " - Latihan", "Lembar latihan mandiri dan pembahasan.", "materi/" + p.Kode + "-latihan-" + fmt.Sprint(i+1) + ".pdf", ""},
			}
			if i == 0 {
				materi[1].Video = "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
			}
			for _, m := range materi {
				created, err := ensureMateri(ctx, conn, p.ID, pid, m.Judul, m.Desk, m.File, m.Video, pertemuanTanggal[i])
				if err != nil {
					panic(err)
				}
				if created {
					st.Materi++
				}
			}
		}

		// Dua tugas: satu sudah lewat (dinilai), satu masih berjalan.
		tugasLama, created, err := ensureTugas(ctx, conn, p.ID, "Tugas "+p.Mapel+": Analisis dan Presentasi",
			"Kerjakan lembar analisis sesuai materi pertemuan 1-2, lalu susun bahan presentasi singkat. Kumpulkan dalam format PDF.",
			"2026-11-20 23:59:00+07", "2026-10-15")
		if err != nil {
			panic(err)
		}
		if created {
			st.Tugas++
		}
		_, created, err = ensureTugas(ctx, conn, p.ID, "Tugas "+p.Mapel+": Proyek Akhir Semester",
			"Susun proyek akhir semester sesuai kaidah mata pelajaran. Sertakan sumber referensi dan refleksi pengerjaan.",
			"2026-12-18 23:59:00+07", "2026-11-20")
		if err != nil {
			panic(err)
		}
		if created {
			st.Tugas++
		}

		// Pengumpulan untuk tugas lama oleh DIYAN, sudah dinilai.
		nilai := 82 + (len(p.Kode) % 9)
		created, err = ensurePengumpulan(ctx, conn, tugasLama, diyanID, "tugas/"+p.Kode+"-diyan.pdf",
			"Sudah saya kerjakan lengkap, mohon koreksi.", "dikumpulkan", nilai,
			"Analisis sudah baik, perkuat bagian kesimpulan dan daftar pustaka.", "2026-11-18 10:24:00+07")
		if err != nil {
			panic(err)
		}
		if created {
			st.Pengumpulan++
		}

		// Kuis aktif 5 soal pilihan ganda.
		kuisID, created, err := ensureKuis(ctx, conn, p.ID, "Kuis "+p.Mapel+": Evaluasi Tengah Semester",
			45, "2026-12-01 07:00:00+07", "2026-12-18 23:59:00+07", "aktif")
		if err != nil {
			panic(err)
		}
		if created {
			st.Kuis++
		}
		for i := 1; i <= 5; i++ {
			created, err := ensureSoal(ctx, conn, kuisID, i,
				fmt.Sprintf("Soal %d - %s: manakah pernyataan yang paling tepat?", i, p.Mapel),
				"Pilihan A", "Pilihan B", "Pilihan C", "Pilihan D", "A")
			if err != nil {
				panic(err)
			}
			if created {
				st.Soal++
			}
		}

		// Presensi 4 sesi + catatan kehadiran DIYAN.
		status := []string{"hadir", "hadir", "izin", "hadir"}
		for i, tgl := range pertemuanTanggal {
			sesiID, created, err := ensureSesi(ctx, conn, p.ID, i+1, tgl, "07:00", judul[i], "Selesai")
			if err != nil {
				panic(err)
			}
			if created {
				st.Sesi++
			}
			created, err = ensurePresensi(ctx, conn, p.ID, sesiID, diyanID, tgl, status[i], p.GuruID)
			if err != nil {
				panic(err)
			}
			if created {
				st.Presensi++
			}
		}
	}

	// Pengumuman khusus kelas demo.
	ann := []struct{ Judul, Isi, Kategori string; Penting bool }{
		{"Persiapan Penilaian Akhir Semester", "Penilaian Akhir Semester Ganjil dilaksanakan 8-15 Desember 2026. Pastikan seluruh tugas sudah dikumpulkan dan tidak ada tunggakan.", "Akademik", true},
		{"Praktik Kerja Lapangan Gelombang 1", "Siswa kelas XII yang memenuhi syarat dapat mendaftar PKL gelombang 1 melalui wali kelas sampai 20 Desember 2026.", "Kegiatan", false},
		{"Perubahan Jam Belajar", "Mulai pekan depan jam belajar dimulai pukul 07.00 WIB. Siswa diharapkan hadir 15 menit lebih awal.", "Umum", false},
	}
	for _, a := range ann {
		created, err := ensurePengumuman(ctx, conn, a.Judul, a.Isi, a.Kategori, a.Penting, kelasID, waliID)
		if err != nil {
			panic(err)
		}
		if created {
			st.Pengumuman++
		}
	}

	// Notifikasi untuk DIYAN.
	notif := []struct{ Judul, Isi, Jenis, Link string }{
		{"Tugas Baru", "Tugas Proyek Akhir Semester sudah dipublikasikan. Batas pengumpulan 18 Desember 2026.", "tugas", "/siswa/tugas"},
		{"Nilai Tugas Keluar", "Nilai tugas analisis dan presentasi sudah keluar. Periksa rekap nilai.", "nilai", "/siswa/nilai"},
		{"Materi Baru", "Materi pertemuan 4 sudah tersedia di kelas XII RPL 2.", "materi", "/siswa/materi"},
		{"Kuis Aktif", "Kuis Evaluasi Tengah Semester aktif sampai 18 Desember 2026.", "kuis", "/siswa/kuis"},
		{"Pengumuman Sekolah", "Persiapan Penilaian Akhir Semester: periksa pengumuman terbaru.", "pengumuman", "/siswa/pengumuman"},
	}
	for _, n := range notif {
		created, err := ensureNotif(ctx, conn, diyanID, n.Judul, n.Isi, n.Jenis, n.Link)
		if err != nil {
			panic(err)
		}
		if created {
			st.Notif++
		}
	}

	fmt.Println("\n=== RINGKASAN AKTIVITAS ===")
	fmt.Printf("pertemuan=%d materi=%d tugas=%d pengumpulan=%d kuis=%d soal=%d sesi=%d presensi=%d pengumuman=%d notifikasi=%d\n",
		st.Pertemuan, st.Materi, st.Tugas, st.Pengumpulan, st.Kuis, st.Soal, st.Sesi, st.Presensi, st.Pengumuman, st.Notif)
	fmt.Println("Selesai. Data aktivitas siap dipakai.")
}

func resolveDemoClass(ctx context.Context, conn *pgx.Conn) (kelasID, diyanID, waliID string, err error) {
	err = conn.QueryRow(ctx, `select s.kelas_id::text, s.profile_id::text, coalesce(w.profile_id::text, '')
		from siswa s
		join profiles p on p.id = s.profile_id
		join classes c on c.id = s.kelas_id
		left join guru w on w.id = c.wali_kelas_id
		where p.email = 'yandyn095@gmail.com' limit 1`).Scan(&kelasID, &diyanID, &waliID)
	if err != nil {
		return "", "", "", fmt.Errorf("siswa demo DIYAN tidak ditemukan: %w", err)
	}
	return kelasID, diyanID, waliID, nil
}

func loadPengampuKelas(ctx context.Context, conn *pgx.Conn, kelasID string) ([]pengampuAktif, error) {
	rows, err := conn.Query(ctx, `select p.id_pengampu::text, s.code, s.name, pr.id::text, pr.nama_lengkap
		from pengampu p
		join subjects s on s.id = p.id_mapel
		join profiles pr on pr.id = p.id_guru
		where p.id_kelas = $1 and coalesce(p.aktif, true)
		order by s.code`, kelasID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []pengampuAktif
	for rows.Next() {
		var p pengampuAktif
		if err := rows.Scan(&p.ID, &p.Kode, &p.Mapel, &p.GuruID, &p.Guru); err != nil {
			return nil, err
		}
		out = append(out, p)
	}
	return out, rows.Err()
}

func ensurePertemuan(ctx context.Context, conn *pgx.Conn, pengampuID string, no int, judul, tanggal string) (string, bool, error) {
	var id string
	err := conn.QueryRow(ctx, `select id_pertemuan::text from pertemuan where id_pengampu=$1 and no_pertemuan=$2`, pengampuID, no).Scan(&id)
	if err == nil {
		return id, false, nil
	}
	if err != pgx.ErrNoRows {
		return "", false, err
	}
	err = conn.QueryRow(ctx, `insert into pertemuan (id_pengampu, no_pertemuan, judul, tanggal)
		values ($1,$2,$3,$4::date) returning id_pertemuan::text`, pengampuID, no, judul, tanggal).Scan(&id)
	return id, err == nil, err
}

func ensureMateri(ctx context.Context, conn *pgx.Conn, pengampuID, pertemuanID, judul, desk, file, video, tanggal string) (bool, error) {
	var n int
	if err := conn.QueryRow(ctx, `select count(*) from materi where id_pengampu=$1 and judul=$2`, pengampuID, judul).Scan(&n); err != nil {
		return false, err
	}
	if n > 0 {
		return false, nil
	}
	_, err := conn.Exec(ctx, `insert into materi (id_pengampu, id_pertemuan, judul, deskripsi, file_materi, link_video, tanggal_upload)
		values ($1,$2,$3,$4,nullif($5,''),nullif($6,''),$7::timestamptz)`, pengampuID, pertemuanID, judul, desk, file, video, tanggal+" 08:00:00+07")
	return err == nil, err
}

func ensureTugas(ctx context.Context, conn *pgx.Conn, pengampuID, judul, deskripsi, deadline, dibuat string) (string, bool, error) {
	var id string
	err := conn.QueryRow(ctx, `select id_tugas::text from tugas where id_pengampu=$1 and judul=$2`, pengampuID, judul).Scan(&id)
	if err == nil {
		return id, false, nil
	}
	if err != pgx.ErrNoRows {
		return "", false, err
	}
	err = conn.QueryRow(ctx, `insert into tugas (id_pengampu, judul, deskripsi, deadline, created_at)
		values ($1,$2,$3,$4::timestamptz,$5::timestamptz) returning id_tugas::text`, pengampuID, judul, deskripsi, deadline, dibuat).Scan(&id)
	return id, err == nil, err
}

func ensurePengumpulan(ctx context.Context, conn *pgx.Conn, tugasID, siswaID, file, catatan, status string, nilai int, feedback, waktu string) (bool, error) {
	var n int
	if err := conn.QueryRow(ctx, `select count(*) from pengumpulan_tugas where id_tugas=$1 and id_siswa=$2`, tugasID, siswaID).Scan(&n); err != nil {
		return false, err
	}
	if n > 0 {
		return false, nil
	}
	_, err := conn.Exec(ctx, `insert into pengumpulan_tugas (id_tugas, id_siswa, file_jawaban, catatan_siswa, status, nilai, feedback_guru, waktu_kumpul)
		values ($1,$2,$3,$4,$5::status_pengumpulan,$6,$7,$8::timestamptz)`, tugasID, siswaID, file, catatan, status, nilai, feedback, waktu)
	return err == nil, err
}

func ensureKuis(ctx context.Context, conn *pgx.Conn, pengampuID, judul string, durasi int, mulai, selesai, status string) (string, bool, error) {
	var id string
	err := conn.QueryRow(ctx, `select id_kuis::text from kuis where id_pengampu=$1 and judul=$2`, pengampuID, judul).Scan(&id)
	if err == nil {
		return id, false, nil
	}
	if err != pgx.ErrNoRows {
		return "", false, err
	}
	err = conn.QueryRow(ctx, `insert into kuis (id_pengampu, judul, durasi_menit, waktu_mulai, waktu_selesai, status)
		values ($1,$2,$3,$4::timestamptz,$5::timestamptz,$6::status_kuis) returning id_kuis::text`, pengampuID, judul, durasi, mulai, selesai, status).Scan(&id)
	return id, err == nil, err
}

func ensureSoal(ctx context.Context, conn *pgx.Conn, kuisID string, urutan int, pertanyaan, a, b, c, d, kunci string) (bool, error) {
	var n int
	if err := conn.QueryRow(ctx, `select count(*) from soal_kuis where id_kuis=$1 and urutan=$2`, kuisID, urutan).Scan(&n); err != nil {
		return false, err
	}
	if n > 0 {
		return false, nil
	}
	_, err := conn.Exec(ctx, `insert into soal_kuis (id_kuis, pertanyaan, pilihan_a, pilihan_b, pilihan_c, pilihan_d, kunci_jawaban, poin, urutan)
		values ($1,$2,$3,$4,$5,$6,$7::pilihan_jawaban,20,$8)`, kuisID, pertanyaan, a, b, c, d, kunci, urutan)
	return err == nil, err
}

func ensureSesi(ctx context.Context, conn *pgx.Conn, pengampuID string, ke int, tanggal, jam, topik, status string) (string, bool, error) {
	var id string
	err := conn.QueryRow(ctx, `select id::text from presensi_sesi where pengampu_id=$1 and pertemuan_ke=$2`, pengampuID, ke).Scan(&id)
	if err == nil {
		return id, false, nil
	}
	if err != pgx.ErrNoRows {
		return "", false, err
	}
	err = conn.QueryRow(ctx, `insert into presensi_sesi (pengampu_id, pertemuan_ke, tanggal, jam, topik, status)
		values ($1,$2,$3::date,$4,$5,$6) returning id::text`, pengampuID, ke, tanggal, jam, topik, status).Scan(&id)
	return id, err == nil, err
}

func ensurePresensi(ctx context.Context, conn *pgx.Conn, pengampuID, sesiID, siswaID, tanggal, status, dicatatOleh string) (bool, error) {
	var n int
	if err := conn.QueryRow(ctx, `select count(*) from presensi where id_pengampu=$1 and id_siswa=$2 and tanggal=$3::date`, pengampuID, siswaID, tanggal).Scan(&n); err != nil {
		return false, err
	}
	if n > 0 {
		return false, nil
	}
	_, err := conn.Exec(ctx, `insert into presensi (id_pengampu, id_siswa, tanggal, status, dicatat_oleh)
		values ($1,$2,$3::date,$4::status_presensi,$5)`, pengampuID, siswaID, tanggal, status, dicatatOleh)
	return err == nil, err
}

func ensurePengumuman(ctx context.Context, conn *pgx.Conn, judul, isi, kategori string, penting bool, kelasID, dibuatOleh string) (bool, error) {
	var n int
	if err := conn.QueryRow(ctx, `select count(*) from pengumuman where judul=$1`, judul).Scan(&n); err != nil {
		return false, err
	}
	if n > 0 {
		return false, nil
	}
	_, err := conn.Exec(ctx, `insert into pengumuman (judul, isi, kategori, penting, target_kelas_id, target_role, dibuat_oleh)
		values ($1,$2,$3,$4,$5,'siswa',nullif($6,'')::uuid)`, judul, isi, kategori, penting, kelasID, dibuatOleh)
	return err == nil, err
}

func ensureNotif(ctx context.Context, conn *pgx.Conn, userID, judul, isi, jenis, link string) (bool, error) {
	var n int
	if err := conn.QueryRow(ctx, `select count(*) from notifikasi where user_id=$1 and judul=$2 and jenis=$3`, userID, judul, jenis).Scan(&n); err != nil {
		return false, err
	}
	if n > 0 {
		return false, nil
	}
	_, err := conn.Exec(ctx, `insert into notifikasi (user_id, judul, isi, jenis, link, is_read)
		values ($1,$2,$3,$4,$5,false)`, userID, judul, isi, jenis, link)
	return err == nil, err
}

var _ = time.Now
