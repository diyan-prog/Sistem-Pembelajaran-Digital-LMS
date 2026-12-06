import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Megaphone, Plus } from 'lucide-react'
import {
  Avatar,
  Badge,
  Btn,
  Card,
  Empty,
  Input,
  Modal,
  SearchBar,
  Select,
  Textarea,
  Toggle,
  cn,
} from '@/components/ui'
import { useApp, useRole } from '@/context'
import { useData } from '@/lib/data'
import { supabase } from '@/lib/supabase'
import { createPengumuman, fetchPengumuman, type Pengumuman } from '@/services/pengumuman'

const CATEGORIES = ['Semua', 'Akademik', 'Kegiatan', 'Sistem', 'Lomba', 'Tata Tertib'] as const

export function PengumumanList() {
  const { role, cfg } = useRole()
  const snap = useData()
  const { toast } = useApp()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('Semua')
  const [add, setAdd] = useState(false)
  const [items, setItems] = useState<Pengumuman[]>([])
  const [loading, setLoading] = useState(true)

  const fetch = async () => {
    try {
      setLoading(true)
      const data = await fetchPengumuman(role || undefined)
      setItems(data)
    } catch (err: any) {
      toast(err.message || 'Gagal mengambil pengumuman', 'err')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetch()
    const channel = supabase
      .channel('public:pengumuman')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pengumuman' }, () => {
        fetch()
      })
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [role, snap])

  const [f, setF] = useState({ judul: '', isi: '', kategori: 'Akademik', penting: false })
  const [e, setE] = useState<Record<string, string>>({})

  const list = items.filter(
    (p) =>
      (cat === 'Semua' || p.kategori === cat) &&
      (p.judul + p.isi).toLowerCase().includes(q.toLowerCase())
  )

  const pentingCount = items.filter((p) => p.penting).length
  const akademikCount = items.filter((p) => p.kategori === 'Akademik').length
  const isSidebarLayout = role === 'tu'
  const backPath = `${cfg.base}/${role === 'tu' ? 'dashboard' : 'beranda'}`

  const save = async () => {
    const x: Record<string, string> = {}
    if (!f.judul.trim()) x.judul = 'Judul wajib diisi'
    if (f.isi.trim().length < 10) x.isi = 'Isi pengumuman minimal 10 karakter'
    setE(x)
    if (Object.keys(x).length) return

    try {
      await createPengumuman({
        judul: f.judul,
        isi: f.isi,
        kategori: f.kategori,
        penting: f.penting,
        dibuat_oleh: cfg.nama,
        target_role: undefined,
      })
      setAdd(false)
      setF({ judul: '', isi: '', kategori: 'Akademik', penting: false })
      toast('Pengumuman berhasil dipublikasikan')
      fetch()
    } catch (err: any) {
      toast(err.message || 'Gagal mengirim pengumuman', 'err')
    }
  }

  return (
    <div className="space-y-6">
      {/* Blue Header Banner */}
      <div
        className={cn(
          'relative overflow-hidden text-white shadow-soft bg-gradient-to-r from-[#0B3D5F] via-[#0d5485] to-[#0E86C7]',
          isSidebarLayout
            ? 'rounded-2xl'
            : 'left-1/2 -translate-x-1/2 w-screen -mt-6 sm:-mt-8'
        )}
      >
        <div
          className="absolute -right-20 -bottom-24 w-96 h-96 rounded-full bg-white/[0.06] pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute right-32 -top-24 w-72 h-72 rounded-full bg-white/[0.04] pointer-events-none"
          aria-hidden="true"
        />

        <div
          className={cn(
            'relative z-10 py-6',
            isSidebarLayout ? 'px-6 sm:px-8' : 'w-full px-4 sm:px-6 lg:px-8'
          )}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold uppercase tracking-tight">
                Pengumuman
              </h1>
              <p className="text-xs sm:text-sm text-white/85 mt-0.5">
                Informasi resmi sekolah dan pengumuman akademik
              </p>
            </div>
            {(role === 'guru' || role === 'tu') && (
              <Btn
                icon={<Plus size={16} />}
                onClick={() => setAdd(true)}
                className="!bg-white !text-primary hover:!bg-white/90"
              >
                Buat Pengumuman
              </Btn>
            )}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7 pt-4 border-t border-white/15 text-xs">
            <div>
              <div className="text-white/75">Total Pengumuman</div>
              <div className="font-bold text-sm mt-0.5">{items.length} info</div>
            </div>
            <div>
              <div className="text-white/75">Pengumuman Penting</div>
              <div className="font-bold text-sm mt-0.5">{pentingCount} info</div>
            </div>
            <div>
              <div className="text-white/75">Kategori Akademik</div>
              <div className="font-bold text-sm mt-0.5">{akademikCount} info</div>
            </div>
            <div>
              <div className="text-white/75">Sifat Informasi</div>
              <div className="font-bold text-sm mt-0.5">Resmi Satu Arah</div>
            </div>
          </div>
        </div>
      </div>

      {/* Edlink 2-Column Body */}
      <div className="grid lg:grid-cols-[235px_1fr] gap-6 items-start">
        {/* Left Sidebar */}
        <div className="space-y-4">
          <Link
            to={backPath}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline px-2"
          >
            <ArrowLeft size={16} />
            Kembali
          </Link>

          <Card pad={false} className="overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-line text-[11px] font-extrabold uppercase tracking-wider text-muted">
              Kategori
            </div>
            <div className="p-1.5 space-y-0.5">
              {CATEGORIES.map((k) => {
                const count =
                  k === 'Semua' ? items.length : items.filter((p) => p.kategori === k).length
                const active = cat === k
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setCat(k)}
                    className={cn(
                      'w-full flex items-center justify-between px-3 py-2 rounded-lg text-[13px] transition-colors',
                      active
                        ? 'bg-indigo-50 text-indigo-700 font-bold'
                        : 'text-ink/80 font-medium hover:bg-gray-50'
                    )}
                  >
                    <span>{k}</span>
                    <span className="text-[11px] font-bold text-muted">{count}</span>
                  </button>
                )
              })}
            </div>
          </Card>
        </div>

        {/* Main Content */}
        <div className="space-y-4 min-w-0">
          <Card className="!p-4">
            <SearchBar
              value={q}
              onChange={setQ}
              placeholder="Cari judul atau isi pengumuman..."
              className="w-full"
            />
          </Card>

          {loading ? (
            <Card className="p-10 text-center text-muted text-sm">Memuat pengumuman...</Card>
          ) : list.length === 0 ? (
            <Card>
              <Empty
                title="Pengumuman tidak ditemukan"
                text="Belum ada pengumuman yang cocok dengan filter saat ini."
              />
            </Card>
          ) : (
            <div className="space-y-4">
              {list.map((p) => (
                <Link key={p.id} to={`${cfg.base}/pengumuman/${p.id}`} className="block">
                  <Card hover className="!p-5">
                    <div className="flex items-start gap-3">
                      <Avatar name={p.dibuat_oleh || 'Admin'} size={38} />
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs">
                            <b className="text-ink">{p.dibuat_oleh || 'Admin'}</b>
                            <span className="text-muted"> • </span>
                            <span className="text-muted">
                              {p.created_at
                                ? new Date(p.created_at).toLocaleDateString('id-ID', {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric',
                                  })
                                : '-'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Badge tone="blue">
                              <span className="flex items-center gap-1">
                                <Megaphone size={11} /> {p.kategori}
                              </span>
                            </Badge>
                            {p.penting && <Badge tone="red">Penting</Badge>}
                          </div>
                        </div>

                        <h3 className="font-extrabold text-base text-ink mt-2 leading-snug">
                          {p.judul}
                        </h3>
                        <p className="text-sm text-muted mt-1.5 line-clamp-2 leading-relaxed">
                          {p.isi}
                        </p>
                        <span className="inline-block text-xs font-bold text-primary mt-3">
                          Baca Selengkapnya →
                        </span>
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={add}
        onClose={() => setAdd(false)}
        title="Buat Pengumuman"
        footer={
          <>
            <Btn variant="outline" onClick={() => setAdd(false)}>
              Batal
            </Btn>
            <Btn onClick={save}>Publikasikan</Btn>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Judul"
            value={f.judul}
            onChange={(x) => setF({ ...f, judul: x.target.value })}
            error={e.judul}
          />
          <Select
            label="Kategori"
            value={f.kategori}
            options={['Akademik', 'Kegiatan', 'Sistem', 'Lomba', 'Tata Tertib']}
            onChange={(x) => setF({ ...f, kategori: x.target.value })}
          />
          <div className="flex items-center gap-2">
            <Toggle
              label="Tandai Penting"
              on={f.penting}
              onChange={(v) => setF({ ...f, penting: v })}
            />
            <span className="text-sm font-medium">Tandai sebagai Penting</span>
          </div>
          <Textarea
            label="Isi Pengumuman"
            value={f.isi}
            onChange={(x) => setF({ ...f, isi: x.target.value })}
            error={e.isi}
          />
        </div>
      </Modal>
    </div>
  )
}
