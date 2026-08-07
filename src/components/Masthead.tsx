import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CaretDownIcon } from '@/icons'
import { useDropdownMotion } from '@/lib/motion'
import { useLab } from '@/lib/store'

export const NAV_ITEMS = [
  'Dashboard',
  'Patients',
  'Tests',
  'Results',
  'Billing',
  'Suppliers',
  'Reports',
  'Settings',
] as const

export type NavItem = (typeof NAV_ITEMS)[number]

const ROLE_LABEL: Record<string, string> = {
  admin: 'Super Admin',
  subadmin: 'Sub Admin',
  doctor: 'Doctor',
  technician: 'Technician',
  worker: 'Lab Staff',
}

function OperatorChip() {
  const { operator, staff, setOperator } = useLab()
  const [open, setOpen] = useState(false)
  const menuMotion = useDropdownMotion()
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="group flex flex-col items-start gap-[3px] text-left transition-colors hover:text-accent"
      >
        <span className="label-caps text-[0.6875rem] text-ink-faint">Logged in as</span>
        <span className="label-caps flex items-center gap-2 text-[0.8125rem] text-ink transition-colors group-hover:text-accent">
          {operator.name}
          <CaretDownIcon
            className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          />
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            {...menuMotion}
            className="absolute right-0 top-full z-30 mt-3 w-[16.5rem] border border-ink bg-paper-raised shadow-[6px_6px_0_rgba(23,19,16,0.08)]"
          >
            <p className="label-caps border-b border-rule px-4 py-3 text-[0.6875rem] text-ink-faint">
              Switch operator
            </p>
            <ul>
              {staff.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOperator(s.id)
                      setOpen(false)
                    }}
                    className={`flex w-full items-baseline justify-between gap-3 px-4 py-2.5 text-left text-[0.9375rem] transition-colors hover:bg-paper-sunk ${
                      s.id === operator.id ? 'text-accent' : 'text-ink'
                    }`}
                  >
                    <span>{s.name}</span>
                    <span className="label-caps shrink-0 text-[0.625rem] text-ink-faint">
                      {ROLE_LABEL[s.role]}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function Masthead() {
  return (
    <header className="page-pad pt-7 md:pt-9">
      <div className="masthead-indent">
        <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between md:gap-8">
          <h1 className="font-display text-[clamp(1.55rem,4.35vw,4.2rem)] font-bold leading-[0.98] tracking-[-0.012em] break-words">
            Pioneer Medical Laboratory
          </h1>

          <div className="flex shrink-0 items-start gap-5 md:gap-7 md:pt-[0.4rem]">
            <p className="label-caps text-[0.6875rem] leading-[1.45] text-ink-soft">
              Laboratory
              <br />
              Management System
            </p>
            <span aria-hidden className="hidden h-9 w-px shrink-0 bg-rule md:block" />
            <OperatorChip />
          </div>
        </div>

        <div className="mt-4 border-t-[3px] border-ink md:mt-5" />
        <div className="mt-[3px] border-t border-ink" />
      </div>
    </header>
  )
}

export function LabNav({ active }: { active: NavItem }) {
  return (
    <nav aria-label="Primary" className="overflow-x-auto">
      <ul className="flex min-w-max items-center gap-7 px-4 py-3.5 md:gap-6 md:px-6 md:py-4 lg:min-w-0 lg:justify-between lg:gap-3 xl:gap-4">
        {NAV_ITEMS.map((item) => {
          const isActive = item === active
          return (
            <li key={item}>
              <a
                href={`#${item.toLowerCase()}`}
                aria-current={isActive ? 'page' : undefined}
                className={`label-caps group relative block whitespace-nowrap pb-1 text-[0.78rem] transition-colors duration-150 ${
                  isActive ? 'text-accent' : 'text-ink hover:text-accent'
                }`}
              >
                {item}
                <span
                  aria-hidden
                  className={`absolute inset-x-0 -bottom-0.5 h-px origin-left bg-accent transition-transform duration-200 group-hover:scale-x-100 ${
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
