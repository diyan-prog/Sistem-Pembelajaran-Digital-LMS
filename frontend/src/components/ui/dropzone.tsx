import { useRef, useState } from 'react'
import { CheckCircle2, FileText, Trash2, UploadCloud, XCircle } from 'lucide-react'
import { IconBtn } from './button'
import { Progress } from './progress'
import { cn } from './cn'
import { uploadFile, type Uploaded } from '@/services/aksi'

type Item = { name: string; size: string; p: number; error?: string; file?: Uploaded }

const human = (bytes: number) => (bytes > 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1e3))} KB`)

/**
 * Dropzone mengunggah berkas ke Supabase Storage lewat backend, lalu
 * mengabarkan URL hasil unggahan lewat `onFiles` agar bisa disimpan ke database.
 */
export function Dropzone({
  multiple,
  accept = 'PDF, DOCX, PNG, JPG, ZIP (maks. 20 MB)',
  folder = 'umum',
  onFiles,
  onDone,
}: {
  multiple?: boolean
  accept?: string
  folder?: string
  onFiles?: (files: Uploaded[]) => void
  onDone?: (n: number) => void
}) {
  const [files, setFiles] = useState<Item[]>([])
  const [drag, setDrag] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const emit = (list: Item[]) => {
    const ok = list.map((f) => f.file).filter((f): f is Uploaded => Boolean(f))
    onFiles?.(ok)
    onDone?.(ok.length)
  }

  const add = async (list: FileList | null) => {
    if (!list || !list.length) return
    const picked = [...list].slice(0, multiple ? 10 : 1)
    const base = multiple ? files : []
    const start = picked.map((f) => ({ name: f.name, size: human(f.size), p: 8 }))
    setFiles([...base, ...start])
    for (let i = 0; i < picked.length; i += 1) {
      const index = base.length + i
      try {
        const up = await uploadFile(picked[i], folder)
        setFiles((fs) => { const next = fs.map((f, j) => (j === index ? { ...f, p: 100, file: up } : f)); emit(next); return next })
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Gagal mengunggah'
        setFiles((fs) => fs.map((f, j) => (j === index ? { ...f, p: 100, error: msg } : f)))
      }
    }
  }

  const remove = (i: number) => {
    setFiles((fs) => { const next = fs.filter((_, j) => j !== i); emit(next); return next })
  }

  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); void add(e.dataTransfer.files) }}
        onClick={() => input.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && input.current?.click()}
        className={cn('border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition', drag ? 'border-primary bg-primary-light' : 'border-gray-300 hover:border-primary hover:bg-gray-50')}
      >
        <UploadCloud className="mx-auto text-primary" size={32} />
        <p className="font-bold mt-2 text-sm">Tarik dan lepas berkas di sini</p>
        <p className="text-xs text-muted">atau klik untuk memilih berkas • {accept}</p>
        <input ref={input} type="file" multiple={multiple} hidden onChange={(e) => { void add(e.target.files); e.target.value = '' }} />
      </div>
      {files.length > 0 && (
        <ul className="mt-3 space-y-2">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center gap-3 border border-line rounded-xl p-3">
              <FileText size={20} className="text-accent shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex justify-between text-sm">
                  <span className="font-semibold truncate">{f.name}</span>
                  <span className={cn('text-muted', f.error && 'text-danger')}>{f.error ? 'Gagal' : f.p >= 100 ? f.size : `${Math.round(f.p)}%`}</span>
                </div>
                <Progress value={f.p} tone={f.error ? 'red' : f.p >= 100 ? 'green' : 'blue'} className="mt-1.5" />
                {f.error && <p className="text-[11px] text-danger mt-1">{f.error}</p>}
              </div>
              {f.p >= 100 ? f.error ? <XCircle size={18} className="text-danger" /> : <CheckCircle2 size={18} className="text-ok" /> : null}
              <IconBtn label="Hapus berkas" onClick={() => remove(i)}><Trash2 size={16} /></IconBtn>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
