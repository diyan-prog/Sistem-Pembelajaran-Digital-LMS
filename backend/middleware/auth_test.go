package middleware

import (
	"encoding/base64"
	"testing"
)

func tokenWithAlg(alg string) string {
	header := base64.RawURLEncoding.EncodeToString([]byte(`{"alg":"` + alg + `","typ":"JWT"}`))
	return header + ".payload.signature"
}

func TestIsHMAC(t *testing.T) {
	cases := []struct {
		name  string
		token string
		want  bool
	}{
		{"HS256", tokenWithAlg("HS256"), true},
		{"HS512", tokenWithAlg("HS512"), true},
		{"ES256", tokenWithAlg("ES256"), false},
		{"RS256", tokenWithAlg("RS256"), false},
		{"bukan jwt", "bukan-token", false},
		{"header rusak", "!!!.payload.signature", false},
	}
	for _, tc := range cases {
		if got := isHMAC(tc.token); got != tc.want {
			t.Errorf("%s: isHMAC() = %v, want %v", tc.name, got, tc.want)
		}
	}
}
