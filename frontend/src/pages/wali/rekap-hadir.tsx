import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Download } from 'lucide-react'
import { Btn, Card, DataTable, NameCell, Progress, cn, download } from '@/components/ui'
import { useApp } from '@/context'
import { kelasById, rekapHadirKelas, useData } from '@/lib/data'
import { waliKelasId } from './common'

const BULAN = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]

export function WaliRekapHadir() {
  useData()
  const kid = waliKelasId()
  const kelasNama = kid ? kelasById(kid).nama : '-'
  const [b, setB] = useState('Semua')
  const { toast } = useApp()
  const bulanIdx = b === 'Semua' ? undefined : BULAN.indexOf(b)
  const rows = rekapHadirKelas(kid, bulanIdx === -1 ? undefined : bulanIdx)
  const sum = (k: 'h' | 'i' | 'sk' | 'a') => rows.reduce((a, r) => a + r[k], 0)

  return (
    <div className="space-y-6">
      {/* Full-Width Blue Banner */}
      <div className="relative left-1/2 -translate-x-1/2 w-screen -mt-6 sm:-mt-8 overflow-hidden text-white shadow-soft bg-gradient-to-r from-[#0B3D5F] via-[#0d5485] to-[#0E86C7]">
        <div
          className="absolute -right-20 -bottom-24 w-96 h-96 rounded-full bg-white/[0.06] pointer-events-none"
          aria-hidden="true"
        />
        <div className="relative z-10 w-full px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold uppercase tracking-tight">
                Rekap Kehadiran
              </h1>
              <p className="text-xs sm:text-sm text-white/85 mt-0.5">
                Rekap kehadiran seluruh mata pelajaran • {kelasNama}
              </p>
            </div>
            <Btn
              icon={<Download size={16} />}
              onClick={() => {
                download(`rekap-kehadiran-${kelasNama}.csv`)
                toast('Rekap kehadiran diekspor')
              }}
              className="!bg-white !text-primary hover:!bg-white/90"
            >
              Ekspor
            </Btn>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7 pt-4 border-t border-white/15 text-xs">
            <div>
              <div className="text-white/75">Total Hadir</div>
              <div className="font-bold text-sm mt-0.5">{sum('h')} sesi</div>
            </div>
            <div>
              <div className="text-white/75">Total Izin</div>
              <div className="font-bold text-sm mt-0.5">{sum('i')} sesi</div>
            </div>
            <div>
              <div className="text-white/75">Total Sakit</div>
              <div className="font-bold text-sm mt-0.5">{sum('sk')} sesi</div>
            </div>
            <div>
              <div className="text-white/75">Total Alpa</div>
              <div className="font-bold text-sm mt-0.5">{sum('a')} sesi</div>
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
              Filter Bulan
            </div>
            <div className="p-1.5 space-y-0.5 max-h-[360px] overflow-y-auto">
              {['Semua', ...BULAN].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setB(m)}
                  className={cn(
                    'w-full text-left px-3 py-2 rounded-lg text-xs transition-colors',
                    b === m
                      ? 'bg-indigo-50 text-indigo-700 font-bold'
                      : 'text-ink/80 hover:bg-gray-50'
                  )}
                >
                  {m === 'Semua' ? 'Semua Bulan' : m}
                </button>
              ))}
            </div>
          </Card>
        </div>

        <div className="min-w-0">
          <DataTable
            rows={rows}
            pageSize={10}
            searchText={(r) => r.siswa.nama}
            searchPlaceholder="Cari nama siswa"
            cols={[
              {
                key: 's',
                header: 'Siswa',
                sort: (r) => r.siswa.nama,
                render: (r) => (
                  <Link to={`/wali/siswa/${r.id}`}>
                    <NameCell name={r.siswa.nama} sub={`NIS ${r.siswa.nis}`} />
                  </Link>
                ),
              },
              { key: 'h', header: 'Hadir', sort: (r) => r.h },
              { key: 'i', header: 'Izin', sort: (r) => r.i },
              { key: 'sk', header: 'Sakit', sort: (r) => r.sk },
              { key: 'a', header: 'Alpa', sort: (r) => r.a },
              { key: 'total', header: 'Total Sesi', sort: (r) => r.total },
              {
                key: 'p',
                header: 'Persentase',
                sort: (r) => r.p,
                render: (r) => (
                  <div className="flex items-center gap-2 w-32">
                    <Progress value={r.p} tone={r.p >= 75 ? 'green' : 'red'} className="flex-1" />
                    <b className={cn(r.p < 75 && 'text-danger')}>{r.p}%</b>
                  </div>
                ),
              },
            ]}
          />
        </div>
      </div>
    </div>
  )
}
