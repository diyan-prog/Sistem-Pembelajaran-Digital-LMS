import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Download,
  FileText,
  History,
  Paperclip,
  Save,
  Send,
  Undo2,
} from 'lucide-react'
import {
  Btn,
  Card,
  Dropzone,
  Ring,
  StatusBadge,
  Textarea,
  cn,
  download,
  useCountdown,
} from '@/components/ui'
import { useApp } from '@/context'
import {
  fmtBatas,
  kelasById,
  materiOf,
  meSiswa,
  offeringById,
  studentsOf,
  subjectById,
  teacherById,
  tugasById,
  useData,
} from '@/lib/data'
import { batalKumpul, kumpulTugas, type Uploaded } from '@/services/aksi'
import { loadAkademik } from '@/services/bootstrap'

const fileName = (url: string) => {
  const clean = url.split('?')[0]
  const last = clean.split('/').pop() ?? url
  return last.replace(/^[0-9a-f]{16}-/i, '') || last
}

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('') || 'S'
  )
}

export function TugasDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const snap = useData()
  const { toast, confirm } = useApp()
  const t0 = tugasById(id!)
  const o = offeringById(t0.off)
  const s = subjectById(o.subjectId)
  const k = kelasById(o.kelasId)
  const g = teacherById(o.guru)
  const me = meSiswa()
  const peserta = studentsOf(o.kelasId)
  const materiList = materiOf(o.id)

  const coNames = o.co.map((cid) => teacherById(cid).sapaan).filter((n) => n && n !== '-')
  const allTeachers = [g.sapaan, ...coNames].filter((n) => n && n !== '-').join(', ')

  const mine = useMemo(
    () =>
      snap.pengumpulan.find(
        (p) =>
          String(p.id_tugas) === String(id) &&
          String(p.id_siswa) === String(snap.scope.user_id || snap.me?.id)
      ),
    [snap, id]
  )
  const berkas = useMemo(
    () => (mine?.file_jawaban ? String(mine.file_jawaban).split('\n').filter(Boolean) : []),
    [mine]
  )

  const [uploads, setUploads] = useState<Uploaded[]>([])
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [comments, setComments] = useState<string[]>([])
  const [commentDraft, setCommentDraft] = useState('')

  const batas = t0.batas ? new Date(t0.batas) : new Date()
  const cd = useCountdown(batas)
  const overdue = Date.now() > batas.getTime()
  const status = t0.status
  const dinilai = status === 'Dinilai'

  const submit = async () => {
    if (!uploads.length && !note.trim()) {
      return setErr('Unggah minimal satu berkas atau tulis jawaban sebelum mengirim')
    }
    setErr('')
    setBusy(true)
    try {
      await kumpulTugas(id!, {
        file_jawaban: uploads.map((u) => u.url).join('\n'),
        catatan_siswa: note.trim(),
      })
      await loadAkademik(true)
      setUploads([])
      setNote('')
      toast('Tugas berhasil dikumpulkan')
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Gagal mengumpulkan tugas'
      setErr(msg)
      toast(msg, 'err')
    } finally {
      setBusy(false)
    }
  }

  const batal = () =>
    confirm({
      title: 'Batalkan Pengumpulan?',
      message:
        'Berkas yang sudah dikumpulkan akan ditarik. Kamu dapat mengumpulkan ulang sebelum batas waktu.',
      okLabel: 'Ya, Batalkan',
      danger: true,
      onOk: async () => {
        try {
          await batalKumpul(id!)
          await loadAkademik(true)
          toast('Pengumpulan dibatalkan', 'info')
        } catch (e) {
          toast(e instanceof Error ? e.message : 'Gagal membatalkan pengumpulan', 'err')
        }
      },
    })

  const sendComment = () => {
    const val = commentDraft.trim()
    if (!val) return
    setComments((prev) => [...prev, val])
    setCommentDraft('')
  }

  const menuItems = [
    { v: 'info', l: 'Informasi Kelas' },
    { v: 'diskusi', l: 'Diskusi' },
    { v: 'materi', l: 'Sesi Pembelajaran' },
    { v: 'tugas', l: 'Tugas' },
    { v: 'kuis', l: 'Kuis' },
    { v: 'peserta', l: 'Pengajar & Peserta' },
    { v: 'kehadiran', l: 'Presensi' },
    { v: 'nilai', l: 'Nilai' },
  ]

  return (
    <div className="space-y-6">
      {/* Full-Width Blue Course Banner */}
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
            {s.nama}
          </h1>
          <p className="text-xs sm:text-sm text-white/85 mt-0.5">
            Kelas: {k.nama !== '-' ? k.nama : o.kode}
          </p>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7 pt-4 border-t border-white/15 text-xs">
            <div>
              <div className="text-white/75">Kode Kelas</div>
              <div className="font-bold text-sm mt-0.5">{o.kode || s.kode || '-'}</div>
            </div>
            <div>
              <div className="text-white/75">Guru Pengajar</div>
              <div className="font-bold text-sm mt-0.5 truncate">{allTeachers || '-'}</div>
            </div>
            <div>
              <div className="text-white/75">Jumlah Peserta</div>
              <div className="font-bold text-sm mt-0.5">{peserta.length} peserta</div>
            </div>
            <div>
              <div className="text-white/75">Periode Akademik</div>
              <div className="font-bold text-sm mt-0.5">{o.semester}</div>
            </div>
          </div>
        </div>
      </div>

      {/* 2-Column Edlink Classroom Body */}
      <div className="grid lg:grid-cols-[235px_1fr] gap-6 items-start">
        {/* Left Sidebar */}
        <div className="space-y-4">
          <Link
            to={`/siswa/kelas/${o.id}?tab=tugas`}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline px-2"
          >
            <ArrowLeft size={16} />
            Kembali
          </Link>

          <nav className="space-y-0.5" aria-label="Navigasi Kelas">
            {menuItems.map((m) => {
              const active = m.v === 'tugas'
              return (
                <button
                  key={m.v}
                  type="button"
                  onClick={() => nav(`/siswa/kelas/${o.id}?tab=${m.v}`)}
                  className={cn(
                    'w-full text-left px-3.5 py-2.5 rounded-xl text-[13.5px] transition-colors',
                    active
                      ? 'bg-indigo-50 text-indigo-700 font-bold'
                      : 'text-ink/80 font-medium hover:bg-gray-100'
                  )}
                >
                  {m.l}
                </button>
              )
            })}
          </nav>

          {/* Scrollable Sesi List */}
          <Card pad={false} className="overflow-hidden hidden lg:block">
            <div className="max-h-[320px] overflow-y-auto divide-y divide-line">
              {materiList.length === 0 ? (
                <div className="p-4 text-xs text-muted text-center">Belum ada sesi</div>
              ) : (
                materiList.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => nav(`/siswa/kelas/${o.id}?tab=materi`)}
                    className="w-full text-left px-3.5 py-3 hover:bg-gray-50 transition-colors flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] text-muted">Sesi {p.no || '-'}</div>
                      <div className="text-xs font-bold text-ink line-clamp-2 mt-0.5">
                        {p.judul || '- Tidak ada topik -'}
                      </div>
                    </div>
                    <ChevronDown size={14} className="text-muted shrink-0" />
                  </button>
                ))
              )}
            </div>
          </Card>
        </div>

        {/* Right Main Content */}
        <div className="space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg sm:text-xl font-extrabold text-ink">{t0.judul}</h2>
            <StatusBadge s={status} />
          </div>

          {/* Card 1: Batas Pengumpulan & Catatan */}
          <Card className="!p-5 sm:!p-6 space-y-4">
            <div>
              <div className="text-xs font-bold text-ink">Batas Pengumpulan</div>
              <div className="text-xs text-muted mt-1">{fmtBatas(t0.batas)}</div>
            </div>

            <div>
              <div className="text-xs font-bold text-ink">Catatan</div>
              <p className="text-sm text-ink/90 mt-1 whitespace-pre-line leading-relaxed">
                {t0.instruksi || 'Belum ada instruksi atau catatan dari guru.'}
              </p>
            </div>

            {t0.lampiran.length > 0 && (
              <div className="pt-2 border-t border-line">
                <div className="text-xs font-bold text-ink mb-2">Lampiran Guru</div>
                <ul className="space-y-2">
                  {t0.lampiran.map((l) => (
                    <li
                      key={l.nama}
                      className="flex items-center gap-3 border border-line rounded-xl px-3 py-2.5 bg-gray-50/50"
                    >
                      <span className="w-8 h-8 rounded-lg bg-blue-100 text-primary flex items-center justify-center shrink-0">
                        <Paperclip size={15} />
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-xs truncate">{l.nama}</div>
                        <div className="text-[11px] text-muted">{l.ukuran}</div>
                      </div>
                      <Btn
                        variant="outline"
                        className="!h-8 !text-xs"
                        icon={<Download size={14} />}
                        onClick={() => {
                          download(l.nama)
                          toast('Mengunduh lampiran', 'info')
                        }}
                      >
                        Unduh
                      </Btn>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>

          {/* Card 2: Sisa Waktu */}
          <Card pad={false} className="overflow-hidden">
            <div className="px-5 py-3.5 border-b border-line font-bold text-sm text-ink">
              Sisa Waktu:
            </div>
            <div className="px-5 py-3.5 text-sm font-bold">
              {dinilai ? (
                <span className="text-emerald-700">
                  Sudah Dinilai • Skor {t0.nilai ?? 0} / {t0.maks}
                </span>
              ) : overdue ? (
                <span className="text-danger flex items-center gap-2">
                  <AlertTriangle size={16} />
                  Batas waktu pengumpulan telah berakhir
                </span>
              ) : (
                <span className="text-[#0E86C7]">
                  {cd.d > 0 ? `${cd.d} Hari ` : ''}
                  {cd.h > 0 ? `${cd.h} Jam ` : ''}
                  {cd.m} Menit
                </span>
              )}
            </div>
          </Card>

          {/* Card 3: Jawaban */}
          <Card pad={false} className="overflow-hidden">
            <div className="px-5 py-3.5 border-b border-line flex flex-wrap items-center justify-between gap-3">
              <div className="font-bold text-sm text-ink">Jawaban</div>
              <div className="flex items-center gap-4 text-xs font-bold">
                {(status === 'Dikumpulkan' || status === 'Terlambat' || dinilai) && (
                  <button
                    type="button"
                    onClick={() => setShowHistory((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-ink hover:text-primary"
                  >
                    <History size={14} />
                    Riwayat Pengumpulan
                  </button>
                )}
                {(status === 'Dikumpulkan' || status === 'Terlambat') && !overdue && (
                  <button
                    type="button"
                    onClick={batal}
                    className="inline-flex items-center gap-1 text-muted hover:text-danger"
                  >
                    Batal
                  </button>
                )}
                {!dinilai && (!overdue || status === 'Belum Dikumpulkan') && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={submit}
                    className="inline-flex items-center gap-1.5 text-primary hover:underline disabled:opacity-50"
                  >
                    <Save size={14} />
                    {busy ? 'Mengirim...' : 'Kirim Jawaban'}
                  </button>
                )}
              </div>
            </div>

            <div className="p-5 space-y-4">
              {dinilai ? (
                <div className="flex flex-col sm:flex-row items-center gap-6">
                  <Ring value={t0.nilai ?? 0} size={116} sub={`dari ${t0.maks}`} />
                  <div className="flex-1 w-full bg-primary-light/60 rounded-xl p-4">
                    <div className="text-xs font-bold text-primary uppercase">
                      Umpan Balik Guru
                    </div>
                    <p className="text-sm mt-1 leading-relaxed text-ink">
                      {t0.feedback || 'Guru belum menulis umpan balik.'}
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {(status === 'Dikumpulkan' || status === 'Terlambat') && (
                    <div
                      className={cn(
                        'space-y-2.5 pb-4 border-b border-line',
                        !showHistory && berkas.length === 0 && !mine?.catatan_siswa && 'hidden'
                      )}
                    >
                      <div className="text-xs font-bold text-muted uppercase">
                        Jawaban Terkirim
                      </div>
                      {berkas.map((url) => (
                        <div
                          key={url}
                          className="flex items-center gap-3 border border-line rounded-xl p-3 bg-gray-50/50"
                        >
                          <FileText size={18} className="text-primary shrink-0" />
                          <div className="flex-1 min-w-0 text-xs">
                            <b className="block truncate text-ink">{fileName(url)}</b>
                            <span className="text-muted">
                              Dikumpulkan{' '}
                              {mine?.waktu_kumpul
                                ? new Date(String(mine.waktu_kumpul)).toLocaleString('id-ID', {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : '-'}
                            </span>
                          </div>
                          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                        </div>
                      ))}
                      {mine?.catatan_siswa && (
                        <p className="text-xs bg-gray-50 rounded-xl p-3 text-ink whitespace-pre-line">
                          {String(mine.catatan_siswa)}
                        </p>
                      )}
                    </div>
                  )}

                  {(!overdue || status === 'Belum Dikumpulkan') && (
                    <div className="space-y-4">
                      <Textarea
                        value={note}
                        onChange={(e) => {
                          setNote(e.target.value)
                          setErr('')
                        }}
                        placeholder="Tulis jawaban atau catatan untuk guru..."
                        rows={4}
                      />

                      <Dropzone
                        multiple
                        folder="tugas"
                        accept="PDF, PPT, PPTX, XLS, XLSX, DOC, DOCX, TXT, PNG, JPG, ZIP (maks. 20 MB)"
                        onFiles={(files) => {
                          setUploads(files)
                          setErr('')
                        }}
                      />

                      <p className="text-[11px] text-muted">
                        <b className="text-ink">Tipe berkas yang dapat diunggah:</b> pdf, ppt,
                        pptx, xls, xlsx, doc, docx, txt, jpeg, jpg, png, gif, mp4, rar, zip (maks.
                        20 MB).
                      </p>

                      {err && (
                        <p role="alert" className="text-danger text-xs font-semibold">
                          {err}
                        </p>
                      )}

                      <div className="flex items-center justify-end gap-2 pt-1">
                        {(status === 'Dikumpulkan' || status === 'Terlambat') && !overdue && (
                          <Btn
                            type="button"
                            variant="outline"
                            icon={<Undo2 size={15} />}
                            onClick={batal}
                          >
                            Batalkan
                          </Btn>
                        )}
                        <Btn type="button" loading={busy} icon={<Send size={15} />} onClick={submit}>
                          {status === 'Dikumpulkan' || status === 'Terlambat'
                            ? 'Kumpulkan Ulang'
                            : 'Kirim Jawaban'}
                        </Btn>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </Card>

          {/* Card 4: Komentar */}
          <Card pad={false} className="overflow-hidden">
            <div className="px-5 py-3.5 border-b border-line font-bold text-sm text-ink">
              Komentar
            </div>
            <div className="p-5 space-y-3">
              {comments.length > 0 && (
                <ul className="space-y-2">
                  {comments.map((c, idx) => (
                    <li key={idx} className="text-xs bg-gray-50 rounded-lg px-3 py-2 text-ink">
                      {c}
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-xs font-extrabold shrink-0">
                  {initials(me.nama || 'S')}
                </span>
                <input
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      sendComment()
                    }
                  }}
                  placeholder="Tambahkan komentar..."
                  className="flex-1 h-9 rounded-lg bg-gray-100 px-3 text-xs outline-none focus:ring-2 focus:ring-primary/20"
                />
                <button
                  type="button"
                  onClick={sendComment}
                  aria-label="Kirim komentar"
                  className="w-8 h-8 rounded-lg border border-line text-muted hover:text-primary hover:bg-gray-50 flex items-center justify-center"
                >
                  <Send size={14} />
                </button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
