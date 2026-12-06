import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { Logo } from '@/components/layouts';
import { resolveRole, homePath, isInactiveStatus, type Role } from '@/lib/roles';
import { useApp } from '@/context';
import { supabase } from '@/lib/supabase';
import { getMeGo, identifyLogin, type MeGo } from '@/services/api-go';
import PageLoader from '@/components/loaders/PageLoader';

/**
 * Supabase membalas 400 dengan error_code berbeda-beda. Pesannya perlu
 * dibedakan agar pengguna tahu harus apa: salah kata sandi, email belum
 * dikonfirmasi, akun diblokir, atau terlalu sering mencoba.
 */
function loginErrorMessage(err: any): string {
  const code = err?.code ?? err?.error_code ?? '';
  const status = err?.status ?? null;
  if (status === 429 || code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit') {
    return 'Terlalu banyak percobaan masuk. Tunggu beberapa menit lalu coba lagi.';
  }
  if (code === 'email_not_confirmed') return 'Email belum dikonfirmasi. Hubungi Tata Usaha.';
  if (code === 'user_banned') return 'Akun diblokir. Hubungi Tata Usaha.';
  if (code === 'signup_disabled') return 'Pendaftaran akun dinonaktifkan. Hubungi Tata Usaha.';
  if (code === 'validation_failed') return 'Format email/identitas tidak valid. Periksa kembali.';
  return 'Email/username/NISN/NIP atau kata sandi salah.';
}

function profileFromUser(user: any, role: Role) {
  const meta = user?.user_metadata ?? {};
  return {
    id: user?.id ?? null,
    full_name: meta.nama_lengkap ?? user?.email ?? 'Pengguna',
    email: user?.email ?? null,
    role,
  };
}

export function Login() {
  const { login, role: currentRole, authReady } = useApp();
  const nav = useNavigate();

  // Sesi yang masih berlaku selalu diarahkan ke beranda perannya. Pemeriksaan
  // sesi dipusatkan di AppProvider agar tidak ada dua sumber kebenaran.
  useEffect(() => {
    if (authReady && currentRole) nav(homePath(currentRole), { replace: true });
  }, [authReady, currentRole, nav]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return setError('Email/username dan kata sandi wajib diisi');
    setError('');
    setLoading(true);
    try {
      // Kolom login menerima email, username, atau NIS/NIP. Supabase Auth hanya
      // mengerti email, jadi identifier dipetakan dulu lewat backend.
      const ident = email.trim();
      const resolved = ident.includes('@') ? ident : await identifyLogin(ident);
      const { data, error: err } = await supabase.auth.signInWithPassword({ email: resolved, password });
      if (err || !data.user) {
        // Supabase membalas 400 invalid_credentials untuk email/NIS tak dikenal
        // maupun kata sandi salah. Detail asli hanya masuk console agar penyebab
        // (email kosong, rate limit 429, kredensial) bisa dibedakan saat debug.
        console.error('[login] gagal masuk', {
          identifier: ident,
          email: resolved,
          status: (err as any)?.status ?? null,
          code: (err as any)?.code ?? (err as any)?.error_code ?? null,
          message: err?.message ?? null,
        });
        throw new Error(loginErrorMessage(err));
      }
      let profile: MeGo | null = null;
      try { profile = await getMeGo(data.session?.access_token); } catch {}
      const r = resolveRole(profile, data.user);
      if (!r) { await supabase.auth.signOut(); throw new Error('Akun belum memiliki peran. Hubungi Tata Usaha.'); }
      if (isInactiveStatus(profile?.status)) { await supabase.auth.signOut(); throw new Error('Akun dinonaktifkan. Hubungi Tata Usaha.'); }
      login(r, profile ? { ...profile, role: r } : profileFromUser(data.user, r));
      nav(homePath(r), { replace: true });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const googleLogin = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) { setError('Gagal masuk dengan Google'); setLoading(false); }
  };

  if (!authReady) return <PageLoader delay={0} text="Memeriksa sesi..." />;

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row bg-gray-100">
      {/* ---- Mobile Hero Header (< lg) ---- */}
      <div className="lg:hidden relative wave-bg text-white pt-8 pb-16 px-5 text-center overflow-hidden shrink-0">
        <img
          src={`${import.meta.env.BASE_URL}img/baru/halaman-sekolah.jpeg`}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-primary/60 via-primary/75 to-primary" />
        <div className="relative z-10 flex flex-col items-center">
          <div className="rounded-full bg-white/95 p-1.5 shadow-md mb-3">
            <Logo size={44} />
          </div>
          <h1 className="text-lg font-extrabold tracking-tight leading-snug">
            SMK Negeri 2 Indramayu
          </h1>
          <p className="text-xs text-white/80 mt-0.5">
            Sistem Pembelajaran Digital
          </p>
        </div>
      </div>

      {/* ---- Left panel (desktop >= lg) ---- */}
      <div className="hidden lg:flex w-[46%] wave-bg text-white flex-col relative overflow-hidden">
        {/* Photo background */}
        <img
          src={`${import.meta.env.BASE_URL}img/baru/halaman-sekolah.jpeg`}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-primary/95 via-primary/80 to-primary/45" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-primary/90 to-transparent" />

        <div className="relative z-10 flex flex-col justify-between h-full p-10">
          {/* Top */}
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-white/90 p-1 shadow-sm"><Logo size={34} /></div>
            <span className="text-sm font-bold leading-tight opacity-90">SMK Negeri 2<br/>Indramayu</span>
          </div>

          {/* Center */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-white/50 mb-3">Sistem Pembelajaran Digital</p>
            <h1 className="text-[2.4rem] font-extrabold leading-[1.1] tracking-tight">
              Belajar Lebih Mudah,<br/>Kapan Saja.
            </h1>
            <p className="mt-4 text-white/55 text-[15px] leading-relaxed max-w-xs">
              Portal terpadu untuk kelas, ujian, penugasan, dan presensi siswa.
            </p>
          </div>

          {/* Photo card */}
          <div className="rounded-2xl overflow-hidden ring-1 ring-white/15 shadow-lg">
            <img
              src={`${import.meta.env.BASE_URL}img/baru/halaman-sekolah.jpeg`}
              alt="SMK Negeri 2 Indramayu"
              className="w-full h-60 object-cover"
            />
          </div>
        </div>
      </div>

      {/* ---- Right panel / Mobile Card ---- */}
      <div className="flex-1 flex flex-col items-center justify-start lg:justify-center px-4 pb-8 -mt-10 lg:mt-0 lg:p-6 relative z-10">
        <div className="w-full max-w-sm">
          {/* Card */}
          <div className="bg-white rounded-2xl shadow-lg lg:shadow-soft border border-line p-6 sm:p-8">
            <h2 className="text-xl font-extrabold text-ink">Masuk ke Akun</h2>
            <p className="text-xs sm:text-sm text-muted mt-1 mb-5 sm:mb-6">Gunakan email, username, atau NISN/NIP terdaftar.</p>

            {error && (
              <div className="mb-5 px-3.5 py-2.5 text-xs sm:text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">
                {error}
              </div>
            )}

            <form onSubmit={submit} className="space-y-4">
              <label className="block">
                <span className="text-xs sm:text-sm font-semibold mb-1.5 block">Email / Username / NISN / NIP</span>
                <input
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  type="text"
                  autoComplete="username"
                  placeholder="nama@email.com atau NISN"
                  className="w-full h-11 rounded-xl border border-line bg-white px-3.5 text-base sm:text-sm outline-none transition focus:ring-4 focus:ring-primary/20 focus:border-primary"
                />
              </label>

              <label className="block">
                <span className="flex justify-between items-center mb-1.5">
                  <span className="text-xs sm:text-sm font-semibold">Kata Sandi</span>
                  <Link to="/lupa-sandi" className="text-xs font-semibold text-primary hover:underline">Lupa?</Link>
                </span>
                <div className="relative">
                  <input
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    type={showPw ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="w-full h-11 rounded-xl border border-line bg-white px-3.5 pr-11 text-base sm:text-sm outline-none transition focus:ring-4 focus:ring-primary/20 focus:border-primary"
                  />
                  <button
                    type="button"
                    aria-label={showPw ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                    onClick={() => setShowPw(!showPw)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-ink"
                  >
                    {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary-dark transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading && <Loader2 size={16} className="animate-spin" />}
                {loading ? 'Memproses…' : 'Masuk'}
              </button>
            </form>

            {/* Divider */}
            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px bg-line" />
              <span className="text-xs text-muted">atau</span>
              <div className="flex-1 h-px bg-line" />
            </div>

            {/* Google */}
            <button
              type="button"
              onClick={googleLogin}
              disabled={loading}
              className="w-full h-11 rounded-xl border border-line bg-white text-sm font-semibold text-ink hover:bg-gray-50 transition flex items-center justify-center gap-2.5 disabled:opacity-50"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Masuk dengan Google
            </button>
          </div>

          <p className="text-center text-[11px] text-muted mt-5">© 2026 SMK Negeri 2 Indramayu</p>
        </div>
      </div>
    </div>
  );
}
