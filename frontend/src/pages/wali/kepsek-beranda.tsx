import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart3,
  Bell,
  Bot,
  FileText,
  HelpCircle,
  Medal,
  Megaphone,
  Trophy,
  User,
  Users,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, CardTitle, Select } from '@/components/ui'
import { MobileAcademicMenu } from '@/pages/shared'
import { kelas, kelasStat, subjects } from '@/lib/data'

const MENU_AKADEMIK_KEPSEK = [
  { label: 'Statistik', to: '/kepsek/statistik', icon: BarChart3, tone: 'bg-[#EBF4FF] text-[#1D72C2]' },
  { label: 'Laporan', to: '/kepsek/laporan', icon: FileText, tone: 'bg-[#E6F7FA] text-[#0891B2]' },
  { label: 'Data Guru', to: '/kepsek/guru', icon: Users, tone: 'bg-[#E8F8F0] text-[#059669]' },
  { label: 'Pengumuman', to: '/kepsek/pengumuman', icon: Megaphone, tone: 'bg-[#FCE7F3] text-[#DB2777]' },
  { label: 'Notifikasi', to: '/kepsek/notifikasi', icon: Bell, tone: 'bg-[#FFF8E1] text-[#D97706]' },
  { label: 'Panduan', to: '/kepsek/panduan', icon: HelpCircle, tone: 'bg-[#FDECEC] text-[#DC2626]' },
  { label: 'Akun', to: '/kepsek/akun', icon: User, tone: 'bg-[#F3EEFF] text-[#7C3AED]' },
  { label: 'Asisten', to: null, icon: Bot, tone: 'bg-[#EEF2F8] text-[#0B3D5F]' },
] as const

const PERIODE: Record<string, number> = {
  'Bulan Ini': 0.97,
  'Semester Ini': 1,
  'Tahun Ajaran': 1.02,
}

export function KepsekBeranda() {
  const [kl, setKl] = useState('Semua')
  const [mp, setMp] = useState('Semua')
  const [pr, setPr] = useState('Semester Ini')
  const k = PERIODE[pr]

  const ks = kelasStat.filter((x) => kl === 'Semua' || x.nama === kl)
  const mf = mp === 'Semua' ? 0 : (mp.length % 5) - 2
  const avgH = ks.length
    ? Math.round((ks.reduce((a, b) => a + b.hadir, 0) / ks.length) * k)
    : 0
  const avgN = ks.length ? Math.round(ks.reduce((a, b) => a + b.nilai, 0) / ks.length + mf) : 0
  const rank = [...kelasStat].sort((a, b) => b.nilai + b.hadir - (a.nilai + a.hadir))
  const tren = ['Jul', 'Agu', 'Sep', 'Okt'].map((b, i) => ({
    b,
    'Rata-rata Nilai': Math.round(avgN - 6 + i * 2),
    Kehadiran: Math.round(avgH + 4 - i * 1.5),
  }))
  const med = ['text-amber-500', 'text-gray-400', 'text-orange-700']

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Mobile Edlink Hero Card */}
      <div className="lg:hidden relative left-1/2 -translate-x-1/2 w-screen -mt-6 px-4 pt-3 pb-5 bg-[#0B3D5F]">
        <div className="bg-white rounded-2xl shadow-lg p-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
            <div>
              <div className="text-[11px] text-muted font-medium">Ringkasan Sekolah</div>
              <div className="text-sm font-extrabold text-ink">SMKN 2 Indramayu</div>
            </div>
            <Link
              to="/kepsek/statistik"
              className="px-3 py-1.5 rounded-full bg-primary-light text-primary text-xs font-bold shrink-0"
            >
              Statistik
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-3">
            {[
              ['Total Siswa', '1.080'],
              ['Total Guru', '64'],
              ['Rata-rata Hadir', `${avgH}%`],
              ['Rata-rata Nilai', avgN],
            ].map(([l, v]) => (
              <div key={l as string} className="bg-gray-50 rounded-xl p-3">
                <div className="text-[11px] text-muted">{l}</div>
                <div className="text-base font-extrabold text-ink mt-0.5">{v}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <MobileAcademicMenu
        title="Menu Pimpinan"
        subtitle="Gunakan menu ini untuk memantau statistik, laporan, dan data sekolah"
        items={MENU_AKADEMIK_KEPSEK}
        className="!-mt-5 border-t-0 border-b-8"
      />

      {/* Desktop Full-Width Blue Banner */}
      <div className="hidden lg:block relative left-1/2 -translate-x-1/2 w-screen -mt-6 sm:-mt-8 overflow-hidden text-white shadow-soft bg-gradient-to-r from-[#0B3D5F] via-[#0d5485] to-[#0E86C7]">
        <div
          className="absolute -right-20 -bottom-24 w-96 h-96 rounded-full bg-white/[0.06] pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute right-32 -top-24 w-72 h-72 rounded-full bg-white/[0.04] pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 w-full px-4 sm:px-6 lg:px-8 py-6">
          <h1 className="text-xl sm:text-2xl font-extrabold uppercase tracking-tight">
            Ringkasan Sekolah
          </h1>
          <p className="text-xs sm:text-sm text-white/85 mt-0.5">
            Pantauan pembelajaran SMK Negeri 2 Indramayu • Mode hanya-lihat
          </p>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7 pt-4 border-t border-white/15 text-xs">
            <div>
              <div className="text-white/75">Total Siswa</div>
              <div className="font-bold text-sm mt-0.5">1.080 siswa</div>
            </div>
            <div>
              <div className="text-white/75">Total Guru</div>
              <div className="font-bold text-sm mt-0.5">64 guru</div>
            </div>
            <div>
              <div className="text-white/75">Rata-rata Kehadiran</div>
              <div className="font-bold text-sm mt-0.5">{avgH}%</div>
            </div>
            <div>
              <div className="text-white/75">Rata-rata Nilai</div>
              <div className="font-bold text-sm mt-0.5">{avgN}</div>
            </div>
          </div>
        </div>
      </div>

      <MobileAcademicMenu
        title="Menu Pimpinan"
        subtitle="Gunakan menu ini untuk memantau statistik, laporan, dan data sekolah"
        items={MENU_AKADEMIK_KEPSEK}
        className="!-mt-5 border-t-0 border-b-8"
      />

      {/* Edlink 2-Column Body */}
      <div className="grid lg:grid-cols-[235px_1fr] gap-6 items-start">
        <div className="space-y-4">
          <Card pad={false} className="overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-line text-[11px] font-extrabold uppercase tracking-wider text-muted">
              Filter Pantauan
            </div>
            <div className="p-3 space-y-3">
              <Select
                label="Kelas"
                value={kl}
                onChange={(e) => setKl(e.target.value)}
                options={['Semua', ...kelas.map((x) => x.nama)]}
              />
              <Select
                label="Mata Pelajaran"
                value={mp}
                onChange={(e) => setMp(e.target.value)}
                options={['Semua', ...subjects.map((s) => s.nama)]}
              />
              <Select
                label="Periode"
                value={pr}
                onChange={(e) => setPr(e.target.value)}
                options={Object.keys(PERIODE)}
              />
            </div>
          </Card>

          <Card pad={false} className="overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-line text-[11px] font-extrabold uppercase tracking-wider text-muted">
              Menu Kepala Sekolah
            </div>
            <nav className="p-1.5 space-y-0.5">
              {[
                { to: '/kepsek/statistik', l: 'Statistik Detail', icon: BarChart3 },
                { to: '/kepsek/guru', l: 'Keaktifan Guru', icon: Users },
                { to: '/kepsek/laporan', l: 'Laporan Sekolah', icon: FileText },
              ].map((m) => (
                <Link
                  key={m.to}
                  to={m.to}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-ink/85 hover:bg-primary-light hover:text-primary transition-colors"
                >
                  <m.icon size={15} className="text-muted" />
                  <span>{m.l}</span>
                </Link>
              ))}
            </nav>
          </Card>
        </div>

        <div className="space-y-6 min-w-0">
          <div className="grid lg:grid-cols-2 gap-6">
            <Card className="!p-5">
              <CardTitle>Presensi per Kelas</CardTitle>
              <div style={{ height: 260 }}>
                <ResponsiveContainer>
                  <BarChart data={ks.map((x) => ({ n: x.nama, v: Math.round(x.hadir * k) }))}>
                    <CartesianGrid vertical={false} stroke="#E5E7EB" />
                    <XAxis dataKey="n" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis domain={[60, 100]} tickLine={false} axisLine={false} fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="v" name="Kehadiran (%)" radius={[10, 10, 0, 0]} fill="#0B3D5F" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="!p-5">
              <CardTitle>Tren Nilai &amp; Kehadiran</CardTitle>
              <div style={{ height: 260 }}>
                <ResponsiveContainer>
                  <LineChart data={tren}>
                    <CartesianGrid vertical={false} stroke="#E5E7EB" />
                    <XAxis dataKey="b" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis domain={[60, 100]} tickLine={false} axisLine={false} fontSize={12} />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="Rata-rata Nilai"
                      stroke="#0E86C7"
                      strokeWidth={3}
                      dot={{ r: 4 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="Kehadiran"
                      stroke="#0B3D5F"
                      strokeWidth={3}
                      dot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <Card className="!p-5">
            <CardTitle
              icon={<Trophy size={18} className="text-amber-500" />}
              right={
                <Link
                  className="text-xs font-bold text-primary hover:underline"
                  to="/kepsek/statistik"
                >
                  Statistik detail
                </Link>
              }
            >
              Peringkat Kelas
            </CardTitle>
            <ol className="divide-y divide-line">
              {rank.map((x, i) => (
                <li key={x.id} className="flex items-center gap-4 py-3">
                  <span className="w-9 flex justify-center">
                    {i < 3 ? (
                      <Medal className={med[i]} size={24} />
                    ) : (
                      <b className="text-muted text-sm">{i + 1}</b>
                    )}
                  </span>
                  <div className="flex-1 min-w-0">
                    <b className="text-sm">{x.nama}</b>
                    <div className="text-xs text-muted">
                      {x.siswa} siswa • {x.berisiko} berisiko
                    </div>
                  </div>
                  <div className="text-right text-xs">
                    <div>
                      Nilai <b>{x.nilai}</b>
                    </div>
                    <div className="text-muted">Hadir {x.hadir}%</div>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>

      <MobileAcademicMenu
        title="Menu Pimpinan"
        subtitle="Gunakan menu ini untuk memantau statistik, laporan, dan data sekolah"
        items={MENU_AKADEMIK_KEPSEK}
        className="!-mt-5 border-t-0 border-b-8"
      />
    </div>
  )
}
