'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Bell, Menu, Settings, LogOut, ChevronDown, CheckCheck, AlertTriangle, AlertCircle, Info } from 'lucide-react'
import { useAuthStore } from '@/stores/auth.store'
import { useUIStore } from '@/stores/ui.store'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { notificationsService } from '@/services/notifications.service'
import { Notification, NotificationSeverity } from '@/types'

interface TopbarProps {
  title: string
  subtitle?: string
}

function SeverityIcon({ severity }: { severity: NotificationSeverity }) {
  if (severity === 'danger') return <AlertCircle size={14} style={{ color: 'var(--danger-from)', flexShrink: 0 }} />
  if (severity === 'warning') return <AlertTriangle size={14} style={{ color: '#f59e0b', flexShrink: 0 }} />
  return <Info size={14} style={{ color: 'var(--accent-blue, #3b82f6)', flexShrink: 0 }} />
}

function severityBg(severity: NotificationSeverity) {
  if (severity === 'danger') return 'rgba(239,68,68,0.08)'
  if (severity === 'warning') return 'rgba(245,158,11,0.08)'
  return 'rgba(59,130,246,0.08)'
}

export default function Topbar({ title, subtitle }: TopbarProps) {
  const { user, logout } = useAuthStore()
  const { toggleMobileSidebar } = useUIStore()
  const queryClient = useQueryClient()

  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const notifRef = useRef<HTMLDivElement>(null)

  // Notifications query — refetch every 60 seconds
  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationsService.getAll(),
    refetchInterval: 60_000,
    staleTime: 30_000,
  })

  const notifications = notifData?.notifications ?? []
  const unreadCount = notifData?.unreadCount ?? 0

  const markReadMutation = useMutation({
    mutationFn: (keys: string[]) => notificationsService.markRead(keys),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  })

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationsService.markAllRead(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  })

  // Mark unread as read when opening notification panel
  function handleOpenNotif() {
    setNotifOpen(o => {
      const opening = !o
      if (opening) {
        const unreadKeys = notifications.filter(n => !n.isRead).map(n => n.key)
        if (unreadKeys.length > 0) markReadMutation.mutate(unreadKeys)
      }
      return opening
    })
  }

  // Close both dropdowns when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <header
      className="flex items-center justify-between h-16 px-4 md:px-6 shrink-0"
      style={{
        background: 'var(--bg-surface)',
        boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
      }}
    >
      <div className="flex items-center gap-3 min-w-0">
        {/* Hamburger — mobile only */}
        <button
          onClick={toggleMobileSidebar}
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 lg:hidden"
          style={{
            background: 'var(--bg-base)',
            boxShadow: 'var(--shadow-flat)',
            color: 'var(--text-secondary)',
          }}
        >
          <Menu size={18} />
        </button>

        {/* Page title */}
        <div className="min-w-0">
          <h1 className="text-base md:text-lg font-bold truncate" style={{ color: 'var(--text-primary)' }}>{title}</h1>
          {subtitle && (
            <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{subtitle}</p>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 shrink-0">

        {/* ── Notification bell ── */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={handleOpenNotif}
            className="w-9 h-9 rounded-xl flex items-center justify-center relative transition-all"
            style={{
              background: 'var(--bg-base)',
              boxShadow: 'var(--shadow-flat)',
              color: 'var(--text-secondary)',
            }}
          >
            <Bell size={16} />
            {unreadCount > 0 && (
              <span
                className="absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full flex items-center justify-center text-white text-[10px] font-bold px-1"
                style={{ background: 'var(--danger-from)' }}
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div
              className="absolute right-0 top-full mt-2 w-80 rounded-2xl overflow-hidden z-50 flex flex-col"
              style={{
                background: 'var(--bg-surface)',
                boxShadow: 'var(--shadow-raised)',
                border: '1px solid rgba(0,0,0,0.06)',
                maxHeight: '440px',
              }}
            >
              {/* Header */}
              <div
                className="flex items-center justify-between px-4 py-3 border-b shrink-0"
                style={{ borderColor: 'rgba(0,0,0,0.06)' }}
              >
                <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Notifikasi
                  {unreadCount > 0 && (
                    <span
                      className="ml-2 text-[10px] font-bold px-1.5 py-0.5 rounded-full text-white"
                      style={{ background: 'var(--danger-from)' }}
                    >
                      {unreadCount}
                    </span>
                  )}
                </span>
                {notifications.length > 0 && (
                  <button
                    onClick={() => markAllReadMutation.mutate()}
                    className="flex items-center gap-1 text-xs"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <CheckCheck size={13} />
                    Tandai semua
                  </button>
                )}
              </div>

              {/* List */}
              <div className="overflow-y-auto flex-1">
                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 gap-2">
                    <Bell size={28} style={{ color: 'var(--text-muted)' }} />
                    <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Tidak ada notifikasi</p>
                  </div>
                ) : (
                  <div className="p-2 space-y-1">
                    {notifications.map((n: Notification) => (
                      <NotifItem key={n.key} notif={n} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ── User dropdown ── */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(o => !o)}
            className="flex items-center gap-2 px-2 py-1 rounded-xl transition-all"
            style={{
              background: 'var(--bg-base)',
              boxShadow: 'var(--shadow-flat)',
            }}
          >
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
              style={{ background: 'var(--primary-gradient)' }}
            >
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <span className="text-sm font-medium hidden sm:block max-w-[100px] truncate" style={{ color: 'var(--text-primary)' }}>
              {user?.name || 'User'}
            </span>
            <ChevronDown size={14} style={{ color: 'var(--text-muted)' }} />
          </button>

          {dropdownOpen && (
            <div
              className="absolute right-0 top-full mt-2 w-56 rounded-2xl overflow-hidden z-50"
              style={{
                background: 'var(--bg-surface)',
                boxShadow: 'var(--shadow-raised)',
                border: '1px solid rgba(0,0,0,0.06)',
              }}
            >
              {/* User info */}
              <div className="px-4 py-3 border-b" style={{ borderColor: 'rgba(0,0,0,0.06)' }}>
                <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                  {user?.name || 'User'}
                </p>
                <p className="text-xs truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {user?.email || ''}
                </p>
              </div>

              {/* Menu items */}
              <div className="p-1.5 space-y-0.5">
                <Link
                  href="/settings"
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-all"
                  style={{ color: 'var(--text-secondary)' }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-base)' }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
                >
                  <Settings size={15} />
                  Pengaturan
                </Link>
                <button
                  onClick={() => { setDropdownOpen(false); logout() }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-all text-left"
                  style={{ color: 'var(--danger-from)' }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-base)' }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
                >
                  <LogOut size={15} />
                  Keluar dari Akun
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

// ── Notification list item ──────────────────────────────────────────────────
function NotifItem({ notif }: { notif: Notification }) {
  const timeAgo = formatRelativeTime(notif.createdAt)
  return (
    <div
      className="flex items-start gap-2.5 px-3 py-2.5 rounded-xl"
      style={{
        background: notif.isRead ? 'transparent' : severityBg(notif.severity),
        opacity: notif.isRead ? 0.7 : 1,
      }}
    >
      <div className="mt-0.5">
        <SeverityIcon severity={notif.severity} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold leading-tight" style={{ color: 'var(--text-primary)' }}>
          {notif.title}
        </p>
        <p className="text-xs mt-0.5 leading-snug" style={{ color: 'var(--text-secondary)' }}>
          {notif.message}
        </p>
        <p className="text-[10px] mt-1" style={{ color: 'var(--text-muted)' }}>
          {timeAgo}
        </p>
      </div>
    </div>
  )
}

function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60_000)
  if (mins < 1) return 'Baru saja'
  if (mins < 60) return `${mins} menit lalu`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} jam lalu`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days} hari lalu`
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}
