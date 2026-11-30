import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardList, HelpCircle } from 'lucide-react'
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
import { ScheduleCard } from '@/pages/shared'
import { shortBatas } from './deadline'
import { EdlinkClassCard } from './edlink-card'

export function PerluDikerjakan({ limit }: { limit?: number }) {
  useData()
  const items = [
    ...myTugas()
      .filter((t) => t.status === 'Belum Dikumpulkan' || t.status === 'Terlambat')
      .map((t) => {
        const o = offeringById(t.off)
        return {
          k: 'tugas' as const,
          id: t.id,
          judul: t.judul,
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
          kelas: offeringTitle(o),
          batas: k.tutup,
        }
      }),
  ].sort((a, b) => (a.batas || '').localeCompare(b.batas || ''))

  return (
    <Card className="!p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-base font-extrabold flex items-center gap-2">
          Perlu Dikerjakan
          <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-100 text-rose-600 text-xs font-bold flex items-center justify-center">
            {items.length}
          </span>
        </h3>
        <Link to="/siswa/tugas" className="text-xs font-bold text-primary hover:underline">
          Lihat Semua
        </Link>
      </div>

      {items.length === 0 ? (
        <Empty title="Semua beres!" text="Tidak ada tugas atau kuis yang perlu dikerjakan." />
      ) : (
        <ul className="space-y-1">
          {items.slice(0, limit ?? 5).map((t) => (
            <li key={`${t.k}-${t.id}`}>
              <Link
                to={t.k === 'tugas' ? `/siswa/tugas/${t.id}` : `/siswa/kuis/${t.id}`}
                className="flex items-start gap-3 p-2.5 -mx-2.5 rounded-xl hover:bg-gray-50 transition-colors"
              >
                <span
                  className={cn(
                    'w-9 h-9 rounded-full flex items-center justify-center shrink-0 mt-0.5',
                    t.k === 'kuis' ? 'bg-emerald-50 text-emerald-600' : 'bg-cyan-50 text-cyan-600'
                  )}
                >
                  {t.k === 'kuis' ? <HelpCircle size={17} /> : <ClipboardList size={17} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-[13.5px] text-ink leading-snug">{t.judul}</div>
                  <div className="text-[11px] uppercase text-muted truncate mt-0.5">{t.kelas}</div>
                  <div className="text-[11px] text-muted mt-0.5">
                    {t.batas ? shortBatas(t.batas) : 'Batas: -'}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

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
    <div className="grid lg:grid-cols-[340px_1fr] gap-6 items-start">
      {/* Left Sidebar: Jadwal Minggu Ini + Perlu Dikerjakan */}
      <div className="space-y-5">
        <ScheduleCard offs={offs} mode="siswa" />
        <PerluDikerjakan />
      </div>

      {/* Right Main Card: Underline Tabs + Search + Filter + 2-col Class Grid */}
      <Card pad={false} className="overflow-hidden min-w-0">
        {/* Top Centered Underline Tabs (Edlink style) */}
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

        <div className="p-5 sm:p-6">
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
              placeholder="Cari berdasarkan mata pelajaran, kode kelas, atau nama guru"
              className="flex-1 min-w-[220px]"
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
                <EdlinkClassCard key={o.id} o={o} to={`/siswa/kelas/${o.id}`} />
              ))}
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}
