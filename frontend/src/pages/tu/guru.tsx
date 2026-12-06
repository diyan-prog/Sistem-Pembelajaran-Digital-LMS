import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsUpDown,
  Copy,
  Download,
  Eye,
  KeyRound,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Save,
  Trash2,
  X,
} from 'lucide-react'
import {
  Avatar,
  Btn,
  Card,
  Drawer,
  Empty,
  IconBtn,
  Input,
  Modal,
  PageHeader,
  RowMenu,
  SearchBar,
  Select,
  StatusBadge,
  cn,
  useCrumbs,
} from '@/components/ui'
import { useApp } from '@/context'
import {
  ApiError,
  bulkSetGuruStatusV2,
  createGuruV2,
  deleteGuruV2,
  exportGuruV2,
  listGuruV2,
  resetGuruPasswordV2,
  setGuruStatusV2,
  updateGuruV2,
  type GuruV2Item,
  type GuruV2Meta,
} from '@/services/api-go'
import { Det } from './components'

type SortKey = 'nama' | 'nip' | 'status'

export function DataGuru() {
  const { toast, confirm } = useApp()

  const [rows, setRows] = useState<GuruV2Item[]>([])
  const [meta, setMeta] = useState<GuruV2Meta>({ total: 0, page: 1, limit: 10, total_pages: 1 })
  const [loading, setLoading] = useState(true)
  const [errMsg, setErrMsg] = useState('')

  // Query state
  const [rawQ, setRawQ] = useState('')
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState<'semua' | 'aktif' | 'nonaktif'>('semua')
  const [sort, setSort] = useState<SortKey>('nama')
  const [order, setOrder] = useState<'asc' | 'desc'>('asc')
  const [page, setPage] = useState(1)

  // Selection
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const headerChkRef = useRef<HTMLInputElement>(null)

  // Modals / Drawers
  const [modal, setModal] = useState<null | { edit?: GuruV2Item }>(null)
  const [detail, setDetail] = useState<GuruV2Item | null>(null)
  const [pwDialog, setPwDialog] = useState<{ nama: string; password: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const [blockedInfo, setBlockedInfo] = useState<{ title: string; list: string[] } | null>(null)

  // Form state
  const [f, setF] = useState({
    nama: '',
    email: '',
    nip: '',
    bidang: '',
    kontak: '',
    status_aktif: 'aktif',
  })
  const [fe, setFe] = useState<Record<string, string>>({})
  const [formErr, setFormErr] = useState<{ title: string; list?: string[] } | null>(null)
  const [busy, setBusy] = useState(false)

  // Debounce search 300ms + reset to page 1
  useEffect(() => {
    const t = window.setTimeout(() => {
      setQ(rawQ)
      setPage(1)
    }, 300)
    return () => window.clearTimeout(t)
  }, [rawQ])

  const load = useCallback(async () => {
    setLoading(true)
    setErrMsg('')
    try {
      const res = await listGuruV2({
        q,
        status: statusFilter,
        sort,
        order,
        page,
        limit: 10,
      })
      setRows(res.data || [])
      setMeta(res.meta || { total: 0, page: 1, limit: 10, total_pages: 1 })
    } catch (err: any) {
      setErrMsg(err?.message || 'Gagal memuat data guru')
    } finally {
      setLoading(false)
    }
  }, [q, statusFilter, sort, order, page])

  useEffect(() => {
    void load()
  }, [load])

  // Indeterminate checkbox sync
  const allOnPageSelected = rows.length > 0 && rows.every((r) => selected.has(r.id_guru))
  const someOnPageSelected = rows.some((r) => selected.has(r.id_guru)) && !allOnPageSelected
  useEffect(() => {
    if (headerChkRef.current) {
      headerChkRef.current.indeterminate = someOnPageSelected
    }
  }, [someOnPageSelected])

  const toggleAllOnPage = () => {
    const next = new Set(selected)
    if (allOnPageSelected) {
      rows.forEach((r) => next.delete(r.id_guru))
    } else {
      rows.forEach((r) => next.add(r.id_guru))
    }
    setSelected(next)
  }

  const toggleSort = (key: SortKey) => {
    if (sort === key) {
      setOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSort(key)
      setOrder('asc')
    }
    setPage(1)
  }

  const openForm = (item?: GuruV2Item) => {
    setFe({})
    setFormErr(null)
    if (item) {
      setF({
        nama: item.nama,
        email: item.email,
        nip: item.nip || '',
        bidang: item.bidang || '',
        kontak: item.kontak || '',
        status_aktif: item.status_aktif ? 'aktif' : 'nonaktif',
      })
    } else {
      setF({ nama: '', email: '', nip: '', bidang: '', kontak: '', status_aktif: 'aktif' })
    }
    setModal({ edit: item })
  }

  const validateForm = () => {
    const x: Record<string, string> = {}
    if (f.nama.trim().length < 3) x.nama = 'Nama lengkap minimal 3 karakter'
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) x.email = 'Format email tidak valid'
    const nip = f.nip.trim()
    if (nip && nip !== '-' && nip.length < 5) x.nip = 'NIP minimal 5 karakter jika diisi'
    setFe(x)
    return Object.keys(x).length === 0
  }

  const saveForm = async (ev: React.FormEvent) => {
    ev.preventDefault()
    setFormErr(null)
    if (!validateForm()) return
    setBusy(true)
    try {
      const payload = {
        nama: f.nama.trim(),
        email: f.email.trim().toLowerCase(),
        nip: f.nip.trim(),
        bidang: f.bidang.trim(),
        kontak: f.kontak.trim(),
        status_aktif: f.status_aktif === 'aktif',
      }
      if (modal?.edit) {
        await updateGuruV2(modal.edit.id_guru, payload)
        toast('Data guru berhasil diperbarui')
        setModal(null)
      } else {
        const res = await createGuruV2(payload)
        setModal(null)
        setCopied(false)
        setPwDialog({ nama: res.guru.nama, password: res.initial_password })
        toast('Guru berhasil ditambahkan')
      }
      await load()
    } catch (err: any) {
      if (err instanceof ApiError && err.code === 'GURU_MASIH_BERTUGAS') {
        const list = Array.isArray(err.details) ? (err.details as string[]) : []
        setFormErr({ title: err.message, list })
        toast(err.message, 'err')
      } else if (err instanceof ApiError && err.field) {
        setFe((prev) => ({ ...prev, [err.field!]: err.message }))
        setFormErr({ title: err.message })
      } else {
        const msg = err?.message || 'Gagal menyimpan data guru'
        setFormErr({ title: msg })
        toast(msg, 'err')
      }
    } finally {
      setBusy(false)
    }
  }

  const handleToggleStatus = (item: GuruV2Item) => {
    const nextActive = !item.status_aktif
    confirm({
      title: nextActive ? 'Aktifkan Guru?' : 'Nonaktifkan Guru?',
      message: nextActive
        ? `Akun ${item.nama} akan diaktifkan kembali.`
        : `Akun ${item.nama} akan dinonaktifkan dan sesi login sebelumnya akan dihentikan.`,
      danger: !nextActive,
      okLabel: nextActive ? 'Ya, Aktifkan' : 'Ya, Nonaktifkan',
      onOk: async () => {
        try {
          await setGuruStatusV2(item.id_guru, nextActive)
          toast(nextActive ? 'Guru berhasil diaktifkan' : 'Guru berhasil dinonaktifkan')
          await load()
        } catch (err: any) {
          if (err instanceof ApiError && err.code === 'GURU_MASIH_BERTUGAS') {
            const list = Array.isArray(err.details) ? (err.details as string[]) : []
            setBlockedInfo({ title: err.message, list })
          } else {
            toast(err?.message || 'Gagal mengubah status guru', 'err')
          }
        }
      },
    })
  }

  const handleResetPassword = (item: GuruV2Item) => {
    confirm({
      title: 'Reset Kata Sandi?',
      message: `Kata sandi baru akan dibuat secara acak untuk ${item.nama} dan sesi aktif sebelumnya akan dihentikan.`,
      danger: true,
      okLabel: 'Ya, Reset Sandi',
      onOk: async () => {
        try {
          const res = await resetGuruPasswordV2(item.id_guru)
          setCopied(false)
          setPwDialog({ nama: item.nama, password: res.initial_password })
          toast('Kata sandi berhasil direset')
        } catch (err: any) {
          toast(err?.message || 'Gagal mereset kata sandi', 'err')
        }
      },
    })
  }

  const handleDelete = (item: GuruV2Item) => {
    confirm({
      title: 'Hapus Guru?',
      message: `Data ${item.nama} akan dihapus. Jika guru sudah memiliki riwayat akademik, akun akan otomatis dinonaktifkan.`,
      danger: true,
      okLabel: 'Ya, Hapus',
      onOk: async () => {
        try {
          const res = await deleteGuruV2(item.id_guru)
          toast(res.message, res.soft_deleted ? 'info' : 'ok')
          setSelected((prev) => {
            const n = new Set(prev)
            n.delete(item.id_guru)
            return n
          })
          await load()
        } catch (err: any) {
          if (err instanceof ApiError && err.code === 'GURU_MASIH_BERTUGAS') {
            const list = Array.isArray(err.details) ? (err.details as string[]) : []
            setBlockedInfo({ title: err.message, list })
          } else {
            toast(err?.message || 'Gagal menghapus guru', 'err')
          }
        }
      },
    })
  }

  const handleBulkStatus = (active: boolean) => {
    const ids = [...selected]
    confirm({
      title: active ? `Aktifkan ${ids.length} Guru?` : `Nonaktifkan ${ids.length} Guru?`,
      message: active
        ? 'Seluruh guru terpilih akan diaktifkan.'
        : 'Guru yang masih memiliki penugasan aktif akan dilewati.',
      danger: !active,
      onOk: async () => {
        try {
          const results = await bulkSetGuruStatusV2(ids, active)
          const okCount = results.filter((r) => r.ok).length
          const failList = results.filter((r) => !r.ok)
          toast(`${okCount} guru berhasil diperbarui${failList.length ? `, ${failList.length} gagal` : ''}`)
          if (failList.length > 0) {
            setBlockedInfo({
              title: `${failList.length} guru gagal diperbarui`,
              list: failList.map(
                (x) => `${x.nama || x.id}: ${x.pesan}${x.penugasan?.length ? ` (${x.penugasan.join(', ')})` : ''}`
              ),
            })
          }
          setSelected(new Set())
          await load()
        } catch (err: any) {
          toast(err?.message || 'Gagal memproses aksi massal', 'err')
        }
      },
    })
  }

  const handleExport = async (ids?: string[]) => {
    try {
      await exportGuruV2({ q, status: statusFilter, ids })
      toast('Data guru berhasil diekspor')
    } catch (err: any) {
      toast(err?.message || 'Gagal mengekspor data guru', 'err')
    }
  }

  const startIdx = meta.total > 0 ? (meta.page - 1) * meta.limit + 1 : 0
  const endIdx = Math.min(meta.page * meta.limit, meta.total)

  const SortIcon = ({ col }: { col: SortKey }) =>
    sort === col ? (
      order === 'asc' ? (
        <ChevronUp size={14} />
      ) : (
        <ChevronDown size={14} />
      )
    ) : (
      <ChevronsUpDown size={13} />
    )

  return (
    <div>
      <PageHeader
        crumbs={useCrumbs({ l: 'Master Data' }, { l: 'Guru' })}
        title="Data Guru"
        subtitle="Kelola data guru dan staf pengajar"
        actions={
          <>
            <Btn variant="outline" icon={<Download size={17} />} onClick={() => void handleExport()}>
              Ekspor
            </Btn>
            <Btn icon={<Plus size={17} />} onClick={() => openForm()}>
              Tambah Guru
            </Btn>
          </>
        }
      />

      <Card pad={false} className="overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 flex flex-wrap items-center gap-3 border-b border-line">
          <SearchBar
            value={rawQ}
            onChange={setRawQ}
            placeholder="Cari nama, email, atau NIP..."
            className="w-full sm:w-80"
          />
          <Select
            aria-label="Filter Status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'semua' | 'aktif' | 'nonaktif')
              setPage(1)
            }}
            options={[
              { v: 'semua', l: 'Semua' },
              { v: 'aktif', l: 'Aktif' },
              { v: 'nonaktif', l: 'Nonaktif' },
            ]}
            className="!w-40 !h-11"
          />
          <span className="ml-auto text-sm text-muted font-medium">{meta.total} data</span>
        </div>

        {/* Table / Loading / Error / Empty */}
        {errMsg ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-danger">{errMsg}</p>
            <Btn variant="outline" icon={<RefreshCw size={15} />} onClick={() => void load()}>
              Coba Lagi
            </Btn>
          </div>
        ) : (
          <div className="overflow-auto max-h-[640px]">
            <table className="w-full text-sm min-w-[700px] lg:min-w-0">
              <thead className="sticky top-0 z-10 bg-gray-50 border-b border-line">
                <tr className="text-left text-muted text-xs uppercase tracking-wide">
                  <th className="w-12 pl-4">
                    <input
                      ref={headerChkRef}
                      type="checkbox"
                      aria-label="Pilih semua di halaman ini"
                      checked={allOnPageSelected}
                      onChange={toggleAllOnPage}
                      className="w-4 h-4 accent-[#0B3D5F]"
                    />
                  </th>
                  <th className="px-4 h-12 font-bold">
                    <button
                      type="button"
                      onClick={() => toggleSort('nama')}
                      className="inline-flex items-center gap-1 uppercase hover:text-ink"
                    >
                      Guru <SortIcon col="nama" />
                    </button>
                  </th>
                  <th className="px-4 h-12 font-bold">
                    <button
                      type="button"
                      onClick={() => toggleSort('nip')}
                      className="inline-flex items-center gap-1 uppercase hover:text-ink"
                    >
                      NIP <SortIcon col="nip" />
                    </button>
                  </th>
                  <th className="px-4 h-12 font-bold">Bidang</th>
                  <th className="px-4 h-12 font-bold">Kontak</th>
                  <th className="px-4 h-12 font-bold">
                    <button
                      type="button"
                      onClick={() => toggleSort('status')}
                      className="inline-flex items-center gap-1 uppercase hover:text-ink"
                    >
                      Status <SortIcon col="status" />
                    </button>
                  </th>
                  <th className="w-14" />
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="h-14 border-t border-line animate-pulse">
                      <td className="pl-4">
                        <div className="w-4 h-4 bg-gray-200 rounded" />
                      </td>
                      <td className="px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-gray-200" />
                          <div className="space-y-1.5">
                            <div className="w-32 h-3.5 bg-gray-200 rounded" />
                            <div className="w-44 h-2.5 bg-gray-100 rounded" />
                          </div>
                        </div>
                      </td>
                      <td className="px-4">
                        <div className="w-28 h-3 bg-gray-200 rounded" />
                      </td>
                      <td className="px-4">
                        <div className="w-24 h-3 bg-gray-200 rounded" />
                      </td>
                      <td className="px-4">
                        <div className="w-24 h-3 bg-gray-200 rounded" />
                      </td>
                      <td className="px-4">
                        <div className="w-16 h-5 bg-gray-200 rounded-full" />
                      </td>
                      <td className="pr-3" />
                    </tr>
                  ))
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={7}>
                      <Empty
                        title={
                          q || statusFilter !== 'semua'
                            ? 'Tidak ada hasil'
                            : 'Belum ada data guru'
                        }
                        text={
                          q || statusFilter !== 'semua'
                            ? 'Ubah kata kunci atau filter status untuk melihat data lainnya.'
                            : 'Tambahkan data guru pertama dengan menekan tombol Tambah Guru.'
                        }
                      />
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => (
                    <tr
                      key={r.id_guru}
                      onClick={() => setDetail(r)}
                      className={cn(
                        'h-14 border-t border-line hover:bg-primary-light/50 transition-colors cursor-pointer',
                        selected.has(r.id_guru) && 'bg-primary-light/60'
                      )}
                    >
                      <td className="pl-4" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label={`Pilih ${r.nama}`}
                          checked={selected.has(r.id_guru)}
                          onChange={() => {
                            const n = new Set(selected)
                            n.has(r.id_guru) ? n.delete(r.id_guru) : n.add(r.id_guru)
                            setSelected(n)
                          }}
                          className="w-4 h-4 accent-[#0B3D5F]"
                        />
                      </td>
                      <td className="px-4">
                        <div className="flex items-center gap-3 min-w-0">
                          {r.foto ? (
                            <img src={r.foto} alt={r.nama} className="w-9 h-9 rounded-full object-cover shrink-0" />
                          ) : (
                            <Avatar name={r.nama} size={36} />
                          )}
                          <div className="min-w-0">
                            <div className="font-bold text-ink truncate">{r.nama}</div>
                            <div className="text-xs text-muted truncate">{r.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 tabular-nums">{r.nip || '-'}</td>
                      <td className="px-4 text-muted">{r.bidang || '-'}</td>
                      <td className="px-4 text-muted">{r.kontak || '-'}</td>
                      <td className="px-4">
                        <StatusBadge s={r.status_aktif ? 'Aktif' : 'Nonaktif'} />
                      </td>
                      <td className="pr-3" onClick={(e) => e.stopPropagation()}>
                        <RowMenu
                          items={[
                            {
                              l: 'Lihat Detail',
                              icon: <Eye size={16} />,
                              onClick: () => setDetail(r),
                            },
                            {
                              l: 'Ubah',
                              icon: <Pencil size={16} />,
                              onClick: () => openForm(r),
                            },
                            {
                              l: r.status_aktif ? 'Nonaktifkan' : 'Aktifkan',
                              icon: <Power size={16} />,
                              onClick: () => handleToggleStatus(r),
                            },
                            {
                              l: 'Reset Kata Sandi',
                              icon: <KeyRound size={16} />,
                              onClick: () => handleResetPassword(r),
                            },
                            {
                              l: 'Hapus',
                              icon: <Trash2 size={16} />,
                              danger: true,
                              onClick: () => handleDelete(r),
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-line flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
          <span>
            Menampilkan {startIdx}-{endIdx} dari {meta.total}
          </span>
          <div className="flex items-center gap-1 ml-auto">
            <IconBtn
              label="Halaman sebelumnya"
              onClick={() => meta.page > 1 && setPage(meta.page - 1)}
              className={cn(meta.page <= 1 && 'opacity-40 pointer-events-none')}
            >
              <ChevronLeft size={18} />
            </IconBtn>
            <span className="px-2 font-semibold text-ink">
              {meta.page} / {meta.total_pages}
            </span>
            <IconBtn
              label="Halaman berikutnya"
              onClick={() => meta.page < meta.total_pages && setPage(meta.page + 1)}
              className={cn(meta.page >= meta.total_pages && 'opacity-40 pointer-events-none')}
            >
              <ChevronRight size={18} />
            </IconBtn>
          </div>
        </div>
      </Card>

      {/* Bulk Action Bar */}
      {selected.size > 0 && (
        <div className="pop fixed bottom-6 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-1.5rem)] flex flex-wrap items-center justify-center gap-2 sm:gap-3 bg-ink text-white rounded-2xl shadow-lift px-4 sm:px-5 py-3">
          <span className="text-sm font-semibold">{selected.size} dipilih</span>
          <button
            type="button"
            onClick={() => handleBulkStatus(true)}
            className="h-9 px-3 rounded-xl text-xs font-semibold bg-white/15 hover:bg-white/25"
          >
            Aktifkan terpilih
          </button>
          <button
            type="button"
            onClick={() => handleBulkStatus(false)}
            className="h-9 px-3 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-600"
          >
            Nonaktifkan terpilih
          </button>
          <button
            type="button"
            onClick={() => void handleExport([...selected])}
            className="h-9 px-3 rounded-xl text-xs font-semibold bg-white/15 hover:bg-white/25 inline-flex items-center gap-1.5"
          >
            <Download size={14} />
            Ekspor terpilih
          </button>
          <button
            type="button"
            aria-label="Batalkan pilihan"
            onClick={() => setSelected(new Set())}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Modal Tambah / Ubah Guru */}
      <Modal
        open={!!modal}
        onClose={() => setModal(null)}
        wide
        title={modal?.edit ? 'Ubah Data Guru' : 'Tambah Guru'}
        footer={
          <>
            <Btn variant="outline" onClick={() => setModal(null)}>
              Batal
            </Btn>
            <Btn loading={busy} icon={<Save size={16} />} onClick={(e) => void saveForm(e)}>
              Simpan
            </Btn>
          </>
        }
      >
        {formErr && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-3 text-sm space-y-1.5">
            <div className="flex items-start gap-2 font-semibold">
              <AlertTriangle size={17} className="shrink-0 mt-0.5 text-amber-600" />
              <span>{formErr.title}</span>
            </div>
            {formErr.list && formErr.list.length > 0 && (
              <ul className="list-disc pl-7 text-xs space-y-0.5">
                {formErr.list.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        <form onSubmit={saveForm} className="grid sm:grid-cols-2 gap-4">
          <Input
            label="Nama Lengkap *"
            value={f.nama}
            onChange={(ev) => {
              setF({ ...f, nama: ev.target.value })
              setFe((p) => ({ ...p, nama: '' }))
            }}
            error={fe.nama}
          />
          <Input
            label="Email *"
            type="email"
            value={f.email}
            onChange={(ev) => {
              setF({ ...f, email: ev.target.value })
              setFe((p) => ({ ...p, email: '' }))
            }}
            error={fe.email}
          />
          <Input
            label="NIP"
            value={f.nip}
            onChange={(ev) => {
              setF({ ...f, nip: ev.target.value })
              setFe((p) => ({ ...p, nip: '' }))
            }}
            placeholder="Kosongkan jika belum ada"
            error={fe.nip}
          />
          <Input
            label="Bidang / Mata Pelajaran"
            value={f.bidang}
            onChange={(ev) => setF({ ...f, bidang: ev.target.value })}
            placeholder="Contoh: Rekayasa Perangkat Lunak"
          />
          <Input
            label="Kontak / No. HP"
            value={f.kontak}
            onChange={(ev) => setF({ ...f, kontak: ev.target.value })}
            placeholder="08xxxxxxxxxx"
          />
          <Select
            label="Status"
            value={f.status_aktif}
            onChange={(ev) => setF({ ...f, status_aktif: ev.target.value })}
            options={[
              { v: 'aktif', l: 'Aktif' },
              { v: 'nonaktif', l: 'Nonaktif' },
            ]}
          />
        </form>
      </Modal>

      {/* Drawer Detail Guru */}
      <Drawer
        open={!!detail}
        onClose={() => setDetail(null)}
        title="Detail Guru"
        footer={
          detail && (
            <>
              <Btn
                variant="outline"
                icon={<Pencil size={16} />}
                onClick={() => {
                  const r = detail
                  setDetail(null)
                  openForm(r)
                }}
              >
                Ubah
              </Btn>
              <Btn
                variant="danger"
                icon={<Trash2 size={16} />}
                onClick={() => {
                  const r = detail
                  setDetail(null)
                  handleDelete(r)
                }}
              >
                Hapus
              </Btn>
            </>
          )
        }
      >
        {detail && (
          <div className="space-y-5">
            <div className="text-center">
              {detail.foto ? (
                <img src={detail.foto} alt={detail.nama} className="w-20 h-20 rounded-full object-cover mx-auto" />
              ) : (
                <Avatar name={detail.nama} size={80} className="mx-auto" />
              )}
              <h3 className="font-extrabold text-lg mt-2">{detail.nama}</h3>
              <StatusBadge s={detail.status_aktif ? 'Aktif' : 'Nonaktif'} />
            </div>
            <Det
              items={[
                ['Email', detail.email || '-'],
                ['NIP', detail.nip || '-'],
                ['Bidang', detail.bidang || '-'],
                ['Kontak', detail.kontak || '-'],
              ]}
            />
          </div>
        )}
      </Drawer>

      {/* Dialog Password Awal / Reset (tampil sekali) */}
      <Modal
        open={!!pwDialog}
        onClose={() => setPwDialog(null)}
        title="Kata Sandi Awal Akun Guru"
        footer={<Btn onClick={() => setPwDialog(null)}>Tutup</Btn>}
      >
        {pwDialog && (
          <div className="space-y-4">
            <p className="text-sm text-muted">
              Simpan dan berikan kata sandi berikut kepada <b>{pwDialog.nama}</b>. Kata sandi ini
              hanya ditampilkan <b>satu kali</b> dan guru wajib menggantinya saat login pertama.
            </p>
            <div className="flex items-center gap-2 bg-gray-50 border border-line rounded-xl px-4 py-3">
              <code className="flex-1 text-base font-extrabold tracking-wider text-ink select-all">
                {pwDialog.password}
              </code>
              <Btn
                variant="outline"
                className="!h-9"
                icon={copied ? <Check size={15} /> : <Copy size={15} />}
                onClick={() => {
                  void navigator.clipboard?.writeText(pwDialog.password)
                  setCopied(true)
                  toast('Kata sandi disalin')
                }}
              >
                {copied ? 'Tersalin' : 'Salin'}
              </Btn>
            </div>
          </div>
        )}
      </Modal>

      {/* Dialog Penghalang GURU_MASIH_BERTUGAS */}
      <Modal
        open={!!blockedInfo}
        onClose={() => setBlockedInfo(null)}
        title="Tidak Dapat Memproses Guru"
        footer={<Btn onClick={() => setBlockedInfo(null)}>Mengerti</Btn>}
      >
        {blockedInfo && (
          <div className="space-y-3">
            <div className="flex items-start gap-2.5 bg-amber-50 text-amber-800 rounded-xl p-3 text-sm">
              <AlertTriangle size={18} className="shrink-0 mt-0.5" />
              <span>{blockedInfo.title}</span>
            </div>
            {blockedInfo.list.length > 0 && (
              <div>
                <div className="text-xs font-bold text-muted uppercase mb-1.5">
                  Penugasan Aktif yang Menghalangi:
                </div>
                <ul className="list-disc pl-5 text-sm space-y-1 text-ink">
                  {blockedInfo.list.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
