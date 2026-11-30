import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BookOpen, CheckCheck, Clock, MapPin } from 'lucide-react'
import { Btn, Card, Empty, cn } from '@/components/ui'
import { useRole } from '@/context'
import { HARI_S, TODAY, offeringTitle, scheduleOf, weekDays, type Offering } from '@/lib/data'

function isLiveNow(mulai: string, selesai: string, isToday: boolean) {
  if (!isToday || !mulai || !selesai) return false
  const now = new Date()
  const cur = now.getHours() * 60 + now.getMinutes()
  const [mh, mm] = mulai.split(':').map(Number)
  const [sh, sm] = selesai.split(':').map(Number)
  if (Number.isNaN(mh) || Number.isNaN(sh)) return false
  return cur >= mh * 60 + (mm || 0) && cur <= sh * 60 + (sm || 0)
}

export function ScheduleCard({ offs, mode, loading }: { offs: Offering[]; mode: 'siswa' | 'guru'; loading?: boolean }) {
  const days = weekDays()
  const [sel, setSel] = useState(new Date().getDay())
  const nav = useNavigate()
  const { cfg } = useRole()
  const list = scheduleOf(offs, sel)
  const selDate = days.find((d) => d.getDay() === sel) || new Date()
  const selIsToday = selDate.toDateString() === TODAY.toDateString()
  const todayStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <Card className="!p-5">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h3 className="text-base font-extrabold whitespace-nowrap">Jadwal Minggu Ini</h3>
        <span className="text-[11px] text-muted text-right whitespace-nowrap">
          Hari ini: <b className="text-ink">{todayStr}</b>
        </span>
      </div>

      {loading ? (
        <div className="space-y-4 animate-pulse">
          <div className="flex justify-between gap-1">
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div key={i} className="w-10 h-14 bg-gray-100 rounded-2xl" />
            ))}
          </div>
          <div className="h-20 bg-gray-100 rounded-2xl" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-7 gap-1 pb-3 border-b border-line" role="tablist" aria-label="Pilih hari">
            {days.map((d) => {
              const on = d.getDay() === sel
              const today = d.toDateString() === TODAY.toDateString()
              const has = scheduleOf(offs, d.getDay()).length > 0
              return (
                <button
                  key={d.getTime()}
                  role="tab"
                  aria-selected={on}
                  onClick={() => setSel(d.getDay())}
                  className={cn(
                    'flex flex-col items-center py-1.5 rounded-xl gap-1 transition-colors',
                    on && !today && 'bg-gray-100'
                  )}
                >
                  <span className={cn('text-[11px] font-bold', today ? 'text-primary' : 'text-muted')}>
                    {HARI_S[d.getDay()]}
                  </span>
                  <span
                    className={cn(
                      'w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold',
                      today ? 'bg-primary text-white' : 'text-ink',
                      on && !today && 'ring-2 ring-primary/40'
                    )}
                  >
                    {String(d.getDate()).padStart(2, '0')}
                  </span>
                  <span className={cn('w-1.5 h-1.5 rounded-full', has ? 'bg-primary' : 'bg-transparent')} />
                </button>
              )
            })}
          </div>

          {list.length === 0 ? (
            <div className="pt-4">
              <Empty title="Tidak ada jadwal" text="Tidak ada kelas pada hari ini." />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {list.map(({ o, s }, i) => {
                const live = isLiveNow(s.mulai, s.selesai, selIsToday)
                return (
                  <li key={i} className="py-3.5 first:pt-3 last:pb-1">
                    {live && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold mb-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                        Berlangsung
                      </span>
                    )}
                    <Link
                      to={`${cfg.base}/kelas/${o.id}`}
                      className="font-extrabold text-[13px] uppercase leading-snug text-ink hover:text-primary block"
                    >
                      {offeringTitle(o)}
                    </Link>
                    <div className="grid grid-cols-3 gap-2 mt-2 text-[11px] text-muted">
                      <span className="flex items-center gap-1.5 min-w-0">
                        <BookOpen size={13} className="shrink-0 text-muted/70" />
                        <span className="truncate">Sesi {s.sesi}</span>
                      </span>
                      <span className="flex items-center gap-1.5 min-w-0">
                        <Clock size={13} className="shrink-0 text-muted/70" />
                        <span className="truncate">
                          {s.mulai} - {s.selesai}
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5 min-w-0">
                        <MapPin size={13} className="shrink-0 text-muted/70" />
                        <span className="truncate">
                          {s.mode} - {s.ruang}
                        </span>
                      </span>
                    </div>
                    {mode === 'guru' && (
                      <Btn
                        className="mt-3 !h-8 !text-xs"
                        icon={<CheckCheck size={14} />}
                        onClick={() => nav(`/guru/presensi/${o.id}/sesi/${s.sesi}`)}
                      >
                        Mulai Presensi
                      </Btn>
                    )}
                  </li>
                )
              })}
            </ul>
          )}

          <Link
            to={`${cfg.base}/jadwal`}
            className="block text-center text-xs font-bold text-primary mt-3 pt-3 border-t border-line hover:underline"
          >
            Lihat jadwal lengkap
          </Link>
        </>
      )}
    </Card>
  )
}
