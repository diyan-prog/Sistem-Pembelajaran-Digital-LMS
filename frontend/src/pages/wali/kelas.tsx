import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, LayoutGrid, List, User as UserIcon } from 'lucide-react'
import { Card, DataTable, Progress, cn } from '@/components/ui'
import {
  jurusanNama,
  kelasById,
  siswaOfferings,
  studentsOf,
  subjectById,
  teacherById,
  useData,
} from '@/lib/data'
import { waliKelasId } from './common'

export function WaliKelas() {
  useData()
  const kid = waliKelasId()
  const [v, setV] = useState<'grid' | 'list'>('grid')
  const offs = siswaOfferings(kid)
  const k = kelasById(kid)
  const ss = studentsOf(kid)
  const risk = ss.filter((s) => s.risiko).length

  return (
    <div className="space-y-6">
      {/* Full-Width Blue Banner */}
      <div className="relative left-1/2 -translate-x-1/2 w-screen -mt-6 sm:-mt-8 overflow-hidden text-white shadow-soft bg-gradient-to-r from-[#0B3D5F] via-[#0d5485] to-[#0E86C7]">
        <div
          className="absolute -right-20 -bottom-24 w-96 h-96 rounded-full bg-white/[0.06] pointer-events-none"
          aria-hidden="true"
        />
        <div className="relative z-10 w-full px-4 sm:px-6 lg:px-8 py-6">
          <h1 className="text-xl sm:text-2xl font-extrabold uppercase tracking-tight">
            Kelas Perwalian • {k.nama}
          </h1>
          <p className="text-xs sm:text-sm text-white/85 mt-0.5">
            {jurusanNama(k.jurusan)} • {k.ruang}
          </p>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7 pt-4 border-t border-white/15 text-xs">
            <div>
              <div className="text-white/75">Wali Kelas</div>
              <div className="font-bold text-sm mt-0.5 truncate">{teacherById(k.wali).sapaan}</div>
            </div>
            <div>
              <div className="text-white/75">Jumlah Siswa</div>
              <div className="font-bold text-sm mt-0.5">{ss.length} siswa</div>
            </div>
            <div>
              <div className="text-white/75">Mata Pelajaran</div>
              <div className="font-bold text-sm mt-0.5">{offs.length} mapel</div>
            </div>
            <div>
              <div className="text-white/75">Siswa Berisiko</div>
              <div className="font-bold text-sm mt-0.5">{risk} siswa</div>
            </div>
          </div>
        </div>
      </div>

      {/* Edlink 2-Column Body */}
      <div className="grid lg:grid-cols-[235px_1fr] gap-6 items-start">
        <div className="space-y-4">
          <Link
            to="/wali/beranda"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline px-2"
          >
            <ArrowLeft size={16} />
            Kembali
          </Link>

          <Card pad={false} className="overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-line text-[11px] font-extrabold uppercase tracking-wider text-muted">
              Tampilan
            </div>
            <div className="p-1.5 space-y-0.5">
              {[
                { k: 'grid' as const, l: 'Grid Kartu', icon: LayoutGrid },
                { k: 'list' as const, l: 'Tabel Daftar', icon: List },
              ].map((opt) => (
                <button
                  key={opt.k}
                  type="button"
                  onClick={() => setV(opt.k)}
                  className={cn(
                    'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-colors',
                    v === opt.k
                      ? 'bg-indigo-50 text-indigo-700 font-bold'
                      : 'text-ink/80 hover:bg-gray-50'
                  )}
                >
                  <opt.icon size={15} />
                  <span>{opt.l}</span>
                </button>
              ))}
            </div>
          </Card>
        </div>

        <div className="min-w-0">
          {v === 'grid' ? (
            <div className="grid md:grid-cols-2 gap-4">
              {offs.map((o) => (
                <Card key={o.id} hover className="!p-5">
                  <b className="uppercase text-sm leading-snug block text-ink">
                    {subjectById(o.subjectId).nama}
                  </b>
                  <div className="text-xs text-muted mt-1.5 flex items-center gap-1.5">
                    <UserIcon size={13} />
                    {teacherById(o.guru).sapaan}
                  </div>
                  <div className="text-xs text-muted mt-1">
                    {o.jadwal
                      .map((j) => `${['', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'][j.hari]} ${j.mulai}`)
                      .join(' • ') || 'Jadwal belum diatur'}
                  </div>
                  <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-line text-xs">
                    <div>
                      <div className="text-muted">Rata-rata nilai</div>
                      <b className="text-base text-ink">{o.rata}</b>
                    </div>
                    <div>
                      <div className="text-muted">Pertemuan</div>
                      <b className="text-base text-ink">
                        {o.done}/{o.total}
                      </b>
                    </div>
                  </div>
                  <Progress value={o.total ? (o.done / o.total) * 100 : 0} className="mt-3" />
                </Card>
              ))}
            </div>
          ) : (
            <DataTable
              rows={offs}
              cols={[
                {
                  key: 'm',
                  header: 'Mata Pelajaran',
                  sort: (o) => subjectById(o.subjectId).nama,
                  render: (o) => <b>{subjectById(o.subjectId).nama}</b>,
                },
                { key: 'g', header: 'Guru', render: (o) => teacherById(o.guru).nama },
                {
                  key: 'j',
                  header: 'Jadwal',
                  render: (o) =>
                    o.jadwal
                      .map((j) => `${['', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'][j.hari]} ${j.mulai}`)
                      .join(', '),
                },
                { key: 'd', header: 'Pertemuan', render: (o) => `${o.done}/${o.total}` },
                {
                  key: 'r',
                  header: 'Rata-rata Nilai',
                  sort: (o) => o.rata,
                  render: (o) => <b>{o.rata}</b>,
                },
              ]}
            />
          )}
        </div>
      </div>
    </div>
  )
}
