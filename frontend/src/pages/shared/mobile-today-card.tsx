import { Link } from 'react-router-dom'
import { CalendarDays, Clock, Users } from 'lucide-react'
import { useRole } from '@/context'
import { TODAY, kelasById, scheduleOf, subjectById, type Offering } from '@/lib/data'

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
    <div className="lg:hidden relative left-1/2 -translate-x-1/2 w-screen -mt-6 px-4 pt-3 pb-6 bg-gradient-to-b from-[#0B3D5F] to-[#0E86C7]">
      <div className="bg-white rounded-2xl shadow-lg p-4">
        {/* Top Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
          <div>
            <div className="text-[11px] text-muted font-medium">Jadwal Hari Ini</div>
            <div className="text-sm font-extrabold text-ink">{todayLabel}</div>
          </div>
          <Link
            to={`${cfg.base}/jadwal`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary-light text-primary text-xs font-bold shrink-0"
          >
            <CalendarDays size={13} />
            Lihat Jadwal
          </Link>
        </div>

        {/* Today's Classes */}
        {list.length === 0 ? (
          <div className="py-6 text-center text-xs text-muted">
            Tidak ada jadwal kelas hari ini.
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {list.map(({ o, s }, i) => {
              const live = isLiveNow(s.mulai, s.selesai)
              const sub = subjectById(o.subjectId)
              const kelas = kelasById(o.kelasId)
              return (
                <li key={i} className="py-3.5 first:pt-3 last:pb-1 space-y-2">
                  {live && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-rose-500 text-white text-[10px] font-bold">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      Berlangsung
                    </span>
                  )}

                  <div className="flex items-start justify-between gap-2">
                    <div className="font-extrabold text-sm text-ink leading-snug">
                      {sub.nama}
                    </div>
                    <div className="text-[11px] font-semibold text-amber-700 shrink-0 text-right">
                      {s.mode} - {s.ruang}
                    </div>
                  </div>

                  <div className="space-y-1 text-xs text-muted">
                    <div className="flex items-center gap-2">
                      <Users size={13} className="shrink-0" />
                      <span>{kelas.nama !== '-' ? kelas.nama : o.kode}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock size={13} className="shrink-0" />
                      <span>
                        {s.mulai} - {s.selesai}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-xs text-muted">Sesi #{s.sesi}</span>
                    <Link
                      to={
                        mode === 'guru'
                          ? `/guru/presensi/${o.id}/sesi/${s.sesi}`
                          : `${cfg.base}/kelas/${o.id}`
                      }
                      className="px-3.5 py-1.5 rounded-full bg-primary text-white text-xs font-bold hover:bg-primary-dark transition-colors"
                    >
                      {mode === 'guru' ? 'Mulai Presensi' : 'Lihat Detail'}
                    </Link>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
