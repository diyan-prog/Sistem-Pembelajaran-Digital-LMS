import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  FileText,
  Mail,
  MapPin,
  Phone,
  StickyNote,
  User as UserIcon,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Avatar, Badge, Card, CardTitle, DataTable, StatusBadge } from '@/components/ui'
import {
  absensiSiswa,
  fmtBatas,
  kelasById,
  nilaiSiswa,
  offeringById,
  offeringTitle,
  sesiOf,
  siswaOfferings,
  studentById,
  subjectById,
  tugas,
} from '@/lib/data'
import { statusOf } from './common'

export function WaliSiswaDetail() {
  const { id } = useParams()
  const s = studentById(id!)
  const nl = nilaiSiswa(s.id)
  const ab = absensiSiswa(s.id)
  const open = tugas
    .filter((t) => offeringById(t.off).kelasId === s.kelasId && t.gStatus === 'Aktif')
    .slice(0, s.belum)
  const tot = ab.reduce(
    (a, b) => ({ h: a.h + b.hadir, i: a.i + b.izin, s: a.s + b.sakit, a: a.a + b.alpa }),
    { h: 0, i: 0, s: 0, a: 0 }
  )
  const pie = [
    { n: 'Hadir', v: tot.h, c: '#0B3D5F' },
    { n: 'Izin', v: tot.i, c: '#0E86C7' },
    { n: 'Sakit', v: tot.s, c: '#F59E0B' },
    { n: 'Alpa', v: tot.a, c: '#DC2626' },
  ]
  const riwayat = siswaOfferings(s.kelasId)
    .slice(0, 3)
    .flatMap((o) =>
      sesiOf(o.id)
        .slice(-4)
        .map((x, i) => ({
          id: `${o.id}-${i}`,
          mapel: subjectById(o.subjectId).nama,
          ...x,
          status:
            (s.id.length + x.no + i) % 7 === 0
              ? 'Izin'
              : (s.id.length + x.no) % 11 === 0
                ? 'Alpa'
                : x.status,
        }))
    )
    .sort((a, b) => b.tanggal.getTime() - a.tanggal.getTime())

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
            {s.nama}
          </h1>
          <p className="text-xs sm:text-sm text-white/85 mt-0.5">
            NIS {s.nis} • Kelas {kelasById(s.kelasId).nama}
          </p>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7 pt-4 border-t border-white/15 text-xs">
            <div>
              <div className="text-white/75">Kehadiran</div>
              <div className="font-bold text-sm mt-0.5">{s.hadir}%</div>
            </div>
            <div>
              <div className="text-white/75">Rata-rata Nilai</div>
              <div className="font-bold text-sm mt-0.5">{s.rata}</div>
            </div>
            <div>
              <div className="text-white/75">Tugas Belum</div>
              <div className="font-bold text-sm mt-0.5">{s.belum} tugas</div>
            </div>
            <div>
              <div className="text-white/75">Status Siswa</div>
              <div className="font-bold text-sm mt-0.5">{statusOf(s)}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Edlink 2-Column Body */}
      <div className="grid lg:grid-cols-[300px_1fr] gap-6 items-start">
        <div className="space-y-4">
          <Link
            to="/wali/beranda"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline px-2"
          >
            <ArrowLeft size={16} />
            Kembali ke Beranda
          </Link>

          <Card className="text-center !p-5">
            <Avatar name={s.nama} size={88} className="mx-auto" />
            <h3 className="text-lg font-extrabold mt-3">{s.nama}</h3>
            <p className="text-xs text-muted mb-2">
              NIS {s.nis} • {kelasById(s.kelasId).nama}
            </p>
            <StatusBadge s={statusOf(s)} />
            <dl className="text-left text-xs mt-5 space-y-2.5 pt-4 border-t border-line">
              <div className="flex gap-2">
                <Mail size={15} className="text-muted shrink-0" />
                <span className="break-all">{s.email || '-'}</span>
              </div>
              <div className="flex gap-2">
                <Phone size={15} className="text-muted shrink-0" />
                <span>{s.hp || '-'}</span>
              </div>
              <div className="flex gap-2">
                <MapPin size={15} className="text-muted shrink-0" />
                <span>{s.alamat || '-'}</span>
              </div>
              <div className="flex gap-2">
                <UserIcon size={15} className="text-muted shrink-0" />
                <span>{s.jk === 'L' ? 'Laki-laki' : 'Perempuan'}</span>
              </div>
            </dl>
          </Card>

          <Card className="!p-5">
            <CardTitle icon={<StickyNote size={18} className="text-primary" />}>
              Catatan Wali Kelas
            </CardTitle>
            <p className="text-xs leading-6 text-muted">
              {s.risiko
                ? `${s.nama.split(' ')[0]} perlu pendampingan terkait kehadiran dan pengumpulan tugas. Sudah dilakukan pembicaraan dengan orang tua.`
                : `${s.nama.split(' ')[0]} menunjukkan perkembangan yang baik dan aktif mengikuti pembelajaran.`}
            </p>
            <p className="text-[11px] text-muted mt-3">Catatan bersifat hanya-lihat.</p>
          </Card>
        </div>

        <div className="space-y-6 min-w-0">
          <div className="grid xl:grid-cols-[1fr_280px] gap-6">
            <Card className="!p-5">
              <CardTitle>Nilai per Mata Pelajaran</CardTitle>
              <div style={{ height: 240 }}>
                <ResponsiveContainer>
                  <BarChart data={nl.map((n) => ({ m: n.mapel.split(' ')[0], rata: n.rata }))}>
                    <CartesianGrid vertical={false} stroke="#E5E7EB" />
                    <XAxis dataKey="m" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis domain={[0, 100]} tickLine={false} axisLine={false} fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="rata" name="Nilai Rata-rata" fill="#0B3D5F" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card className="!p-5">
              <CardTitle>Kehadiran</CardTitle>
              <div style={{ height: 200 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={pie}
                      dataKey="v"
                      nameKey="n"
                      innerRadius={50}
                      outerRadius={76}
                      paddingAngle={3}
                      cornerRadius={6}
                    >
                      {pie.map((p) => (
                        <Cell key={p.n} fill={p.c} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend iconType="circle" />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <DataTable
            rows={nl.map((n) => ({ ...n, id: n.off.id }))}
            cols={[
              { key: 'mapel', header: 'Mata Pelajaran', render: (r) => <b>{r.mapel}</b> },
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
                key: 'p',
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

          <Card className="!p-5">
            <CardTitle>Tugas Belum Dikumpulkan</CardTitle>
            {open.length === 0 ? (
              <p className="text-sm text-muted">Semua tugas sudah dikumpulkan.</p>
            ) : (
              <ul className="divide-y divide-line">
                {open.map((t) => (
                  <li key={t.id} className="py-3 flex items-center gap-3">
                    <span className="w-9 h-9 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center">
                      <FileText size={17} />
                    </span>
                    <div className="flex-1 text-sm">
                      <b>{t.judul}</b>
                      <div className="text-xs text-muted uppercase">
                        {offeringTitle(offeringById(t.off))}
                      </div>
                    </div>
                    <span className="text-xs text-muted">Batas {fmtBatas(t.batas)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <h3 className="text-lg font-extrabold text-ink">Riwayat Kehadiran</h3>
          <DataTable
            rows={riwayat}
            pageSize={10}
            cols={[
              {
                key: 'tgl',
                header: 'Tanggal',
                sort: (r) => r.tanggal.getTime(),
                render: (r) => r.tgl,
              },
              { key: 'mapel', header: 'Mata Pelajaran', render: (r) => <b>{r.mapel}</b> },
              { key: 'materi', header: 'Materi' },
              { key: 'status', header: 'Status', render: (r) => <StatusBadge s={r.status} /> },
            ]}
          />
        </div>
      </div>
    </div>
  )
}
