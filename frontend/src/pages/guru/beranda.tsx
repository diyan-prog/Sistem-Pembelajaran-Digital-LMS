import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Award,
  BookOpen,
  Bot,
  Calendar,
  CheckSquare,
  ClipboardCheck,
  ClipboardList,
  HelpCircle,
  Megaphone,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Avatar, Badge, Card, CardTitle, Empty, SearchBar, Select, cn, useTab } from '@/components/ui'
import { MobileAcademicMenu, MobileTodayCard, ScheduleCard } from '@/pages/shared'
import {
  archived,
  currentUserId,
  kelasById,
  offeringById,
  offeringTitle,
  pct,
  studentsOf,
  subSiswa,
  subjectById,
  useData,
} from '@/lib/data'
import { mine, myTugas, waiting } from './common'
import { EdlinkGuruClassCard } from './edlink-guru-card'

const MENU_AKADEMIK_GURU = [
  { label: 'Jadwal', to: '/guru/jadwal', icon: Calendar, tone: 'bg-[#EBF4FF] text-[#1D72C2]' },
  { label: 'Ruang Kelas', to: '/guru/kelas', icon: BookOpen, tone: 'bg-[#FFF8E1] text-[#D97706]' },
  { label: 'Presensi', to: '/guru/presensi', icon: CheckSquare, tone: 'bg-[#E8F8F0] text-[#059669]' },
  { label: 'Kuis', to: '/guru/kuis', icon: HelpCircle, tone: 'bg-[#FDECEC] text-[#DC2626]' },
  { label: 'Tugas', to: '/guru/tugas', icon: ClipboardList, tone: 'bg-[#E6F7FA] text-[#0891B2]' },
  { label: 'Penilaian', to: '/guru/penilaian', icon: Award, tone: 'bg-[#F3EEFF] text-[#7C3AED]' },
  { label: 'Pengumuman', to: '/guru/pengumuman', icon: Megaphone, tone: 'bg-[#FCE7F3] text-[#DB2777]' },
  { label: 'Asisten', to: null, icon: Bot, tone: 'bg-[#EEF2F8] text-[#0B3D5F]' },
] as const

export function GuruBeranda() {
  useData()
  const offs = mine()
  const uid = currentUserId()
  const [tab, setTab] = useTab('aktif', 'kelas')
  const [q, setQ] = useState('')
  const [sem, setSem] = useState('Semua')

  const tg = myTugas()
    .filter((t) => t.gStatus !== 'Draft')
    .map((t) => ({ t, n: waiting(t.id) }))
    .filter((x) => x.n > 0)
  const total = tg.reduce((a, b) => a + b.n, 0)

  const feed = myTugas()
    .filter((t) => t.gStatus === 'Aktif')
    .slice(0, 4)
    .flatMap((t) =>
      subSiswa(t.id)
        .filter((s) => s.status !== 'Belum Dikumpulkan')
        .slice(0, 2)
        .map((s) => ({ s, t }))
    )

  const perhatian = offs
    .flatMap((o) => studentsOf(o.kelasId))
    .filter((s) => s.risiko)
    .filter((s, i, a) => a.findIndex((x) => x.id === s.id) === i)
    .slice(0, 5)

  const chart = offs.map((o) => ({
    kelas: kelasById(o.kelasId).nama,
    rata: o.rata,
    kehadiran: pct(o),
  }))

  const arch = useMemo(
    () => archived.filter((o) => o.guru === uid || o.co.includes(uid)),
    [uid]
  )
  const base = tab === 'aktif' ? offs : arch
  const semesters = useMemo(
    () => [...new Set([...offs, ...arch].map((o) => o.semester).filter(Boolean))],
    [offs, arch]
  )
  const filteredClasses = useMemo(
    () =>
      base.filter((o) => {
        const text = `${subjectById(o.subjectId).nama} ${o.kode} ${kelasById(o.kelasId).nama}`.toLowerCase()
        return text.includes(q.toLowerCase()) && (sem === 'Semua' || o.semester === sem)
      }),
    [base, q, sem]
  )

  return (
    <div className="lg:space-y-0">
      {/* Mobile Edlink Hero (Jadwal Hari Ini inside Blue Header) */}
      <MobileTodayCard offs={offs} mode="guru" />

      <div className="grid lg:grid-cols-[340px_1fr] gap-6 items-start">
        {/* Left Sidebar: Jadwal Minggu Ini + Perlu Dinilai */}
        <div className="lg:space-y-5 min-w-0">
          <div className="hidden lg:block">
            <ScheduleCard offs={offs} mode="guru" />
          </div>

          <div className="bg-white -mx-4 px-4 pt-5 pb-4 lg:mx-0 lg:border lg:border-line lg:rounded-[20px] lg:shadow-soft lg:p-5 min-w-0">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg lg:text-base font-extrabold flex items-center gap-2 text-ink">
                Perlu Dinilai
                <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-100 text-rose-600 text-xs font-bold flex items-center justify-center">
                  {total}
                </span>
              </h3>
              <Link to="/guru/penilaian" className="hidden lg:inline text-xs font-bold text-primary hover:underline">
                Lihat Semua
              </Link>
            </div>

            {tg.length === 0 ? (
              <Empty title="Semua beres!" text="Tidak ada pengumpulan yang menunggu penilaian." />
            ) : (
              <ul className="divide-y divide-line lg:divide-y-0 lg:space-y-1">
                {tg.slice(0, 5).map(({ t, n }) => (
                  <li key={t.id} className="min-w-0">
                    <Link
                      to={`/guru/penilaian?tugas=${t.id}`}
                      className="flex items-center gap-3 py-3 lg:py-2.5 lg:px-2.5 lg:-mx-2.5 rounded-xl hover:bg-gray-50 transition-colors min-w-0"
                    >
                      <span className="w-10 h-10 lg:w-9 lg:h-9 rounded-xl lg:rounded-full bg-[#0097A7] text-white lg:bg-cyan-50 lg:text-cyan-600 flex items-center justify-center shrink-0">
                        <ClipboardCheck size={18} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-sm lg:text-[13.5px] text-ink leading-snug line-clamp-2 break-words">
                          {t.judul}
                        </div>
                        <div className="text-[11px] uppercase text-muted truncate mt-0.5">
                          {offeringTitle(offeringById(t.off))}
                        </div>
                      </div>
                      <Badge tone="amber">{n} menunggu</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            {tg.length > 0 && (
              <div className="pt-3 text-center lg:hidden">
                <Link to="/guru/penilaian" className="text-xs font-bold text-[#0B3D5F] hover:underline">
                  Lihat semua ({tg.length})
                </Link>
              </div>
            )}
          </div>

          <MobileAcademicMenu
            title="Menu Akademik"
            subtitle="Gunakan menu ini untuk mengelola kelas, tugas, dan penilaianmu"
            items={MENU_AKADEMIK_GURU}
          />
        </div>

      {/* Right Main Area */}
      <div className="space-y-6 min-w-0">
        {/* Main White Card with Underline Tabs */}
        <Card pad={false} className="overflow-hidden">
          <div className="grid grid-cols-2 border-b border-line">
            <button
              type="button"
              onClick={() => setTab('aktif')}
              className={cn(
                'py-3.5 text-sm font-bold text-center border-b-2 transition-colors',
                tab === 'aktif'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted hover:text-ink'
              )}
            >
              Kelas Mengajar
            </button>
            <button
              type="button"
              onClick={() => setTab('arsip')}
              className={cn(
                'py-3.5 text-sm font-bold text-center border-b-2 transition-colors',
                tab === 'arsip'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted hover:text-ink'
              )}
            >
              Kelas Arsip
            </button>
          </div>

          <div className="p-5 sm:p-6">
            <h2 className="text-lg font-extrabold text-ink">
              {tab === 'aktif' ? 'Kelas Mengajar' : 'Kelas Arsip'}
            </h2>
            <p className="text-xs text-muted mt-0.5 mb-4">
              {tab === 'aktif'
                ? `Anda mengampu ${offs.length} kelas sesuai jadwal pada periode ini`
                : `Terdapat ${arch.length} kelas dari periode sebelumnya`}
            </p>

            <div className="flex flex-wrap gap-3 mb-5">
              <SearchBar
                value={q}
                onChange={setQ}
                placeholder="Cari berdasarkan mata pelajaran, kode kelas, atau kelas"
                className="flex-1 min-w-0 sm:min-w-[220px]"
              />
              <Select
                aria-label="Filter semester"
                value={sem}
                onChange={(e) => setSem(e.target.value)}
                options={[
                  { v: 'Semua', l: 'Semua Periode' },
                  ...semesters.map((s) => ({ v: s, l: s })),
                ]}
                className="w-44"
              />
            </div>

            {filteredClasses.length === 0 ? (
              <Empty
                title="Kelas tidak ditemukan"
                text="Tidak ada kelas yang cocok dengan pencarianmu."
              />
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {filteredClasses.map((o) => (
                  <EdlinkGuruClassCard key={o.id} o={o} to={`/guru/kelas/${o.id}`} />
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* Bottom Insights Row */}
        <div className="grid xl:grid-cols-2 gap-6">
          <Card className="!p-5">
            <CardTitle>Pengumpulan Tugas Terbaru</CardTitle>
            {feed.length === 0 ? (
              <p className="text-sm text-muted">Belum ada pengumpulan tugas terbaru.</p>
            ) : (
              <ul className="space-y-3">
                {feed.slice(0, 6).map(({ s, t }, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <Avatar name={s.siswa.nama} />
                    <div className="flex-1 min-w-0 text-sm">
                      <b>{s.siswa.nama}</b>
                      <div className="text-xs text-muted truncate">{t.judul}</div>
                    </div>
                    <span className="text-xs text-muted shrink-0">{s.waktu.split(',')[0]}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="!p-5">
            <CardTitle
              right={
                <Link className="text-xs font-bold text-primary hover:underline" to="/guru/kelas">
                  Semua kelas
                </Link>
              }
            >
              Siswa Perlu Perhatian
            </CardTitle>
            {perhatian.length === 0 ? (
              <p className="text-sm text-muted">Semua siswa dalam kondisi aman.</p>
            ) : (
              <ul className="space-y-3">
                {perhatian.map((s) => (
                  <li key={s.id} className="flex items-center gap-3">
                    <Avatar name={s.nama} />
                    <div className="flex-1 text-sm min-w-0">
                      <b className="block truncate">{s.nama}</b>
                      <div className="text-xs text-muted">{kelasById(s.kelasId).nama}</div>
                    </div>
                    <div className="text-right text-xs shrink-0">
                      <Badge tone="red">Hadir {s.hadir}%</Badge>
                      <div className="text-muted mt-1">Nilai {s.rata}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <Card className="!p-5">
          <CardTitle>Rata-rata Nilai per Kelas</CardTitle>
          <div style={{ height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={chart} barGap={6}>
                <CartesianGrid vertical={false} stroke="#E5E7EB" />
                <XAxis dataKey="kelas" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis domain={[0, 100]} tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar dataKey="rata" name="Rata-rata Nilai" fill="#0B3D5F" radius={[8, 8, 0, 0]} />
                <Bar dataKey="kehadiran" name="Kehadiran (%)" fill="#0E86C7" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
    </div>
  )
}
