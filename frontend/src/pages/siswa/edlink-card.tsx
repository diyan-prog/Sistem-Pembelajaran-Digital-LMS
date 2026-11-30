import { useNavigate } from 'react-router-dom'
import { Calendar, Info, User } from 'lucide-react'
import { Progress } from '@/components/ui'
import {
  fmtSlot,
  jurusanNama,
  kelasById,
  offeringTitle,
  pct,
  teacherById,
  useData,
  type Offering,
} from '@/lib/data'

export function EdlinkClassCard({ o, to }: { o: Offering; to: string }) {
  useData()
  const nav = useNavigate()
  const p = pct(o)
  const k = kelasById(o.kelasId)
  const g = teacherById(o.guru)
  const slot = o.jadwal[0]
  const tone = p >= 75 ? 'blue' : p >= 50 ? 'blue' : 'blue'

  return (
    <div
      onClick={() => nav(to)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          nav(to)
        }
      }}
      className="group bg-white border border-line rounded-xl p-4 cursor-pointer transition-all duration-150 hover:border-primary/40 hover:shadow-soft flex flex-col"
    >
      <h4 className="font-extrabold text-[13.5px] leading-snug uppercase text-ink group-hover:text-primary transition-colors">
        {offeringTitle(o)}
      </h4>
      <p className="text-xs text-muted mt-0.5">{jurusanNama(k.jurusan)}</p>

      <p className="text-xs italic text-muted/80 mt-3">{o.semester || 'Kelas Akademik'}</p>

      <div className="mt-2 space-y-1.5 text-xs text-muted">
        <div className="flex items-center gap-2 min-w-0">
          <User size={14} className="shrink-0 text-muted/70" />
          <span className="truncate text-ink/85">
            {g.sapaan}
            {o.co.length > 0 && (
              <span className="underline text-muted ml-1">dan {o.co.length} lainnya</span>
            )}
          </span>
        </div>
        <div className="flex items-center gap-2 min-w-0">
          <Calendar size={14} className="shrink-0 text-muted/70" />
          <span className="truncate text-ink/85">
            {slot ? fmtSlot(slot) : 'Jadwal belum diatur'}
            {o.jadwal.length > 1 && (
              <span className="underline text-muted ml-1">dan {o.jadwal.length - 1} lainnya</span>
            )}
          </span>
        </div>
      </div>

      <div className="border-t border-line mt-auto pt-3 mt-4">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="flex items-center gap-1.5 text-ink/85 font-medium">
            Kehadiran: {o.hadir} dari {o.done} sesi
            <span title="Jumlah sesi yang kamu hadiri dibanding sesi yang sudah berlangsung">
              <Info size={12} className="text-muted/70" />
            </span>
          </span>
          <span className="font-bold text-ink">{p}%</span>
        </div>
        <Progress value={p} tone={tone} className="!h-1.5" />
      </div>
    </div>
  )
}
