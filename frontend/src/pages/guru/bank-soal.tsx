import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Check, Eye, Pencil, Plus, Save, Trash2 } from 'lucide-react'
import { Badge, Btn, Card, DataTable, Input, Modal, Select, Textarea, cn } from '@/components/ui'
import { useApp } from '@/context'
import { bankSoal, type Soal, useData } from '@/lib/data'

export function BankSoal() {
  useData()
  const { toast, confirm } = useApp()
  const [removed, setRemoved] = useState<string[]>([])
  const [local, setLocal] = useState<Soal[]>([])
  const [mp, setMp] = useState('Semua')
  const [lv, setLv] = useState('Semua')
  const [modal, setModal] = useState<null | { edit?: string }>(null)
  const [pv, setPv] = useState<Soal | null>(null)

  const items = [
    ...local,
    ...bankSoal.filter((s) => !local.some((x) => x.id === s.id) && !removed.includes(s.id)),
  ]
  const blank = {
    q: '',
    opsi: ['', '', '', ''],
    kunci: 0,
    mapel: 'Basis Data',
    level: 'Mudah' as Soal['level'],
    bab: 'Bab 3 - SQL Dasar',
  }
  const [f, setF] = useState(blank)
  const [e, setE] = useState('')
  const rows = items.filter(
    (s) => (mp === 'Semua' || s.mapel === mp) && (lv === 'Semua' || s.level === lv)
  )

  const open = (s?: Soal) => {
    setF(
      s
        ? { q: s.q, opsi: [...s.opsi], kunci: s.kunci, mapel: s.mapel, level: s.level, bab: s.bab }
        : blank
    )
    setE('')
    setModal({ edit: s?.id })
  }

  const save = () => {
    if (!f.q.trim() || f.opsi.some((o) => !o.trim())) {
      return setE('Pertanyaan dan keempat pilihan jawaban wajib diisi')
    }
    if (modal?.edit) {
      const id = modal.edit
      const prev = items.find((s) => s.id === id) ?? { id, dibuat: '' }
      setLocal((p) => [...p.filter((x) => x.id !== id), { ...prev, ...f }])
    } else {
      setLocal((p) => [{ ...f, id: 'q' + Date.now(), dibuat: '29 Okt 2026' }, ...p])
    }
    setModal(null)
    toast(modal?.edit ? 'Soal diperbarui' : 'Soal berhasil ditambahkan')
  }

  const lt = (l: string) => (l === 'Mudah' ? 'green' : l === 'Sedang' ? 'amber' : 'red')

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
                Bank Soal
              </h1>
              <p className="text-xs sm:text-sm text-white/85 mt-0.5">
                Kumpulan soal pilihan ganda yang dapat digunakan ulang pada kuis
              </p>
            </div>
            <Btn
              icon={<Plus size={16} />}
              onClick={() => open()}
              className="!bg-white !text-primary hover:!bg-white/90"
            >
              Tambah Soal
            </Btn>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7 pt-4 border-t border-white/15 text-xs">
            <div>
              <div className="text-white/75">Total Soal</div>
              <div className="font-bold text-sm mt-0.5">{items.length} soal</div>
            </div>
            <div>
              <div className="text-white/75">Tingkat Mudah</div>
              <div className="font-bold text-sm mt-0.5">
                {items.filter((x) => x.level === 'Mudah').length} soal
              </div>
            </div>
            <div>
              <div className="text-white/75">Tingkat Sedang</div>
              <div className="font-bold text-sm mt-0.5">
                {items.filter((x) => x.level === 'Sedang').length} soal
              </div>
            </div>
            <div>
              <div className="text-white/75">Tingkat Sulit</div>
              <div className="font-bold text-sm mt-0.5">
                {items.filter((x) => x.level === 'Sulit').length} soal
              </div>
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
              Mata Pelajaran
            </div>
            <div className="p-1.5 space-y-0.5">
              {['Semua', 'Basis Data', 'Pemrograman Web', 'Matematika'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMp(m)}
                  className={cn(
                    'w-full text-left px-3 py-2 rounded-lg text-xs transition-colors',
                    mp === m
                      ? 'bg-indigo-50 text-indigo-700 font-bold'
                      : 'text-ink/80 hover:bg-gray-50'
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
          </Card>

          <Card pad={false} className="overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-line text-[11px] font-extrabold uppercase tracking-wider text-muted">
              Tingkat Kesulitan
            </div>
            <div className="p-1.5 space-y-0.5">
              {['Semua', 'Mudah', 'Sedang', 'Sulit'].map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLv(l)}
                  className={cn(
                    'w-full text-left px-3 py-2 rounded-lg text-xs transition-colors',
                    lv === l
                      ? 'bg-primary-light text-primary font-bold'
                      : 'text-ink/80 hover:bg-gray-50'
                  )}
                >
                  {l}
                </button>
              ))}
            </div>
          </Card>
        </div>

        <div className="min-w-0">
          <DataTable
            rows={rows}
            pageSize={10}
            selectable
            searchText={(s) => s.q + s.bab}
            searchPlaceholder="Cari soal"
            onRow={setPv}
            bulk={[
              {
                l: 'Hapus',
                icon: <Trash2 size={15} />,
                danger: true,
                onClick: (ids, clear) =>
                  confirm({
                    title: 'Hapus Soal Terpilih?',
                    message: `${ids.length} soal akan dihapus dari Bank Soal.`,
                    danger: true,
                    onOk: () => {
                      setRemoved((r) => [...r, ...ids.map(String)])
                      setLocal((p) => p.filter((s) => !ids.map(String).includes(s.id)))
                      clear()
                      toast(`${ids.length} soal dihapus`)
                    },
                  }),
              },
            ]}
            cols={[
              {
                key: 'q',
                header: 'Soal',
                sort: (s) => s.q,
                render: (s) => <span className="line-clamp-2 max-w-md font-semibold">{s.q}</span>,
              },
              { key: 'mapel', header: 'Mapel', sort: (s) => s.mapel },
              { key: 'bab', header: 'Bab' },
              {
                key: 'level',
                header: 'Tingkat',
                render: (s) => <Badge tone={lt(s.level)}>{s.level}</Badge>,
              },
              { key: 'dibuat', header: 'Dibuat' },
            ]}
            actions={(s) => [
              { l: 'Pratinjau', icon: <Eye size={16} />, onClick: () => setPv(s) },
              { l: 'Edit', icon: <Pencil size={16} />, onClick: () => open(s) },
              {
                l: 'Hapus',
                icon: <Trash2 size={16} />,
                danger: true,
                onClick: () =>
                  confirm({
                    title: 'Hapus Soal?',
                    message: 'Soal akan dihapus dari Bank Soal.',
                    danger: true,
                    onOk: () => {
                      setRemoved((r) => [...r, s.id])
                      setLocal((p) => p.filter((x) => x.id !== s.id))
                      toast('Soal dihapus')
                    },
                  }),
              },
            ]}
          />
        </div>
      </div>

      <Modal
        open={!!modal}
        onClose={() => setModal(null)}
        wide
        title={modal?.edit ? 'Edit Soal' : 'Tambah Soal'}
        footer={
          <>
            <Btn variant="outline" onClick={() => setModal(null)}>
              Batal
            </Btn>
            <Btn icon={<Save size={16} />} onClick={save}>
              Simpan
            </Btn>
          </>
        }
      >
        <Textarea label="Pertanyaan" value={f.q} onChange={(x) => setF({ ...f, q: x.target.value })} />
        <div className="grid sm:grid-cols-2 gap-3">
          {f.opsi.map((o, j) => (
            <div key={j} className="flex items-end gap-2">
              <div className="flex-1">
                <Input
                  label={`Pilihan ${'ABCD'[j]}`}
                  value={o}
                  onChange={(x) =>
                    setF({ ...f, opsi: f.opsi.map((y, z) => (z === j ? x.target.value : y)) })
                  }
                />
              </div>
              <button
                type="button"
                aria-label={`Kunci ${'ABCD'[j]}`}
                onClick={() => setF({ ...f, kunci: j })}
                className={cn(
                  'h-11 w-11 rounded-xl border-2 flex items-center justify-center',
                  f.kunci === j ? 'bg-primary border-primary text-white' : 'border-line'
                )}
              >
                <Check size={18} />
              </button>
            </div>
          ))}
        </div>
        {e && (
          <p role="alert" className="text-danger text-xs font-semibold">
            {e}
          </p>
        )}
        <div className="grid sm:grid-cols-3 gap-3">
          <Select
            label="Mata Pelajaran"
            value={f.mapel}
            onChange={(x) => setF({ ...f, mapel: x.target.value })}
            options={['Basis Data', 'Pemrograman Web', 'Matematika']}
          />
          <Input label="Bab" value={f.bab} onChange={(x) => setF({ ...f, bab: x.target.value })} />
          <Select
            label="Tingkat"
            value={f.level}
            onChange={(x) => setF({ ...f, level: x.target.value as Soal['level'] })}
            options={['Mudah', 'Sedang', 'Sulit']}
          />
        </div>
      </Modal>

      <Modal open={!!pv} onClose={() => setPv(null)} title="Pratinjau Soal">
        {pv && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <Badge tone="blue">{pv.mapel}</Badge>
              <Badge tone={lt(pv.level)}>{pv.level}</Badge>
            </div>
            <p className="font-bold text-sm">{pv.q}</p>
            <ul className="space-y-1.5 text-sm">
              {pv.opsi.map((op, i) => (
                <li
                  key={i}
                  className={cn(
                    'px-3 py-2 rounded-lg border',
                    pv.kunci === i ? 'border-primary bg-primary-light font-bold' : 'border-line'
                  )}
                >
                  {'ABCD'[i]}. {op}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Modal>
    </div>
  )
}
