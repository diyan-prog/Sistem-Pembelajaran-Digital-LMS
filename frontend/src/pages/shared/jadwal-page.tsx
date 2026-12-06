import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  LayoutGrid,
  List,
  MapPin,
} from 'lucide-react'
import { Badge, Card, CardTitle, Empty, cn, useTab } from '@/components/ui'
import { useRole } from '@/context'
import {
  BULAN,
  HARI,
  TODAY,
  kalender,
  kelasById,
  meSiswa,
  myOfferings,
  offeringTitle,
  scheduleOf,
  subjectById,
  useData,
} from '@/lib/data'
import { WeeklyGrid } from './weekly-grid'

const JENIS_LIST = ['Semua', 'UTS', 'UAS', 'Libur', 'Kegiatan'] as const
const CAL_DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

function toDateKey(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function JadwalPage() {
  useData()
  const { role, cfg } = useRole()
  const guru = role === 'guru'
  const offs = myOfferings()
  const [tab, setTab] = useTab('jadwal')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [calView, setCalView] = useState<'table' | 'list'>('table')
  const [jenis, setJenis] = useState<string>('Semua')
  const [cursor, setCursor] = useState(() => new Date(TODAY.getFullYear(), TODAY.getMonth(), 1))

  const blocks = offs.flatMap((o) => o.jadwal.map((s) => ({ o, s })))
  const todayCount = scheduleOf(offs, TODAY.getDay()).length
  const title = guru ? 'Jadwal Mengajar' : 'Jadwal Pelajaran'
  const me = !guru ? meSiswa() : null
  const kelas = me ? kelasById(me.kelasId) : null

  const jenisTone = (j: string) =>
    j === 'Libur' ? 'red' : j === 'Kegiatan' ? 'blue' : 'amber'

  const pillTone = (j: string) =>
    j === 'Libur'
      ? 'bg-red-100 text-red-800 border-red-200'
      : j === 'Kegiatan'
        ? 'bg-blue-100 text-blue-800 border-blue-200'
        : 'bg-amber-100 text-amber-800 border-amber-200'

  const dateBoxTone = (j: string) =>
    j === 'Libur'
      ? 'bg-red-50 text-red-700'
      : j === 'Kegiatan'
        ? 'bg-blue-50 text-blue-700'
        : 'bg-amber-50 text-amber-700'

  const filteredKalender = useMemo(
    () => kalender.filter((k) => jenis === 'Semua' || k.jenis === jenis),
    [jenis]
  )

  // Build 6-week (or 5-week) Monday-first monthly calendar matrix
  const calCells = useMemo(() => {
    const year = cursor.getFullYear()
    const month = cursor.getMonth()
    const first = new Date(year, month, 1)
    const offset = (first.getDay() + 6) % 7 // Monday = 0
    const start = new Date(year, month, 1 - offset)
    const lastDay = new Date(year, month + 1, 0).getDate()
    const totalCells = offset + lastDay > 35 ? 42 : 35
    return Array.from({ length: totalCells }, (_, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
      const key = toDateKey(d)
      const events = filteredKalender.filter((k) => key >= k.tgl && key <= k.akhir)
      return {
        date: d,
        key,
        inMonth: d.getMonth() === month,
        isToday: d.toDateString() === TODAY.toDateString(),
        events,
      }
    })
  }, [cursor, filteredKalender])

  const monthEvents = useMemo(() => {
    const y = cursor.getFullYear()
    const m = cursor.getMonth()
    const mStart = toDateKey(new Date(y, m, 1))
    const mEnd = toDateKey(new Date(y, m + 1, 0))
    return filteredKalender.filter((k) => k.akhir >= mStart && k.tgl <= mEnd)
  }, [cursor, filteredKalender])

  return (
    <div className="space-y-6">
      {/* Full-Width Blue Banner */}
      <div className="relative left-1/2 -translate-x-1/2 w-screen -mt-6 sm:-mt-8 overflow-hidden text-white shadow-soft bg-gradient-to-r from-[#0B3D5F] via-[#0d5485] to-[#0E86C7]">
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
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-white/85 mt-0.5">
            {guru
              ? 'Jadwal mengajar mingguan Anda & kalender akademik'
              : `${kelas && kelas.nama !== '-' ? `Kelas ${kelas.nama} • ` : ''}Jadwal pelajaran mingguan & kalender akademik`}
          </p>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7 pt-4 border-t border-white/15 text-xs">
            <div>
              <div className="text-white/75">Total Kelas</div>
              <div className="font-bold text-sm mt-0.5">{offs.length} kelas</div>
            </div>
            <div>
              <div className="text-white/75">Sesi Minggu Ini</div>
              <div className="font-bold text-sm mt-0.5">{blocks.length} sesi</div>
            </div>
            <div>
              <div className="text-white/75">Jadwal Hari Ini</div>
              <div className="font-bold text-sm mt-0.5">{todayCount} sesi</div>
            </div>
            <div>
              <div className="text-white/75">Agenda Akademik</div>
              <div className="font-bold text-sm mt-0.5">{kalender.length} agenda</div>
            </div>
          </div>
        </div>
      </div>

      {/* Edlink 2-Column Body */}
      <div className="grid lg:grid-cols-[235px_1fr] gap-6 items-start">
        {/* Left Sidebar */}
        <div className="space-y-4">
          <Link
            to={`${cfg.base}/beranda`}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline px-2"
          >
            <ArrowLeft size={16} />
            Kembali
          </Link>

          <nav className="flex lg:block gap-1.5 overflow-x-auto pb-1 no-scrollbar" aria-label="Menu Jadwal">
            {[
              { v: 'jadwal', l: 'Jadwal Mingguan' },
              { v: 'kalender', l: 'Kalender Akademik' },
            ].map((m) => (
              <button
                key={m.v}
                type="button"
                onClick={() => setTab(m.v)}
                className={cn(
                  'shrink-0 lg:w-full text-left px-3.5 py-2.5 rounded-xl text-[13.5px] transition-colors whitespace-nowrap',
                  tab === m.v
                    ? 'bg-indigo-50 text-indigo-700 font-bold'
                    : 'text-ink/80 font-medium hover:bg-gray-100'
                )}
              >
                {m.l}
              </button>
            ))}
          </nav>

          {tab === 'jadwal' ? (
            <Card pad={false} className="overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-line text-[11px] font-extrabold uppercase tracking-wider text-muted">
                Tampilan
              </div>
              <div className="p-1.5 space-y-0.5">
                {[
                  { v: 'grid' as const, l: 'Grid Mingguan', icon: LayoutGrid },
                  { v: 'list' as const, l: 'Daftar Harian', icon: List },
                ].map((opt) => (
                  <button
                    key={opt.v}
                    type="button"
                    onClick={() => setView(opt.v)}
                    className={cn(
                      'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-colors',
                      view === opt.v
                        ? 'bg-primary-light text-primary font-bold'
                        : 'text-ink/80 hover:bg-gray-50'
                    )}
                  >
                    <opt.icon size={15} />
                    <span>{opt.l}</span>
                  </button>
                ))}
              </div>
            </Card>
          ) : (
            <>
              <Card pad={false} className="overflow-hidden">
                <div className="px-3.5 py-2.5 border-b border-line text-[11px] font-extrabold uppercase tracking-wider text-muted">
                  Tampilan
                </div>
                <div className="p-1.5 space-y-0.5">
                  {[
                    { v: 'table' as const, l: 'Tabel Kalender', icon: LayoutGrid },
                    { v: 'list' as const, l: 'Daftar Agenda', icon: List },
                  ].map((opt) => (
                    <button
                      key={opt.v}
                      type="button"
                      onClick={() => setCalView(opt.v)}
                      className={cn(
                        'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-colors',
                        calView === opt.v
                          ? 'bg-primary-light text-primary font-bold'
                          : 'text-ink/80 hover:bg-gray-50'
                      )}
                    >
                      <opt.icon size={15} />
                      <span>{opt.l}</span>
                    </button>
                  ))}
                </div>
              </Card>

              <Card pad={false} className="overflow-hidden">
                <div className="px-3.5 py-2.5 border-b border-line text-[11px] font-extrabold uppercase tracking-wider text-muted">
                  Filter Agenda
                </div>
                <div className="p-1.5 space-y-0.5">
                  {JENIS_LIST.map((j) => {
                    const count =
                      j === 'Semua'
                        ? kalender.length
                        : kalender.filter((k) => k.jenis === j).length
                    return (
                      <button
                        key={j}
                        type="button"
                        onClick={() => setJenis(j)}
                        className={cn(
                          'w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-colors',
                          jenis === j
                            ? 'bg-primary-light text-primary font-bold'
                            : 'text-ink/80 hover:bg-gray-50'
                        )}
                      >
                        <span>{j}</span>
                        <span className="text-[11px] font-bold text-muted">{count}</span>
                      </button>
                    )
                  })}
                </div>
              </Card>
            </>
          )}
        </div>

        {/* Main Content */}
        <div className="min-w-0 space-y-5">
          {tab === 'jadwal' ? (
            view === 'grid' ? (
              <Card className="!p-5">
                <CardTitle icon={<CalendarDays size={18} className="text-primary" />}>
                  Jadwal Mingguan
                </CardTitle>
                <WeeklyGrid blocks={blocks} />
              </Card>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {[1, 2, 3, 4, 5, 6].map((d) => {
                  const dayList = scheduleOf(offs, d)
                  const isToday = d === TODAY.getDay()
                  return (
                    <Card key={d} className="!p-5">
                      <CardTitle right={isToday && <Badge tone="blue">Hari ini</Badge>}>
                        {HARI[d]}
                      </CardTitle>
                      {dayList.length === 0 ? (
                        <p className="text-sm text-muted">Tidak ada jadwal.</p>
                      ) : (
                        <ul className="divide-y divide-line">
                          {dayList.map(({ o, s }, i) => (
                            <li
                              key={i}
                              className="py-3 first:pt-0 last:pb-0 flex gap-3 items-start"
                            >
                              <span
                                className="w-1.5 h-11 rounded-full shrink-0 mt-0.5"
                                style={{ background: subjectById(o.subjectId).warna }}
                              />
                              <div className="min-w-0 flex-1">
                                <Link
                                  to={`${cfg.base}/kelas/${o.id}`}
                                  className="font-bold text-sm uppercase text-ink hover:text-primary block truncate"
                                >
                                  {offeringTitle(o)}
                                </Link>
                                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted mt-1">
                                  <span className="flex items-center gap-1">
                                    <Clock size={12} /> {s.mulai} - {s.selesai}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <MapPin size={12} /> {s.mode} - {s.ruang}
                                  </span>
                                </div>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </Card>
                  )
                })}
              </div>
            )
          ) : calView === 'table' ? (
            <>
              <Card className="!p-5">
                {/* Calendar Header Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-extrabold text-ink">
                      {BULAN[cursor.getMonth()]} {cursor.getFullYear()}
                    </h2>
                    <div className="flex items-center gap-1 ml-2">
                      <button
                        type="button"
                        aria-label="Bulan sebelumnya"
                        onClick={() =>
                          setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))
                        }
                        className="w-8 h-8 rounded-lg border border-line flex items-center justify-center hover:bg-gray-50"
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCursor(new Date(TODAY.getFullYear(), TODAY.getMonth(), 1))
                        }
                        className="px-2.5 h-8 rounded-lg border border-line text-xs font-bold hover:bg-gray-50"
                      >
                        Hari Ini
                      </button>
                      <button
                        type="button"
                        aria-label="Bulan berikutnya"
                        onClick={() =>
                          setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))
                        }
                        className="w-8 h-8 rounded-lg border border-line flex items-center justify-center hover:bg-gray-50"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-2 flex-wrap">
                    {['UTS', 'UAS', 'Libur', 'Kegiatan'].map((j) => (
                      <Badge key={j} tone={jenisTone(j)}>
                        {j}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* 7-Column Calendar Table */}
                <div className="overflow-x-auto">
                  <div className="border border-line rounded-xl overflow-hidden">
                    <div className="grid grid-cols-7 bg-gray-50 border-b border-line">
                      {CAL_DAYS.map((d) => (
                        <div
                          key={d}
                          className="py-2.5 text-center text-xs font-extrabold text-muted uppercase tracking-wider border-r border-line last:border-r-0"
                        >
                          {d}
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-7">
                      {calCells.map((cell) => (
                        <div
                          key={cell.key}
                          className={cn(
                            'min-h-[96px] p-2 border-r border-b border-line last:border-r-0 [&:nth-child(7n)]:border-r-0 flex flex-col gap-1',
                            !cell.inMonth && 'bg-gray-50/70 text-muted/60',
                            cell.isToday && 'bg-primary-light/35'
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={cn(
                                'w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold',
                                cell.isToday
                                  ? 'bg-primary text-white'
                                  : cell.inMonth
                                    ? 'text-ink'
                                    : 'text-muted/60'
                              )}
                            >
                              {cell.date.getDate()}
                            </span>
                          </div>

                          <div className="space-y-1">
                            {cell.events.slice(0, 2).map((ev) => (
                              <div
                                key={ev.judul + ev.tgl}
                                title={`${ev.judul} (${ev.jenis})`}
                                className={cn(
                                  'px-1.5 py-0.5 rounded text-[10px] font-bold border truncate',
                                  pillTone(ev.jenis)
                                )}
                              >
                                {ev.judul}
                              </div>
                            ))}
                            {cell.events.length > 2 && (
                              <div className="text-[10px] font-bold text-primary px-1">
                                +{cell.events.length - 2} lainnya
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>

              {/* Agenda Bulan Ini */}
              <Card className="!p-5">
                <CardTitle>
                  Agenda Bulan {BULAN[cursor.getMonth()]} {cursor.getFullYear()}
                </CardTitle>
                {monthEvents.length === 0 ? (
                  <p className="text-sm text-muted">Tidak ada agenda pada bulan ini.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {monthEvents.map((k) => {
                      const start = new Date(k.tgl)
                      const end = new Date(k.akhir)
                      return (
                        <li key={k.judul + k.tgl} className="py-3 flex items-center gap-3">
                          <div
                            className={cn(
                              'w-12 h-12 rounded-xl flex flex-col items-center justify-center shrink-0',
                              dateBoxTone(k.jenis)
                            )}
                          >
                            <span className="text-[10px] font-bold uppercase leading-none">
                              {start.toLocaleDateString('id-ID', { month: 'short' })}
                            </span>
                            <span className="text-base font-extrabold leading-tight">
                              {start.getDate()}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-bold text-sm text-ink">{k.judul}</div>
                            <div className="text-xs text-muted mt-0.5">
                              {k.akhir !== k.tgl
                                ? `${start.toLocaleDateString('id-ID', {
                                    day: 'numeric',
                                    month: 'short',
                                  })} – ${end.toLocaleDateString('id-ID', {
                                    day: 'numeric',
                                    month: 'long',
                                    year: 'numeric',
                                  })}`
                                : start.toLocaleDateString('id-ID', {
                                    weekday: 'long',
                                    day: 'numeric',
                                    month: 'long',
                                    year: 'numeric',
                                  })}
                            </div>
                          </div>
                          <Badge tone={jenisTone(k.jenis)}>{k.jenis}</Badge>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </Card>
            </>
          ) : (
            <Card className="!p-5 sm:!p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-2 border-b border-line">
                <div>
                  <h2 className="text-base font-extrabold text-ink">Kalender Akademik</h2>
                  <p className="text-xs text-muted mt-0.5">
                    Agenda ujian, libur nasional, dan kegiatan sekolah semester berjalan
                  </p>
                </div>
                <div className="flex gap-2 flex-wrap">
                  {['UTS', 'UAS', 'Libur', 'Kegiatan'].map((j) => (
                    <Badge key={j} tone={jenisTone(j)}>
                      {j}
                    </Badge>
                  ))}
                </div>
              </div>

              {filteredKalender.length === 0 ? (
                <Empty
                  title="Tidak ada agenda"
                  text="Belum ada agenda akademik untuk filter ini."
                />
              ) : (
                <ul className="divide-y divide-line">
                  {filteredKalender.map((k) => {
                    const start = new Date(k.tgl)
                    const end = new Date(k.akhir)
                    const multiDay = k.akhir !== k.tgl
                    return (
                      <li key={k.judul + k.tgl} className="py-4 flex items-center gap-4">
                        <div
                          className={cn(
                            'w-14 h-14 rounded-xl flex flex-col items-center justify-center shrink-0',
                            dateBoxTone(k.jenis)
                          )}
                        >
                          <div className="text-[11px] font-bold uppercase leading-none">
                            {start.toLocaleDateString('id-ID', { month: 'short' })}
                          </div>
                          <div className="text-xl font-extrabold leading-tight mt-0.5">
                            {start.getDate()}
                          </div>
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-sm sm:text-[15px] text-ink">
                            {k.judul}
                          </div>
                          <div className="text-xs text-muted mt-1 flex items-center gap-1.5">
                            <CalendarDays size={13} className="shrink-0" />
                            <span>
                              {multiDay
                                ? `${start.toLocaleDateString('id-ID', {
                                    day: 'numeric',
                                    month: 'short',
                                  })} – ${end.toLocaleDateString('id-ID', {
                                    day: 'numeric',
                                    month: 'long',
                                    year: 'numeric',
                                  })}`
                                : start.toLocaleDateString('id-ID', {
                                    weekday: 'long',
                                    day: 'numeric',
                                    month: 'long',
                                    year: 'numeric',
                                  })}
                            </span>
                          </div>
                        </div>

                        <Badge tone={jenisTone(k.jenis)}>{k.jenis}</Badge>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
