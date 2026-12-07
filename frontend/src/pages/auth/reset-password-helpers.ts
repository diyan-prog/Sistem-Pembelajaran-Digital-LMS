/**
 * Aturan dan helper untuk alur "Lupa Kata Sandi" berbasis OTP email.
 * Dipisah dari komponen agar validasi mudah diuji dan dipakai ulang.
 */

/** Kunci sessionStorage untuk membawa email antarhalaman. Hanya email. */
export const RESET_EMAIL_KEY = 'spd-reset-email'

/**
 * Penanda bahwa verifikasi OTP sukses di tab ini. Dipakai agar halaman
 * atur sandi baru tidak bisa dibuka hanya karena ada sesi login biasa.
 */
export const RECOVERY_OK_KEY = 'spd-recovery-ok'

/** Tandai sesi pemulihan aktif. Aman bila sessionStorage tidak tersedia. */
export function markRecoverySession(): void {
  try {
    sessionStorage.setItem(RECOVERY_OK_KEY, '1')
  } catch {
    // Mode privat: penjagaan tetap berjalan lewat state navigasi.
  }
}

/** True bila tab ini baru menyelesaikan verifikasi OTP. */
export function hasRecoverySession(): boolean {
  try {
    return sessionStorage.getItem(RECOVERY_OK_KEY) === '1'
  } catch {
    return false
  }
}

/** Hapus penanda setelah sandi berhasil diubah. */
export function clearRecoverySession(): void {
  try {
    sessionStorage.removeItem(RECOVERY_OK_KEY)
    sessionStorage.removeItem(RESET_EMAIL_KEY)
  } catch {
    // Abaikan bila sessionStorage tidak tersedia.
  }
}

export const OTP_LENGTH = (() => {
  // Panjang kode mengikuti setelan "Email OTP Length" di dashboard Supabase
  // (Auth > Sign In / Providers > Email). Default project ini 8 digit.
  const raw = Number(import.meta.env.VITE_OTP_LENGTH ?? 8)
  if (!Number.isFinite(raw)) return 8
  return Math.min(10, Math.max(6, Math.trunc(raw)))
})()

export const MAX_OTP_ATTEMPTS = 5
export const RESEND_COOLDOWN_SECONDS = 60
export const MIN_PASSWORD_LENGTH = 8

/** Validasi email sederhana: ada karakter, satu '@', dan domain bertitik. */
export function isValidEmail(value: string): boolean {
  return /^\S+@\S+\.\S+$/.test(value.trim())
}

/** Kode OTP harus tepat 6 digit angka. */
export function isValidOtp(value: string): boolean {
  return new RegExp(`^\\d{${OTP_LENGTH}}$`).test(value)
}

/**
 * Validasi kata sandi baru. Mengembalikan pesan error pertama,
 * atau null bila valid.
 */
export function validateNewPassword(password: string, confirm: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter`
  }
  if (confirm !== password) {
    return 'Konfirmasi kata sandi tidak sama'
  }
  return null
}

/** Skor kekuatan sandi 0–4 (sama dengan indikator pada PasswordForm). */
export function passwordStrength(password: string): number {
  let score = 0
  if (password.length >= 8) score += 1
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1
  if (/\d/.test(password)) score += 1
  if (/[^A-Za-z0-9]/.test(password)) score += 1
  return score
}

export const STRENGTH_LABELS = ['Sangat lemah', 'Lemah', 'Cukup', 'Kuat', 'Sangat kuat']
export const STRENGTH_COLORS = ['bg-gray-300', 'bg-danger', 'bg-warn', 'bg-accent', 'bg-primary']

/** Pesan ramah untuk error rate limit Supabase. */
export function isRateLimitError(err: unknown): boolean {
  const e = err as { status?: number; code?: string; error_code?: string; message?: string } | null
  if (!e) return false
  if (e.status === 429) return true
  const code = e.code ?? e.error_code ?? ''
  if (code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit') return true
  return /rate limit|too many|terlalu banyak/i.test(e.message ?? '')
}
