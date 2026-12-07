import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff, Loader2, Lock } from 'lucide-react'
import { Btn, Field, cn } from '@/components/ui'
import { inputCls } from '@/components/ui/input-class'
import { useApp } from '@/context'
import { supabase } from '@/lib/supabase'
import { AuthShell } from './auth-shell'
import {
  clearRecoverySession,
  hasRecoverySession,
  isRateLimitError,
  markRecoverySession,
  passwordStrength,
  STRENGTH_COLORS,
  STRENGTH_LABELS,
  validateNewPassword,
} from './reset-password-helpers'

function updateErrorMessage(err: unknown): string {
  const e = err as { message?: string } | null
  if (isRateLimitError(err)) return 'Terlalu banyak permintaan. Tunggu beberapa menit lalu coba lagi.'
  const message = (e?.message ?? '').toLowerCase()
  if (message.includes('weak') || message.includes('at least') || message.includes('password should')) {
    return 'Kata sandi terlalu lemah. Gunakan minimal 8 karakter dengan huruf dan angka.'
  }
  if (message.includes('same') || message.includes('different')) {
    return 'Kata sandi baru harus berbeda dari kata sandi lama.'
  }
  return 'Gagal menyimpan kata sandi. Coba lagi.'
}

/**
 * Langkah 3 dari 3: atur kata sandi baru lewat
 * `supabase.auth.updateUser({ password })`.
 *
 * Hanya bisa dibuka bila sesi pemulihan (hasil verifikasi OTP) masih aktif.
 */
export function AturSandiBaru() {
  const nav = useNavigate()
  const { toast, logout } = useApp()
  const [checking, setChecking] = useState(true)
  const [hasSession, setHasSession] = useState(false)

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)
  // Mencegah penjaga sesi mengalihkan halaman setelah sandi berhasil diubah.
  const done = useRef(false)

  useEffect(() => {
    let active = true
    const accept = (session: unknown) => {
      if (!active) return
      // Sesi login biasa tidak cukup: butuh penanda verifikasi OTP di tab ini,
      // atau event pemulihan dari Supabase.
      setHasSession(!!session && (hasRecoverySession() || !!done.current))
      setChecking(false)
    }

    supabase.auth.getSession().then(({ data: { session } }) => accept(session))

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') markRecoverySession()
      accept(session)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  // Tanpa verifikasi OTP, paksa kembali ke langkah 1.
  useEffect(() => {
    if (!checking && !hasSession && !done.current) nav('/lupa-sandi', { replace: true })
  }, [checking, hasSession, nav])

  const score = passwordStrength(password)
  const showStrength = password.length > 0

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const validation = validateNewPassword(password, confirm)
    if (validation) return setErr(validation)

    setErr('')
    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()

      const { error } = await supabase.auth.updateUser({ password })
      if (error) {
        setErr(updateErrorMessage(error))
        return
      }

      // Selesaikan penanda wajib ganti sandi bila kolomnya ada.
      // Bila kolom tidak ada, PostgREST mengembalikan error dan kita lewati.
      if (user?.id) {
        await supabase.from('profiles').update({ wajib_ganti_sandi: false }).eq('id', user.id)
        await supabase.from('profiles').update({ must_change_password: false }).eq('id', user.id)
      }

      done.current = true
      await supabase.auth.signOut()
      clearRecoverySession()
      logout()
      toast('Kata sandi berhasil diubah, silakan masuk.')
      nav('/login', { replace: true })
    } catch {
      setErr('Gagal menyimpan kata sandi. Coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  if (checking || !hasSession) {
    return (
      <AuthShell>
        <div className="flex items-center gap-2 text-sm font-semibold text-muted">
          <Loader2 size={18} className="animate-spin" />
          {checking ? 'Memeriksa sesi pemulihan...' : 'Sesi tidak ditemukan, mengalihkan...'}
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell>
      <span className="w-12 h-12 rounded-2xl bg-primary-light text-primary flex items-center justify-center"><Lock /></span>
      <h2 className="text-2xl font-extrabold mt-4">Atur Kata Sandi Baru</h2>
      <p className="text-muted mt-1 mb-5">
        Minimal 8 karakter. Gunakan kombinasi huruf besar, kecil, angka, dan simbol agar akunmu aman.
      </p>

      {err && (
        <div role="alert" className="mb-4 px-3.5 py-2.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl">
          {err}
        </div>
      )}

      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Kata Sandi Baru">
          <div className="relative">
            <input
              type={show ? 'text' : 'password'}
              value={password}
              onChange={(e) => { setPassword(e.target.value); setErr('') }}
              autoComplete="new-password"
              placeholder="••••••••"
              className={cn(inputCls(!!err), 'pr-11')}
            />
            <button
              type="button"
              aria-label={show ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
              onClick={() => setShow(!show)}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-ink"
            >
              {show ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          {showStrength && (
            <div className="mt-2">
              <div className="flex gap-1.5">
                {[1, 2, 3, 4].map((i) => (
                  <span key={i} className={cn('h-1.5 flex-1 rounded-full', i <= score ? STRENGTH_COLORS[score] : 'bg-gray-200')} />
                ))}
              </div>
              <div className="text-xs mt-1 text-muted">Kekuatan: <b className="text-ink">{STRENGTH_LABELS[password ? score : 0]}</b></div>
            </div>
          )}
        </Field>

        <Field label="Konfirmasi Kata Sandi Baru">
          <div className="relative">
            <input
              type={show ? 'text' : 'password'}
              value={confirm}
              onChange={(e) => { setConfirm(e.target.value); setErr('') }}
              autoComplete="new-password"
              placeholder="••••••••"
              className={cn(inputCls(!!err), 'pr-11')}
            />
            <button
              type="button"
              aria-label={show ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
              onClick={() => setShow(!show)}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-ink"
            >
              {show ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </Field>

        <Btn type="submit" full loading={loading} icon={<Lock size={18} />}>
          Simpan
        </Btn>
      </form>

      <Link to="/login" className="flex items-center justify-center gap-2 mt-5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft size={16} />Kembali ke halaman masuk
      </Link>
    </AuthShell>
  )
}
