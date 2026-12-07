import { Link } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/components/ui'

export type AcademicMenuItem = {
  label: string
  to: string | null
  icon: LucideIcon
  tone: string
}

export function MobileAcademicMenu({
  title = 'Menu Akademik',
  subtitle = 'Gunakan menu ini untuk melihat informasi dan mengelola data belajarmu',
  items,
  className,
}: {
  title?: string
  subtitle?: string
  items: readonly AcademicMenuItem[]
  className?: string
}) {
  return (
    <section
      className={cn(
        'bg-white -mx-4 px-4 pt-5 pb-6 border-t-8 border-[#F3F5F8] lg:hidden',
        className
      )}
    >
      <h3 className="text-base font-extrabold text-ink">{title}</h3>
      <p className="text-xs text-muted mt-0.5 mb-4">{subtitle}</p>
      <div className="grid grid-cols-4 gap-y-4 gap-x-2">
        {items.map((item) => {
          const Icon = item.icon
          const inner = (
            <>
              <span
                className={cn(
                  'w-12 h-12 rounded-2xl flex items-center justify-center mx-auto transition-transform active:scale-95',
                  item.tone
                )}
              >
                <Icon size={22} />
              </span>
              <span className="block text-[11px] font-semibold text-ink/90 mt-1.5 text-center leading-tight">
                {item.label}
              </span>
            </>
          )
          if (!item.to) {
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('open-edubot'))}
                className="flex flex-col items-center focus:outline-none"
              >
                {inner}
              </button>
            )
          }
          return (
            <Link key={item.label} to={item.to} className="flex flex-col items-center">
              {inner}
            </Link>
          )
        })}
      </div>
    </section>
  )
}
