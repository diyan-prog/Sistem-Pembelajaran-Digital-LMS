package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

type seedAccount struct {
	Key         string
	Email       string
	Nama        string
	Role        string
	Nip         string
	Bidang      string
	StatusAktif bool
	IsGuru      bool
}

// seedAccounts membuat akun Auth (via Admin API), profil, dan baris guru.
// Mengembalikan peta guru.key -> profiles.id.
func seedAccounts(ctx context.Context, conn *pgx.Conn, sk *SK) (map[string]string, error) {
	base := strings.TrimRight(os.Getenv("SUPABASE_URL"), "/")
	key := os.Getenv("SUPABASE_SERVICE_ROLE_KEY")
	if base == "" || key == "" {
		return nil, fmt.Errorf("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY kosong di .env")
	}
	client := &http.Client{Timeout: 30 * time.Second}

	accounts := []seedAccount{{
		Key:         "kepsek",
		Email:       sk.Kepsek.Email,
		Nama:        sk.Kepsek.Nama,
		Role:        "kepala_sekolah",
		Nip:         sk.Kepsek.NipReferensi,
		StatusAktif: true,
		IsGuru:      false,
	}}
	for _, g := range sk.Guru {
		accounts = append(accounts, seedAccount{
			Key:         g.Key,
			Email:       g.Email,
			Nama:        g.Nama,
			Role:        "guru",
			Nip:         g.Nip,
			Bidang:      g.Bidang,
			StatusAktif: g.StatusAktif,
			IsGuru:      true,
		})
	}

	byKey := make(map[string]string, len(sk.Guru))
	created, existing, guruRows := 0, 0, 0
	for _, a := range accounts {
		pid, isNew, err := ensureAccount(ctx, conn, client, base, key, a)
		if err != nil {
			return nil, fmt.Errorf("%s (%s): %w", a.Key, a.Email, err)
		}
		if isNew {
			created++
		} else {
			existing++
		}
		if a.IsGuru {
			guruRows++
			byKey[a.Key] = pid
		}
	}
	fmt.Printf("  akun dibuat: %d, sudah ada: %d, baris guru: %d\n", created, existing, guruRows)
	return byKey, nil
}

func ensureAccount(ctx context.Context, conn *pgx.Conn, client *http.Client, base, key string, a seedAccount) (string, bool, error) {
	// 1. Pastikan auth.users ada.
	var authID string
	authNew := false
	err := conn.QueryRow(ctx, `select id::text from auth.users where lower(email)=lower($1)`, a.Email).Scan(&authID)
	if err == pgx.ErrNoRows {
		authID, err = createAuthUser(ctx, client, base, key, a)
		if err != nil {
			return "", false, err
		}
		authNew = true
	} else if err != nil {
		return "", false, err
	}

	// 2. Pastikan profil ada (biasanya dibuat trigger handle_new_user).
	var pid string
	isNew := false
	err = conn.QueryRow(ctx, `select id::text from profiles where lower(email)=lower($1)`, a.Email).Scan(&pid)
	if err == pgx.ErrNoRows {
		username := strings.SplitN(a.Email, "@", 2)[0]
		err = conn.QueryRow(ctx, `
			insert into public.profiles
				(id, email, username, nama_lengkap, role, status, status_aktif, must_change_password, wajib_ganti_sandi)
			values ($1::uuid, $2, $3, $4, $5, 'aktif'::user_status, $6, true, true)
			returning id::text`,
			authID, a.Email, username, a.Nama, a.Role, a.StatusAktif).Scan(&pid)
		if err != nil {
			return "", false, fmt.Errorf("insert profiles: %w", err)
		}
		isNew = true
	} else if err != nil {
		return "", false, err
	}
	if pid != authID {
		return "", false, fmt.Errorf("profiles.id (%s) != auth.users.id (%s)", pid, authID)
	}

	// 3. Lengkapi profil.
	nip := nullableText(a.Nip)
	_, err = conn.Exec(ctx, `
		update public.profiles set
			nama_lengkap = $1,
			nip_nis = $2,
			role = $3,
			status = 'aktif'::user_status,
			status_aktif = $4,
			must_change_password = true,
			wajib_ganti_sandi = true,
			updated_at = now()
		where id = $5::uuid`,
		a.Nama, nip, a.Role, a.StatusAktif, pid)
	if err != nil {
		return "", false, fmt.Errorf("update profiles: %w", err)
	}

	// 4. Baris guru (bukan kepala sekolah).
	if a.IsGuru {
		_, err = conn.Exec(ctx, `
			insert into public.guru (profile_id, nip, status, bidang, status_aktif)
			values ($1::uuid, $2, 'Aktif', $3, $4)
			on conflict (profile_id) do update set
				nip = excluded.nip,
				status = excluded.status,
				bidang = excluded.bidang,
				status_aktif = excluded.status_aktif`,
			pid, nip, nullableText(a.Bidang), a.StatusAktif)
		if err != nil {
			return "", false, fmt.Errorf("upsert guru: %w", err)
		}
	}
	return pid, isNew || authNew, nil
}

func createAuthUser(ctx context.Context, client *http.Client, base, key string, a seedAccount) (string, error) {
	body := map[string]interface{}{
		"email":         a.Email,
		"password":      "classin123",
		"email_confirm": true,
		"user_metadata": map[string]string{"nama_lengkap": a.Nama, "role": a.Role},
	}
	raw, _ := json.Marshal(body)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, base+"/auth/v1/admin/users", bytes.NewReader(raw))
	if err != nil {
		return "", err
	}
	req.Header.Set("apikey", key)
	req.Header.Set("Authorization", "Bearer "+key)
	req.Header.Set("Content-Type", "application/json")

	resp, err := client.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()
	respBody, _ := io.ReadAll(resp.Body)
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return "", fmt.Errorf("auth create %d: %s", resp.StatusCode, strings.TrimSpace(string(respBody)))
	}

	var out struct {
		ID   string `json:"id"`
		User struct {
			ID string `json:"id"`
		} `json:"user"`
	}
	if err := json.Unmarshal(respBody, &out); err != nil {
		return "", fmt.Errorf("parse auth response: %w", err)
	}
	id := out.ID
	if id == "" {
		id = out.User.ID
	}
	if id == "" {
		return "", fmt.Errorf("auth response tanpa id: %s", string(respBody))
	}
	return id, nil
}

func nullableText(s string) interface{} {
	if strings.TrimSpace(s) == "" {
		return nil
	}
	return s
}
