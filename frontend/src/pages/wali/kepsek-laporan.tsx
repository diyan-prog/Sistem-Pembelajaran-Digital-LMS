import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, FileSpreadsheet, FileText } from 'lucide-react'
import { Badge, Btn, Card, CardTitle, Select, StatusBadge, download } from '@/components/ui'
import { useApp } from '@/context'
import { kelas, kelasStat } from '@/lib/data'

export function KepsekLaporan() {
  const { toast } = useApp()
  const [j, setJ] = useState('Rekap Kehadiran')
  const [p, setP] = useState('Oktober 2026')
  const [k, setK] = useState('Semua')
  const ks = kelasStat.filter((x) => k === 'Semua' || x.nama === k)
  const last = [
    ['Rekap Kehadiran September 2026', '30 Sep 2026', 'PDF'],
    ['Rekap Nilai Tengah Semester', '14 Okt 2026', 'Excel'],
    ['Keaktifan Guru Triwulan III', '20 Okt 2026', 'PDF'],
  ]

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
                Laporan Sekolah
              </h1>
              <p className="text-xs sm:text-sm text-white/85 mt-0.5">
                Pilih jenis laporan, lihat pratinjau langsung, lalu ekspor
              </p>
            </div>
            <div className="flex gap-2">
              <Btn
                variant="outline"
                icon={<FileText size={16} />}
                onClick={() => {
                  download('laporan.pdf')
                  toast('Laporan PDF diekspor')
                }}
                className="!bg-white/15 !border-white/30 !text-white hover:!bg-white/25"
              >
                Ekspor PDF
              </Btn>
              <Btn
                icon={<FileSpreadsheet size={16} />}
                onClick={() => {
                  download('laporan.csv')
                  toast('Laporan Excel diekspor')
                }}
                className="!bg-white !text-primary hover:!bg-white/90"
              >
                Ekspor Excel
              </Btn>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7 pt-4 border-t border-white/15 text-xs">
            <div>
              <div className="text-white/75">Jenis Laporan</div>
              <div className="font-bold text-sm mt-0.5 truncate">{j}</div>
            </div>
            <div>
              <div className="text-white/75">Periode</div>
              <div className="font-bold text-sm mt-0.5">{p}</div>
            </div>
            <div>
              <div className="text-white/75">Cakupan Kelas</div>
              <div className="font-bold text-sm mt-0.5">
                {k === 'Semua' ? 'Seluruh Kelas' : k}
              </div>
            </div>
            <div>
              <div className="text-white/75">Baris Pratinjau</div>
              <div className="font-bold text-sm mt-0.5">{ks.length} kelas</div>
            </div>
          </div>
        </div>
      </div>

      {/* Edlink 2-Column Body */}
      <div className="grid lg:grid-cols-[290px_1fr] gap-6 items-start">
        <div className="space-y-4">
          <Link
            to="/kepsek/beranda"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline px-2"
          >
            <ArrowLeft size={16} />
            Kembali
          </Link>

          <Card className="!p-5 space-y-4">
            <CardTitle>Parameter Laporan</CardTitle>
            <Select
              label="Jenis Laporan"
              value={j}
              onChange={(e) => setJ(e.target.value)}
              options={['Rekap Kehadiran', 'Rekap Nilai', 'Keaktifan Guru', 'Siswa Berisiko']}
            />
            <Select
              label="Periode"
              value={p}
              onChange={(e) => setP(e.target.value)}
              options={['Oktober 2026', 'September 2026', 'Semester Ganjil 2026/2027']}
            />
            <Select
              label="Kelas"
              value={k}
              onChange={(e) => setK(e.target.value)}
              options={['Semua', ...kelas.map((x) => x.nama)]}
            />
          </Card>

          <Card className="!p-5">
            <CardTitle>Laporan Terakhir</CardTitle>
            <ul className="space-y-3">
              {last.map(([a, b, c]) => (
                <li key={a} className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-primary-light text-primary flex items-center justify-center shrink-0">
                    <FileText size={16} />
                  </span>
                  <div className="flex-1 min-w-0 text-xs">
                    <b className="block leading-snug truncate">{a}</b>
                    <span className="text-muted">{b}</span>
                  </div>
                  <Badge tone={c === 'PDF' ? 'red' : 'green'}>{c}</Badge>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <Card className="!p-5 sm:!p-6 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-base font-extrabold text-ink">Pratinjau Laporan</h3>
            <Badge tone="blue">Langsung</Badge>
          </div>
          <p className="text-xs text-muted mb-4">
            {j} • {p} • {k === 'Semua' ? 'Seluruh kelas' : k}
          </p>
          <div className="overflow-x-auto border border-line rounded-xl">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-muted text-left border-b border-line">
                <tr>
                  <th className="p-3">Kelas</th>
                  {j === 'Keaktifan Guru' ? (
                    <>
                      <th>Guru Aktif</th>
                      <th>Materi</th>
                    </>
                  ) : j === 'Siswa Berisiko' ? (
                    <>
                      <th>Berisiko</th>
                      <th>Persentase</th>
                    </>
                  ) : (
                    <>
                      <th>Jumlah Siswa</th>
                      <th>{j === 'Rekap Nilai' ? 'Rata-rata Nilai' : 'Kehadiran'}</th>
                    </>
                  )}
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {ks.map((x) => {
                  const v = j === 'Rekap Nilai' ? x.nilai : x.hadir
                  return (
                    <tr key={x.id} className="border-t border-line h-12">
                      <td className="p-3 font-bold">{x.nama}</td>
                      {j === 'Keaktifan Guru' ? (
                        <>
                          <td>{8 + x.rank}</td>
                          <td>{20 + x.rank * 3}</td>
                        </>
                      ) : j === 'Siswa Berisiko' ? (
                        <>
                          <td>{x.berisiko}</td>
                          <td>{Math.round((x.berisiko / 25) * 100)}%</td>
                        </>
                      ) : (
                        <>
                          <td>{x.siswa}</td>
                          <td className="font-bold">
                            {v}
                            {j === 'Rekap Nilai' ? '' : '%'}
                          </td>
                        </>
                      )}
                      <td>
                        <StatusBadge s={v >= 80 || j === 'Keaktifan Guru' ? 'Aman' : 'Waspada'} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  )
}
