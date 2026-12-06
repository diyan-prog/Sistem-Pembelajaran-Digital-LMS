import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Award,
  ChevronDown,
  ClipboardCheck,
  Megaphone,
  Pencil,
  Send,
  Trash2,
} from 'lucide-react'
import {
  Avatar,
  Btn,
  Card,
  CardTitle,
  DataTable,
  Empty,
  Input,
  Modal,
  NameCell,
  PageHeader,
  SearchBar,
  StatusBadge,
  Textarea,
  cn,
  useCrumbs,
  useTab,
} from '@/components/ui'
import { useApp } from '@/context'
import { classAnn } from '@/pages/shared'
import {
  archived,
  currentUserId,
  fmtSlot,
  jurusanNama,
  kelasById,
  materiOf,
  offeringById,
  offeringTitle,
  students,
  studentsOf,
  subjectById,
  teacherById,
  tugas,
  useData,
} from '@/lib/data'
import { mine, waiting } from './common'
import { KelolaMateri } from './materi'
import { TugasListGuru } from './tugas'
import { KuisListGuru } from './kuis'
import { EdlinkGuruClassCard } from './edlink-guru-card'

export function GuruKelasSaya() {
  useData()
  const [tab, setTab] = useTab('aktif', 'kelas')
  const [q, setQ] = useState('')
  const [sem, setSem] = useState('Semua')
  const uid = currentUserId()
  const active = mine()
  const arch = archived.filter((o) => o.guru === uid || o.co.includes(uid))
  const base = tab === 'aktif' ? active : arch
  const semesters = [...new Set([...active, ...arch].map((o) => o.semester).filter(Boolean))]
  const totalSiswa = active.reduce((sum, o) => sum + studentsOf(o.kelasId).length, 0)

  const list = useMemo(
    () =>
      base.filter((o) => {
        const t = `${subjectById(o.subjectId).nama} ${o.kode} ${kelasById(o.kelasId).nama}`.toLowerCase()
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
            Ruang Kelas Mengajar
          </h1>
          <p className="text-xs sm:text-sm text-white/85 mt-0.5">
            Seluruh kelas mata pelajaran yang Anda ampu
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
              <div className="text-white/75">Total Siswa Diampu</div>
              <div className="font-bold text-sm mt-0.5">{totalSiswa} siswa</div>
            </div>
            <div>
              <div className="text-white/75">Periode Akademik</div>
              <div className="font-bold text-sm mt-0.5">
                {active[0]?.semester || 'Semester Aktif'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Edlink 2-Column Body */}
      <div className="grid lg:grid-cols-[235px_1fr] gap-6 items-start">
        {/* Left Sidebar */}
        <div className="space-y-4">
          <Link
            to="/guru/beranda"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline px-2"
          >
            <ArrowLeft size={16} />
            Kembali
          </Link>

          <nav className="space-y-0.5" aria-label="Status Kelas">
            {[
              { v: 'aktif', l: 'Kelas Aktif', n: active.length },
              { v: 'arsip', l: 'Kelas Arsip', n: arch.length },
            ].map((m) => (
              <button
                key={m.v}
                type="button"
                onClick={() => setTab(m.v)}
                className={cn(
                  'w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13.5px] transition-colors',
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
              placeholder="Cari berdasarkan mata pelajaran, kode kelas, atau kelas..."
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
                <EdlinkGuruClassCard key={o.id} o={o} to={`/guru/kelas/${o.id}`} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function KelasDetailGuru() {
  const { id } = useParams()
  const o = offeringById(id!)
  const [tab, setTab] = useTab('beranda')
  const { toast, confirm } = useApp()
  const [anns, setAnns] = useState(() => classAnn(o))
  const [f, setF] = useState({ t: '', d: '' })
  const [e, setE] = useState<Record<string, string>>({})
  const [edit, setEdit] = useState<string | null>(null)

  const ss = studentsOf(o.kelasId)
  const s = subjectById(o.subjectId)
  const k = kelasById(o.kelasId)
  const g = teacherById(o.guru)
  const materiList = materiOf(o.id)
  const classTugas = tugas.filter((t) => t.off === o.id && t.gStatus !== 'Draft')
  const pendingReview = classTugas
    .map((t) => ({ t, n: waiting(t.id) }))
    .filter((x) => x.n > 0)

  const coNames = o.co.map((cid) => teacherById(cid).sapaan).filter((n) => n && n !== '-')
  const allTeachers = [g.sapaan, ...coNames].filter((n) => n && n !== '-').join(', ')

  const post = () => {
    const x: Record<string, string> = {}
    if (!f.t.trim()) x.t = 'Judul wajib diisi'
    if (f.d.trim().length < 10) x.d = 'Isi minimal 10 karakter'
    setE(x)
    if (Object.keys(x).length) return
    if (edit) {
      setAnns(anns.map((a) => (a.id === edit ? { ...a, t: f.t, d: f.d } : a)))
    } else {
      setAnns([
        {
          id: 'a' + Date.now(),
          t: f.t,
          d: f.d,
          w: new Date().toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          }),
        },
        ...anns,
      ])
    }
    setF({ t: '', d: '' })
    setEdit(null)
    toast(edit ? 'Pengumuman diperbarui' : 'Pengumuman berhasil dipublikasikan')
  }

  const menuItems = [
    { v: 'info', l: 'Informasi Kelas' },
    { v: 'beranda', l: 'Diskusi & Pengumuman' },
    { v: 'materi', l: 'Sesi Pembelajaran' },
    { v: 'tugas', l: 'Tugas' },
    { v: 'kuis', l: 'Kuis' },
    { v: 'presensi', l: 'Presensi' },
    { v: 'nilai', l: 'Rekap Nilai' },
    { v: 'siswa', l: `Siswa (${ss.length})` },
  ]

  return (
    <div className="space-y-6">
      {/* Full-Width Blue Course Banner */}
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
              <div className="text-white/75">Jumlah Siswa</div>
              <div className="font-bold text-sm mt-0.5">{ss.length} siswa</div>
            </div>
            <div>
              <div className="text-white/75">Periode Akademik</div>
              <div className="font-bold text-sm mt-0.5">{o.semester}</div>
            </div>
          </div>
        </div>
      </div>

      {/* 3-Column Edlink Classroom Body */}
      <div className="grid lg:grid-cols-[235px_1fr] xl:grid-cols-[235px_1fr_290px] gap-6 items-start">
        {/* Left Sidebar */}
        <div className="space-y-4">
          <Link
            to="/guru/kelas"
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

          {/* Scrollable Sesi List */}
          <Card pad={false} className="overflow-hidden hidden lg:block">
            <div className="max-h-[300px] overflow-y-auto divide-y divide-line">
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

        {/* Center Main Content */}
        <div
          className={cn(
            'min-w-0 space-y-4',
            tab !== 'beranda' && 'xl:col-span-2'
          )}
        >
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
                  <dt className="text-xs text-muted">Jadwal</dt>
                  <dd className="font-bold mt-0.5">
                    {o.jadwal.length ? o.jadwal.map(fmtSlot).join(' • ') : 'Jadwal belum diatur'}
                  </dd>
                </div>
              </dl>
            </Card>
          )}

          {tab === 'beranda' && (
            <>
              <Card className="!p-5">
                <CardTitle icon={<Megaphone size={18} className="text-primary" />}>
                  {edit ? 'Edit Pengumuman Kelas' : 'Buat Pengumuman Kelas'}
                </CardTitle>
                <div className="space-y-3">
                  <Input
                    label="Judul"
                    value={f.t}
                    onChange={(x) => setF({ ...f, t: x.target.value })}
                    error={e.t}
                    placeholder="Contoh: Persiapan praktikum minggu depan"
                  />
                  <Textarea
                    label="Isi Pengumuman"
                    value={f.d}
                    onChange={(x) => setF({ ...f, d: x.target.value })}
                    error={e.d}
                    placeholder="Tulis informasi untuk siswa..."
                  />
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-muted">
                      Pengumuman bersifat satu arah kepada seluruh siswa kelas ini.
                    </span>
                    <div className="flex gap-2">
                      {edit && (
                        <Btn
                          variant="outline"
                          onClick={() => {
                            setEdit(null)
                            setF({ t: '', d: '' })
                          }}
                        >
                          Batal
                        </Btn>
                      )}
                      <Btn onClick={post} icon={<Send size={15} />}>
                        {edit ? 'Simpan' : 'Publikasikan'}
                      </Btn>
                    </div>
                  </div>
                </div>
              </Card>

              <div className="space-y-4">
                <h3 className="text-base font-extrabold text-ink">Pengumuman Kelas</h3>
                {anns.map((a) => (
                  <Card key={a.id} className="!p-5">
                    <div className="flex items-start gap-3">
                      <Avatar name={g.sapaan || 'Guru'} size={36} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold text-ink">{g.sapaan}</div>
                            <div className="text-[11px] text-muted">{a.w}</div>
                          </div>
                          <div className="flex items-center gap-1">
                            <Btn
                              variant="ghost"
                              className="!px-2 !h-8"
                              aria-label="Edit"
                              onClick={() => {
                                setEdit(a.id)
                                setF({ t: a.t, d: a.d })
                              }}
                            >
                              <Pencil size={15} />
                            </Btn>
                            <Btn
                              variant="ghost"
                              className="!px-2 !h-8"
                              aria-label="Hapus"
                              onClick={() =>
                                confirm({
                                  title: 'Hapus Pengumuman?',
                                  message: `"${a.t}" akan dihapus.`,
                                  danger: true,
                                  onOk: () => {
                                    setAnns(anns.filter((x) => x.id !== a.id))
                                    toast('Pengumuman dihapus')
                                  },
                                })
                              }
                            >
                              <Trash2 size={15} className="text-danger" />
                            </Btn>
                          </div>
                        </div>
                        <h4 className="font-bold text-sm text-ink mt-2.5">{a.t}</h4>
                        <p className="text-sm text-muted mt-1 leading-relaxed">{a.d}</p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </>
          )}

          {tab === 'materi' && <KelolaMateri offId={o.id} embedded />}

          {tab === 'presensi' && (
            <Card className="!p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <b className="text-base">
                  Pertemuan terlaksana: {o.done} dari {o.total} sesi
                </b>
                <p className="text-sm text-muted mt-0.5">
                  Kelola presensi manual, mulai sesi baru, atau lihat rekap kehadiran siswa.
                </p>
              </div>
              <div className="flex gap-3">
                <Btn variant="outline" to={`/guru/presensi/${o.id}/rekap`}>
                  Rekap Presensi
                </Btn>
                <Btn to={`/guru/presensi/${o.id}`} icon={<ClipboardCheck size={17} />}>
                  Daftar Pertemuan
                </Btn>
              </div>
            </Card>
          )}

          {tab === 'tugas' && <TugasListGuru offId={o.id} />}
          {tab === 'kuis' && <KuisListGuru offId={o.id} />}

          {tab === 'nilai' && (
            <Card className="!p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <b className="text-base">Rata-rata nilai kelas: {o.rata}</b>
                <p className="text-sm text-muted mt-0.5">
                  Lihat matriks nilai dengan bobot dan nilai akhir seluruh siswa.
                </p>
              </div>
              <Btn to={`/guru/rekap-nilai/${o.id}`} icon={<Award size={17} />}>
                Buka Rekap Nilai
              </Btn>
            </Card>
          )}

          {tab === 'siswa' && <SiswaKelasTable kelasId={o.kelasId} />}
        </div>

        {/* Right Sidebar (shown on Diskusi tab) */}
        {tab === 'beranda' && (
          <div className="space-y-5 lg:col-span-2 xl:col-span-1">
            <div>
              <h3 className="text-sm font-extrabold text-ink mb-2.5">Menunggu Penilaian</h3>
              <Card className="!p-4">
                {pendingReview.length === 0 ? (
                  <p className="text-xs text-muted">Tidak ada tugas menunggu dinilai.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {pendingReview.map(({ t, n }) => (
                      <li key={t.id} className="py-2 first:pt-0 last:pb-0">
                        <Link
                          to={`/guru/penilaian?tugas=${t.id}`}
                          className="flex items-center justify-between gap-2 text-xs font-bold text-ink hover:text-primary"
                        >
                          <span className="truncate">{t.judul}</span>
                          <span className="text-amber-600 shrink-0">{n} siswa</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>

            <div>
              <h3 className="text-sm font-extrabold text-ink mb-2.5">Ringkasan Kelas</h3>
              <Card className="!p-5 space-y-3">
                <div className="flex justify-between text-xs">
                  <span className="text-muted">Pertemuan Terlaksana</span>
                  <b className="text-ink">
                    {o.done} / {o.total} sesi
                  </b>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted">Rata-rata Nilai</span>
                  <b className="text-primary">{o.rata}</b>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted">Jumlah Peserta</span>
                  <b className="text-ink">{ss.length} siswa</b>
                </div>
                <div className="pt-2 border-t border-line flex gap-3">
                  <Link
                    to={`/guru/presensi/${o.id}`}
                    className="text-xs font-bold text-primary hover:underline"
                  >
                    Kelola Presensi →
                  </Link>
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export function SiswaKelasTable({ kelasId }: { kelasId: string }) {
  const [d, setD] = useState<string | null>(null)
  const s = students.find((x) => x.id === d)
  return (
    <>
      <DataTable
        rows={studentsOf(kelasId)}
        searchText={(s) => s.nama + s.nis}
        searchPlaceholder="Cari nama atau NIS"
        onRow={(s) => setD(s.id)}
        cols={[
          {
            key: 'nama',
            header: 'Siswa',
            sort: (s) => s.nama,
            render: (s) => <NameCell name={s.nama} sub={kelasById(s.kelasId).nama} />,
          },
          { key: 'nis', header: 'NIS', sort: (s) => s.nis },
          {
            key: 'jk',
            header: 'JK',
            render: (s) => (s.jk === 'L' ? 'Laki-laki' : 'Perempuan'),
          },
          {
            key: 'hadir',
            header: 'Kehadiran',
            sort: (s) => s.hadir,
            render: (s) => (
              <span className={cn('font-bold', s.hadir < 75 && 'text-danger')}>{s.hadir}%</span>
            ),
          },
          { key: 'rata', header: 'Rata-rata Nilai', sort: (s) => s.rata },
          {
            key: 'st',
            header: 'Status',
            render: (s) => <StatusBadge s={s.risiko ? 'Berisiko' : 'Aman'} />,
          },
        ]}
      />
      <Modal open={!!s} onClose={() => setD(null)} title="Profil Siswa">
        {s && (
          <div className="text-center">
            <Avatar name={s.nama} size={72} className="mx-auto" />
            <h4 className="font-bold text-lg mt-2">{s.nama}</h4>
            <p className="text-sm text-muted">
              NIS {s.nis} • {kelasById(s.kelasId).nama}
            </p>
            <div className="grid grid-cols-3 gap-3 mt-4">
              {[
                ['Kehadiran', s.hadir + '%'],
                ['Nilai', s.rata],
                ['Tugas Belum', s.belum],
              ].map(([a, b]) => (
                <div key={a as string} className="bg-gray-50 rounded-xl py-3">
                  <div className="font-extrabold text-xl">{b}</div>
                  <div className="text-xs text-muted">{a}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}

export function DaftarSiswaPage() {
  const { id } = useParams()
  const o = offeringById(id!)
  return (
    <div>
      <PageHeader
        crumbs={useCrumbs(
          { l: 'Kelas Saya', to: '/guru/kelas' },
          { l: subjectById(o.subjectId).nama, to: `/guru/kelas/${id}` },
          { l: 'Daftar Siswa' }
        )}
        title="Daftar Siswa Kelas"
        subtitle={offeringTitle(o)}
      />
      <SiswaKelasTable kelasId={o.kelasId} />
    </div>
  )
}
