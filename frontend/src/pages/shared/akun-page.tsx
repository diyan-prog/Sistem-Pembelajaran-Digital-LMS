import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Camera, Info, LogOut, Mail, User } from 'lucide-react'
import { Avatar, Btn, Card, cn, isRO } from '@/components/ui'
import { useApp, useRole } from '@/context'
import { updateProfile } from '@/services/profil'
import { PasswordForm } from '@/pages/auth'

type AkunTab = 'profil' | 'sandi' | 'drive'

export function AkunPage() {
  const { role, userData } = useRole()
  const { toast, refreshUser, logout, confirm } = useApp()
  const nav = useNavigate()
  const ro = isRO(role)

  const [tab, setTab] = useState<AkunTab>('profil')
  const [f, setF] = useState({
    nama: userData?.full_name || '',
    email: userData?.email || '',
    hp: (userData?.hp || '').replace(/^\+?62/, ''),
    jk: (userData?.jk as 'L' | 'P') || 'L',
    alamat: userData?.alamat || '',
  })
  const [e, setE] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  const reset = () => {
    setF({
      nama: userData?.full_name || '',
      email: userData?.email || '',
      hp: (userData?.hp || '').replace(/^\+?62/, ''),
      jk: (userData?.jk as 'L' | 'P') || 'L',
      alamat: userData?.alamat || '',
    })
    setE({})
  }

  const save = async (ev: React.FormEvent) => {
    ev.preventDefault()
    const x: Record<string, string> = {}
    if (f.nama.trim().length < 3) x.nama = 'Nama minimal 3 karakter'
    if (f.hp && !/^[0-9-]{8,}$/.test(f.hp)) x.hp = 'Nomor handphone tidak valid'
    setE(x)
    if (Object.keys(x).length) return

    setSaving(true)
    try {
      await updateProfile(userData?.id, {
        full_name: f.nama.trim(),
        hp: f.hp ? `0${f.hp.replace(/^0+/, '')}` : '',
        alamat: f.alamat,
      })
      await refreshUser()
      toast('Data diri berhasil disimpan')
    } catch (err: any) {
      toast(err.message || 'Gagal menyimpan data', 'err')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="grid lg:grid-cols-[235px_1fr] gap-6 items-start">
      {/* Left Sidebar */}
      <div className="space-y-5">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-muted px-3.5 mb-1.5">
            Profil
          </div>
          <nav className="space-y-0.5" aria-label="Pengaturan Profil">
            <button
              type="button"
              onClick={() => setTab('profil')}
              className={cn(
                'w-full text-left px-3.5 py-2.5 rounded-xl text-[13.5px] transition-colors',
                tab === 'profil'
                  ? 'bg-indigo-50 text-indigo-700 font-bold'
                  : 'text-ink/80 font-medium hover:bg-gray-100'
              )}
            >
              Data Diri
            </button>
            <button
              type="button"
              onClick={() => setTab('sandi')}
              className={cn(
                'w-full text-left px-3.5 py-2.5 rounded-xl text-[13.5px] transition-colors',
                tab === 'sandi'
                  ? 'bg-indigo-50 text-indigo-700 font-bold'
                  : 'text-ink/80 font-medium hover:bg-gray-100'
              )}
            >
              Ubah Kata Sandi
            </button>
          </nav>
        </div>

        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-muted px-3.5 mb-1.5">
            Integrasi
          </div>
          <nav className="space-y-0.5" aria-label="Integrasi Akun">
            <button
              type="button"
              onClick={() => setTab('drive')}
              className={cn(
                'w-full text-left px-3.5 py-2.5 rounded-xl text-[13.5px] transition-colors',
                tab === 'drive'
                  ? 'bg-indigo-50 text-indigo-700 font-bold'
                  : 'text-ink/80 font-medium hover:bg-gray-100'
              )}
            >
              Google Drive
            </button>
          </nav>
        </div>

        <div className="pt-2 border-t border-line">
          <button
            type="button"
            onClick={() =>
              confirm({
                title: 'Keluar dari Akun?',
                message: 'Sesi Anda akan diakhiri dan kembali ke halaman masuk.',
                okLabel: 'Keluar',
                danger: true,
                onOk: () => {
                  logout()
                  nav('/login')
                },
              })
            }
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13.5px] font-bold text-danger hover:bg-red-50 transition-colors"
          >
            <LogOut size={16} />
            Keluar
          </button>
        </div>
      </div>

      {/* Main Content Card */}
      <Card className="!p-6 sm:!p-8">
        {tab === 'profil' && (
          <form onSubmit={save} className="space-y-5">
            <h2 className="text-base font-extrabold text-[#0B3D5F]">
              Pengaturan Data Diri
            </h2>

            {/* Foto Profil */}
            <div>
              <div className="text-xs font-semibold text-primary mb-2.5">Foto Profil</div>
              <div className="relative inline-block group">
                <Avatar name={f.nama || userData?.full_name || 'User'} size={112} />
                <button
                  type="button"
                  onClick={() => toast('Fitur unggah foto dalam pengembangan', 'info')}
                  aria-label="Ubah foto profil"
                  className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-white border border-line shadow-sm flex items-center justify-center text-muted hover:text-primary transition-colors"
                >
                  <Camera size={15} />
                </button>
              </div>
            </div>

            {/* Nama Lengkap */}
            <div>
              <label className="block text-xs font-semibold text-primary mb-1.5">
                Nama Lengkap
              </label>
              <div className="relative">
                <User
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
                />
                <input
                  value={f.nama}
                  disabled={ro}
                  onChange={(ev) => {
                    setF({ ...f, nama: ev.target.value })
                    setE((prev) => ({ ...prev, nama: '' }))
                  }}
                  placeholder="Masukkan nama lengkap"
                  className={cn(
                    'w-full h-11 rounded-xl border bg-white pl-10 pr-3.5 text-sm outline-none transition focus:ring-4 focus:ring-primary/15 focus:border-primary disabled:bg-gray-100 disabled:text-muted',
                    e.nama ? 'border-danger' : 'border-line'
                  )}
                />
              </div>
              {e.nama && <p className="text-danger text-xs mt-1 font-semibold">{e.nama}</p>}
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-primary mb-1.5">
                Email
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
                />
                <input
                  value={f.email}
                  disabled
                  className="w-full h-11 rounded-xl border border-line bg-gray-100 pl-10 pr-3.5 text-sm text-muted outline-none"
                />
              </div>
            </div>

            {/* No. Handphone */}
            <div>
              <label className="block text-xs font-semibold text-primary mb-1.5">
                No. Handphone
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted select-none">
                  +62
                </span>
                <input
                  value={f.hp}
                  disabled={ro}
                  onChange={(ev) => {
                    setF({ ...f, hp: ev.target.value.replace(/[^\d-]/g, '') })
                    setE((prev) => ({ ...prev, hp: '' }))
                  }}
                  placeholder="81234567890"
                  className={cn(
                    'w-full h-11 rounded-xl border bg-white pl-12 pr-3.5 text-sm outline-none transition focus:ring-4 focus:ring-primary/15 focus:border-primary disabled:bg-gray-100 disabled:text-muted',
                    e.hp ? 'border-danger' : 'border-line'
                  )}
                />
              </div>
              {e.hp && <p className="text-danger text-xs mt-1 font-semibold">{e.hp}</p>}
            </div>

            {/* Jenis Kelamin */}
            <div>
              <span className="block text-xs font-semibold text-primary mb-2">
                Jenis Kelamin
              </span>
              <div className="flex items-center gap-6">
                {[
                  { v: 'L' as const, l: 'Laki - laki' },
                  { v: 'P' as const, l: 'Perempuan' },
                ].map((opt) => {
                  const checked = f.jk === opt.v
                  return (
                    <label
                      key={opt.v}
                      className={cn(
                        'inline-flex items-center gap-2 text-sm font-semibold cursor-pointer select-none',
                        ro && 'opacity-70 cursor-not-allowed'
                      )}
                    >
                      <input
                        type="radio"
                        name="jk"
                        value={opt.v}
                        checked={checked}
                        disabled={ro}
                        onChange={() => setF({ ...f, jk: opt.v })}
                        className="sr-only"
                      />
                      <span
                        className={cn(
                          'w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors',
                          checked ? 'border-primary' : 'border-gray-300'
                        )}
                      >
                        {checked && <span className="w-2 h-2 rounded-full bg-primary" />}
                      </span>
                      <span className="text-ink">{opt.l}</span>
                    </label>
                  )
                })}
              </div>
            </div>

            {/* Bottom Actions */}
            {ro ? (
              <p className="text-sm text-muted flex items-center gap-2 pt-2">
                <Info size={16} /> Data diri dikelola oleh Tata Usaha.
              </p>
            ) : (
              <div className="flex items-center justify-end gap-3 pt-4">
                <Btn type="button" variant="ghost" onClick={reset}>
                  Batal
                </Btn>
                <Btn type="submit" loading={saving}>
                  Simpan
                </Btn>
              </div>
            )}
          </form>
        )}

        {tab === 'sandi' && (
          <div className="max-w-md">
            <h2 className="text-base font-extrabold text-[#0B3D5F] mb-5">
              Ubah Kata Sandi
            </h2>
            <PasswordForm onDone={() => toast('Kata sandi berhasil diubah')} />
          </div>
        )}

        {tab === 'drive' && (
          <div className="max-w-lg space-y-4">
            <h2 className="text-base font-extrabold text-[#0B3D5F]">
              Integrasi Google Drive
            </h2>
            <p className="text-sm text-muted leading-relaxed">
              Hubungkan akun Google Anda untuk melampirkan berkas langsung dari Google Drive saat
              mengumpulkan tugas atau mengunggah materi.
            </p>
            <div className="border border-line rounded-xl p-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-bold text-ink">Akun Google</div>
                <div className="text-xs text-muted mt-0.5">
                  {userData?.email || 'Belum terhubung'}
                </div>
              </div>
              <Btn
                variant="outline"
                onClick={() => toast('Integrasi Google Drive sedang disiapkan', 'info')}
              >
                Hubungkan
              </Btn>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}
