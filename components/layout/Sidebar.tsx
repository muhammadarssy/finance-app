'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, Wallet, TrendingUp, BarChart2,
  ChevronLeft, ChevronRight, X, Target,
} from 'lucide-react'
import { useUIStore } from '@/stores/ui.store'
import { cn } from '@/lib/utils'

const navGroups = [
  {
    label: 'Keuangan',
    items: [
      { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
      { href: '/finance', icon: Wallet, label: 'Keuangan' },
      { href: '/goals', icon: Target, label: 'Target Tabungan' },
    ],
  },
  {
    label: 'Investasi',
    items: [
      { href: '/investments', icon: TrendingUp, label: 'Investasi' },
    ],
  },
  {
    label: 'Lainnya',
    items: [
      { href: '/reports', icon: BarChart2, label: 'Laporan' },
    ],
  },
]

function SidebarContent({
  collapsed,
  onLinkClick,
}: {
  collapsed: boolean
  onLinkClick?: () => void
}) {
  const pathname = usePathname()
  const { toggleSidebar, sidebarCollapsed } = useUIStore()

  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center h-16 px-4 gap-3 shrink-0">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: 'var(--primary-gradient)' }}
        >
          <TrendingUp size={18} color="white" />
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.span
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
              className="font-bold text-base whitespace-nowrap flex-1"
              style={{ color: 'var(--text-primary)' }}
            >
              FinanceApp
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-2 space-y-5">
        {navGroups.map((group) => (
          <div key={group.label}>
            <AnimatePresence>
              {!collapsed && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="text-xs font-semibold uppercase tracking-widest mb-2 px-2"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {group.label}
                </motion.p>
              )}
            </AnimatePresence>
            <ul className="space-y-1">
              {group.items.map(({ href, icon: Icon, label }) => {
                const active = pathname === href || pathname.startsWith(href + '/')
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      title={collapsed ? label : undefined}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative"
                      style={{
                        boxShadow: active ? 'var(--shadow-pressed)' : 'none',
                        background: active ? 'var(--bg-base)' : 'transparent',
                      }}
                      onClick={onLinkClick}
                      onMouseEnter={(e) => {
                        if (!active) {
                          e.currentTarget.style.background = 'var(--bg-base)'
                          e.currentTarget.style.boxShadow = 'var(--shadow-flat)'
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!active) {
                          e.currentTarget.style.background = 'transparent'
                          e.currentTarget.style.boxShadow = 'none'
                        }
                      }}
                    >
                      <Icon
                        size={18}
                        strokeWidth={active ? 2.5 : 1.8}
                        style={{ color: active ? 'var(--primary-from)' : 'var(--text-secondary)', flexShrink: 0 }}
                      />
                      <AnimatePresence>
                        {!collapsed && (
                          <motion.span
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -8 }}
                            transition={{ duration: 0.15 }}
                            className={cn(
                              'text-sm whitespace-nowrap',
                              active ? 'gradient-text-primary font-semibold' : ''
                            )}
                            style={active ? {} : { color: 'var(--text-secondary)' }}
                          >
                            {label}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Desktop collapse toggle */}
      <button
        onClick={toggleSidebar}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full hidden lg:flex items-center justify-center"
        style={{
          background: 'var(--bg-surface)',
          boxShadow: 'var(--shadow-raised)',
          color: 'var(--text-secondary)',
        }}
      >
        {sidebarCollapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </div>
  )
}

export default function Sidebar() {
  const { sidebarCollapsed, mobileSidebarOpen, closeMobileSidebar } = useUIStore()

  return (
    <>
      {/* ── Desktop sidebar ── */}
      <motion.aside
        animate={{ width: sidebarCollapsed ? 72 : 240 }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="relative hidden lg:flex flex-col h-screen shrink-0 overflow-hidden"
        style={{
          background: 'var(--bg-surface)',
          boxShadow: '4px 0 20px rgba(0,0,0,0.07)',
          zIndex: 40,
        }}
      >
        <SidebarContent collapsed={sidebarCollapsed} />
      </motion.aside>

      {/* ── Mobile overlay ── */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/40 z-40 lg:hidden"
            onClick={closeMobileSidebar}
          />
        )}
      </AnimatePresence>

      {/* ── Mobile drawer ── */}
      <motion.aside
        initial={false}
        animate={{ x: mobileSidebarOpen ? 0 : '-100%' }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="fixed inset-y-0 left-0 w-64 flex flex-col lg:hidden z-50 overflow-hidden"
        style={{
          background: 'var(--bg-surface)',
          boxShadow: '4px 0 24px rgba(0,0,0,0.12)',
        }}
      >
        {/* Close button */}
        <button
          onClick={closeMobileSidebar}
          className="absolute top-4 right-4 w-8 h-8 rounded-xl flex items-center justify-center z-10"
          style={{ background: 'var(--bg-base)', boxShadow: 'var(--shadow-flat)', color: 'var(--text-secondary)' }}
        >
          <X size={16} />
        </button>
        <SidebarContent collapsed={false} onLinkClick={closeMobileSidebar} />
      </motion.aside>
    </>
  )
}
