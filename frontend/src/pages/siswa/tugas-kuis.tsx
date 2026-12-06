import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Card, Empty, SearchBar, Select, cn, useTab } from '@/components/ui'
import { kuis, myTugas, offeringById, subjectById, useData } from '@/lib/data'
import { KuisCard } from '@/pages/shared'
import { TugasRow } from './tugas-row'

export function TugasKuisPage() {
  useData()
  const [tab, setTab] = useTab('tugas')
  const [f, setF] = useState('Semua')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('Terdekat')

  const mine = myTugas()
  const kz = kuis
  const st = ['Belum Dikumpulkan', 'Dikumpulkan', 'Terlambat', 'Dinilai'] as const

  const pendingCount = mine.filter((t) => t.status === 'Belum Dikumpulkan').length
  const gradedCount = mine.filter((t) => t.status === 'Dinilai').length
  const availableQuizCount = kz.filter((k) => k.status === 'Tersedia').length

  const list = mine
    .filter(
      (t) =>
        (f === 'Semua' || t.status === f) &&
        (t.judul + subjectById(offeringById(t.off).subjectId).nama)
          .toLowerCase()
          .includes(q.toLowerCase())
    )
    .sort((a, b) => (sort === 'Terdekat' ? 1 : -1) * a.batas.localeCompare(b.batas))

  const filteredKuis = kz.filter((k) =>
    (k.judul + subjectById(offeringById(k.off).subjectId).nama)
      .toLowerCase()
      .includes(q.toLowerCase())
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
            Tugas &amp; Kuis
          </h1>
          <p className="text-xs sm:text-sm text-white/85 mt-0.5">
            Pantau semua tugas dan kuis dari seluruh kelas yang kamu ikuti
          </p>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7 pt-4 border-t border-white/15 text-xs">
            <div>
              <div className="text-white/75">Total Tugas</div>
              <div className="font-bold text-sm mt-0.5">{mine.length} tugas</div>
            </div>
            <div>
              <div className="text-white/75">Belum Dikumpulkan</div>
              <div className="font-bold text-sm mt-0.5">{pendingCount} tugas</div>
            </div>
            <div>
              <div className="text-white/75">Sudah Dinilai</div>
              <div className="font-bold text-sm mt-0.5">{gradedCount} tugas</div>
            </div>
            <div>
              <div className="text-white/75">Kuis Tersedia</div>
              <div className="font-bold text-sm mt-0.5">{availableQuizCount} kuis</div>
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

          <nav className="flex lg:block gap-1.5 overflow-x-auto pb-1 no-scrollbar" aria-label="Jenis Aktivitas">
            {[
              { v: 'tugas', l: 'Daftar Tugas', n: mine.length },
              { v: 'kuis', l: 'Daftar Kuis', n: kz.length },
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

          {tab === 'tugas' && (
            <Card pad={false} className="overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-line text-[11px] font-extrabold uppercase tracking-wider text-muted">
                Filter Status
              </div>
              <div className="p-1.5 space-y-0.5">
                {(['Semua', ...st] as const).map((status) => {
                  const count =
                    status === 'Semua'
                      ? mine.length
                      : mine.filter((t) => t.status === status).length
                  const active = f === status
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setF(status)}
                      className={cn(
                        'w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-colors',
                        active
                          ? 'bg-primary-light text-primary font-bold'
                          : 'text-ink/80 hover:bg-gray-50'
                      )}
                    >
                      <span className="truncate">{status}</span>
                      <span className="text-[11px] font-bold text-muted">{count}</span>
                    </button>
                  )
                })}
              </div>
            </Card>
          )}
        </div>

        {/* Main Content */}
        <div className="space-y-4 min-w-0">
          <Card className="!p-4">
            <div className="flex flex-wrap gap-3">
              <SearchBar
                value={q}
                onChange={setQ}
                placeholder={
                  tab === 'tugas'
                    ? 'Cari judul tugas atau mata pelajaran...'
                    : 'Cari judul kuis atau mata pelajaran...'
                }
                className="flex-1 min-w-0 sm:min-w-[220px]"
              />
              {tab === 'tugas' && (
                <Select
                  aria-label="Urutkan"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  options={[
                    { v: 'Terdekat', l: 'Urutkan: batas terdekat' },
                    { v: 'Terjauh', l: 'Urutkan: batas terjauh' },
                  ]}
                  className="w-56"
                />
              )}
            </div>
          </Card>

          {tab === 'tugas' ? (
            <Card pad={false} className="overflow-hidden">
              {list.length ? (
                list.map((t) => <TugasRow key={t.id} t={t} />)
              ) : (
                <Empty
                  title="Tugas tidak ditemukan"
                  text="Ubah filter status atau kata kunci pencarian."
                />
              )}
            </Card>
          ) : filteredKuis.length ? (
            <div className="grid md:grid-cols-2 gap-4">
              {filteredKuis.map((k) => (
                <KuisCard key={k.id} k={k} />
              ))}
            </div>
          ) : (
            <Card>
              <Empty
                title="Kuis tidak ditemukan"
                text="Belum ada kuis yang cocok dengan pencarianmu."
              />
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
