import { useNavigate } from 'react-router-dom'
import { Calendar, Users } from 'lucide-react'
import { Progress } from '@/components/ui'
import {
  fmtSlot,
  jurusanNama,
  kelasById,
  offeringTitle,
  studentsOf,
  useData,
  type Offering,
} from '@/lib/data'

export function EdlinkGuruClassCard({ o, to }: { o: Offering; to: string }) {
  useData()
  const nav = useNavigate()
  const k = kelasById(o.kelasId)
  const slot = o.jadwal[0]
  const progres = o.total ? Math.round((o.done / o.total) * 100) : 0
  const studentCount = studentsOf(o.kelasId).length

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
          <Users size={14} className="shrink-0 text-muted/70" />
          <span className="truncate text-ink/85">
            {k.nama !== '-' ? `Kelas ${k.nama} • ` : ''}
            {studentCount} siswa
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
          <span className="text-ink/85 font-medium">
            Pertemuan: {o.done} dari {o.total} sesi
          </span>
          <span className="font-bold text-ink">Rata-rata {o.rata}</span>
        </div>
        <Progress value={progres} tone="blue" className="!h-1.5" />
      </div>
    </div>
  )
}
