import { useState } from 'react'
import { ArrowLeft, Eye, FilePlus, Pencil, Save, Trash2 } from 'lucide-react'
import { Btn, Dropzone, Field, FileIcon, Input, Modal, PageHeader, Select, Textarea, cn, fileTone, useCrumbs } from '@/components/ui'
import { useApp } from '@/context'
import { YtThumb } from '@/pages/shared'
import { materiOf, offeringById, offeringTitle, subjectById, useData, type MateriItem } from '@/lib/data'
import { getSnapshot } from '@/lib/store'
import { str } from '@/lib/data/entities'
import { buatMateri, hapusMateri, ubahMateri, type Uploaded } from '@/services/aksi'
import { loadAkademik } from '@/services/bootstrap'

const ytId = (u: string) => u.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/)?.[1]
// Materi dari database tidak selalu punya ekstensi/ukuran; jangan tampilkan "undefined".
const metaMateri = (m: MateriItem) =>
  m.tipe === 'youtube' ? 'Tautan YouTube' : [m.ext, m.ukuran].filter(Boolean).join(' \u2022 ') || 'Berkas materi'

type FormMateri = {
  judul: string
  desk: string
  yt: string
  p: string
  /** URL berkas yang sudah tersimpan (lama atau hasil unggahan baru). */
  file: string
}

const blank = (p: string): FormMateri => ({ judul: '', desk: '', yt: '', p, file: '' })

export function KelolaMateri({ offId, embedded }: { offId: string; embedded?: boolean }) {
  const { toast, confirm } = useApp()
  useData()
  const o = offeringById(offId)
  const base = materiOf(offId)
  const [modal, setModal] = useState<null | { edit?: string }>(null)
  const [prev, setPrev] = useState<string | null>(null)
  const [f, setF] = useState<FormMateri>(blank(base[0]?.id ?? ''))
  const [e, setE] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)

  const open = (edit?: string) => {
    if (edit) {
      // Ambil baris mentah agar berkas/tautan lama tidak terhapus saat menyunting.
      const row = getSnapshot().materi.find((m) => str(m.id_materi) === edit)
      if (!row) return
      setF({
        judul: str(row.judul),
        desk: str(row.deskripsi),
        yt: str(row.link_video) ? `https://youtu.be/${str(row.link_video)}` : '',
        p: str(row.id_pertemuan),
        file: str(row.file_materi),
      })
      setModal({ edit })
    } else {
      setF(blank(base[0]?.id ?? ''))
      setModal({})
    }
    setE({})
  }

  const save = async () => {
    const x: Record<string, string> = {}
    if (!f.judul.trim()) x.judul = 'Judul materi wajib diisi'
    if (f.yt && !ytId(f.yt)) x.yt = 'Tautan YouTube tidak valid'
    if (!f.yt && !f.file) x.file = 'Unggah berkas atau isi tautan YouTube'
    setE(x)
    if (Object.keys(x).length) return

    const link = ytId(f.yt) ?? ''
    const payload = {
      id_pengampu: offId,
      id_pertemuan: f.p || undefined,
      judul: f.judul.trim(),
      deskripsi: f.desk,
      file_materi: f.file || undefined,
      link_video: link || undefined,
    }
    setBusy(true)
    try {
      if (modal?.edit) await ubahMateri(modal.edit, payload)
      else await buatMateri(payload)
      await loadAkademik(true)
      toast(modal?.edit ? 'Materi berhasil diperbarui' : 'Materi berhasil ditambahkan')
      setModal(null)
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Gagal menyimpan materi')
    } finally {
      setBusy(false)
    }
  }

  const remove = (id: string, judul: string) =>
    confirm({
      title: 'Hapus Materi?',
      message: `"${judul}" akan dihapus dari pertemuan ini.`,
      danger: true,
      onOk: async () => {
        try {
          await hapusMateri(id)
          await loadAkademik(true)
          toast('Materi berhasil dihapus')
        } catch (err) {
          toast(err instanceof Error ? err.message : 'Gagal menghapus materi')
        }
      },
    })

  const pv = base.flatMap((p) => p.items).find((i) => i.id === prev)

  return (
    <div>
      {!embedded && <PageHeader crumbs={useCrumbs({ l: 'Kelas Saya', to: '/guru/kelas' }, { l: subjectById(o.subjectId).nama, to: `/guru/kelas/${offId}` }, { l: 'Kelola Materi' })} title="Kelola Materi" subtitle={offeringTitle(o)} actions={<Btn variant="outline" to={`/guru/kelas/${offId}`} icon={<ArrowLeft size={18} />}>Kembali ke Kelas</Btn>} />}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4"><p className="text-sm text-muted">Materi tersimpan langsung ke database dan langsung terlihat oleh siswa.</p><Btn icon={<FilePlus size={18} />} onClick={() => open()}>Tambah Materi</Btn></div>
      <div className="space-y-4">{base.map((p) => (
        <div key={p.id} className="bg-white border border-line rounded-[20px] shadow-soft">
          <div className="flex items-center gap-3 p-4 border-b border-line"><span className="w-9 h-9 rounded-xl bg-primary-light text-primary-dark font-extrabold flex items-center justify-center">{p.no}</span><div className="flex-1"><div className="font-bold">{p.no > 0 ? `Pertemuan ${p.no}: ${p.judul}` : p.judul}</div><div className="text-xs text-muted">{p.tanggal ? `${p.tanggal} • ` : ''}{p.items.length} materi</div></div></div>
          <ul className="p-3 space-y-2">{p.items.length === 0 && <li className="text-sm text-muted p-3">Belum ada materi pada pertemuan ini.</li>}{p.items.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-3 border border-line rounded-2xl p-3 bg-white"><span className={cn('w-10 h-10 rounded-xl flex items-center justify-center', fileTone(m.tipe))}><FileIcon t={m.tipe} /></span><div className="flex-1 min-w-[180px]"><div className="font-bold text-sm">{m.judul}</div><div className="text-xs text-muted">{metaMateri(m)} · {m.tanggal}</div></div>
            <Btn variant="ghost" className="!px-2 !h-9" aria-label="Pratinjau" onClick={() => setPrev(m.id)}><Eye size={18} /></Btn><Btn variant="ghost" className="!px-2 !h-9" aria-label="Edit" onClick={() => open(m.id)}><Pencil size={18} /></Btn>
            <Btn variant="ghost" className="!px-2 !h-9" aria-label="Hapus" onClick={() => remove(m.id, m.judul)}><Trash2 size={18} className="text-danger" /></Btn></li>))}</ul></div>))}</div>
      <Modal open={!!modal} onClose={() => setModal(null)} wide title={modal?.edit ? 'Edit Materi' : 'Tambah Materi'} footer={<><Btn variant="outline" onClick={() => setModal(null)}>Batal</Btn><Btn icon={<Save size={16} />} onClick={save} disabled={busy}>{busy ? 'Menyimpan...' : 'Simpan'}</Btn></>}>
        <Input label="Judul Materi" value={f.judul} onChange={(x) => setF({ ...f, judul: x.target.value })} error={e.judul} /><Textarea label="Deskripsi" value={f.desk} onChange={(x) => setF({ ...f, desk: x.target.value })} placeholder="Ringkasan singkat materi" />
        <Select label="Pilih Pertemuan" value={f.p} onChange={(x) => setF({ ...f, p: x.target.value })} options={base.filter((p) => p.no > 0).map((p) => ({ v: p.id, l: `Pertemuan ${p.no}: ${p.judul}` }))} />
        <Field label="Berkas (dokumen atau gambar)" error={e.file}>{f.file && !modal?.edit ? <p className="text-xs text-muted mb-2">Berkas siap disimpan.</p> : null}<Dropzone folder="materi" onFiles={(files: Uploaded[]) => setF((s) => ({ ...s, file: files[0]?.url ?? s.file }))} accept="PDF, DOCX, PPTX, PNG, JPG (maks. 20 MB)" /></Field>
        <div><Input label="Tautan YouTube" placeholder="https://www.youtube.com/watch?v=..." value={f.yt} onChange={(x) => setF({ ...f, yt: x.target.value })} error={e.yt} />{ytId(f.yt) && <div className="mt-3 flex gap-3 items-center border border-line rounded-2xl p-2 fade"><YtThumb id={ytId(f.yt)!} className="w-36 h-20 rounded-xl" /><div className="text-sm"><b>Pratinjau tautan</b><div className="text-xs text-muted">ID video: {ytId(f.yt)}</div></div></div>}</div>
      </Modal>
      <Modal open={!!pv} onClose={() => setPrev(null)} title={pv?.judul ?? ''} wide>{pv && (pv.tipe === 'youtube' ? <div className="aspect-video rounded-2xl overflow-hidden bg-black"><iframe className="w-full h-full" src={`https://www.youtube-nocookie.com/embed/${pv.yt}`} title={pv.judul} allowFullScreen /></div> : <div className="bg-gray-100 rounded-2xl p-6 text-center"><span className={cn('w-16 h-16 rounded-2xl mx-auto flex items-center justify-center', fileTone(pv.tipe))}><FileIcon t={pv.tipe} size={30} /></span><p className="font-bold mt-3">{pv.judul}</p><div className="text-xs text-muted">{metaMateri(pv)}</div></div>)}</Modal>
    </div>
  )
}
