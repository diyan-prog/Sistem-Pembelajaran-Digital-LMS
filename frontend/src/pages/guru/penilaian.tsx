import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Check, FileText, Pencil } from 'lucide-react'
import { Btn, Card, DataTable, Drawer, Empty, Input, NameCell, Select, StatusBadge, Textarea, cn } from '@/components/ui'
import { useApp } from '@/context'
import { KATEGORI_KOMENTAR, kelasById, offeringById, subSiswa, tugas, tugasById, type TStatus } from '@/lib/data'
import { myTugas } from './common'

// ---------- Penilaian ----------
export function Penilaian() {
  const [sp, setSp] = useSearchParams()
  const mine = myTugas().filter((t) => t.gStatus !== 'Draft')
  const tid = sp.get('tugas') ?? (mine.length > 0 ? mine[0].id : tugas[0]?.id ?? '')
  
  return <PenilaianInner key={tid} tid={tid} mine={mine} setTid={(v) => setSp({ tugas: v })} />
}
export function PenilaianInner({ tid, mine, setTid }: { tid: string; mine: typeof tugas; setTid: (v: string) => void }) {
  const t = mine.find((x: any) => x.id === tid) ? mine.find((x: any) => x.id === tid)! : tugasById(tid); const { toast } = useApp(); const [subs, setSubs] = useState(() => subSiswa(tid)); const [f, setF] = useState('Semua'); const [open, setOpen] = useState<string | null>(null)
  const [nilai, setNilai] = useState(''); const [fb, setFb] = useState(''); const [err, setErr] = useState('')
  const cnt = (s: string) => subs.filter((x) => x.status === s).length; const wait = cnt('Dikumpulkan') + cnt('Terlambat')
  const rows = subs.filter((s) => f === 'Semua' || (f === 'Menunggu' ? s.status === 'Dikumpulkan' || s.status === 'Terlambat' : s.status === f))
  const cur = subs.find((s) => s.id === open)
  const openRow = (id: string) => { const s = subs.find((x) => x.id === id)!; setOpen(id); setNilai(s.nilai?.toString() ?? ''); setFb(''); setErr('') }
  const save = (next: boolean) => { const n = Number(nilai); if (nilai === '' || isNaN(n) || n < 0 || n > t.maks) return setErr(`Nilai harus antara 0 dan ${t.maks}`); const l = subs.map((s) => (s.id === open ? { ...s, nilai: n, status: 'Dinilai' as TStatus } : s)); setSubs(l); toast(`Nilai ${cur!.siswa.nama} tersimpan`)
    if (next) { const nx = l.find((s) => (s.status === 'Dikumpulkan' || s.status === 'Terlambat') && s.id !== open); if (nx) { setOpen(nx.id); setNilai(''); setFb(''); setErr('') } else { setOpen(null); toast('Semua pengumpulan sudah dinilai', 'info') } } else setOpen(null) }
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
            Penilaian Tugas
          </h1>
          <p className="text-xs sm:text-sm text-white/85 mt-0.5">
            Nilai pengumpulan tugas siswa dan berikan umpan balik
          </p>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7 pt-4 border-t border-white/15 text-xs">
            <div>
              <div className="text-white/75">Total Siswa</div>
              <div className="font-bold text-sm mt-0.5">{subs.length} siswa</div>
            </div>
            <div>
              <div className="text-white/75">Belum Mengumpulkan</div>
              <div className="font-bold text-sm mt-0.5">{cnt('Belum Dikumpulkan')} siswa</div>
            </div>
            <div>
              <div className="text-white/75">Menunggu Dinilai</div>
              <div className="font-bold text-sm mt-0.5">{wait} siswa</div>
            </div>
            <div>
              <div className="text-white/75">Sudah Dinilai</div>
              <div className="font-bold text-sm mt-0.5">{cnt('Dinilai')} siswa</div>
            </div>
          </div>
        </div>
      </div>

      {/* Edlink 2-Column Body */}
      <div className="grid lg:grid-cols-[235px_1fr] gap-6 items-start">
        <div className="space-y-4">
          <Link
            to="/guru/beranda"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline px-2"
          >
            <ArrowLeft size={16} />
            Kembali
          </Link>

          <Card pad={false} className="overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-line text-[11px] font-extrabold uppercase tracking-wider text-muted">
              Filter Status
            </div>
            <div className="p-1.5 space-y-0.5">
              {[
                { k: 'Semua', l: 'Semua', n: subs.length },
                { k: 'Menunggu', l: 'Menunggu Dinilai', n: wait },
                { k: 'Dinilai', l: 'Sudah Dinilai', n: cnt('Dinilai') },
                { k: 'Belum Dikumpulkan', l: 'Belum Kumpul', n: cnt('Belum Dikumpulkan') },
              ].map((opt) => (
                <button
                  key={opt.k}
                  type="button"
                  onClick={() => setF(opt.k)}
                  className={cn(
                    'w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-colors',
                    f === opt.k
                      ? 'bg-indigo-50 text-indigo-700 font-bold'
                      : 'text-ink/80 hover:bg-gray-50'
                  )}
                >
                  <span>{opt.l}</span>
                  <span className="text-[11px] font-bold text-muted">{opt.n}</span>
                </button>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-4 min-w-0">
          <Card className="!p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm font-bold text-ink">Pilih Tugas:</div>
            <Select
              aria-label="Pilih tugas"
              value={tid}
              onChange={(e) => setTid(e.target.value)}
              options={mine.map((m: any) => ({
                v: m.id,
                l: `${m.judul} — ${kelasById(offeringById(m.off).kelasId).nama}`,
              }))}
              className="w-full sm:w-96"
            />
          </Card>

          <DataTable
            rows={rows}
            pageSize={10}
            searchText={(r) => r.siswa.nama}
            searchPlaceholder="Cari nama siswa"
            onRow={(r) => openRow(r.id)}
            cols={[
              {
                key: 'siswa',
                header: 'Siswa',
                sort: (r) => r.siswa.nama,
                render: (r) => <NameCell name={r.siswa.nama} sub={`NIS ${r.siswa.nis}`} />,
              },
              {
                key: 'berkas',
                header: 'Berkas',
                render: (r) =>
                  r.berkas === '-' ? (
                    <span className="text-muted">-</span>
                  ) : (
                    <span className="flex items-center gap-1.5 text-primary">
                      <FileText size={15} />
                      {r.berkas}
                    </span>
                  ),
              },
              { key: 'waktu', header: 'Waktu Kumpul' },
              { key: 'status', header: 'Status', render: (r) => <StatusBadge s={r.status} /> },
              {
                key: 'nilai',
                header: 'Nilai',
                sort: (r) => r.nilai ?? -1,
                render: (r) => <b>{r.nilai ?? '-'}</b>,
              },
            ]}
            actions={(r) => [
              {
                l: r.status === 'Belum Dikumpulkan' ? 'Lihat' : 'Nilai',
                icon: <Pencil size={16} />,
                onClick: () => openRow(r.id),
              },
            ]}
          />
        </div>
      </div>

      <Drawer open={!!cur} onClose={() => setOpen(null)} title="Penilaian Tugas" footer={cur && cur.status !== 'Belum Dikumpulkan' ? <><Btn variant="outline" onClick={() => save(false)}>Simpan</Btn><Btn icon={<Check size={16} />} onClick={() => save(true)}>Simpan dan Berikutnya</Btn></> : <Btn variant="outline" onClick={() => setOpen(null)}>Tutup</Btn>}>
        {cur && <><NameCell name={cur.siswa.nama} sub={`${kelasById(cur.siswa.kelasId).nama} • ${t.judul}`} /><StatusBadge s={cur.status} />
          {cur.status === 'Belum Dikumpulkan' ? <Empty title="Belum mengumpulkan" text="Siswa belum mengunggah berkas untuk tugas ini." /> : <>
            <div className="border border-line rounded-2xl overflow-hidden"><div className="flex items-center gap-2 px-4 py-2.5 bg-gray-50 text-sm font-semibold"><FileText size={16} className="text-primary" />{cur.berkas}<span className="ml-auto text-xs text-muted">{cur.waktu}</span></div><div className="bg-gray-100 p-5"><div className="bg-white rounded-lg p-6 shadow-soft min-h-60"><div className="font-extrabold">{t.judul}</div><div className="text-xs text-muted mb-4">{cur.siswa.nama} • {kelasById(cur.siswa.kelasId).nama}</div>{[100, 92, 96, 70, 100, 84].map((w, i) => <div key={i} className="h-2.5 rounded bg-gray-200 mb-2.5" style={{ width: `${w}%` }} />)}</div></div></div>
            <Input label={`Nilai (0 - ${t.maks})`} type="number" value={nilai} onChange={(e) => setNilai(e.target.value)} error={err} /><Textarea label="Umpan Balik" value={fb} onChange={(e) => setFb(e.target.value)} placeholder="Tulis umpan balik untuk siswa..." />
            <div><div className="text-xs font-bold text-muted mb-2">TEMPLATE KOMENTAR</div><div className="flex flex-wrap gap-2">{KATEGORI_KOMENTAR.map((k) => <button key={k} onClick={() => setFb(k)} className="text-xs px-3 py-1.5 rounded-full border border-line hover:bg-primary-light text-left">{k}</button>)}</div></div></>}</>}
      </Drawer>
    </div>
  )
}
