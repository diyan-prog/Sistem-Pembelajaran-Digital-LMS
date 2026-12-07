import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  Award,
  Bell,
  BookOpen,
  Bot,
  CalendarCheck,
  CheckSquare,
  FileSpreadsheet,
  HelpCircle,
  Megaphone,
  User,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Badge, Card, CardTitle, DataTable, NameCell, StatusBadge, cn } from '@/components/ui'
import { MobileAcademicMenu } from '@/pages/shared'
import { bulanHadir, distribusiNilai, jurusanNama } from '@/lib/data'
import { statusOf, useWaliData } from './common'

const MENU_AKADEMIK_WALI = [
  { label: 'Kelas', to: '/wali/kelas', icon: BookOpen, tone: 'bg-[#FFF8E1] text-[#D97706]' },
  { label: 'Rekap Nilai', to: '/wali/rekap-nilai', icon: Award, tone: 'bg-[#F3EEFF] text-[#7C3AED]' },
  { label: 'Kehadiran', to: '/wali/rekap-kehadiran', icon: CheckSquare, tone: 'bg-[#E8F8F0] text-[#059669]' },
  { label: 'Pengumuman', to: '/wali/pengumuman', icon: Megaphone, tone: 'bg-[#FCE7F3] text-[#DB2777]' },
  { label: 'Notifikasi', to: '/wali/notifikasi', icon: Bell, tone: 'bg-[#EBF4FF] text-[#1D72C2]' },
  { label: 'Panduan', to: '/wali/panduan', icon: HelpCircle, tone: 'bg-[#E6F7FA] text-[#0891B2]' },
  { label: 'Akun', to: '/wali/akun', icon: User, tone: 'bg-[#EEF2FF] text-[#4F46E5]' },
  { label: 'Asisten', to: null, icon: Bot, tone: 'bg-[#EEF2F8] text-[#0B3D5F]' },
] as const

export function WaliBeranda() {
  const nav = useNavigate()
  const { siswa: ss, kelasInfo, loading } = useWaliData()
  const [f, setF] = useState('Semua')

  const avgH = ss.length ? Math.round(ss.reduce((a, s) => a + s.hadir, 0) / ss.length) : 0
  const avgN = ss.length ? Math.round(ss.reduce((a, s) => a + s.rata, 0) / ss.length) : 0
  const risk = ss.filter((s) => s.risiko).length
  const rows = ss.filter((s) => f === 'Semua' || statusOf(s) === f)

  if (loading) return <div className="p-8 text-center text-muted">Memuat data wali kelas...</div>

  const kelasNama = kelasInfo?.nama || '-'
  const jurusan = jurusanNama(kelasInfo?.jurusan ?? '') || '-'

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Mobile Edlink Hero Card */}
      <div className="lg:hidden relative left-1/2 -translate-x-1/2 w-screen -mt-6 px-4 pt-3 pb-5 bg-[#0B3D5F]">
        <div className="bg-white rounded-2xl shadow-lg p-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
            <div>
              <div className="text-[11px] text-muted font-medium">Wali Kelas {kelasNama}</div>
              <div className="text-sm font-extrabold text-ink">{jurusan}</div>
            </div>
            <Link
              to="/wali/rekap-nilai"
              className="px-3 py-1.5 rounded-full bg-primary-light text-primary text-xs font-bold shrink-0"
            >
              Rekap Nilai
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-3">
            {[
              ['Jumlah Siswa', `${ss.length} siswa`],
              ['Rata-rata Hadir', `${avgH}%`],
              ['Rata-rata Nilai', avgN],
              ['Siswa Berisiko', `${risk} siswa`],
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
        title="Menu Perwalian"
        subtitle="Gunakan menu ini untuk memantau kelas, nilai, dan kehadiran siswa"
        items={MENU_AKADEMIK_WALI}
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
            Wali Kelas {kelasNama}
          </h1>
          <p className="text-xs sm:text-sm text-white/85 mt-0.5">
            {jurusan} • Mode hanya-lihat
          </p>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7 pt-4 border-t border-white/15 text-xs">
            <div>
              <div className="text-white/75">Jumlah Siswa</div>
              <div className="font-bold text-sm mt-0.5">{ss.length} siswa</div>
            </div>
            <div>
              <div className="text-white/75">Rata-rata Kehadiran</div>
              <div className="font-bold text-sm mt-0.5">{avgH}%</div>
            </div>
            <div>
              <div className="text-white/75">Rata-rata Nilai</div>
              <div className="font-bold text-sm mt-0.5">{avgN}</div>
            </div>
            <div>
              <div className="text-white/75">Siswa Berisiko</div>
              <div className="font-bold text-sm mt-0.5">{risk} siswa</div>
            </div>
          </div>
        </div>
      </div>

      <MobileAcademicMenu
        title="Menu Perwalian"
        subtitle="Gunakan menu ini untuk memantau kelas, nilai, dan kehadiran siswa"
        items={MENU_AKADEMIK_WALI}
        className="!-mt-5 border-t-0 border-b-8"
      />

      {/* Edlink 2-Column Body */}
      <div className="grid lg:grid-cols-[235px_1fr] gap-6 items-start">
        <div className="space-y-4">
          <Card pad={false} className="overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-line text-[11px] font-extrabold uppercase tracking-wider text-muted">
              Status Siswa
            </div>
            <div className="p-1.5 space-y-0.5">
              {(['Semua', 'Aman', 'Waspada', 'Berisiko'] as const).map((st) => {
                const count = st === 'Semua' ? ss.length : ss.filter((s) => statusOf(s) === st).length
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setF(st)}
                    className={cn(
                      'w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-colors',
                      f === st
                        ? 'bg-indigo-50 text-indigo-700 font-bold'
                        : 'text-ink/80 hover:bg-gray-50'
                    )}
                  >
                    <span>{st}</span>
                    <span className="text-[11px] font-bold text-muted">{count}</span>
                  </button>
                )
              })}
            </div>
          </Card>

          <Card pad={false} className="overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-line text-[11px] font-extrabold uppercase tracking-wider text-muted">
              Menu Perwalian
            </div>
            <nav className="p-1.5 space-y-0.5">
              {[
                { to: '/wali/kelas', l: 'Kelas Perwalian', icon: BookOpen },
                { to: '/wali/rekap-nilai', l: 'Rekap Nilai', icon: Award },
                { to: '/wali/rekap-kehadiran', l: 'Rekap Kehadiran', icon: CalendarCheck },
                { to: '/wali/pengumuman', l: 'Pengumuman', icon: FileSpreadsheet },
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
              <CardTitle>Kehadiran per Bulan</CardTitle>
              <div style={{ height: 240 }}>
                <ResponsiveContainer>
                  <AreaChart data={bulanHadir}>
                    <defs>
                      <linearGradient id="gh" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0B3D5F" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#0B3D5F" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="#E5E7EB" />
                    <XAxis dataKey="b" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis domain={[60, 100]} tickLine={false} axisLine={false} fontSize={12} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="v"
                      name="Kehadiran (%)"
                      stroke="#0B3D5F"
                      strokeWidth={3}
                      fill="url(#gh)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="!p-5">
              <CardTitle>Distribusi Nilai</CardTitle>
              <div style={{ height: 240 }}>
                <ResponsiveContainer>
                  <BarChart data={distribusiNilai}>
                    <CartesianGrid vertical={false} stroke="#E5E7EB" />
                    <XAxis dataKey="r" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="v" name="Jumlah Siswa" radius={[10, 10, 0, 0]}>
                      {distribusiNilai.map((_, i) => (
                        <Cell key={i} fill={i < 2 ? '#F59E0B' : i % 2 ? '#0E86C7' : '#0B3D5F'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <div>
            <h2 className="text-lg font-extrabold text-ink mb-3">Daftar Siswa Perwalian</h2>
            <DataTable
              rows={rows}
              pageSize={10}
              searchText={(s) => s.nama + s.nis}
              searchPlaceholder="Cari nama atau NIS"
              onRow={(s) => nav(`/wali/siswa/${s.id}`)}
              cols={[
                {
                  key: 'nama',
                  header: 'Siswa',
                  sort: (s) => s.nama,
                  render: (s) => <NameCell name={s.nama} sub={`NIS ${s.nis}`} />,
                },
                {
                  key: 'hadir',
                  header: 'Kehadiran',
                  sort: (s) => s.hadir,
                  render: (s) => (
                    <span
                      className={cn('font-bold flex items-center gap-1.5', s.hadir < 75 && 'text-danger')}
                    >
                      {s.hadir < 75 && <AlertTriangle size={15} />}
                      {s.hadir}%
                    </span>
                  ),
                },
                {
                  key: 'rata',
                  header: 'Rata-rata Nilai',
                  sort: (s) => s.rata,
                  render: (s) => (
                    <span className={cn('font-bold', s.rata < 70 && 'text-danger')}>{s.rata}</span>
                  ),
                },
                {
                  key: 'belum',
                  header: 'Tugas Belum Dikumpulkan',
                  sort: (s) => s.belum,
                  render: (s) => (
                    <Badge tone={s.belum >= 3 ? 'red' : s.belum ? 'amber' : 'green'}>
                      {s.belum} tugas
                    </Badge>
                  ),
                },
                { key: 'st', header: 'Status', render: (s) => <StatusBadge s={statusOf(s)} /> },
              ]}
            />
          </div>
        </div>
      </div>

      <MobileAcademicMenu
        title="Menu Perwalian"
        subtitle="Gunakan menu ini untuk memantau kelas, nilai, dan kehadiran siswa"
        items={MENU_AKADEMIK_WALI}
        className="!-mt-5 border-t-0 border-b-8"
      />
    </div>
  )
}
