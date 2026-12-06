import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { cn } from '@/components/ui'
import { useRole } from '@/context'
import { HARI, TODAY, subjectById, type Offering, type Slot } from '@/lib/data'

const DAYS = [1, 2, 3, 4, 5, 6] as const

export function WeeklyGrid({ blocks }: { blocks: { o: Offering; s: Slot }[] }) {
  const { cfg } = useRole()
  const nav = useNavigate()

  // Group unique time slots chronologically
  const timeSlots = useMemo(() => {
    const map = new Map<string, { mulai: string; selesai: string }>()
    for (const { s } of blocks) {
      const key = `${s.mulai}|${s.selesai}`
      if (!map.has(key)) map.set(key, { mulai: s.mulai, selesai: s.selesai })
    }
    return [...map.values()].sort((a, b) => a.mulai.localeCompare(b.mulai))
  }, [blocks])

  if (timeSlots.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-muted border border-line rounded-xl">
        Belum ada jadwal mingguan yang diatur.
      </div>
    )
  }

  return (
    <div className="overflow-x-auto border border-line rounded-xl bg-white">
      <table className="w-full min-w-[600px] lg:min-w-0 border-collapse text-left">
        <thead>
          <tr className="bg-gray-50 border-b border-line">
            <th className="w-28 py-3 px-3 text-xs font-extrabold text-muted uppercase tracking-wider border-r border-line">
              Jam
            </th>
            {DAYS.map((d) => {
              const isToday = d === TODAY.getDay()
              return (
                <th
                  key={d}
                  className={cn(
                    'py-3 px-3 text-xs font-extrabold uppercase tracking-wider border-r border-line last:border-r-0 text-center',
                    isToday ? 'bg-primary-light/70 text-primary' : 'text-muted'
                  )}
                >
                  {HARI[d]}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {timeSlots.map((slot) => (
            <tr key={`${slot.mulai}-${slot.selesai}`}>
              <td className="py-3 px-3 text-xs font-bold text-ink bg-gray-50/50 border-r border-line whitespace-nowrap align-top">
                {slot.mulai} – {slot.selesai}
              </td>
              {DAYS.map((d) => {
                const isToday = d === TODAY.getDay()
                const cellBlocks = blocks.filter(
                  (b) => b.s.hari === d && b.s.mulai === slot.mulai && b.s.selesai === slot.selesai
                )
                return (
                  <td
                    key={d}
                    className={cn(
                      'p-2 border-r border-line last:border-r-0 align-top',
                      isToday && 'bg-primary-light/25'
                    )}
                  >
                    {cellBlocks.length === 0 ? (
                      <span className="block text-center text-xs text-muted/40 py-2">–</span>
                    ) : (
                      <div className="space-y-1.5">
                        {cellBlocks.map(({ o, s }, i) => {
                          const sub = subjectById(o.subjectId)
                          return (
                            <button
                              key={i}
                              type="button"
                              onClick={() => nav(`${cfg.base}/kelas/${o.id}`)}
                              className="w-full text-left px-2 py-1.5 rounded-md bg-blue-50/80 hover:bg-blue-100/80 text-ink transition-colors block"
                            >
                              <div className="text-[11px] font-bold leading-snug text-primary-dark">
                                {sub.nama}
                              </div>
                              <div className="text-[10px] text-muted mt-0.5">
                                {o.kode} • {s.ruang}
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
