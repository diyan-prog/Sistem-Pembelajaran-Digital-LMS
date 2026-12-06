import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ChevronDown,
  ClipboardList,
  Download,
  Eye,
  Heart,
  Info,
  Megaphone,
  MessageSquare,
  Send,
  Share2,
  User,
} from 'lucide-react'
import {
  Badge,
  Btn,
  Card,
  CardTitle,
  DataTable,
  Empty,
  FileIcon,
  PageHeader,
  Ring,
  SearchBar,
  Select,
  StatusBadge,
  Tabs,
  cn,
  download,
  useCrumbs,
  useTab,
} from '@/components/ui'
import { useApp } from '@/context'
import {
  archived,
  fmtBatas,
  fmtSlot,
  jurusanNama,
  kelasById,
  kuis,
  materiOf,
  meSiswa,
  myKelasId,
  nilaiSiswa,
  offeringById,
  sesiOf,
  siswaOfferings,
  studentsOf,
  subjectById,
  teacherById,
  tugas,
  useData,
} from '@/lib/data'
import { KuisCard, classAnn } from '@/pages/shared'
import { MateriList } from './materi'
import { TugasRow } from './tugas-row'
import { EdlinkClassCard } from './edlink-card'

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('') || 'G'
  )
}

export function SiswaKelasSaya() {
  useData()
  const [tab, setTab] = useTab('aktif', 'kelas')
  const [q, setQ] = useState('')
  const [sem, setSem] = useState('Semua')
  const kelasId = myKelasId()
  const active = siswaOfferings(kelasId)
  const arch = archived.filter((o) => o.kelasId === kelasId)
  const base = tab === 'aktif' ? active : arch
  const semesters = [...new Set([...active, ...arch].map((o) => o.semester).filter(Boolean))]
  const me = meSiswa()
  const avgHadir = active.length
    ? Math.round(active.reduce((sum, o) => sum + (o.done ? Math.round((o.hadir / o.done) * 100) : 0), 0) / active.length)
    : me.hadir ?? 0

  const list = useMemo(
    () =>
      base.filter((o) => {
        const t = `${subjectById(o.subjectId).nama} ${o.kode} ${teacherById(o.guru).sapaan}`.toLowerCase()
        return t.includes(q.toLowerCase()) && (sem === 'Semua' || o.semester === sem)
      }),
    [base, q, sem]
  )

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
            Ruang Kelas
          </h1>
          <p className="text-xs sm:text-sm text-white/85 mt-0.5">
            Semua kelas mata pelajaran yang kamu ikuti
          </p>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7 pt-4 border-t border-white/15 text-xs">
            <div>
              <div className="text-white/75">Kelas Aktif</div>
              <div className="font-bold text-sm mt-0.5">{active.length} kelas</div>
            </div>
            <div>
              <div className="text-white/75">Kelas Arsip</div>
              <div className="font-bold text-sm mt-0.5">{arch.length} kelas</div>
            </div>
            <div>
              <div className="text-white/75">Rata-rata Kehadiran</div>
              <div className="font-bold text-sm mt-0.5">{avgHadir}%</div>
            </div>
            <div>
              <div className="text-white/75">Periode Akademik</div>
              <div className="font-bold text-sm mt-0.5">{active[0]?.semester || 'Semester Aktif'}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Edlink 2-Column Body */}
      <div className="grid lg:grid-cols-[235px_1fr] gap-6 items-start">
        {/* Left Sidebar */}
        <div className="space-y-4">
          <Link
            to="/siswa/beranda"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline px-2"
          >
            <ArrowLeft size={16} />
            Kembali
          </Link>

          <nav className="flex lg:block gap-1.5 overflow-x-auto pb-1 no-scrollbar" aria-label="Status Kelas">
            {[
              { v: 'aktif', l: 'Kelas Aktif', n: active.length },
              { v: 'arsip', l: 'Kelas Arsip', n: arch.length },
            ].map((m) => (
              <button
                key={m.v}
                type="button"
                onClick={() => setTab(m.v)}
                className={cn(
                  'shrink-0 lg:w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-[13.5px] transition-colors whitespace-nowrap',
                  tab === m.v
                    ? 'bg-indigo-50 text-indigo-700 font-bold'
                    : 'text-ink/80 font-medium hover:bg-gray-100'
                )}
              >
                <span>{m.l}</span>
                <span
                  className={cn(
                    'text-xs px-2 py-0.5 rounded-full',
                    tab === m.v ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-muted'
                  )}
                >
                  {m.n}
                </span>
              </button>
            ))}
          </nav>

          {semesters.length > 0 && (
            <Card pad={false} className="overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-line text-[11px] font-extrabold uppercase tracking-wider text-muted">
                Periode Akademik
              </div>
              <div className="p-1.5 space-y-0.5">
                {['Semua', ...semesters].map((sItem) => (
                  <button
                    key={sItem}
                    type="button"
                    onClick={() => setSem(sItem)}
                    className={cn(
                      'w-full text-left px-3 py-2 rounded-lg text-xs transition-colors truncate',
                      sem === sItem
                        ? 'bg-primary-light text-primary font-bold'
                        : 'text-ink/80 hover:bg-gray-50'
                    )}
                  >
                    {sItem === 'Semua' ? 'Semua Periode' : sItem}
                  </button>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* Main Content */}
        <div className="space-y-4 min-w-0">
          <Card className="!p-4">
            <SearchBar
              value={q}
              onChange={setQ}
              placeholder="Cari berdasarkan mata pelajaran, kode kelas, atau nama guru..."
              className="w-full"
            />
          </Card>

          {list.length === 0 ? (
            <Card>
              <Empty
                title="Kelas tidak ditemukan"
                text="Tidak ada kelas yang cocok dengan pencarianmu."
                action={
                  <Btn
                    variant="outline"
                    onClick={() => {
                      setQ('')
                      setSem('Semua')
                    }}
                  >
                    Reset Pencarian
                  </Btn>
                }
              />
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {list.map((o) => (
                <EdlinkClassCard key={o.id} o={o} to={`/siswa/kelas/${o.id}`} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function KelasDetailSiswa() {
  const { id } = useParams()
  const nav = useNavigate()
  const { toast } = useApp()
  const o = offeringById(id!)
  const [tab, setTab] = useTab('diskusi')
  const [likes, setLikes] = useState<Record<string, boolean>>({})
  const [comments, setComments] = useState<Record<string, string[]>>({})
  const [drafts, setDrafts] = useState<Record<string, string>>({})

  const mt = tugas.filter((t) => t.off === o.id)
  const mk = kuis.filter((k) => k.off === o.id)
  const sesi = useMemo(() => sesiOf(o.id), [o.id])
  const me = meSiswa()
  const nl = nilaiSiswa(me.id).find((n) => n.off.id === o.id)

  if (!o) return null

  const k = kelasById(o.kelasId)
  const g = teacherById(o.guru)
  const s = subjectById(o.subjectId)
  const peserta = studentsOf(o.kelasId)
  const materiList = materiOf(o.id)
  const pendingTugas = mt.filter((t) => t.status === 'Belum Dikumpulkan')
  const coNames = o.co.map((cid) => teacherById(cid).sapaan).filter((n) => n && n !== '-')
  const allTeachers = [g.sapaan, ...coNames].filter((n) => n && n !== '-').join(', ')

  const hadirCount = sesi.filter((x) => x.status === 'Hadir').length || o.hadir
  const sakitCount = sesi.filter((x) => x.status === 'Sakit').length
  const izinCount = sesi.filter((x) => x.status === 'Izin').length
  const alpaCount = sesi.filter((x) => x.status === 'Alpa').length

  const menuItems = [
    { v: 'info', l: 'Informasi Kelas' },
    { v: 'diskusi', l: 'Diskusi' },
    { v: 'materi', l: 'Sesi Pembelajaran' },
    { v: 'tugas', l: 'Tugas' },
    { v: 'kuis', l: 'Kuis' },
    { v: 'peserta', l: 'Pengajar & Peserta' },
    { v: 'kehadiran', l: 'Presensi' },
    { v: 'nilai', l: 'Nilai' },
  ]

  const toggleLike = (key: string) => setLikes((prev) => ({ ...prev, [key]: !prev[key] }))
  const sendComment = (key: string) => {
    const text = (drafts[key] ?? '').trim()
    if (!text) return
    setComments((prev) => ({ ...prev, [key]: [...(prev[key] ?? []), text] }))
    setDrafts((prev) => ({ ...prev, [key]: '' }))
  }

  return (
    <div className="space-y-6">
      {/* ============ Edlink Full-Width Blue Course Banner ============ */}
      <div className="relative left-1/2 -translate-x-1/2 w-screen -mt-6 sm:-mt-8 overflow-hidden text-white shadow-soft bg-gradient-to-r from-[#0B3D5F] via-[#0d5485] to-[#0E86C7]">
        {/* Subtle wave accent */}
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
            {s.nama}
          </h1>
          <p className="text-xs sm:text-sm text-white/85 mt-0.5">
            Kelas: {k.nama !== '-' ? k.nama : o.kode}
          </p>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7 pt-4 border-t border-white/15 text-xs">
            <div>
              <div className="text-white/75">Kode Kelas</div>
              <div className="font-bold text-sm mt-0.5">{o.kode || s.kode || '-'}</div>
            </div>
            <div>
              <div className="text-white/75">Guru Pengajar</div>
              <div className="font-bold text-sm mt-0.5 truncate">{allTeachers || '-'}</div>
            </div>
            <div>
              <div className="text-white/75">Jumlah Peserta</div>
              <div className="font-bold text-sm mt-0.5">{peserta.length} peserta</div>
            </div>
            <div>
              <div className="text-white/75">Periode Akademik</div>
              <div className="font-bold text-sm mt-0.5">{o.semester}</div>
            </div>
          </div>
        </div>
      </div>

      {/* ============ 3-Column Edlink Classroom Body ============ */}
      <div className="grid lg:grid-cols-[235px_1fr] xl:grid-cols-[235px_1fr_290px] gap-6 items-start">
        {/* ---- LEFT SIDEBAR: Kembali + Vertical Menu + Scrollable Sesi List ---- */}
        <div className="space-y-4">
          <Link
            to="/siswa/beranda"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline px-2"
          >
            <ArrowLeft size={16} />
            Kembali
          </Link>

          <nav className="flex lg:block gap-1.5 overflow-x-auto pb-1 no-scrollbar" aria-label="Navigasi Kelas">
            {menuItems.map((m) => {
              const active = tab === m.v
              return (
                <button
                  key={m.v}
                  type="button"
                  onClick={() => setTab(m.v)}
                  className={cn(
                    'shrink-0 lg:w-full text-left px-3.5 py-2.5 rounded-xl text-[13.5px] transition-colors whitespace-nowrap',
                    active
                      ? 'bg-indigo-50 text-indigo-700 font-bold'
                      : 'text-ink/80 font-medium hover:bg-gray-100'
                  )}
                >
                  {m.l}
                </button>
              )
            })}
          </nav>

          {/* Scrollable Sesi List (Edlink style) */}
          <Card pad={false} className="overflow-hidden">
            <div className="max-h-[320px] overflow-y-auto divide-y divide-line">
              {materiList.length === 0 ? (
                <div className="p-4 text-xs text-muted text-center">Belum ada sesi</div>
              ) : (
                materiList.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setTab('materi')}
                    className="w-full text-left px-3.5 py-3 hover:bg-gray-50 transition-colors flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] text-muted">Sesi {p.no || '-'}</div>
                      <div className="text-xs font-bold text-ink line-clamp-2 mt-0.5">
                        {p.judul || '- Tidak ada topik -'}
                      </div>
                    </div>
                    <ChevronDown size={14} className="text-muted shrink-0" />
                  </button>
                ))
              )}
            </div>
          </Card>
        </div>

        {/* ---- CENTER COLUMN ---- */}
        <div className="space-y-4 min-w-0">
          {tab === 'diskusi' && (
            <>
              {/* Tugas Posts in Feed */}
              {mt.map((t) => {
                const key = `tugas-${t.id}`
                const liked = !!likes[key]
                const itemComments = comments[key] ?? []
                const isDone = t.status === 'Dikumpulkan' || t.status === 'Dinilai'
                const isLate = t.status === 'Terlambat'
                return (
                  <Card key={key} className="!p-5">
                    {/* Author Header */}
                    <div className="flex items-start gap-3">
                      <span className="w-9 h-9 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center shrink-0">
                        <User size={18} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs leading-snug">
                          <b className="text-ink">{g.sapaan}</b>{' '}
                          <span className="text-muted">menambahkan tugas</span>{' '}
                          <span className="text-[#0E86C7] font-semibold">› {s.nama}</span>
                        </div>
                        <div className="text-[11px] text-muted mt-0.5">
                          {t.mulai ? fmtBatas(t.mulai) : 'Terbaru'}
                        </div>
                      </div>
                    </div>

                    {/* Inner Embedded Task Card */}
                    <div className="mt-4 border border-line rounded-xl p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="w-9 h-9 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0">
                            <ClipboardList size={18} />
                          </span>
                          <div className="min-w-0">
                            <Link
                              to={`/siswa/tugas/${t.id}`}
                              className="font-bold text-sm text-ink hover:text-primary"
                            >
                              {t.judul}
                            </Link>
                            <div className="text-[11px] text-muted mt-0.5">
                              Batas tanggal &amp; waktu pengumpulan:{' '}
                              <b className="text-ink">{t.batas ? fmtBatas(t.batas) : '-'}</b>
                            </div>
                          </div>
                        </div>

                        <span
                          className={cn(
                            'px-2.5 py-1 rounded-md text-[11px] font-bold shrink-0',
                            isDone
                              ? 'bg-emerald-500 text-white'
                              : isLate
                                ? 'bg-amber-500 text-white'
                                : 'bg-amber-400 text-white'
                          )}
                        >
                          {t.status}
                        </span>
                      </div>

                      {t.instruksi && (
                        <p className="text-xs text-muted mt-3 line-clamp-2 leading-relaxed">
                          {t.instruksi}
                        </p>
                      )}

                      <Link
                        to={`/siswa/tugas/${t.id}`}
                        className="inline-block text-xs font-bold text-amber-600 hover:underline mt-2"
                      >
                        Baca Selengkapnya...
                      </Link>

                      {t.lampiran.length > 0 && (
                        <div className="mt-3 bg-indigo-50/70 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-ink truncate">
                            {t.lampiran[0].nama}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              download(t.lampiran[0].nama)
                              toast(`Mengunduh ${t.lampiran[0].nama}`, 'info')
                            }}
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#0E86C7] hover:underline shrink-0"
                          >
                            <Download size={13} /> Unduh
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Social Actions */}
                    <FeedFooter
                      liked={liked}
                      onLike={() => toggleLike(key)}
                      commentCount={itemComments.length}
                      comments={itemComments}
                      draft={drafts[key] ?? ''}
                      onDraft={(v) => setDrafts((p) => ({ ...p, [key]: v }))}
                      onSend={() => sendComment(key)}
                      meInitial={initials(me.nama || 'S')}
                    />
                  </Card>
                )
              })}

              {/* Materi Posts in Feed */}
              {materiList.map((p) =>
                p.items.map((m) => {
                  const key = `materi-${m.id}`
                  const liked = !!likes[key]
                  const itemComments = comments[key] ?? []
                  return (
                    <Card key={key} className="!p-5">
                      <div className="flex items-start gap-3">
                        <span className="w-9 h-9 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center shrink-0">
                          <User size={18} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs leading-snug">
                            <b className="text-ink">{g.sapaan}</b>{' '}
                            <span className="text-muted">menambahkan materi pada</span>{' '}
                            <span className="text-[#0E86C7] font-semibold">
                              › {s.nama} › Sesi ke {p.no || 1}
                            </span>
                          </div>
                          <div className="text-[11px] text-muted mt-0.5">{m.tanggal || p.tanggal}</div>
                        </div>
                      </div>

                      <h4 className="font-extrabold text-[15px] text-ink mt-4">
                        {m.judul}
                      </h4>

                      <div className="mt-3 bg-indigo-50/70 rounded-lg px-3 py-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileIcon t={m.tipe} size={16} />
                          <span className="text-xs font-semibold text-ink truncate">
                            {m.judul}{m.ext ? `.${m.ext.toLowerCase()}` : ''}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            type="button"
                            onClick={() => nav(`/siswa/kelas/${o.id}/materi/${m.id}`)}
                            className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                          >
                            <Eye size={13} /> Pratinjau
                          </button>
                          {m.tipe !== 'youtube' && (
                            <button
                              type="button"
                              onClick={() => {
                                download(m.judul + '.txt')
                                toast(`Mengunduh ${m.judul}`, 'info')
                              }}
                              className="inline-flex items-center gap-1 text-xs font-bold text-[#0E86C7] hover:underline"
                            >
                              <Download size={13} /> Unduh
                            </button>
                          )}
                        </div>
                      </div>

                      <FeedFooter
                        liked={liked}
                        onLike={() => toggleLike(key)}
                        commentCount={itemComments.length}
                        comments={itemComments}
                        draft={drafts[key] ?? ''}
                        onDraft={(v) => setDrafts((prev) => ({ ...prev, [key]: v }))}
                        onSend={() => sendComment(key)}
                        meInitial={initials(me.nama || 'S')}
                      />
                    </Card>
                  )
                })
              )}

              {/* Fallback Class Announcements */}
              {classAnn(o).map((a) => {
                const key = `ann-${a.id}`
                const liked = !!likes[key]
                const itemComments = comments[key] ?? []
                return (
                  <Card key={key} className="!p-5">
                    <div className="flex items-start gap-3">
                      <span className="w-9 h-9 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center shrink-0">
                        <User size={18} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs leading-snug">
                          <b className="text-ink">{g.sapaan}</b>{' '}
                          <span className="text-muted">membuat pengumuman di</span>{' '}
                          <span className="text-[#0E86C7] font-semibold">› {s.nama}</span>
                        </div>
                        <div className="text-[11px] text-muted mt-0.5">{a.w}</div>
                      </div>
                      <Badge tone="blue">
                        <span className="flex items-center gap-1">
                          <Megaphone size={11} /> Info
                        </span>
                      </Badge>
                    </div>

                    <h4 className="font-bold text-sm text-ink mt-3">{a.t}</h4>
                    <p className="text-xs text-muted mt-1 leading-relaxed">{a.d}</p>

                    <FeedFooter
                      liked={liked}
                      onLike={() => toggleLike(key)}
                      commentCount={itemComments.length}
                      comments={itemComments}
                      draft={drafts[key] ?? ''}
                      onDraft={(v) => setDrafts((prev) => ({ ...prev, [key]: v }))}
                      onSend={() => sendComment(key)}
                      meInitial={initials(me.nama || 'S')}
                    />
                  </Card>
                )
              })}
            </>
          )}

          {tab === 'info' && (
            <Card className="!p-6 space-y-4">
              <CardTitle>Informasi Kelas</CardTitle>
              <dl className="grid sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-xs text-muted">Mata Pelajaran</dt>
                  <dd className="font-bold mt-0.5">{s.nama}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Kode Kelas</dt>
                  <dd className="font-bold mt-0.5">{o.kode || s.kode || '-'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Kelas / Jurusan</dt>
                  <dd className="font-bold mt-0.5">
                    {k.nama} • {jurusanNama(k.jurusan)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Periode Akademik</dt>
                  <dd className="font-bold mt-0.5">{o.semester}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-muted">Guru Pengajar</dt>
                  <dd className="font-bold mt-0.5">{allTeachers || '-'}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-muted">Jadwal</dt>
                  <dd className="font-bold mt-0.5">
                    {o.jadwal.length ? o.jadwal.map(fmtSlot).join(' • ') : 'Jadwal belum diatur'}
                  </dd>
                </div>
              </dl>
            </Card>
          )}

          {tab === 'materi' && (
            <div>
              <h3 className="text-lg font-extrabold mb-4">Sesi Pembelajaran</h3>
              <MateriList offId={o.id} />
            </div>
          )}

          {tab === 'tugas' && (
            <Card pad={false} className="overflow-hidden">
              {mt.length ? (
                mt.map((t) => <TugasRow key={t.id} t={t} />)
              ) : (
                <Empty title="Belum ada tugas" text="Tugas dari guru akan tampil di sini." />
              )}
            </Card>
          )}

          {tab === 'kuis' &&
            (mk.length ? (
              <div className="grid md:grid-cols-2 gap-4">
                {mk.map((kItem) => (
                  <KuisCard key={kItem.id} k={kItem} />
                ))}
              </div>
            ) : (
              <Card>
                <Empty title="Belum ada kuis" text="Kuis dari guru akan tampil di sini." />
              </Card>
            ))}

          {tab === 'peserta' && (
            <div className="space-y-4">
              <Card className="!p-5">
                <CardTitle>Guru Pengajar</CardTitle>
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center text-xs font-extrabold">
                    {initials(g.sapaan)}
                  </span>
                  <div>
                    <div className="font-bold text-sm">{g.sapaan}</div>
                    <div className="text-xs text-muted">Guru Pengampu</div>
                  </div>
                </div>
              </Card>
              <Card className="!p-5">
                <CardTitle>Peserta Kelas ({peserta.length})</CardTitle>
                {peserta.length === 0 ? (
                  <p className="text-sm text-muted">Belum ada data peserta.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {peserta.map((st) => (
                      <li key={st.id} className="py-2.5 flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-gray-100 text-ink flex items-center justify-center text-xs font-bold">
                          {initials(st.nama)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold truncate">{st.nama}</div>
                          {st.nis && <div className="text-xs text-muted">NIS {st.nis}</div>}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          )}

          {tab === 'kehadiran' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(['Hadir', 'Izin', 'Sakit', 'Alpa'] as const).map((st) => (
                  <Card key={st} className="!p-4">
                    <StatusBadge s={st} />
                    <div className="text-2xl font-extrabold mt-2">
                      {sesi.filter((x) => x.status === st).length}
                    </div>
                  </Card>
                ))}
              </div>
              <DataTable
                rows={sesi.map((sItem) => ({ ...sItem, id: sItem.no }))}
                pageSize={10}
                cols={[
                  { key: 'no', header: 'Sesi', sort: (r) => r.no, render: (r) => <b>Sesi {r.no}</b> },
                  { key: 'tgl', header: 'Tanggal', sort: (r) => r.tanggal.getTime(), render: (r) => r.tgl },
                  { key: 'jam', header: 'Jam' },
                  { key: 'materi', header: 'Materi' },
                  { key: 'status', header: 'Status', render: (r) => <StatusBadge s={r.status} /> },
                ]}
                searchText={(r) => r.materi + r.status}
                searchPlaceholder="Cari materi atau status"
              />
            </div>
          )}

          {tab === 'nilai' && (
            <div className="space-y-4">
              <Card pad={false} className="overflow-hidden">
                <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[420px]">
                  <thead className="bg-gray-50 text-xs uppercase text-muted text-left">
                    <tr>
                      <th className="p-4">Komponen</th>
                      <th>Jenis</th>
                      <th>Status</th>
                      <th className="text-right pr-4">Nilai</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ...mt.map((t) => ({ j: t.judul, k: 'Tugas', s: t.status, n: t.nilai })),
                      ...mk.map((kItem) => ({ j: kItem.judul, k: 'Kuis', s: kItem.status, n: kItem.skor })),
                      { j: 'Ujian Tengah Semester', k: 'UTS', s: 'Dinilai', n: nl?.uts },
                    ].map((r, i) => (
                      <tr key={i} className="border-t border-line h-12">
                        <td className="p-4 font-semibold">{r.j}</td>
                        <td>{r.k}</td>
                        <td>
                          <StatusBadge s={r.s} />
                        </td>
                        <td className="text-right pr-4 font-extrabold">{r.n ?? '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </Card>
              <Card className="text-center">
                <CardTitle>Nilai Akhir Sementara</CardTitle>
                <Ring value={nl?.rata ?? 0} size={130} sub={`Predikat ${nl?.predikat}`} />
                <p className="text-xs text-muted mt-3">Bobot: tugas 30%, kuis 20%, UTS 30%, UAS 20%.</p>
              </Card>
            </div>
          )}
        </div>

        {/* ---- RIGHT SIDEBAR: Tugas belum dikumpulkan + Presensi ---- */}
        <div className="space-y-5 lg:col-span-2 xl:col-span-1">
          <div>
            <h3 className="text-sm font-extrabold text-ink mb-2.5">Tugas belum dikumpulkan</h3>
            <Card className="!p-4">
              {pendingTugas.length === 0 ? (
                <p className="text-xs text-muted">Tidak ada tugas.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {pendingTugas.map((t) => (
                    <li key={t.id} className="py-2 first:pt-0 last:pb-0">
                      <Link
                        to={`/siswa/tugas/${t.id}`}
                        className="block text-xs font-bold text-ink hover:text-primary"
                      >
                        {t.judul}
                      </Link>
                      <span className="text-[11px] text-muted">
                        {t.batas ? fmtBatas(t.batas) : '-'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <div>
            <h3 className="text-sm font-extrabold text-ink mb-2.5">Presensi</h3>
            <Card className="!p-5">
              <div className="font-bold text-sm text-ink">Kehadiran</div>
              <div className="flex items-center gap-1.5 text-xs text-muted mt-0.5">
                <span>
                  {hadirCount} dari {o.total || o.done} Total Sesi
                </span>
                <Info size={12} />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center mt-4 pt-3 border-t border-line">
                <div>
                  <div className="text-[11px] text-muted">Hadir</div>
                  <div className="text-sm font-extrabold text-ink mt-1">{hadirCount}</div>
                </div>
                <div>
                  <div className="text-[11px] text-muted">Sakit</div>
                  <div className="text-sm font-extrabold text-ink mt-1">{sakitCount}</div>
                </div>
                <div>
                  <div className="text-[11px] text-muted">Izin</div>
                  <div className="text-sm font-extrabold text-ink mt-1">{izinCount}</div>
                </div>
                <div>
                  <div className="text-[11px] text-muted">Alpa</div>
                  <div className="text-sm font-extrabold text-ink mt-1">{alpaCount}</div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setTab('kehadiran')}
                className="block text-xs font-bold text-amber-600 hover:underline mt-4"
              >
                Lihat Detail Presensi
              </button>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

function FeedFooter({
  liked,
  onLike,
  commentCount,
  comments,
  draft,
  onDraft,
  onSend,
  meInitial,
}: {
  liked: boolean
  onLike: () => void
  commentCount: number
  comments: string[]
  draft: string
  onDraft: (v: string) => void
  onSend: () => void
  meInitial: string
}) {
  return (
    <div className="mt-4 pt-3 border-t border-line">
      <div className="flex items-center justify-between text-xs text-muted">
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={onLike}
            className={cn(
              'inline-flex items-center gap-1.5 font-semibold transition-colors',
              liked ? 'text-rose-600' : 'hover:text-ink'
            )}
          >
            <Heart size={14} className={liked ? 'fill-rose-600' : ''} />
            Suka
          </button>
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <MessageSquare size={14} />
            Komentar{commentCount > 0 ? ` (${commentCount})` : ''}
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <Share2 size={14} />
          Bagikan
        </span>
      </div>

      {comments.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {comments.map((c, idx) => (
            <li key={idx} className="text-xs bg-gray-50 rounded-lg px-3 py-2 text-ink">
              {c}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 flex items-center gap-2.5">
        <span className="w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center text-[10px] font-extrabold shrink-0">
          {meInitial}
        </span>
        <input
          value={draft}
          onChange={(e) => onDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              onSend()
            }
          }}
          placeholder="Tambahkan komentar..."
          className="flex-1 h-8 rounded-lg bg-gray-100 px-3 text-xs outline-none focus:ring-2 focus:ring-primary/20"
        />
        <button
          type="button"
          onClick={onSend}
          aria-label="Kirim komentar"
          className="w-7 h-7 rounded-lg text-muted hover:text-primary flex items-center justify-center"
        >
          <Send size={14} />
        </button>
      </div>
    </div>
  )
}
