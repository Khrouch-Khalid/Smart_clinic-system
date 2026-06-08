import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, Clock, UserCheck, CheckCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { api } from '../api/client'
import { useAuthStore } from '../store/auth.store'

const LAST_READ_KEY = 'notif_last_read'

const EVENT_META: Record<string, { icon: any; iconBg: string; iconColor: string; label: string }> = {
  PENDING:    { icon: Clock,        iconBg: 'bg-amber-100',  iconColor: 'text-amber-600',  label: 'Pending confirmation' },
  CHECKED_IN: { icon: UserCheck,    iconBg: 'bg-indigo-100', iconColor: 'text-indigo-600', label: 'Patient checked in' },
}

export default function NotificationBell() {
  const [open, setOpen]         = useState(false)
  const [lastRead, setLastRead] = useState<number>(() => Number(localStorage.getItem(LAST_READ_KEY) ?? 0))
  const { t, i18n }             = useTranslation()
  const navigate                = useNavigate()
  const { token }               = useAuthStore()
  const qc                      = useQueryClient()
  const esRef                   = useRef<EventSource | null>(null)

  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get('/notifications').then(r => r.data),
    refetchInterval: 60_000,
  })

  const items: any[] = data?.items ?? []

  // Unread = items updated after lastRead
  const unreadCount = items.filter(i => +new Date(i.updatedAt) > lastRead).length

  // SSE connection
  useEffect(() => {
    if (!token) return
    const url = `/api/notifications/stream?token=${encodeURIComponent(token)}`
    const es = new EventSource(url)
    esRef.current = es

    function refresh() {
      qc.invalidateQueries({ queryKey: ['notifications'] })
      qc.invalidateQueries({ queryKey: ['appt-day'] })
    }

    es.addEventListener('new_appointment',     refresh)
    es.addEventListener('status_changed',      refresh)
    es.addEventListener('appointment_cancelled', refresh)

    // Reconnect on error after 3 s
    es.onerror = () => { es.close(); setTimeout(() => esRef.current?.close(), 3000) }

    return () => { es.close(); esRef.current = null }
  }, [token, qc])

  function markRead() {
    const now = Date.now()
    setLastRead(now)
    localStorage.setItem(LAST_READ_KEY, String(now))
  }

  function handleOpen() {
    setOpen(o => !o)
    if (!open) markRead()
  }

  function handleItemClick() {
    setOpen(false)
    navigate('/dashboard/appointments')
  }

  return (
    <div className="relative">
      <button
        onClick={handleOpen}
        className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-600"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -inset-e-0.5 min-w-4.5 h-4.5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className={`absolute top-full mt-2 w-80 bg-white rounded-xl border border-gray-200 shadow-xl z-50 overflow-hidden ${
            i18n.language === 'ar' ? 'left-0' : 'right-0'
          }`}>
            {/* Header */}
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-semibold text-gray-900 text-sm">{t('notifications.title')}</h3>
              <div className="flex items-center gap-2">
                {items.length > 0 && (
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-xs font-semibold rounded-full">
                    {items.length}
                  </span>
                )}
                {items.length > 0 && (
                  <button
                    onClick={markRead}
                    className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium"
                    title="Mark all as read"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Body */}
            {items.length === 0 ? (
              <div className="py-10 text-center text-gray-400">
                <Bell className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm font-medium">{t('notifications.allClear')}</p>
                <p className="text-xs mt-0.5">{t('notifications.empty')}</p>
              </div>
            ) : (
              <div className="max-h-96 overflow-y-auto divide-y divide-gray-50">
                {items.map((item: any) => {
                  const isUnread = +new Date(item.updatedAt) > lastRead
                  const meta = EVENT_META[item.type] ?? EVENT_META['PENDING']
                  const Icon = meta.icon
                  return (
                    <button
                      key={item.id}
                      onClick={handleItemClick}
                      className={`w-full px-4 py-3 flex items-start gap-3 hover:bg-gray-50 text-start transition-colors ${
                        isUnread ? 'bg-blue-50/40' : ''
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${meta.iconBg}`}>
                        <Icon className={`w-4 h-4 ${meta.iconColor}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{item.patientName}</p>
                        <p className="text-xs text-gray-500 truncate">
                          {meta.label} · {t('common.dr')} {item.doctorName}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {new Date(item.startsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          {' · '}
                          {new Date(item.startsAt).toLocaleDateString([], { day: 'numeric', month: 'short' })}
                        </p>
                      </div>
                      {isUnread && <span className="mt-2 shrink-0 w-2 h-2 rounded-full bg-blue-500" />}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
