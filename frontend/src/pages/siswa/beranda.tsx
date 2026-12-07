import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Award,
  BookOpen,
  Bot,
  Calendar,
  CheckSquare,
  ClipboardList,
  HelpCircle,
  Megaphone,
  MoreVertical,
} from 'lucide-react'
import { Card, Empty, SearchBar, Select, useTab, cn } from '@/components/ui'
import {
  archived,
  kuis,
  myKelasId,
  myOfferings,
  myTugas,
  offeringById,
  offeringTitle,
  siswaOfferings,
  subjectById,
  teacherById,
  useData,
} from '@/lib/data'
import { MobileAcademicMenu, MobileTodayCard, ScheduleCard } from '@/pages/shared'
import { shortBatas } from './deadline'
import { EdlinkClassCard } from './edlink-card'

export function PerluDikerjakan({ limit }: { limit?: number }) {
  useData()
  const [filterMapel, setFilterMapel] = useState('Semua')
  const items = [
    ...myTugas()
      .filter((t) => t.status === 'Belum Dikumpulkan' || t.status === 'Terlambat')
      .map((t) => {
        const o = offeringById(t.off)
        return {
          k: 'tugas' as const,
          id: t.id,
          judul: t.judul,
          mapel: subjectById(o.subjectId).nama,
          kelas: offeringTitle(o),
          batas: t.batas,
        }
      }),
    ...kuis
      .filter((k) => k.status === 'Tersedia' || k.status === 'Belum Dibuka')
      .map((k) => {
        const o = offeringById(k.off)
        return {
          k: 'kuis' as const,
          id: k.id,
          judul: k.judul,
          mapel: subjectById(o.subjectId).nama,
          kelas: offeringTitle(o),
          batas: k.tutup,
        }
      }),
  ].sort((a, b) => (a.batas || '').localeCompare(b.batas || ''))

  const mapelList = ['Semua', ...new Set(items.map((x) => x.mapel))]
  const visible = items.filter((x) => filterMapel === 'Semua' || x.mapel === filterMapel)

  return (
    <div className="bg-white -mx-4 px-4 pt-5 pb-4 lg:mx-0 lg:border lg:border-line lg:rounded-[20px] lg:shadow-soft lg:p-5 min-w-0">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-lg lg:text-base font-extrabold flex items-center gap-2 text-ink">
          <span className="lg:hidden">Perlu kamu kerjakan</span>
          <span className="hidden lg:inline">Perlu Dikerjakan</span>
          <span className="hidden lg:flex min-w-5 h-5 px-1.5 rounded-full bg-rose-100 text-rose-600 text-xs font-bold items-center justify-center">
            {items.length}
          </span>
        </h3>
        <Link to="/siswa/tugas" className="hidden lg:inline text-xs font-bold text-primary hover:underline">
          Lihat Semua
        </Link>
      </div>
      <p className="text-xs text-muted mb-3">
        Ada tugas atau kuis yang belum dikerjakan
      </p>

      {mapelList.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-2 mb-2 no-scrollbar lg:hidden">
          {mapelList.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setFilterMapel(m)}
              className={cn(
                'px-3.5 py-2 rounded-xl text-xs font-bold border whitespace-nowrap shrink-0 transition-colors',
                filterMapel === m
                  ? 'border-[#0B3D5F] bg-[#E6F0F7] text-[#0B3D5F]'
                  : 'border-line bg-white text-ink/80'
              )}
            >
              {m}
            </button>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <Empty title="Semua beres!" text="Tidak ada tugas atau kuis yang perlu dikerjakan." />
      ) : (
        <ul className="divide-y divide-line">
          {visible.slice(0, limit ?? 5).map((t) => (
            <li key={`${t.k}-${t.id}`} className="min-w-0">
              <Link
                to={t.k === 'tugas' ? `/siswa/tugas/${t.id}` : `/siswa/kuis/${t.id}`}
                className="flex items-center gap-3.5 py-3.5 lg:py-2.5 hover:bg-gray-50/70 rounded-xl transition-colors min-w-0"
              >
                <span
                  className={cn(
                    'w-11 h-11 lg:w-9 lg:h-9 rounded-xl flex items-center justify-center shrink-0',
                    t.k === 'kuis'
                      ? 'bg-[#E53935] text-white lg:bg-emerald-50 lg:text-emerald-600'
                      : 'bg-[#0097A7] text-white lg:bg-cyan-50 lg:text-cyan-600'
                  )}
                >
                  {t.k === 'kuis' ? <HelpCircle size={20} /> : <ClipboardList size={20} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-sm lg:text-[13.5px] text-ink leading-snug line-clamp-2 break-words">
                    {t.judul}
                  </div>
                  <div className="hidden lg:block text-[11px] uppercase text-muted truncate mt-0.5">
                    {t.kelas}
                  </div>
                  <div className="text-xs lg:text-[11px] text-muted mt-0.5 truncate">
                    {t.batas ? `Batas waktu: ${shortBatas(t.batas).replace(/^Batas:\s*/i, '')}` : 'Batas waktu: -'}
                  </div>
                </div>
                <MoreVertical size={17} className="text-muted shrink-0 lg:hidden" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {visible.length > 0 && (
        <div className="pt-3 text-center lg:hidden">
          <Link to="/siswa/tugas" className="text-xs font-bold text-[#0B3D5F] hover:underline">
            Lihat semua ({visible.length})
          </Link>
        </div>
      )}
    </div>
  )
}

const MENU_AKADEMIK_SISWA = [
  { label: 'Jadwal', to: '/siswa/jadwal', icon: Calendar, tone: 'bg-[#EBF4FF] text-[#1D72C2]' },
  { label: 'Materi', to: '/siswa/kelas', icon: BookOpen, tone: 'bg-[#FFF8E1] text-[#D97706]' },
  { label: 'Presensi', to: '/siswa/nilai', icon: CheckSquare, tone: 'bg-[#E8F8F0] text-[#059669]' },
  { label: 'Kuis', to: '/siswa/tugas', icon: HelpCircle, tone: 'bg-[#FDECEC] text-[#DC2626]' },
  { label: 'Tugas', to: '/siswa/tugas', icon: ClipboardList, tone: 'bg-[#E6F7FA] text-[#0891B2]' },
  { label: 'Nilai', to: '/siswa/nilai', icon: Award, tone: 'bg-[#F3EEFF] text-[#7C3AED]' },
  { label: 'Pengumuman', to: '/siswa/pengumuman', icon: Megaphone, tone: 'bg-[#FCE7F3] text-[#DB2777]' },
  { label: 'Asisten', to: null, icon: Bot, tone: 'bg-[#EEF2F8] text-[#0B3D5F]' },
] as const

export function SiswaBeranda() {
  useData()
  const offs = myOfferings()
  const [tab, setTab] = useTab('aktif', 'kelas')
  const [q, setQ] = useState('')
  const [sem, setSem] = useState('Semua')

  const kelasId = myKelasId()
  const active = useMemo(() => siswaOfferings(kelasId), [kelasId, offs])
  const arch = useMemo(() => archived.filter((o) => o.kelasId === kelasId), [kelasId])
  const base = tab === 'aktif' ? active : arch
  const semesters = useMemo(
    () => [...new Set([...active, ...arch].map((o) => o.semester).filter(Boolean))],
    [active, arch]
  )

  const filteredClasses = useMemo(
    () =>
      base.filter((o) => {
        const text = `${subjectById(o.subjectId).nama} ${o.kode} ${teacherById(o.guru).sapaan}`.toLowerCase()
        return text.includes(q.toLowerCase()) && (sem === 'Semua' || o.semester === sem)
      }),
    [base, q, sem]
  )

  return (
    <div className="lg:space-y-0">
      {/* Mobile Edlink Hero (Jadwal Hari Ini inside Blue Header) */}
      <MobileTodayCard offs={offs} mode="siswa" />

      <div className="grid lg:grid-cols-[340px_1fr] gap-6 items-start">
        {/* Left Sidebar: Desktop Jadwal + Perlu Dikerjakan */}
        <div className="space-y-5 min-w-0">
          <div className="hidden lg:block">
            <ScheduleCard offs={offs} mode="siswa" />
          </div>
          <PerluDikerjakan />
          <MobileAcademicMenu items={MENU_AKADEMIK_SISWA} />
        </div>

        {/* Right Main Card (desktop >= lg; di mobile ada di tab Ruang Kelas) */}
        <Card pad={false} className="hidden lg:block overflow-hidden min-w-0">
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
              Kelas Akademik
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

          <div className="p-4 sm:p-6">
            <h2 className="text-lg font-extrabold text-ink">
              {tab === 'aktif' ? 'Kelas Akademik' : 'Kelas Arsip'}
            </h2>
            <p className="text-xs text-muted mt-0.5 mb-4">
              {tab === 'aktif'
                ? `Anda memiliki ${active.length} kelas sesuai jadwal pelajaran pada periode ini`
                : `Terdapat ${arch.length} kelas dari periode sebelumnya`}
            </p>

            <div className="flex flex-wrap gap-3 mb-5">
              <SearchBar
                value={q}
                onChange={setQ}
                placeholder="Cari mata pelajaran, kode kelas, atau guru"
                className="flex-1 min-w-[200px]"
              />
              <Select
                aria-label="Filter semester"
                value={sem}
                onChange={(e) => setSem(e.target.value)}
                options={[
                  { v: 'Semua', l: 'Semua Periode' },
                  ...semesters.map((s) => ({ v: s, l: s })),
                ]}
                className="w-full sm:w-44"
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
                  <EdlinkClassCard key={o.id} o={o} to={`/siswa/kelas/${o.id}`} />
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
