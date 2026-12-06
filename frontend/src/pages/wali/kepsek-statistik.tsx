import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, CardTitle, DataTable, Drawer, Progress, cn, useTab } from '@/components/ui'
import { kelas, kelasStat, siswaOfferings, subjectById, subjects, teacherById } from '@/lib/data'

export function KepsekStatistik() {
  const [tab, setTab] = useTab('kelas')
  const [dr, setDr] = useState<string | null>(null)
  const perMapel = subjects.map((s, i) => ({
    id: s.id,
    nama: s.nama,
    nilai: 70 + ((i * 7) % 20),
    hadir: 82 + ((i * 5) % 14),
    guru: teacherById(s.guru).sapaan,
    kelasN: kelas.length,
    tuntas: 60 + ((i * 9) % 35),
  }))
  const rows =
    tab === 'kelas'
      ? kelasStat.map((k) => ({
          id: k.id,
          nama: k.nama,
          nilai: k.nilai,
          hadir: k.hadir,
          ext: `${k.berisiko} berisiko`,
          tuntas: Math.min(98, k.nilai + 4),
        }))
      : perMapel.map((m) => ({
          id: m.id,
          nama: m.nama,
          nilai: m.nilai,
          hadir: m.hadir,
          ext: m.guru,
          tuntas: m.tuntas,
        }))
  const det = rows.find((r) => r.id === dr)

  const avgNilai = rows.length
    ? Math.round(rows.reduce((a, r) => a + r.nilai, 0) / rows.length)
    : 0
  const avgHadir = rows.length
    ? Math.round(rows.reduce((a, r) => a + r.hadir, 0) / rows.length)
    : 0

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
            Statistik Detail
          </h1>
          <p className="text-xs sm:text-sm text-white/85 mt-0.5">
            Bandingkan capaian akademik per kelas dan per mata pelajaran
          </p>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7 pt-4 border-t border-white/15 text-xs">
            <div>
              <div className="text-white/75">Total Kelas</div>
              <div className="font-bold text-sm mt-0.5">{kelas.length} kelas</div>
            </div>
            <div>
              <div className="text-white/75">Total Mata Pelajaran</div>
              <div className="font-bold text-sm mt-0.5">{subjects.length} mapel</div>
            </div>
            <div>
              <div className="text-white/75">Rata-rata Nilai</div>
              <div className="font-bold text-sm mt-0.5">{avgNilai}</div>
            </div>
            <div>
              <div className="text-white/75">Rata-rata Kehadiran</div>
              <div className="font-bold text-sm mt-0.5">{avgHadir}%</div>
            </div>
          </div>
        </div>
      </div>

      {/* Edlink 2-Column Body */}
      <div className="grid lg:grid-cols-[235px_1fr] gap-6 items-start">
        <div className="space-y-4">
          <Link
            to="/kepsek/beranda"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline px-2"
          >
            <ArrowLeft size={16} />
            Kembali
          </Link>

          <nav className="flex lg:block gap-1.5 overflow-x-auto pb-1 no-scrollbar" aria-label="Kategori Statistik">
            {[
              { v: 'kelas', l: 'Statistik Per Kelas' },
              { v: 'mapel', l: 'Statistik Per Mapel' },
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
        </div>

        <div className="space-y-6 min-w-0">
          <Card className="!p-5">
            <CardTitle>Perbandingan Nilai dan Kehadiran</CardTitle>
            <div style={{ height: 300 }}>
              <ResponsiveContainer>
                <BarChart data={rows} barGap={6}>
                  <CartesianGrid vertical={false} stroke="#E5E7EB" />
                  <XAxis
                    dataKey="nama"
                    tickLine={false}
                    axisLine={false}
                    fontSize={12}
                    interval={0}
                    angle={tab === 'mapel' ? -15 : 0}
                    height={tab === 'mapel' ? 60 : 30}
                  />
                  <YAxis domain={[50, 100]} tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="nilai"
                    name="Rata-rata Nilai"
                    fill="#0B3D5F"
                    radius={[8, 8, 0, 0]}
                  />
                  <Bar
                    dataKey="hadir"
                    name="Kehadiran (%)"
                    fill="#0E86C7"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <DataTable
            rows={rows}
            onRow={(r) => setDr(r.id)}
            cols={[
              {
                key: 'nama',
                header: tab === 'kelas' ? 'Kelas' : 'Mata Pelajaran',
                sort: (r) => r.nama,
                render: (r) => <b>{r.nama}</b>,
              },
              { key: 'nilai', header: 'Rata-rata Nilai', sort: (r) => r.nilai },
              {
                key: 'hadir',
                header: 'Kehadiran',
                sort: (r) => r.hadir,
                render: (r) => `${r.hadir}%`,
              },
              {
                key: 'tuntas',
                header: 'Ketuntasan',
                sort: (r) => r.tuntas,
                render: (r) => (
                  <div className="flex gap-2 items-center w-32">
                    <Progress value={r.tuntas} tone="green" className="flex-1" />
                    {r.tuntas}%
                  </div>
                ),
              },
              { key: 'ext', header: tab === 'kelas' ? 'Catatan' : 'Guru Pengampu' },
            ]}
            actions={(r) => [{ l: 'Lihat Rincian', onClick: () => setDr(r.id) }]}
          />
        </div>
      </div>

      <Drawer open={!!det} onClose={() => setDr(null)} title={`Rincian ${det?.nama ?? ''}`}>
        {det && (
          <>
            <div className="grid grid-cols-3 gap-3 text-center">
              {[
                ['Nilai', det.nilai],
                ['Kehadiran', det.hadir + '%'],
                ['Ketuntasan', det.tuntas + '%'],
              ].map(([a, b]) => (
                <div key={a as string} className="bg-gray-50 rounded-2xl py-4">
                  <div className="text-2xl font-extrabold">{b}</div>
                  <div className="text-xs text-muted">{a}</div>
                </div>
              ))}
            </div>
            <Card pad={false} className="!border-0 !shadow-none">
              <h4 className="font-bold mb-2">
                {tab === 'kelas' ? 'Nilai per Mata Pelajaran' : 'Nilai per Kelas'}
              </h4>
              <div style={{ height: 240 }}>
                <ResponsiveContainer>
                  <BarChart
                    data={(tab === 'kelas' ? siswaOfferings(det.id) : kelas).map((x, i) => ({
                      n:
                        'subjectId' in x
                          ? subjectById(x.subjectId).nama.split(' ')[0]
                          : (x as { nama: string }).nama,
                      v: Math.min(98, det.nilai + ((i * 5) % 11) - 4),
                    }))}
                  >
                    <CartesianGrid vertical={false} stroke="#E5E7EB" />
                    <XAxis dataKey="n" tickLine={false} axisLine={false} fontSize={11} interval={0} />
                    <YAxis domain={[50, 100]} tickLine={false} axisLine={false} />
                    <Tooltip />
                    <Bar dataKey="v" name="Nilai" fill="#0B3D5F" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </>
        )}
      </Drawer>
    </div>
  )
}
