import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Avatar, Badge, Btn, Card, CardTitle, Empty, cn } from '@/components/ui'
import { useRole } from '@/context'
import { useData } from '@/lib/data'
import { fetchPengumuman, type Pengumuman } from '@/services/pengumuman'

export function PengumumanDetail() {
  const { id } = useParams()
  const { role, cfg } = useRole()
  const snap = useData()
  const [p, setP] = useState<Pengumuman | null>(null)
  const [others, setOthers] = useState<Pengumuman[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const data = await fetchPengumuman(role || undefined)
      setP(data.find((x) => x.id === id) || null)
      setOthers(data.filter((x) => x.id !== id).slice(0, 4))
      setLoading(false)
    }
    load()
  }, [id, role, snap])

  const isSidebarLayout = role === 'tu'

  if (loading) return <Card><Empty title="Memuat..." /></Card>
  if (!p) {
    return (
      <Card>
        <Empty
          title="Pengumuman tidak ditemukan"
          action={<Btn to={`${cfg.base}/pengumuman`}>Kembali</Btn>}
        />
      </Card>
    )
  }

  const dateStr = p.created_at
    ? new Date(p.created_at).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '-'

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
          className={cn(
            'relative z-10 py-6',
            isSidebarLayout ? 'px-6 sm:px-8' : 'w-full px-4 sm:px-6 lg:px-8'
          )}
        >
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-md bg-white/20 text-xs font-bold">
              {p.kategori}
            </span>
            {p.penting && (
              <span className="px-2.5 py-0.5 rounded-md bg-rose-500 text-xs font-bold">
                Penting
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">{p.judul}</h1>
          <p className="text-xs sm:text-sm text-white/85 mt-1">
            {p.dibuat_oleh || 'Admin'} • {dateStr}
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
        <div className="space-y-4">
          <Link
            to={`${cfg.base}/pengumuman`}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
          >
            <ArrowLeft size={16} />
            Kembali ke Daftar Pengumuman
          </Link>

          <Card className="!p-6">
            <div className="flex items-center gap-3 pb-4 mb-5 border-b border-line">
              <Avatar name={p.dibuat_oleh || 'Admin'} size={40} />
              <div>
                <div className="font-bold text-sm text-ink">{p.dibuat_oleh || 'Admin'}</div>
                <div className="text-xs text-muted">{dateStr}</div>
              </div>
              <div className="ml-auto flex gap-1.5">
                <Badge tone="blue">{p.kategori}</Badge>
                {p.penting && <Badge tone="red">Penting</Badge>}
              </div>
            </div>

            <p className="leading-7 text-[15px] text-ink whitespace-pre-line">{p.isi}</p>
            <p className="leading-6 text-xs mt-6 pt-4 border-t border-line text-muted">
              Pengumuman ini bersifat satu arah. Jika ada pertanyaan, silakan hubungi wali kelas
              atau guru mata pelajaran terkait.
            </p>
          </Card>
        </div>

        <Card className="!p-5">
          <CardTitle>Pengumuman Lainnya</CardTitle>
          {others.length === 0 ? (
            <p className="text-xs text-muted">Tidak ada pengumuman lainnya.</p>
          ) : (
            <ul className="divide-y divide-line">
              {others.map((o) => (
                <li key={o.id} className="py-2.5 first:pt-0 last:pb-0">
                  <Link
                    to={`${cfg.base}/pengumuman/${o.id}`}
                    className="block text-sm font-bold text-ink hover:text-primary leading-snug"
                  >
                    {o.judul}
                  </Link>
                  <span className="text-[11px] text-muted">
                    {o.kategori} •{' '}
                    {o.created_at
                      ? new Date(o.created_at).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                        })
                      : '-'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}
