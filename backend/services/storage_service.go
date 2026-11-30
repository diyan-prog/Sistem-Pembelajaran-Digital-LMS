package services

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"io"
	"net/http"
	"path"
	"strings"
	"time"
)

// StorageService menyimpan berkas ke Supabase Storage memakai service role key
// di server. Klien tidak pernah memegang kunci ini.
type StorageService struct {
	baseURL string
	apiKey  string
	bucket  string
	client  *http.Client
}

func NewStorageService(baseURL, apiKey, bucket string) *StorageService {
	return &StorageService{
		baseURL: strings.TrimRight(baseURL, "/"),
		apiKey:  apiKey,
		bucket:  bucket,
		client:  &http.Client{Timeout: 60 * time.Second},
	}
}

// Upload menyimpan data dan mengembalikan URL publik berkas.
func (s *StorageService) Upload(ctx context.Context, folder, filename, contentType string, data []byte) (map[string]interface{}, error) {
	if len(data) == 0 {
		return nil, Validation("berkas kosong")
	}
	name := sanitizeName(filename)
	if name == "" {
		name = "berkas"
	}
	folder = strings.Trim(strings.TrimSpace(folder), "/")
	objectPath := path.Join(folder, time.Now().Format("2006/01"), randomHex(8)+"-"+name)

	url := fmt.Sprintf("%s/storage/v1/object/%s/%s", s.baseURL, s.bucket, objectPath)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, url, strings.NewReader(string(data)))
	if err != nil {
		return nil, err
	}
	if contentType == "" {
		contentType = "application/octet-stream"
	}
	req.Header.Set("Authorization", "Bearer "+s.apiKey)
	req.Header.Set("apikey", s.apiKey)
	req.Header.Set("Content-Type", contentType)
	req.Header.Set("x-upsert", "true")

	resp, err := s.client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 300 {
		body, _ := io.ReadAll(io.LimitReader(resp.Body, 2048))
		return nil, Validation("gagal mengunggah berkas: " + strings.TrimSpace(string(body)))
	}

	publicURL := fmt.Sprintf("%s/storage/v1/object/public/%s/%s", s.baseURL, s.bucket, objectPath)
	return map[string]interface{}{
		"path": objectPath,
		"url":  publicURL,
		"name": name,
		"size": len(data),
		"type": contentType,
	}, nil
}

func sanitizeName(name string) string {
	name = strings.TrimSpace(path.Base(strings.ReplaceAll(name, "\\", "/")))
	replacer := strings.NewReplacer(" ", "-", "(", "", ")", "", "'", "", "\"", "")
	name = replacer.Replace(name)
	if len(name) > 80 {
		ext := path.Ext(name)
		base := strings.TrimSuffix(name, ext)
		if len(base) > 80-len(ext) {
			base = base[:80-len(ext)]
		}
		name = base + ext
	}
	return name
}

func randomHex(n int) string {
	buf := make([]byte, n)
	if _, err := rand.Read(buf); err != nil {
		return fmt.Sprintf("%d", time.Now().UnixNano())
	}
	return hex.EncodeToString(buf)
}
