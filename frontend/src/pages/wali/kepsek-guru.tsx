import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { DataTable, Drawer, NameCell, Progress } from '@/components/ui'
import { keaktifanGuru, subjectById } from '@/lib/data'

export function KepsekGuru() {
  const [d, setD] = useState<string | null>(null)
  const g = keaktifanGuru.find((x) => x.id === d)

  const totalMateri = keaktifanGuru.reduce((a, x) => a + x.materi, 0)
  const totalTugas = keaktifanGuru.reduce((a, x) => a + x.tugas, 0)
  const avgPresensi = keaktifanGuru.length
    ? Math.round(keaktifanGuru.reduce((a, x) => a + x.presensi, 0) / keaktifanGuru.length)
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
            Keaktifan Guru
          </h1>
          <p className="text-xs sm:text-sm text-white/85 mt-0.5">
            Aktivitas guru dalam mengelola materi, tugas, kuis, dan presensi
          </p>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7 pt-4 border-t border-white/15 text-xs">
            <div>
              <div className="text-white/75">Total Guru</div>
              <div className="font-bold text-sm mt-0.5">{keaktifanGuru.length} guru</div>
            </div>
            <div>
              <div className="text-white/75">Total Materi Diunggah</div>
              <div className="font-bold text-sm mt-0.5">{totalMateri} materi</div>
            </div>
            <div>
              <div className="text-white/75">Total Tugas Dibuat</div>
              <div className="font-bold text-sm mt-0.5">{totalTugas} tugas</div>
            </div>
            <div>
              <div className="text-white/75">Rata-rata Presensi Terisi</div>
              <div className="font-bold text-sm mt-0.5">{avgPresensi}%</div>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <Link
          to="/kepsek/beranda"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
        >
          <ArrowLeft size={16} />
          Kembali ke Beranda
        </Link>

        <DataTable
          rows={keaktifanGuru}
          pageSize={10}
          searchText={(t) => t.nama}
          searchPlaceholder="Cari nama guru"
          onRow={(t) => setD(t.id)}
          cols={[
            {
              key: 'nama',
              header: 'Guru',
              sort: (t) => t.nama,
              render: (t) => <NameCell name={t.nama} sub={subjectById(t.mapel).nama} />,
            },
            { key: 'materi', header: 'Materi', sort: (t) => t.materi },
            { key: 'tugas', header: 'Tugas', sort: (t) => t.tugas },
            { key: 'kuis', header: 'Kuis', sort: (t) => t.kuis },
            {
              key: 'presensi',
              header: 'Presensi Terisi',
              sort: (t) => t.presensi,
              render: (t) => (
                <div className="flex gap-2 items-center w-36">
                  <Progress
                    value={t.presensi}
                    tone={t.presensi >= 85 ? 'green' : 'amber'}
                    className="flex-1"
                  />
                  <b>{t.presensi}%</b>
                </div>
              ),
            },
            { key: 'terakhir', header: 'Aktivitas Terakhir' },
          ]}
          actions={(t) => [{ l: 'Lihat Detail', onClick: () => setD(t.id) }]}
        />
      </div>

      <Drawer open={!!g} onClose={() => setD(null)} title="Detail Keaktifan Guru">
        {g && (
          <>
            <NameCell name={g.nama} sub={`NIP ${g.nip}`} />
            <div className="grid grid-cols-2 gap-3">
              {[
                ['Materi diunggah', g.materi],
                ['Tugas dibuat', g.tugas],
                ['Kuis dibuat', g.kuis],
                ['Presensi terisi', g.presensi + '%'],
                ['Kelas diampu', g.kelasN],
                ['Aktivitas terakhir', g.terakhir],
              ].map(([a, b]) => (
                <div key={a as string} className="bg-gray-50 rounded-2xl p-4">
                  <div className="text-xs text-muted">{a}</div>
                  <div className="font-extrabold text-lg">{b}</div>
                </div>
              ))}
            </div>
            <h4 className="font-bold">Aktivitas Terbaru</h4>
            <ul className="space-y-2 text-sm">
              {[
                'Mengunggah materi pertemuan terbaru',
                'Menyimpan presensi sesi hari ini',
                'Menilai 6 pengumpulan tugas',
                'Membuat pengumuman kelas',
              ].map((a, i) => (
                <li key={a} className="flex gap-3 items-center border border-line rounded-xl p-3">
                  <span className="w-2 h-2 rounded-full bg-primary" />
                  {a}
                  <span className="ml-auto text-xs text-muted">{i + 1} hari lalu</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Drawer>
    </div>
  )
}
