import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Trash2, Upload } from 'lucide-react'
import { Badge, Btn, Card, Dropzone, Empty, FileIcon, Modal, SearchBar, cn, fileTone } from '@/components/ui'
import { useApp } from '@/context'
import { mediaFiles } from '@/lib/data'
import { YtThumb } from '@/pages/shared'

export function MediaLibrary() {
  const { toast, confirm } = useApp()
  const [files, setFiles] = useState(mediaFiles)
  const [q, setQ] = useState('')
  const [t, setT] = useState('semua')
  const [up, setUp] = useState(false)

  const list = files.filter(
    (f) => (t === 'semua' || f.tipe === t) && f.nama.toLowerCase().includes(q.toLowerCase())
  )
  const ytMap: Record<string, string> = { f4: 'qz0aGYrrlhU', f7: 'UB1O30fR-EE' }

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
                Media Library
              </h1>
              <p className="text-xs sm:text-sm text-white/85 mt-0.5">
                Dokumen, gambar, dan tautan YouTube yang pernah Anda unggah
              </p>
            </div>
            <Btn
              icon={<Upload size={16} />}
              onClick={() => setUp(true)}
              className="!bg-white !text-primary hover:!bg-white/90"
            >
              Unggah Berkas
            </Btn>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7 pt-4 border-t border-white/15 text-xs">
            <div>
              <div className="text-white/75">Total Berkas</div>
              <div className="font-bold text-sm mt-0.5">{files.length} berkas</div>
            </div>
            <div>
              <div className="text-white/75">Dokumen</div>
              <div className="font-bold text-sm mt-0.5">
                {files.filter((f) => f.tipe === 'dokumen').length} berkas
              </div>
            </div>
            <div>
              <div className="text-white/75">Gambar</div>
              <div className="font-bold text-sm mt-0.5">
                {files.filter((f) => f.tipe === 'gambar').length} berkas
              </div>
            </div>
            <div>
              <div className="text-white/75">Video YouTube</div>
              <div className="font-bold text-sm mt-0.5">
                {files.filter((f) => f.tipe === 'youtube').length} tautan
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
              Jenis Berkas
            </div>
            <div className="p-1.5 space-y-0.5">
              {[
                { k: 'semua', l: 'Semua', n: files.length },
                {
                  k: 'dokumen',
                  l: 'Dokumen',
                  n: files.filter((f) => f.tipe === 'dokumen').length,
                },
                {
                  k: 'gambar',
                  l: 'Gambar',
                  n: files.filter((f) => f.tipe === 'gambar').length,
                },
                {
                  k: 'youtube',
                  l: 'YouTube',
                  n: files.filter((f) => f.tipe === 'youtube').length,
                },
              ].map((opt) => (
                <button
                  key={opt.k}
                  type="button"
                  onClick={() => setT(opt.k)}
                  className={cn(
                    'w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-colors',
                    t === opt.k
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
          <Card className="!p-4">
            <SearchBar
              value={q}
              onChange={setQ}
              placeholder="Cari nama berkas..."
              className="w-full"
            />
          </Card>

          {list.length === 0 ? (
            <Card>
              <Empty
                title="Berkas tidak ditemukan"
                text="Coba kata kunci atau jenis berkas lain."
              />
            </Card>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {list.map((f) => (
                <Card key={f.id} hover pad={false} className="overflow-hidden group">
                  {f.tipe === 'youtube' ? (
                    <YtThumb id={ytMap[f.id] ?? 'qz0aGYrrlhU'} className="h-36" />
                  ) : (
                    <div className={cn('h-36 flex items-center justify-center', fileTone(f.tipe))}>
                      <FileIcon t={f.tipe} size={44} />
                    </div>
                  )}
                  <div className="p-4">
                    <div className="font-bold text-sm truncate">{f.nama}</div>
                    <div className="text-xs text-muted mt-0.5">
                      {f.ukuran} • {f.tgl}
                    </div>
                    <div className="flex justify-between mt-3">
                      <Badge
                        tone={
                          f.tipe === 'dokumen' ? 'blue' : f.tipe === 'gambar' ? 'purple' : 'red'
                        }
                      >
                        {f.tipe}
                      </Badge>
                      <button
                        aria-label="Hapus berkas"
                        className="text-danger p-1 rounded-lg hover:bg-red-50"
                        onClick={() =>
                          confirm({
                            title: 'Hapus Berkas?',
                            message: `"${f.nama}" akan dihapus dari Media Library.`,
                            danger: true,
                            onOk: () => {
                              setFiles(files.filter((x) => x.id !== f.id))
                              toast('Berkas dihapus')
                            },
                          })
                        }
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={up}
        onClose={() => setUp(false)}
        title="Unggah Berkas"
        footer={
          <Btn
            onClick={() => {
              setUp(false)
              toast('Berkas ditambahkan ke Media Library')
            }}
          >
            Selesai
          </Btn>
        }
      >
        <Dropzone
          multiple
          accept="PDF, DOCX, PNG, JPG (maks. 20 MB)"
          onDone={(n) =>
            setFiles((s) => [
              {
                id: 'u' + Date.now(),
                nama: 'Berkas-Baru-' + n + '.pdf',
                tipe: 'dokumen',
                ukuran: '1,1 MB',
                tgl: '29 Okt 2026',
              },
              ...s,
            ])
          }
        />
      </Modal>
    </div>
  )
}
