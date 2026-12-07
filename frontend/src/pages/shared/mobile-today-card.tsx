import { Link } from 'react-router-dom'
import { CalendarDays } from 'lucide-react'
import { useRole } from '@/context'
import { TODAY, scheduleOf, subjectById, type Offering } from '@/lib/data'

function isLiveNow(mulai: string, selesai: string) {
  if (!mulai || !selesai) return false
  const now = new Date()
  const cur = now.getHours() * 60 + now.getMinutes()
  const [mh, mm] = mulai.split(/[:.]/).map(Number)
  const [sh, sm] = selesai.split(/[:.]/).map(Number)
  if (Number.isNaN(mh) || Number.isNaN(sh)) return false
  return cur >= mh * 60 + (mm || 0) && cur <= sh * 60 + (sm || 0)
}

export function MobileTodayCard({
  offs,
  mode,
}: {
  offs: Offering[]
  mode: 'siswa' | 'guru'
}) {
  const { cfg } = useRole()
  const list = scheduleOf(offs, TODAY.getDay())
  const todayLabel = TODAY.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
  })

  return (
    <div className="lg:hidden relative left-1/2 -translate-x-1/2 w-screen -mt-6 px-4 pt-2 pb-6 bg-[#0B3D5F]">
      <div className="bg-white rounded-2xl shadow-lg p-4">
        {/* Top Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
          <div>
            <div className="text-[11px] text-muted font-medium">Jadwal Hari Ini</div>
            <div className="text-base font-extrabold text-ink leading-tight mt-0.5">
              {todayLabel}
            </div>
          </div>
          <Link
            to={`${cfg.base}/jadwal`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-primary-light text-primary text-xs font-bold shrink-0"
          >
            <CalendarDays size={14} />
            Lihat Jadwal
          </Link>
        </div>

        {/* Today's Classes (Compact 2-column rows) */}
        {list.length === 0 ? (
          <div className="py-5 text-center text-xs text-muted">
            Tidak ada jadwal kelas hari ini.
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {list.map(({ o, s }, i) => {
              const live = isLiveNow(s.mulai, s.selesai)
              const sub = subjectById(o.subjectId)
              const to =
                mode === 'guru'
                  ? `/guru/presensi/${o.id}/sesi/${s.sesi}`
                  : `${cfg.base}/kelas/${o.id}`
              return (
                <li key={i}>
                  <Link
                    to={to}
                    className="flex items-center gap-3.5 py-3 first:pt-3 last:pb-1 hover:bg-gray-50/70 -mx-2 px-2 rounded-xl transition-colors"
                  >
                    <div className="w-12 shrink-0 leading-tight tabular-nums">
                      <div className="text-xs font-extrabold text-ink">{s.mulai}</div>
                      <div className="text-[11px] text-muted mt-0.5">{s.selesai}</div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-[13px] uppercase text-ink truncate">
                          {sub.nama}
                        </span>
                        {live && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[9px] font-bold shrink-0">
                            Live
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted truncate mt-0.5">
                        Sesi {s.sesi} • {s.mode} - {s.ruang}
                      </div>
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
