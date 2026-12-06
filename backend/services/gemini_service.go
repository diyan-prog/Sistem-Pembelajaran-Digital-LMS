package services

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"
)

// GeminiService memanggil Generative Language API (Google AI Studio) memakai
// API key yang hanya tersimpan di server. Klien tidak pernah menerima kunci.
type GeminiService struct {
	apiKey      string
	models      []string
	baseURL     string
	maxTokens   int
	temperature float32
	client      *http.Client

	mu    sync.Mutex
	aktif int // indeks model terakhir yang berhasil, supaya model sibuk tidak dicoba terus
}

// modelCadangan dipakai bila model utama sedang sibuk (503) atau sudah tidak
// tersedia (404). Urutan: model utama dari .env, lalu cadangan yang lebih ringan.
var modelCadangan = []string{"gemini-flash-lite-latest", "gemini-3.1-flash-lite"}

func NewGeminiService(apiKey, model string, maxTokens int) *GeminiService {
	if strings.TrimSpace(model) == "" {
		model = "gemini-3.8-flash"
	}
	if maxTokens <= 0 {
		maxTokens = 400
	}
	model = strings.TrimPrefix(strings.TrimSpace(model), "models/")

	chain := []string{model}
	for _, m := range modelCadangan {
		duplikat := false
		for _, ada := range chain {
			if ada == m {
				duplikat = true
				break
			}
		}
		if !duplikat {
			chain = append(chain, m)
		}
	}

	return &GeminiService{
		apiKey:      strings.TrimSpace(apiKey),
		models:      chain,
		baseURL:     "https://generativelanguage.googleapis.com/v1beta",
		maxTokens:   maxTokens,
		temperature: 0.2,
		client:      &http.Client{Timeout: 20 * time.Second},
	}
}

// Aktif melaporkan apakah kunci API tersedia. Bila tidak, controller memakai
// jawaban fallback berbasis aturan supaya chatbot tetap berguna.
func (s *GeminiService) Aktif() bool { return s.apiKey != "" }

type geminiPart struct {
	Text string `json:"text"`
}

type geminiContent struct {
	Role  string       `json:"role,omitempty"`
	Parts []geminiPart `json:"parts"`
}

type geminiRequest struct {
	SystemInstruction geminiContent   `json:"system_instruction"`
	Contents          []geminiContent `json:"contents"`
	GenerationConfig  struct {
		Temperature     float32  `json:"temperature"`
		TopP            float32  `json:"top_p"`
		TopK            int      `json:"top_k"`
		MaxOutputTokens int      `json:"max_output_tokens"`
		StopSequences   []string `json:"stopSequences,omitempty"`
	} `json:"generationConfig"`
}

type geminiResponse struct {
	Candidates []struct {
		Content      geminiContent `json:"content"`
		FinishReason string        `json:"finishReason"`
	} `json:"candidates"`
	PromptFeedback struct {
		BlockReason string `json:"blockReason"`
	} `json:"promptFeedback"`
	Error *struct {
		Code    int    `json:"code"`
		Message string `json:"message"`
		Status  string `json:"status"`
	} `json:"error"`
}

// GeminiTurn adalah satu giliran percakapan yang dikirim ulang sebagai konteks.
type GeminiTurn struct {
	Bot  bool
	Text string
}

// Generate mengirim instruksi sistem + percakapan lalu mengembalikan teks
// jawaban. Model dicoba berurutan: bila model utama sibuk atau hilang, model
// cadangan dipakai. Pemotongan topik dilakukan di ChatService, bukan di sini.
func (s *GeminiService) Generate(ctx context.Context, system string, history []GeminiTurn, prompt string) (string, error) {
	contents := make([]geminiContent, 0, len(history)+1)
	for _, h := range history {
		role := "user"
		if h.Bot {
			role = "model"
		}
		contents = append(contents, geminiContent{Role: role, Parts: []geminiPart{{Text: h.Text}}})
	}
	contents = append(contents, geminiContent{Role: "user", Parts: []geminiPart{{Text: prompt}}})

	body := geminiRequest{
		SystemInstruction: geminiContent{Parts: []geminiPart{{Text: system}}},
		Contents:          contents,
	}
	body.GenerationConfig.Temperature = s.temperature
	body.GenerationConfig.TopP = 0.8
	body.GenerationConfig.TopK = 20
	body.GenerationConfig.MaxOutputTokens = s.maxTokens
	// Potong bila model mulai menulis blok kode atau beralih bahasa.
	body.GenerationConfig.StopSequences = []string{"```", "###"}

	raw, err := json.Marshal(body)
	if err != nil {
		return "", err
	}

	// Coba model terakhir yang berhasil lebih dulu, lalu sisanya.
	urutan := s.urutanModel()
	var errTerakhir error
	for _, model := range urutan {
		teks, err := s.kirim(ctx, model, raw)
		if err == nil {
			s.tandaiBerhasil(model)
			return teks, nil
		}
		errTerakhir = err
		if ctx.Err() != nil {
			break
		}
	}
	if errTerakhir == nil {
		errTerakhir = fmt.Errorf("tidak ada model Gemini yang tersedia")
	}
	return "", errTerakhir
}

func (s *GeminiService) urutanModel() []string {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.aktif <= 0 || s.aktif >= len(s.models) {
		return s.models
	}
	out := make([]string, 0, len(s.models))
	out = append(out, s.models[s.aktif])
	out = append(out, s.models[:s.aktif]...)
	out = append(out, s.models[s.aktif+1:]...)
	return out
}

func (s *GeminiService) tandaiBerhasil(model string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	for i, m := range s.models {
		if m == model {
			s.aktif = i
			return
		}
	}
}

func (s *GeminiService) kirim(ctx context.Context, model string, raw []byte) (string, error) {
	endpoint := fmt.Sprintf("%s/models/%s:generateContent", s.baseURL, url.PathEscape(model))
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(raw))
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("x-goog-api-key", s.apiKey)

	res, err := s.client.Do(req)
	if err != nil {
		return "", err
	}
	defer res.Body.Close()

	payload, err := io.ReadAll(io.LimitReader(res.Body, 1<<20))
	if err != nil {
		return "", err
	}

	var parsed geminiResponse
	if err := json.Unmarshal(payload, &parsed); err != nil {
		return "", fmt.Errorf("respons Gemini tidak valid")
	}
	if res.StatusCode != http.StatusOK || parsed.Error != nil {
		msg := "permintaan ke Gemini gagal"
		if parsed.Error != nil && parsed.Error.Message != "" {
			msg = parsed.Error.Message
		}
		return "", fmt.Errorf("%s", msg)
	}
	if parsed.PromptFeedback.BlockReason != "" {
		return "", nil
	}
	if len(parsed.Candidates) == 0 {
		return "", nil
	}

	var out strings.Builder
	for _, part := range parsed.Candidates[0].Content.Parts {
		out.WriteString(part.Text)
	}
	return out.String(), nil
}
