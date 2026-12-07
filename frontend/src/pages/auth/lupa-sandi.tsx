import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, KeyRound, Mail, ShieldCheck } from 'lucide-react'
import { Btn, Input } from '@/components/ui'
import { supabase } from '@/lib/supabase'
import { AuthShell } from './auth-shell'
import { isValidEmail, isRateLimitError, OTP_LENGTH, RESET_EMAIL_KEY } from './reset-password-helpers'

/**
 * Langkah 1 dari 3: minta kode OTP ke email lewat
 * `supabase.auth.resetPasswordForEmail`.
 *
 * Pesan hasil selalu generik agar keberadaan email tidak bisa ditebak.
 */
export function LupaSandi() {
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const value = email.trim().toLowerCase()
    if (!isValidEmail(value)) return setErr('Masukkan alamat email yang valid')

    setErr('')
    setLoading(true)
    try {
      const base = import.meta.env.BASE_URL.replace(/\/$/, '')
      const { error } = await supabase.auth.resetPasswordForEmail(value, {
        redirectTo: `${window.location.origin}${base}/verifikasi-otp`,
      })

      // Email tak terdaftar tidak menghasilkan error (anti-enumerasi), tetapi
      // rate limit tetap perlu pesan ramah.
      if (error && isRateLimitError(error)) {
        setErr('Terlalu banyak permintaan. Tunggu beberapa menit lalu coba lagi.')
        return
      }
      if (error) {
        setErr('Gagal mengirim kode. Periksa koneksi lalu coba lagi.')
        return
      }

      try {
        sessionStorage.setItem(RESET_EMAIL_KEY, value)
      } catch {
        // sessionStorage tidak tersedia: email tetap dibawa lewat state router.
      }
      nav('/verifikasi-otp', { replace: true, state: { email: value } })
    } catch {
      setErr('Gagal mengirim kode. Periksa koneksi lalu coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell>
      <span className="w-12 h-12 rounded-2xl bg-primary-light text-primary flex items-center justify-center"><KeyRound /></span>
      <h2 className="text-2xl font-extrabold mt-4">Lupa Kata Sandi</h2>
      <p className="text-muted mt-1 mb-5">
        Masukkan email terdaftar. Kami akan mengirim kode {OTP_LENGTH} digit untuk mengatur kata sandi baru.
      </p>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input
          label="Email Terdaftar"
          type="email"
          value={email}
          onChange={(e) => { setEmail(e.target.value); setErr('') }}
          error={err}
          icon={<Mail size={18} />}
          autoComplete="email"
          inputMode="email"
          placeholder="contoh: rina.aulia@siswa.smkn2indramayu.sch.id"
        />
        <Btn type="submit" full loading={loading} icon={<ShieldCheck size={18} />}>
          Kirim Kode
        </Btn>
      </form>
      <p className="text-xs text-muted mt-4">
        Demi keamanan, kami tidak memberi tahu apakah sebuah email terdaftar.
      </p>
      <Link to="/login" className="flex items-center justify-center gap-2 mt-5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft size={16} />Kembali ke halaman masuk
      </Link>
    </AuthShell>
  )
}
