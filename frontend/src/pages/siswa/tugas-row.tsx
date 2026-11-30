import { Link } from 'react-router-dom'
import { ChevronRight, ClipboardList } from 'lucide-react'
import { StatusBadge, cn } from '@/components/ui'
import { offeringById, subjectById, type Tugas } from '@/lib/data'
import { shortBatas } from './deadline'

const tugasIcon = (s: string) =>
  s === 'Dinilai'
    ? 'bg-emerald-50 text-emerald-700'
    : s === 'Terlambat'
      ? 'bg-red-50 text-danger'
      : s === 'Dikumpulkan'
        ? 'bg-blue-50 text-blue-700'
        : 'bg-gray-100 text-muted'

export function TugasRow({ t }: { t: Tugas }) {
  const o = offeringById(t.off)
  const mapel = subjectById(o.subjectId).nama
  const urgent = t.status === 'Belum Dikumpulkan' || t.status === 'Terlambat'

  return (
    <Link
      to={`/siswa/tugas/${t.id}`}
      className="flex flex-wrap items-center gap-4 p-4 hover:bg-gray-50/80 border-b border-line last:border-0 transition-colors"
    >
      <span className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', tugasIcon(t.status))}>
        <ClipboardList size={19} />
      </span>
      <div className="flex-1 min-w-[200px]">
        <div className="text-[11px] font-bold uppercase tracking-wide text-muted">
          {mapel}
        </div>
        <div className="font-bold text-ink mt-0.5">{t.judul}</div>
      </div>
      <div className={cn('text-xs font-semibold w-48', urgent ? 'text-amber-700' : 'text-muted')}>
        {shortBatas(t.batas)}
      </div>
      <StatusBadge s={t.status} />
      <div className="w-14 text-right font-extrabold text-sm text-ink">
        {t.nilai !== undefined ? t.nilai : '-'}
      </div>
      <ChevronRight size={16} className="text-muted hidden sm:block" />
    </Link>
  )
}
