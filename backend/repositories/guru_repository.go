package repositories

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"sync"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"

	"classin/api/models"
)

type AuthAdminClient interface {
	CreateAuthUser(ctx context.Context, payload models.CreateUserPayload) (map[string]interface{}, error)
	ResetPassword(ctx context.Context, id, password string) error
	DeleteAuthUser(ctx context.Context, id string) error
}

type GuruRepository interface {
	ListGuru(ctx context.Context, q models.GuruListQuery) ([]models.GuruItem, models.GuruListMeta, error)
	GetGuru(ctx context.Context, id string) (*models.GuruItem, error)
	ActiveAssignments(ctx context.Context, profileID string) ([]string, error)
	HasAcademicHistory(ctx context.Context, profileID string) (bool, error)
	ExistsEmail(ctx context.Context, email, excludeProfileID string) (bool, error)
	ExistsNip(ctx context.Context, nip, excludeGuruID string) (bool, error)
	CreateGuru(ctx context.Context, in models.GuruCreateInput, initialPassword string) (*models.GuruItem, error)
	UpdateGuru(ctx context.Context, id string, in models.GuruUpdateInput) (*models.GuruItem, error)
	SetGuruStatus(ctx context.Context, id string, active bool) (*models.GuruItem, error)
	DeleteGuru(ctx context.Context, id string, softOnly bool) (*models.GuruDeleteResult, error)
	ResetPassword(ctx context.Context, id, newPassword string) (*models.GuruResetPasswordResult, error)
	ExportGuru(ctx context.Context, q, status string, ids []string) ([]models.GuruItem, error)
	WriteAudit(ctx context.Context, actorID, aksi, entitasID string, dataLama, dataBaru interface{}, ip string) error
}

type guruRepo struct {
	db         *DB
	auth       AuthAdminClient
	schemaOnce sync.Once
}

func NewGuruRepository(db *DB, auth AuthAdminClient) GuruRepository {
	return &guruRepo{db: db, auth: auth}
}

func (r *guruRepo) ensureColumns(ctx context.Context) {
	r.schemaOnce.Do(func() {
		_, _ = r.db.Pool.Exec(ctx, `
			ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS wajib_ganti_sandi boolean NOT NULL DEFAULT false;
			ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS token_version integer NOT NULL DEFAULT 0;
			ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS status_aktif boolean NOT NULL DEFAULT true;
			ALTER TABLE public.guru ADD COLUMN IF NOT EXISTS bidang text;
			ALTER TABLE public.guru ADD COLUMN IF NOT EXISTS status_aktif boolean NOT NULL DEFAULT true;
			ALTER TABLE public.pengampu ADD COLUMN IF NOT EXISTS aktif boolean NOT NULL DEFAULT true;
		`)
	})
}

func (r *guruRepo) ListGuru(ctx context.Context, q models.GuruListQuery) ([]models.GuruItem, models.GuruListMeta, error) {
	r.ensureColumns(ctx)
	where := []string{"1=1"}
	args := []interface{}{}
	idx := 1

	if s := strings.TrimSpace(q.Q); s != "" {
		where = append(where, fmt.Sprintf("(coalesce(p.nama_lengkap, '') ILIKE $%d OR coalesce(p.email, '') ILIKE $%d OR coalesce(g.nip, '') ILIKE $%d)", idx, idx, idx))
		args = append(args, "%"+s+"%")
		idx++
	}

	switch strings.ToLower(strings.TrimSpace(q.Status)) {
	case "aktif":
		where = append(where, "coalesce(g.status_aktif, lower(coalesce(g.status, 'aktif')) <> 'nonaktif') = true")
	case "nonaktif":
		where = append(where, "coalesce(g.status_aktif, lower(coalesce(g.status, 'aktif')) <> 'nonaktif') = false")
	}

	sortMap := map[string]string{
		"nama":   "lower(coalesce(p.nama_lengkap, ''))",
		"nip":    "coalesce(g.nip, '')",
		"status": "coalesce(g.status_aktif, true)",
	}
	sortCol, ok := sortMap[strings.ToLower(strings.TrimSpace(q.Sort))]
	if !ok {
		sortCol = sortMap["nama"]
	}
	order := "ASC"
	if strings.EqualFold(q.Order, "desc") {
		order = "DESC"
	}

	whereSQL := strings.Join(where, " AND ")

	var total int
	countSQL := fmt.Sprintf("SELECT count(*) FROM guru g JOIN profiles p ON g.profile_id = p.id WHERE %s", whereSQL)
	if err := r.db.Pool.QueryRow(ctx, countSQL, args...).Scan(&total); err != nil {
		return nil, models.GuruListMeta{}, err
	}

	limit := q.Limit
	if limit <= 0 {
		limit = 10
	}
	if limit > 100 {
		limit = 100
	}
	page := q.Page
	if page <= 0 {
		page = 1
	}
	totalPages := 1
	if total > 0 {
		totalPages = (total + limit - 1) / limit
	}
	if page > totalPages {
		page = totalPages
	}
	offset := (page - 1) * limit

	listSQL := fmt.Sprintf(`
		SELECT
			g.id::text,
			g.profile_id::text,
			coalesce(p.nama_lengkap, ''),
			coalesce(p.email, ''),
			coalesce(g.nip, ''),
			coalesce(g.bidang, ''),
			coalesce(p.hp, ''),
			coalesce(p.foto_profil, ''),
			coalesce(g.status_aktif, lower(coalesce(g.status, 'aktif')) <> 'nonaktif')
		FROM guru g
		JOIN profiles p ON g.profile_id = p.id
		WHERE %s
		ORDER BY %s %s, g.created_at DESC
		LIMIT $%d OFFSET $%d
	`, whereSQL, sortCol, order, idx, idx+1)

	args = append(args, limit, offset)
	rows, err := r.db.Pool.Query(ctx, listSQL, args...)
	if err != nil {
		return nil, models.GuruListMeta{}, err
	}
	defer rows.Close()

	items := make([]models.GuruItem, 0)
	for rows.Next() {
		var it models.GuruItem
		if err := rows.Scan(&it.IDGuru, &it.IDUser, &it.Nama, &it.Email, &it.Nip, &it.Bidang, &it.Kontak, &it.Foto, &it.StatusAktif); err != nil {
			return nil, models.GuruListMeta{}, err
		}
		items = append(items, it)
	}
	if err := rows.Err(); err != nil {
		return nil, models.GuruListMeta{}, err
	}

	return items, models.GuruListMeta{
		Total:      total,
		Page:       page,
		Limit:      limit,
		TotalPages: totalPages,
	}, nil
}

func (r *guruRepo) GetGuru(ctx context.Context, id string) (*models.GuruItem, error) {
	r.ensureColumns(ctx)
	var it models.GuruItem
	err := r.db.Pool.QueryRow(ctx, `
		SELECT
			g.id::text,
			g.profile_id::text,
			coalesce(p.nama_lengkap, ''),
			coalesce(p.email, ''),
			coalesce(g.nip, ''),
			coalesce(g.bidang, ''),
			coalesce(p.hp, ''),
			coalesce(p.foto_profil, ''),
			coalesce(g.status_aktif, lower(coalesce(g.status, 'aktif')) <> 'nonaktif')
		FROM guru g
		JOIN profiles p ON g.profile_id = p.id
		WHERE g.id::text = $1 OR g.profile_id::text = $1
		LIMIT 1
	`, id).Scan(&it.IDGuru, &it.IDUser, &it.Nama, &it.Email, &it.Nip, &it.Bidang, &it.Kontak, &it.Foto, &it.StatusAktif)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &it, nil
}

func (r *guruRepo) ActiveAssignments(ctx context.Context, profileID string) ([]string, error) {
	rows, err := r.db.Pool.Query(ctx, `
		SELECT DISTINCT coalesce(s.name, 'Mapel') || ' - ' || coalesce(c.name, 'Kelas')
		FROM (
			SELECT p.id_mapel AS subject_id, p.id_kelas AS class_id
			FROM pengampu p
			WHERE p.id_guru::text = $1 AND coalesce(p.aktif, true) = true
			UNION ALL
			SELECT NULL::uuid AS subject_id, c2.id AS class_id
			FROM classes c2
			WHERE c2.wali_kelas_id::text = $1
		) src
		LEFT JOIN subjects s ON s.id = src.subject_id
		LEFT JOIN classes c ON c.id = src.class_id
	`, profileID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var out []string
	for rows.Next() {
		var label string
		if err := rows.Scan(&label); err != nil {
			return nil, err
		}
		out = append(out, label)
	}
	return out, rows.Err()
}

func (r *guruRepo) HasAcademicHistory(ctx context.Context, profileID string) (bool, error) {
	var has bool
	err := r.db.Pool.QueryRow(ctx, `
		SELECT (
			EXISTS(SELECT 1 FROM pengampu WHERE id_guru::text = $1)
			OR EXISTS(SELECT 1 FROM classes WHERE wali_kelas_id::text = $1)
			OR EXISTS(SELECT 1 FROM presensi WHERE dicatat_oleh::text = $1)
		)
	`, profileID).Scan(&has)
	return has, err
}

func (r *guruRepo) ExistsEmail(ctx context.Context, email, excludeProfileID string) (bool, error) {
	var exists bool
	err := r.db.Pool.QueryRow(ctx, `
		SELECT EXISTS(
			SELECT 1 FROM profiles
			WHERE lower(email) = lower($1)
			AND ($2 = '' OR id::text <> $2)
		)
	`, strings.TrimSpace(email), excludeProfileID).Scan(&exists)
	return exists, err
}

func (r *guruRepo) ExistsNip(ctx context.Context, nip, excludeGuruID string) (bool, error) {
	n := strings.TrimSpace(nip)
	if n == "" || n == "-" {
		return false, nil
	}
	var exists bool
	err := r.db.Pool.QueryRow(ctx, `
		SELECT EXISTS(
			SELECT 1 FROM guru
			WHERE nip = $1
			AND ($2 = '' OR id::text <> $2)
		)
	`, n, excludeGuruID).Scan(&exists)
	return exists, err
}

func (r *guruRepo) CreateGuru(ctx context.Context, in models.GuruCreateInput, initialPassword string) (*models.GuruItem, error) {
	active := true
	if in.StatusAktif != nil {
		active = *in.StatusAktif
	}
	statusText := "Aktif"
	if !active {
		statusText = "Nonaktif"
	}

	confirm := true
	created, err := r.auth.CreateAuthUser(ctx, models.CreateUserPayload{
		Email:        strings.ToLower(strings.TrimSpace(in.Email)),
		Password:     initialPassword,
		EmailConfirm: &confirm,
		UserMetadata: map[string]interface{}{
			"nama_lengkap": strings.TrimSpace(in.Nama),
			"role":         "guru",
		},
	})
	if err != nil {
		return nil, err
	}

	userMap, _ := created["user"].(map[string]interface{})
	if userMap == nil {
		userMap = created
	}
	userID, _ := userMap["id"].(string)
	if userID == "" {
		return nil, fmt.Errorf("id user tidak ditemukan dari auth")
	}

	tx, err := r.db.Pool.Begin(ctx)
	if err != nil {
		_ = r.auth.DeleteAuthUser(ctx, userID)
		return nil, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	_, err = tx.Exec(ctx, `
		INSERT INTO profiles (id, email, nama_lengkap, role, status, status_aktif, wajib_ganti_sandi, hp, foto_profil, nip_nis, username)
		VALUES ($1, lower($2), $3, 'guru', $4, $5, true, $6, $7, $8, split_part(lower($2), '@', 1))
		ON CONFLICT (id) DO UPDATE SET
			email = EXCLUDED.email,
			nama_lengkap = EXCLUDED.nama_lengkap,
			role = 'guru',
			status = EXCLUDED.status,
			status_aktif = EXCLUDED.status_aktif,
			wajib_ganti_sandi = true,
			hp = EXCLUDED.hp,
			foto_profil = EXCLUDED.foto_profil,
			nip_nis = EXCLUDED.nip_nis
	`, userID, strings.TrimSpace(in.Email), strings.TrimSpace(in.Nama), statusText, active, nullable(in.Kontak), nullable(in.Foto), nullable(in.Nip))
	if err != nil {
		_ = r.auth.DeleteAuthUser(ctx, userID)
		return nil, translatePgErr(err)
	}

	var guruID string
	err = tx.QueryRow(ctx, `
		INSERT INTO guru (profile_id, nip, bidang, status, status_aktif)
		VALUES ($1, $2, $3, $4, $5)
		ON CONFLICT (profile_id) DO UPDATE SET
			nip = EXCLUDED.nip,
			bidang = EXCLUDED.bidang,
			status = EXCLUDED.status,
			status_aktif = EXCLUDED.status_aktif
		RETURNING id::text
	`, userID, nullable(in.Nip), nullable(in.Bidang), statusText, active).Scan(&guruID)
	if err != nil {
		_ = r.auth.DeleteAuthUser(ctx, userID)
		return nil, translatePgErr(err)
	}

	if err := tx.Commit(ctx); err != nil {
		_ = r.auth.DeleteAuthUser(ctx, userID)
		return nil, err
	}

	return r.GetGuru(ctx, guruID)
}

func (r *guruRepo) UpdateGuru(ctx context.Context, id string, in models.GuruUpdateInput) (*models.GuruItem, error) {
	cur, err := r.GetGuru(ctx, id)
	if err != nil || cur == nil {
		return nil, err
	}

	active := cur.StatusAktif
	if in.StatusAktif != nil {
		active = *in.StatusAktif
	}
	statusText := "Aktif"
	if !active {
		statusText = "Nonaktif"
	}

	tx, err := r.db.Pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	_, err = tx.Exec(ctx, `
		UPDATE profiles
		SET nama_lengkap = $1,
			email = lower($2),
			hp = $3,
			foto_profil = COALESCE(NULLIF($4, ''), foto_profil),
			nip_nis = $5,
			status = $6,
			status_aktif = $7
		WHERE id::text = $8
	`, strings.TrimSpace(in.Nama), strings.TrimSpace(in.Email), nullable(in.Kontak), strings.TrimSpace(in.Foto), nullable(in.Nip), statusText, active, cur.IDUser)
	if err != nil {
		return nil, translatePgErr(err)
	}

	_, err = tx.Exec(ctx, `
		UPDATE guru
		SET nip = $1,
			bidang = $2,
			status = $3,
			status_aktif = $4
		WHERE id::text = $5
	`, nullable(in.Nip), nullable(in.Bidang), statusText, active, cur.IDGuru)
	if err != nil {
		return nil, translatePgErr(err)
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}

	return r.GetGuru(ctx, cur.IDGuru)
}

func (r *guruRepo) SetGuruStatus(ctx context.Context, id string, active bool) (*models.GuruItem, error) {
	cur, err := r.GetGuru(ctx, id)
	if err != nil || cur == nil {
		return nil, err
	}

	statusText := "Aktif"
	tokenBump := 0
	if !active {
		statusText = "Nonaktif"
		tokenBump = 1
	}

	tx, err := r.db.Pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	_, err = tx.Exec(ctx, `
		UPDATE guru SET status_aktif = $1, status = $2 WHERE id::text = $3
	`, active, statusText, cur.IDGuru)
	if err != nil {
		return nil, err
	}

	_, err = tx.Exec(ctx, `
		UPDATE profiles
		SET status_aktif = $1,
			status = $2,
			token_version = coalesce(token_version, 0) + $3
		WHERE id::text = $4
	`, active, statusText, tokenBump, cur.IDUser)
	if err != nil {
		return nil, err
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}

	return r.GetGuru(ctx, cur.IDGuru)
}

func (r *guruRepo) DeleteGuru(ctx context.Context, id string, softOnly bool) (*models.GuruDeleteResult, error) {
	cur, err := r.GetGuru(ctx, id)
	if err != nil || cur == nil {
		return nil, err
	}

	if softOnly {
		if _, err := r.SetGuruStatus(ctx, cur.IDGuru, false); err != nil {
			return nil, err
		}
		return &models.GuruDeleteResult{
			Deleted:     false,
			SoftDeleted: true,
			Message:     "Guru memiliki riwayat akademik sehingga otomatis dinonaktifkan",
		}, nil
	}

	tx, err := r.db.Pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if _, err := tx.Exec(ctx, `DELETE FROM guru WHERE id::text = $1`, cur.IDGuru); err != nil {
		return nil, err
	}
	if _, err := tx.Exec(ctx, `DELETE FROM profiles WHERE id::text = $1`, cur.IDUser); err != nil {
		return nil, err
	}
	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}

	_ = r.auth.DeleteAuthUser(ctx, cur.IDUser)
	return &models.GuruDeleteResult{
		Deleted:     true,
		SoftDeleted: false,
		Message:     "Data guru berhasil dihapus permanen",
	}, nil
}

func (r *guruRepo) ResetPassword(ctx context.Context, id, newPassword string) (*models.GuruResetPasswordResult, error) {
	cur, err := r.GetGuru(ctx, id)
	if err != nil || cur == nil {
		return nil, err
	}

	if err := r.auth.ResetPassword(ctx, cur.IDUser, newPassword); err != nil {
		return nil, err
	}

	_, err = r.db.Pool.Exec(ctx, `
		UPDATE profiles
		SET wajib_ganti_sandi = true,
			token_version = coalesce(token_version, 0) + 1
		WHERE id::text = $1
	`, cur.IDUser)
	if err != nil {
		return nil, err
	}

	return &models.GuruResetPasswordResult{
		IDUser:          cur.IDUser,
		InitialPassword: newPassword,
	}, nil
}

func (r *guruRepo) ExportGuru(ctx context.Context, q, status string, ids []string) ([]models.GuruItem, error) {
	if len(ids) > 0 {
		rows, err := r.db.Pool.Query(ctx, `
			SELECT
				g.id::text,
				g.profile_id::text,
				coalesce(p.nama_lengkap, ''),
				coalesce(p.email, ''),
				coalesce(g.nip, ''),
				coalesce(g.bidang, ''),
				coalesce(p.hp, ''),
				coalesce(p.foto_profil, ''),
				coalesce(g.status_aktif, lower(coalesce(g.status, 'aktif')) <> 'nonaktif')
			FROM guru g
			JOIN profiles p ON g.profile_id = p.id
			WHERE g.id::text = ANY($1) OR g.profile_id::text = ANY($1)
			ORDER BY lower(coalesce(p.nama_lengkap, '')) ASC
		`, ids)
		if err != nil {
			return nil, err
		}
		defer rows.Close()
		var out []models.GuruItem
		for rows.Next() {
			var it models.GuruItem
			if err := rows.Scan(&it.IDGuru, &it.IDUser, &it.Nama, &it.Email, &it.Nip, &it.Bidang, &it.Kontak, &it.Foto, &it.StatusAktif); err != nil {
				return nil, err
			}
			out = append(out, it)
		}
		return out, rows.Err()
	}

	items, _, err := r.ListGuru(ctx, models.GuruListQuery{
		Q:      q,
		Status: status,
		Sort:   "nama",
		Order:  "asc",
		Page:   1,
		Limit:  1000,
	})
	return items, err
}

func (r *guruRepo) WriteAudit(ctx context.Context, actorID, aksi, entitasID string, dataLama, dataBaru interface{}, ip string) error {
	detailBytes, _ := json.Marshal(map[string]interface{}{
		"data_lama": dataLama,
		"data_baru": dataBaru,
	})
	_, err := r.db.Pool.Exec(ctx, `
		INSERT INTO activity_log (user_id, aksi, modul, entitas, entitas_id, detail, ip_address)
		VALUES (NULLIF($1, '')::uuid, $2, 'guru', 'guru', $3, $4, $5)
	`, actorID, aksi, entitasID, string(detailBytes), ip)
	return err
}

func translatePgErr(err error) error {
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23505" {
		if strings.Contains(pgErr.ConstraintName, "nip") {
			return fmt.Errorf("nip sudah digunakan")
		}
		if strings.Contains(pgErr.ConstraintName, "email") {
			return fmt.Errorf("email sudah digunakan")
		}
	}
	return err
}
