import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import {
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Badge,
  Card,
  CardTitle,
  DataTable,
  Progress,
  StatusBadge,
  cn,
  useTab,
} from '@/components/ui'
import {
  absensiSiswa,
  kelasById,
  meSiswa,
  myOfferings,
  nilaiSiswa,
  sesiOf,
  subjectById,
  trenNilaiBulan,
  useData,
} from '@/lib/data'

export function NilaiKehadiran() {
  useData()
  const me = meSiswa()
  const kelas = kelasById(me.kelasId)
  const [tab, setTab] = useTab('nilai')
  const nl = nilaiSiswa(me.id)
  const ab = absensiSiswa(me.id)

  const tot = ab.reduce(
    (a, b) => ({
      hadir: a.hadir + b.hadir,
      izin: a.izin + b.izin,
      sakit: a.sakit + b.sakit,
      alpa: a.alpa + b.alpa,
      total: a.total + b.total,
    }),
    { hadir: 0, izin: 0, sakit: 0, alpa: 0, total: 0 }
  )

  const pie = [
    { n: 'Hadir', v: tot.hadir, c: '#0B3D5F' },
    { n: 'Izin', v: tot.izin, c: '#0E86C7' },
    { n: 'Sakit', v: tot.sakit, c: '#F59E0B' },
    { n: 'Alpa', v: tot.alpa, c: '#DC2626' },
  ]

  const riwayat = useMemo(
    () =>
      myOfferings()
        .flatMap((o) =>
          sesiOf(o.id).map((s) => ({
            ...s,
            id: `${o.id}-${s.no}`,
            mapel: subjectById(o.subjectId).nama,
          }))
        )
        .sort((a, b) => b.tanggal.getTime() - a.tanggal.getTime()),
    []
  )

  const pers = tot.total ? Math.round((tot.hadir / tot.total) * 100) : 0
  const avgNilai = nl.length
    ? Math.round(nl.reduce((sum, item) => sum + (item.rata || 0), 0) / nl.length)
    : 0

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
            Nilai &amp; Kehadiran
          </h1>
          <p className="text-xs sm:text-sm text-white/85 mt-0.5">
            {me.nama} {kelas.nama !== '-' ? `• Kelas ${kelas.nama}` : ''} • Semester Ganjil 2026/2027
          </p>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7 pt-4 border-t border-white/15 text-xs">
            <div>
              <div className="text-white/75">Rata-rata Nilai</div>
              <div className="font-bold text-sm mt-0.5">{avgNilai}</div>
            </div>
            <div>
              <div className="text-white/75">Persentase Kehadiran</div>
              <div className="font-bold text-sm mt-0.5">{pers}%</div>
            </div>
            <div>
              <div className="text-white/75">Mata Pelajaran</div>
              <div className="font-bold text-sm mt-0.5">{nl.length} mapel</div>
            </div>
            <div>
              <div className="text-white/75">Total Sesi Hadir</div>
              <div className="font-bold text-sm mt-0.5">
                {tot.hadir} dari {tot.total} sesi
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
            to="/siswa/beranda"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline px-2"
          >
            <ArrowLeft size={16} />
            Kembali
          </Link>

          <nav className="flex lg:block gap-1.5 overflow-x-auto pb-1 no-scrollbar" aria-label="Menu Nilai dan Kehadiran">
            {[
              { v: 'nilai', l: 'Nilai Akademik' },
              { v: 'kehadiran', l: 'Rekap Kehadiran' },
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

          <Card className="!p-4">
            <div className="text-xs font-bold text-muted uppercase tracking-wider">
              Ringkasan Presensi
            </div>
            <div className="grid grid-cols-2 gap-3 mt-3 text-center">
              <div className="bg-gray-50 rounded-xl py-2.5">
                <div className="text-lg font-extrabold text-primary">{tot.hadir}</div>
                <div className="text-[11px] text-muted">Hadir</div>
              </div>
              <div className="bg-gray-50 rounded-xl py-2.5">
                <div className="text-lg font-extrabold text-ink">{tot.izin + tot.sakit}</div>
                <div className="text-[11px] text-muted">Izin / Sakit</div>
              </div>
            </div>
          </Card>
        </div>

        {/* Main Content */}
        <div className="space-y-6 min-w-0">
          {tab === 'nilai' ? (
            <>
              <DataTable
                rows={nl.map((n) => ({ ...n, id: n.off.id }))}
                pageSize={10}
                cols={[
                  {
                    key: 'mapel',
                    header: 'Mata Pelajaran',
                    sort: (r) => r.mapel,
                    render: (r) => <b>{r.mapel}</b>,
                  },
                  { key: 'tugas', header: 'Tugas', sort: (r) => r.tugas },
                  { key: 'kuis', header: 'Kuis', sort: (r) => r.kuis },
                  { key: 'uts', header: 'UTS', sort: (r) => r.uts },
                  {
                    key: 'rata',
                    header: 'Rata-rata',
                    sort: (r) => r.rata,
                    render: (r) => <b>{r.rata}</b>,
                  },
                  {
                    key: 'predikat',
                    header: 'Predikat',
                    render: (r) => (
                      <Badge
                        tone={
                          r.predikat === 'A'
                            ? 'green'
                            : r.predikat === 'B'
                              ? 'blue'
                              : r.predikat === 'C'
                                ? 'amber'
                                : 'red'
                        }
                      >
                        {r.predikat}
                      </Badge>
                    ),
                  },
                ]}
              />
              <Card>
                <CardTitle>Tren Nilai Rata-rata</CardTitle>
                <div style={{ height: 280 }}>
                  <ResponsiveContainer>
                    <LineChart data={trenNilaiBulan}>
                      <CartesianGrid vertical={false} stroke="#E5E7EB" />
                      <XAxis dataKey="b" tickLine={false} axisLine={false} />
                      <YAxis domain={[60, 100]} tickLine={false} axisLine={false} />
                      <Tooltip />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="v"
                        name="Rata-rata Nilai"
                        stroke="#0B3D5F"
                        strokeWidth={3}
                        dot={{ r: 5, fill: '#0B3D5F' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </>
          ) : (
            <>
              <div className="grid xl:grid-cols-[320px_1fr] gap-6">
                <Card>
                  <CardTitle>Ringkasan Kehadiran</CardTitle>
                  <div className="relative" style={{ height: 220 }}>
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie
                          data={pie}
                          dataKey="v"
                          nameKey="n"
                          innerRadius={66}
                          outerRadius={94}
                          paddingAngle={3}
                          cornerRadius={8}
                        >
                          {pie.map((p) => (
                            <Cell key={p.n} fill={p.c} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <div className="text-3xl font-extrabold">{pers}%</div>
                      <div className="text-xs text-muted">Hadir</div>
                    </div>
                  </div>
                  <div className="flex flex-wrap justify-center gap-3 text-xs">
                    {pie.map((p) => (
                      <span key={p.n} className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-full" style={{ background: p.c }} />
                        {p.n} ({p.v})
                      </span>
                    ))}
                  </div>
                </Card>

                <DataTable
                  rows={ab.map((a) => ({ ...a, id: a.mapel }))}
                  pageSize={10}
                  cols={[
                    {
                      key: 'mapel',
                      header: 'Mata Pelajaran',
                      sort: (r) => r.mapel,
                      render: (r) => <b>{r.mapel}</b>,
                    },
                    { key: 'hadir', header: 'Hadir', sort: (r) => r.hadir },
                    { key: 'izin', header: 'Izin' },
                    { key: 'sakit', header: 'Sakit' },
                    { key: 'alpa', header: 'Alpa' },
                    {
                      key: 'persen',
                      header: 'Persentase',
                      sort: (r) => r.persen,
                      render: (r) => (
                        <div className="flex items-center gap-2 w-28">
                          <Progress
                            value={r.persen}
                            tone={r.persen >= 75 ? 'green' : 'red'}
                            className="flex-1"
                          />
                          <b>{r.persen}%</b>
                        </div>
                      ),
                    },
                  ]}
                />
              </div>

              <h3 className="text-lg font-extrabold text-ink">Riwayat Kehadiran</h3>
              <DataTable
                rows={riwayat}
                pageSize={10}
                searchText={(r) => r.mapel + r.materi}
                searchPlaceholder="Cari mapel atau materi"
                cols={[
                  {
                    key: 'tgl',
                    header: 'Tanggal',
                    sort: (r) => r.tanggal.getTime(),
                    render: (r) => r.tgl,
                  },
                  {
                    key: 'mapel',
                    header: 'Mata Pelajaran',
                    sort: (r) => r.mapel,
                    render: (r) => <b>{r.mapel}</b>,
                  },
                  { key: 'jam', header: 'Jam' },
                  { key: 'materi', header: 'Materi' },
                  { key: 'status', header: 'Status', render: (r) => <StatusBadge s={r.status} /> },
                ]}
              />
              <p className="text-xs text-muted">
                Data kehadiran bersifat hanya-lihat dan dikelola oleh guru.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
