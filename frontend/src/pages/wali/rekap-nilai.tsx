import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Download } from 'lucide-react'
import { Btn, Card, Empty, NameCell, SearchBar, cn, download } from '@/components/ui'
import { useApp } from '@/context'
import {
  kelasById,
  nilaiSiswa,
  predikat,
  siswaOfferings,
  studentsOf,
  subjectById,
  useData,
} from '@/lib/data'
import { waliKelasId } from './common'

export function WaliRekapNilai() {
  useData()
  const kid = waliKelasId()
  const kelasNama = kid ? kelasById(kid).nama : '-'
  const [p, setP] = useState('Semester')
  const mapel = siswaOfferings(kid)
  const ss = studentsOf(kid)
  const [q, setQ] = useState('')
  const { toast } = useApp()

  const rows = ss.map((s) => {
    const nl = nilaiSiswa(s.id)
    const vals = mapel.map((o) => {
      const found = nl.find((n) => n.off.id === o.id)
      if (!found) return null
      return p === 'UTS'
        ? found.uts
        : p === 'Tugas'
          ? found.tugas
          : p === 'Kuis'
            ? found.kuis
            : found.rata
    })
    const valid = vals.filter((v): v is number => v !== null)
    const avg = valid.length ? Math.round(valid.reduce((a, b) => a + b, 0) / valid.length) : 0
    return { id: s.id, s, vals, avg }
  })

  const filtered = rows.filter(
    (r) =>
      r.s.nama.toLowerCase().includes(q.toLowerCase()) ||
      r.s.nis.toLowerCase().includes(q.toLowerCase())
  )

  const avgKelas = rows.length
    ? Math.round(rows.reduce((a, r) => a + r.avg, 0) / rows.length)
    : 0

  const cellTone = (v: number | null) => {
    if (v === null) return 'text-muted'
    if (v < 70) return 'text-danger font-bold'
    return 'text-ink font-semibold'
  }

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
                Rekap Nilai
              </h1>
              <p className="text-xs sm:text-sm text-white/85 mt-0.5">
                Matriks nilai siswa per mata pelajaran • {kelasNama}
              </p>
            </div>
            <Btn
              icon={<Download size={16} />}
              onClick={() => {
                download(`rekap-nilai-${kelasNama}.csv`)
                toast('Rekap nilai diekspor')
              }}
              className="!bg-white !text-primary hover:!bg-white/90"
            >
              Ekspor
            </Btn>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7 pt-4 border-t border-white/15 text-xs">
            <div>
              <div className="text-white/75">Jumlah Siswa</div>
              <div className="font-bold text-sm mt-0.5">{ss.length} siswa</div>
            </div>
            <div>
              <div className="text-white/75">Mata Pelajaran</div>
              <div className="font-bold text-sm mt-0.5">{mapel.length} mapel</div>
            </div>
            <div>
              <div className="text-white/75">Rata-rata Kelas</div>
              <div className="font-bold text-sm mt-0.5">{avgKelas}</div>
            </div>
            <div>
              <div className="text-white/75">Komponen Aktif</div>
              <div className="font-bold text-sm mt-0.5">{p}</div>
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
              Periode Nilai
            </div>
            <div className="p-1.5 space-y-0.5">
              {[
                { v: 'Semester', l: 'Rata-rata Semester' },
                { v: 'UTS', l: 'Nilai UTS' },
                { v: 'Tugas', l: 'Nilai Tugas' },
                { v: 'Kuis', l: 'Nilai Kuis' },
              ].map((opt) => (
                <button
                  key={opt.v}
                  type="button"
                  onClick={() => setP(opt.v)}
                  className={cn(
                    'w-full text-left px-3 py-2 rounded-lg text-xs transition-colors',
                    p === opt.v
                      ? 'bg-indigo-50 text-indigo-700 font-bold'
                      : 'text-ink/80 hover:bg-gray-50'
                  )}
                >
                  {opt.l}
                </button>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-4 min-w-0">
          <Card className="!p-4 flex flex-wrap items-center justify-between gap-3">
            <SearchBar
              value={q}
              onChange={setQ}
              placeholder="Cari nama atau NIS siswa..."
              className="w-full sm:w-80"
            />
            <span className="text-xs font-semibold text-muted">
              Menampilkan {filtered.length} dari {rows.length} siswa
            </span>
          </Card>

          <Card pad={false} className="overflow-hidden">
            {filtered.length === 0 ? (
              <div className="p-6">
                <Empty
                  title="Data nilai tidak ditemukan"
                  text="Belum ada siswa atau nilai yang cocok dengan pencarian."
                />
              </div>
            ) : (
              <div className="overflow-auto max-h-[640px]">
                <table className="text-sm w-full border-collapse">
                  <thead className="sticky top-0 bg-gray-50 z-20 text-xs text-muted border-b border-line">
                    <tr>
                      <th className="py-3 px-4 text-left sticky left-0 z-30 bg-gray-50 min-w-[180px] border-r border-line font-extrabold uppercase tracking-wider">
                        Siswa
                      </th>
                      {mapel.map((o) => {
                        const sub = subjectById(o.subjectId)
                        return (
                          <th
                            key={o.id}
                            title={sub.nama}
                            className="py-2.5 px-3 text-center min-w-[96px] border-r border-line font-bold"
                          >
                            <div className="text-ink font-extrabold text-[11px] uppercase">
                              {o.kode || sub.kode || 'MAPEL'}
                            </div>
                            <div className="text-[10px] font-medium text-muted truncate max-w-[110px] mx-auto">
                              {sub.nama}
                            </div>
                          </th>
                        )
                      })}
                      <th className="py-3 px-4 text-center min-w-[80px] border-r border-line font-extrabold uppercase tracking-wider">
                        Rata-rata
                      </th>
                      <th className="py-3 px-3 text-center min-w-[72px] font-extrabold uppercase tracking-wider">
                        Predikat
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filtered.map((r) => {
                      const pr = predikat(r.avg)
                      return (
                        <tr key={r.id} className="hover:bg-gray-50/80 transition-colors">
                          <td className="py-2.5 px-4 sticky left-0 z-10 bg-white border-r border-line">
                            <Link to={`/wali/siswa/${r.id}`} className="block hover:text-primary">
                              <NameCell name={r.s.nama} sub={`NIS ${r.s.nis}`} />
                            </Link>
                          </td>
                          {r.vals.map((v, i) => (
                            <td
                              key={i}
                              className={cn(
                                'py-2.5 px-2 text-center border-r border-line tabular-nums text-xs',
                                cellTone(v)
                              )}
                            >
                              {v ?? '-'}
                            </td>
                          ))}
                          <td className="py-2.5 px-3 text-center border-r border-line font-extrabold text-ink tabular-nums">
                            {r.avg}
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold text-ink text-xs">
                            {pr}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
