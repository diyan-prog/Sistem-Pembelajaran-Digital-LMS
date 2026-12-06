import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  FileBarChart,
  HelpCircle,
  Home,
  LogOut,
  School,
  Table2,
  User,
} from 'lucide-react'
import { Avatar, IconBtn, cn } from '@/components/ui'
import { ROLES, type Role } from '@/lib/roles'
import { useApp } from '@/context'
import { Logo } from './logo'
import { Page } from './page'
import { NotifMenu } from './notif-menu'
import { UserMenu } from './user-menu'
import { KalenderModal } from './kalender-modal'
import { Chatbot } from '@/components/chatbot/Chatbot'

const MOBILE_TABS: Record<
  Exclude<Role, 'tu'>,
  { label: string; to: string; icon: typeof Home }[]
> = {
  siswa: [
    { label: 'Beranda', to: '/siswa/beranda', icon: Home },
    { label: 'Ruang Kelas', to: '/siswa/kelas', icon: BookOpen },
    { label: 'Tugas & Kuis', to: '/siswa/tugas', icon: ClipboardList },
    { label: 'Nilai', to: '/siswa/nilai', icon: Award },
    { label: 'Akun', to: '/siswa/akun', icon: User },
  ],
  guru: [
    { label: 'Beranda', to: '/guru/beranda', icon: Home },
    { label: 'Ruang Kelas', to: '/guru/kelas', icon: BookOpen },
    { label: 'Presensi', to: '/guru/presensi', icon: ClipboardCheck },
    { label: 'Penilaian', to: '/guru/penilaian', icon: Award },
    { label: 'Akun', to: '/guru/akun', icon: User },
  ],
  wali: [
    { label: 'Beranda', to: '/wali/beranda', icon: Home },
    { label: 'Kelas', to: '/wali/kelas', icon: School },
    { label: 'Rekap Nilai', to: '/wali/rekap-nilai', icon: Table2 },
    { label: 'Kehadiran', to: '/wali/rekap-kehadiran', icon: CalendarDays },
    { label: 'Akun', to: '/wali/akun', icon: User },
  ],
  kepsek: [
    { label: 'Beranda', to: '/kepsek/beranda', icon: Home },
    { label: 'Statistik', to: '/kepsek/statistik', icon: BarChart3 },
    { label: 'Guru', to: '/kepsek/guru', icon: Activity },
    { label: 'Laporan', to: '/kepsek/laporan', icon: FileBarChart },
    { label: 'Akun', to: '/kepsek/akun', icon: User },
  ],
}

export function TopNavLayout() {
  const { role, userData, logout, confirm } = useApp()
  const cfg = ROLES[role!]
  const { pathname } = useLocation()
  const nav = useNavigate()
  const [cal, setCal] = useState(false)

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])

  const displayName = userData?.full_name || cfg.nama
  const mobileTabs = role && role !== 'tu' ? MOBILE_TABS[role] : MOBILE_TABS.siswa

  const cls = ({ isActive }: { isActive: boolean }) =>
    cn(
      'relative flex flex-col xl:flex-row items-center gap-0.5 xl:gap-2 px-3.5 py-1.5 rounded-xl text-white text-[13px] xl:text-sm transition-colors whitespace-nowrap',
      isActive
        ? 'bg-[--color-navbar-active] font-extrabold after:absolute after:left-3 after:right-3 after:-bottom-1.5 after:h-[3px] after:bg-white after:rounded-full'
        : 'font-semibold opacity-80 hover:bg-[--color-navbar-inactive-hover]'
    )

  return (
    <div className="min-h-screen overflow-x-clip">
      {/* Desktop & Mobile Top Header */}
      <header className="wave-bg sticky top-0 z-50 h-16 lg:h-[72px] shadow-md no-print">
        <div className="h-full max-w-[1480px] mx-auto px-4 lg:px-6 flex items-center gap-3 lg:gap-4">
          {/* Mobile: User Avatar + Name & Role (Edlink Mobile Header style) */}
          <Link
            to={`${cfg.base}/akun`}
            className="flex lg:hidden items-center gap-2.5 text-white min-w-0 flex-1"
          >
            <Avatar name={displayName} size={38} className="ring-2 ring-white/25 shrink-0" />
            <div className="min-w-0 leading-tight">
              <div className="font-extrabold text-sm truncate">{displayName}</div>
              <div className="text-[11px] text-white/80 truncate">
                {cfg.label} • SMKN 2 Indramayu
              </div>
            </div>
          </Link>

          {/* Desktop: School Logo & Nav */}
          <Link
            to={`${cfg.base}/beranda`}
            className="hidden lg:flex items-center gap-3 text-white shrink-0"
          >
            <Logo />
            <span className="leading-tight">
              <span className="block font-extrabold text-[15px]">SMK Negeri 2 Indramayu</span>
              <span className="block text-xs text-white/90">Sistem Pembelajaran Digital</span>
            </span>
          </Link>

          <nav className="hidden lg:flex flex-1 items-center justify-center gap-1" aria-label="Menu utama">
            {cfg.menus.map((m) => (
              <NavLink key={m.to} to={m.to} className={cls}>
                <m.icon size={19} />
                {m.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden lg:block flex-1 lg:flex-none" />

          <div className="flex items-center gap-1 shrink-0">
            <IconBtn
              label="Bantuan"
              onClick={() => nav(`${cfg.base}/panduan`)}
              className="!text-white hover:!bg-white/15 !w-9 !h-9 lg:!w-10 lg:!h-10"
            >
              <HelpCircle size={20} />
            </IconBtn>
            <IconBtn
              label="Kalender"
              onClick={() =>
                role === 'siswa' || role === 'guru' ? nav(`${cfg.base}/jadwal`) : setCal(true)
              }
              className="!text-white hover:!bg-white/15 !w-9 !h-9 lg:!w-10 lg:!h-10"
            >
              <CalendarDays size={20} />
            </IconBtn>
            <NotifMenu />
            <IconBtn
              label="Keluar"
              onClick={() =>
                confirm({
                  title: 'Keluar dari Akun?',
                  message: 'Sesi Anda akan diakhiri dan kembali ke halaman masuk.',
                  okLabel: 'Keluar',
                  danger: true,
                  onOk: () => {
                    logout()
                    nav('/login')
                  },
                })
              }
              className="lg:hidden !text-white hover:!bg-white/15 !w-9 !h-9"
            >
              <LogOut size={19} />
            </IconBtn>
            <div className="hidden lg:block">
              <UserMenu />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content (extra bottom padding on mobile for fixed bottom nav) */}
      <main className="w-full max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-24 lg:pb-8">
        <Page />
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (Edlink style) */}
      <nav
        aria-label="Navigasi bawah"
        className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-white border-t border-line h-16 px-1 flex items-center justify-around shadow-[0_-2px_10px_rgba(0,0,0,0.06)] no-print"
      >
        {mobileTabs.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            className={({ isActive }) =>
              cn(
                'flex-1 flex flex-col items-center justify-center gap-1 py-1 min-w-0 transition-colors',
                isActive ? 'text-primary font-bold' : 'text-muted font-medium'
              )
            }
          >
            {({ isActive }) => (
              <>
                <t.icon size={20} strokeWidth={isActive ? 2.4 : 1.9} />
                <span className="text-[10px] leading-none truncate max-w-full px-1">
                  {t.label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <KalenderModal open={cal} onClose={() => setCal(false)} />
      <Chatbot />
    </div>
  )
}
