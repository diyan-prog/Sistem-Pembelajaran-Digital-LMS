import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Loader2, ShieldCheck } from 'lucide-react'
import { Btn, cn } from '@/components/ui'
import { supabase } from '@/lib/supabase'
import { AuthShell } from './auth-shell'
import {
  isRateLimitError,
  isValidOtp,
  markRecoverySession,
  MAX_OTP_ATTEMPTS,
  OTP_LENGTH,
  RESEND_COOLDOWN_SECONDS,
  RESET_EMAIL_KEY,
} from './reset-password-helpers'

/**
 * Langkah 2 dari 3: verifikasi kode OTP (panjang mengikuti setelan Supabase)
 * `supabase.auth.verifyOtp({ type: 'recovery' })`.
 *
 * Sesi pemulihan baru aktif setelah verifikasi sukses.
 */
export function VerifikasiOtp() {
  const nav = useNavigate()
  const location = useLocation()
  const stateEmail = (location.state as { email?: string } | null)?.email
  const [email] = useState(() => {
    if (stateEmail) return stateEmail
    try {
      return sessionStorage.getItem(RESET_EMAIL_KEY) ?? ''
    } catch {
      return ''
    }
  })

  const [digits, setDigits] = useState<string[]>(() => Array(OTP_LENGTH).fill(''))
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)
  const [timer, setTimer] = useState(RESEND_COOLDOWN_SECONDS)
  const [attempts, setAttempts] = useState(0)
  const [locked, setLocked] = useState(false)
  const inputs = useRef<Array<HTMLInputElement | null>>([])

  // Tanpa email dari langkah 1, halaman ini tidak boleh dipakai.
  useEffect(() => {
    if (!email) nav('/lupa-sandi', { replace: true })
  }, [email, nav])

  // Hitung mundur tombol kirim ulang.
  useEffect(() => {
    if (timer <= 0) return
    const t = window.setTimeout(() => setTimer((v) => v - 1), 1000)
    return () => window.clearTimeout(t)
  }, [timer])

  const code = digits.join('')

  const setDigit = (index: number, raw: string) => {
    setErr('')
    const only = raw.replace(/\D/g, '')
    if (!only) {
      setDigits((prev) => prev.map((d, i) => (i === index ? '' : d)))
      return
    }
    setDigits((prev) => {
      const next = [...prev]
      for (let k = 0; k < only.length && index + k < OTP_LENGTH; k += 1) next[index + k] = only[k]
      return next
    })
    const target = Math.min(index + only.length, OTP_LENGTH - 1)
    inputs.current[target]?.focus()
  }

  const onKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      e.preventDefault()
      inputs.current[index - 1]?.focus()
      setDigits((prev) => prev.map((d, i) => (i === index - 1 ? '' : d)))
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputs.current[index - 1]?.focus()
    } else if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      inputs.current[index + 1]?.focus()
    }
  }

  const onPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH)
    if (!pasted) return
    e.preventDefault()
    setErr('')
    setDigits(Array.from({ length: OTP_LENGTH }, (_, i) => pasted[i] ?? ''))
    inputs.current[Math.min(pasted.length, OTP_LENGTH) - 1]?.focus()
  }

  const verify = async (e: React.FormEvent) => {
    e.preventDefault()
    if (locked) return setErr('Terlalu banyak kode salah. Minta kode baru.')
    if (!isValidOtp(code)) return setErr(`Masukkan kode ${OTP_LENGTH} digit`)

    setErr('')
    setInfo('')
    setLoading(true)
    try {
      const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'recovery' })
      if (!error) {
        markRecoverySession()
        nav('/atur-sandi-baru', { replace: true, state: { email } })
        return
      }

      const supabaseCode = (error as { code?: string }).code ?? ''
      const message = (error.message ?? '').toLowerCase()
      if (isRateLimitError(error)) {
        setErr('Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.')
      } else if (supabaseCode === 'otp_expired' || message.includes('expired')) {
        setErr('Kode sudah kedaluwarsa. Minta kode baru.')
      } else {
        const next = attempts + 1
        setAttempts(next)
        if (next >= MAX_OTP_ATTEMPTS) {
          setLocked(true)
          setErr('Terlalu banyak kode salah. Minta kode baru.')
        } else {
          setErr(`Kode salah. Sisa ${MAX_OTP_ATTEMPTS - next} percobaan.`)
        }
      }
    } catch {
      setErr('Gagal memverifikasi kode. Periksa koneksi lalu coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  const resend = async () => {
    if (loading || timer > 0) return
    setErr('')
    setInfo('')
    setLoading(true)
    try {
      const base = import.meta.env.BASE_URL.replace(/\/$/, '')
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}${base}/verifikasi-otp`,
      })
      if (error && isRateLimitError(error)) {
        setErr('Terlalu banyak permintaan. Tunggu beberapa menit lalu coba lagi.')
        return
      }
      if (error) {
        setErr('Gagal mengirim ulang kode. Periksa koneksi lalu coba lagi.')
        return
      }
      setDigits(Array(OTP_LENGTH).fill(''))
      setAttempts(0)
      setLocked(false)
      setTimer(RESEND_COOLDOWN_SECONDS)
      setInfo('Jika email terdaftar, kode baru telah dikirim.')
      inputs.current[0]?.focus()
    } catch {
      setErr('Gagal mengirim ulang kode. Periksa koneksi lalu coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  if (!email) {
    return (
      <AuthShell>
        <div className="flex items-center gap-2 text-sm font-semibold text-muted">
          <Loader2 size={18} className="animate-spin" />Mengalihkan...
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell>
      <span className="w-12 h-12 rounded-2xl bg-primary-light text-primary flex items-center justify-center"><ShieldCheck /></span>
      <h2 className="text-2xl font-extrabold mt-4">Verifikasi Kode</h2>
      <p className="text-muted mt-1 mb-4">
        Masukkan kode {OTP_LENGTH} digit yang dikirim ke <b className="text-ink break-all">{email}</b>.
      </p>

      <div className="mb-4 px-3.5 py-2.5 text-xs text-accent bg-primary-light/60 border border-primary/15 rounded-xl">
        Jika email terdaftar, kode telah dikirim.
      </div>

      {info && (
        <div className="mb-4 px-3.5 py-2.5 text-xs text-ok bg-emerald-50 border border-emerald-200 rounded-xl">{info}</div>
      )}
      {err && (
        <div role="alert" className="mb-4 px-3.5 py-2.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl">{err}</div>
      )}

      <form onSubmit={verify} className="space-y-4" noValidate>
        <div onPaste={onPaste} className="flex items-center gap-1 sm:gap-2">
          {digits.map((digit, i) => (
            <input
              key={i}
              ref={(el) => { inputs.current[i] = el }}
              value={digit}
              onChange={(e) => setDigit(i, e.target.value)}
              onKeyDown={(e) => onKeyDown(i, e)}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={1}
              autoFocus={i === 0}
              aria-label={`Digit ke-${i + 1}`}
              disabled={locked || loading}
              className={cn(
                'flex-1 basis-0 min-w-0 h-12 sm:h-14 px-0 rounded-xl border bg-white text-center text-lg sm:text-2xl font-extrabold text-ink outline-none transition focus:ring-4 focus:ring-primary/20 focus:border-primary disabled:opacity-50',
                err ? 'border-danger' : 'border-line',
              )}
            />
          ))}
        </div>

        <Btn type="submit" full loading={loading} disabled={locked || code.length < OTP_LENGTH} icon={<ShieldCheck size={18} />}>
          Verifikasi
        </Btn>
      </form>

      <div className="mt-4 space-y-3">
        <Btn type="button" variant="outline" full disabled={timer > 0 || loading} onClick={resend}>
          {timer > 0 ? `Kirim ulang kode (${timer} detik)` : 'Kirim ulang kode'}
        </Btn>
        <Link
          to="/lupa-sandi"
          className="block text-center text-sm font-semibold text-muted hover:text-ink"
        >
          Ubah alamat email
        </Link>
      </div>

      <Link to="/login" className="flex items-center justify-center gap-2 mt-5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft size={16} />Kembali ke halaman masuk
      </Link>
    </AuthShell>
  )
}
