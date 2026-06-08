import { useState, useMemo } from 'react'
import { useQuery, useQueries, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import { useAuthStore } from '../../store/auth.store'
import toast from 'react-hot-toast'
import { Plus, X, Loader2, ChevronLeft, ChevronRight, RefreshCw, MessageCircle, SlidersHorizontal, Send, CheckCircle2, XCircle, Receipt, Download } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import InvoiceModal from '../../components/InvoiceModal'
import RescheduleModal from '../../components/RescheduleModal'
import { exportToCSV } from '../../utils/exportCSV'

/* ─── constants ──────────────────────────────────────────── */
const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17]

const ALLOWED: Record<string, string[]> = {
  ADMIN: ['PENDING','CONFIRMED','CHECKED_IN','IN_CONSULTATION','COMPLETED','CANCELLED','NO_SHOW'],
  RECEPTIONIST: ['PENDING','CONFIRMED','CHECKED_IN','CANCELLED','NO_SHOW'],
  DOCTOR: ['IN_CONSULTATION','COMPLETED'],
}

const CAL_COLOR: Record<string, { wrap: string; title: string; sub: string }> = {
  PENDING:        { wrap: 'bg-amber-50 border-l-4 border-amber-500',    title: 'text-amber-900',   sub: 'text-amber-600' },
  CONFIRMED:      { wrap: 'bg-blue-50 border-l-4 border-blue-600',      title: 'text-blue-900',    sub: 'text-blue-600' },
  CHECKED_IN:     { wrap: 'bg-indigo-50 border-l-4 border-indigo-600',  title: 'text-indigo-900',  sub: 'text-indigo-600' },
  IN_CONSULTATION:{ wrap: 'bg-purple-50 border-l-4 border-purple-600',  title: 'text-purple-900',  sub: 'text-purple-600' },
  COMPLETED:      { wrap: 'bg-emerald-50 border-l-4 border-emerald-600',title: 'text-emerald-900', sub: 'text-emerald-600' },
  CANCELLED:      { wrap: 'bg-red-50 border-l-4 border-red-400',        title: 'text-red-700',     sub: 'text-red-400' },
  NO_SHOW:        { wrap: 'bg-slate-100 border-l-4 border-slate-400',   title: 'text-slate-600',   sub: 'text-slate-400' },
}

const BADGE: Record<string, string> = {
  PENDING:        'bg-amber-50 text-amber-700',
  CONFIRMED:      'bg-blue-50 text-blue-700',
  CHECKED_IN:     'bg-indigo-50 text-indigo-700',
  IN_CONSULTATION:'bg-purple-50 text-purple-700',
  COMPLETED:      'bg-emerald-50 text-emerald-700',
  CANCELLED:      'bg-red-50 text-red-600',
  NO_SHOW:        'bg-slate-100 text-slate-500',
}

/* ─── helpers ────────────────────────────────────────────── */

// Always use local calendar date — never toISOString() which converts to UTC
function localDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function getWeekDates(dateStr: string): string[] {
  const date = new Date(dateStr + 'T12:00:00') // noon avoids any DST edge-case
  const day = date.getDay()
  const diff = day === 0 ? -6 : 1 - day
  const mon = new Date(date)
  mon.setDate(date.getDate() + diff)
  return Array.from({ length: 5 }, (_, i) => {
    const d = new Date(mon)
    d.setDate(mon.getDate() + i)
    return localDateStr(d)
  })
}

function fmtHour(h: number) {
  if (h === 12) return '12:00 PM'
  return h > 12 ? `${h - 12}:00 PM` : `${h}:00 AM`
}

/* ─── page ───────────────────────────────────────────────── */
export default function AppointmentsPage() {
  const { user } = useAuthStore()
  const qc = useQueryClient()
  const { t } = useTranslation()
  const today = localDateStr(new Date())
  const [selectedDate, setSelectedDate] = useState(today)
  const [view, setView] = useState<'day' | 'week'>('week')
  const [showModal, setShowModal] = useState(false)
  const [invoiceApptId, setInvoiceApptId] = useState<string | null>(null)
  const [rescheduleAppt, setRescheduleAppt] = useState<{ id: string; patientName: string; doctorId: string; currentStartsAt: string } | null>(null)
  const canCreate = user?.role === 'ADMIN' || user?.role === 'RECEPTIONIST'
  const allowed = ALLOWED[user?.role ?? 'RECEPTIONIST']

  // ── filters (table only) ──────────────────────────────────
  const in7days = localDateStr(new Date(new Date().setDate(new Date().getDate() + 7)))

  const [filterDoctor, setFilterDoctor] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterFrom,   setFilterFrom]   = useState(today)
  const [filterTo,     setFilterTo]     = useState(in7days)

  const hasActiveFilter = filterDoctor !== '' || filterStatus !== '' || filterFrom !== today || filterTo !== in7days

  function clearFilters() {
    setFilterDoctor(''); setFilterStatus(''); setFilterFrom(today); setFilterTo(in7days)
  }

  function setThisWeek() {
    setFilterFrom(today); setFilterTo(in7days)
  }

  const weekDates = useMemo(() => getWeekDates(selectedDate), [selectedDate])
  const calDates = view === 'day' ? [selectedDate] : weekDates

  const { data: dayAppts = [] } = useQuery({
    queryKey: ['appt-day', selectedDate],
    queryFn: () => api.get(`/appointments?date=${selectedDate}`).then(r => r.data),
    enabled: view === 'day',
  })

  const weekQueries = useQueries({
    queries: weekDates.map(d => ({
      queryKey: ['appt-day', d],
      queryFn: () => api.get(`/appointments?date=${d}`).then((r: any) => r.data as any[]),
      enabled: view === 'week',
    })),
  })

  const { data: todayAppts = [] } = useQuery({
    queryKey: ['appt-day', today],
    queryFn: () => api.get(`/appointments?date=${today}`).then(r => r.data),
  })

  const { data: allDoctors = [] } = useQuery({
    queryKey: ['doctors'],
    queryFn: () => api.get('/doctors').then(r => r.data),
    enabled: user?.role === 'ADMIN' || user?.role === 'RECEPTIONIST',
  })

  const { data: tableAppts = [], isLoading: tableLoading } = useQuery({
    queryKey: ['appt-table', filterDoctor, filterStatus, filterFrom, filterTo],
    queryFn: () => {
      const p = new URLSearchParams({ dateFrom: filterFrom, dateTo: filterTo })
      if (filterDoctor) p.set('doctorId', filterDoctor)
      if (filterStatus) p.set('status', filterStatus)
      return api.get(`/appointments?${p}`).then(r => r.data)
    },
  })

  const calData: any[][] = view === 'day' ? [dayAppts] : weekQueries.map(q => q.data ?? [])

  const confirmed = todayAppts.filter((a: any) => a.status === 'CONFIRMED').length
  const pending   = todayAppts.filter((a: any) => a.status === 'PENDING').length
  const checkedIn = todayAppts.filter((a: any) => a.status === 'CHECKED_IN').length
  const inConsult = todayAppts.filter((a: any) => a.status === 'IN_CONSULTATION').length

  const queue = todayAppts
    .filter((a: any) => ['CONFIRMED','CHECKED_IN','IN_CONSULTATION'].includes(a.status))
    .sort((a: any, b: any) => +new Date(a.startsAt) - +new Date(b.startsAt))
    .slice(0, 4)

  const [whatsappEnabled, setWhatsappEnabled] = useState(() =>
    localStorage.getItem('whatsappReminders') !== 'false'
  )
  const [sendingId, setSendingId] = useState<string | null>(null)

  function toggleWhatsapp() {
    const next = !whatsappEnabled
    setWhatsappEnabled(next)
    localStorage.setItem('whatsappReminders', String(next))
  }

  const sendReminder = useMutation({
    mutationFn: (appointmentId: string) =>
      api.post(`/reminders/send/${appointmentId}`),
    onMutate: (id) => setSendingId(id),
    onSuccess: () => {
      setSendingId(null)
      toast.success(t('appointments.reminderSent'))
      qc.invalidateQueries({ queryKey: ['appt-day', today] })
    },
    onError: () => {
      setSendingId(null)
      toast.error(t('appointments.reminderFailed'))
    },
  })

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/appointments/${id}/status`, { status }),
    onSuccess: () => { toast.success('Status updated'); qc.invalidateQueries({ queryKey: ['appt-day'] }) },
    onError: () => toast.error('Failed to update status'),
  })

  function shift(dir: 1 | -1) {
    const d = new Date(selectedDate + 'T12:00:00')
    d.setDate(d.getDate() + dir * (view === 'week' ? 7 : 1))
    setSelectedDate(localDateStr(d))
  }

  const displayLabel = view === 'week'
    ? `${new Date(weekDates[0]+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})} – ${new Date(weekDates[4]+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}`
    : new Date(selectedDate+'T00:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})

  return (
    <div className="space-y-6">

      {/* header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{t('appointments.title')}</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {new Date(selectedDate+'T00:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex bg-white border border-slate-200 rounded-lg p-1">
            {(['day','week'] as const).map(v => (
              <button key={v} onClick={() => setView(v)}
                className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all capitalize ${
                  view === v ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:bg-slate-50'
                }`}>{t(`appointments.${v}`)}</button>
            ))}
          </div>
          {canCreate && (
            <button onClick={() => setShowModal(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-blue-700 transition-all shadow-sm shadow-blue-100">
              <Plus className="w-4 h-4" /> {t('appointments.new')}
            </button>
          )}
        </div>
      </div>

      {/* bento grid */}
      <div className="grid grid-cols-12 gap-6">

        {/* ── calendar ── */}
        <div className="col-span-12 lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col shadow-sm">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => shift(-1)} className="p-1.5 hover:bg-slate-50 rounded-full transition-all">
                <ChevronLeft className="w-4 h-4 text-slate-400" />
              </button>
              <span className="font-semibold text-slate-800 text-sm">{displayLabel}</span>
              <button onClick={() => shift(1)} className="p-1.5 hover:bg-slate-50 rounded-full transition-all">
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <button onClick={() => setSelectedDate(today)}
              className="text-blue-600 font-semibold text-xs hover:text-blue-700">
              {t('appointments.today')}
            </button>
          </div>

          <div className="flex-1 overflow-x-auto">
            <div className="min-w-[520px]">
              {/* day headers */}
              <div className="border-b border-slate-100 bg-slate-50/50"
                style={{ display: 'grid', gridTemplateColumns: `80px repeat(${calDates.length}, 1fr)` }}>
                <div className="p-3" />
                {calDates.map(d => {
                  const dt = new Date(d + 'T00:00:00')
                  const isToday = d === today
                  return (
                    <div key={d} className="p-3 text-center border-l border-slate-100 cursor-pointer hover:bg-white/60 transition-colors"
                      onClick={() => setSelectedDate(d)}>
                      <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">
                        {dt.toLocaleDateString('en-US', { weekday: 'short' })}
                      </p>
                      <p className={`text-sm font-bold mt-0.5 w-7 h-7 rounded-full flex items-center justify-center mx-auto ${
                        isToday ? 'bg-blue-600 text-white' : 'text-slate-600'
                      }`}>{dt.getDate()}</p>
                    </div>
                  )
                })}
              </div>

              {/* time rows */}
              {HOURS.map(hour => (
                <div key={hour}
                  className={`border-b border-slate-50 ${hour === 12 ? 'bg-slate-50/40' : ''}`}
                  style={{ display: 'grid', gridTemplateColumns: `80px repeat(${calDates.length}, 1fr)`, minHeight: '76px' }}>
                  <div className="p-2 text-[11px] font-medium text-slate-400 text-right pr-4 pt-4 select-none">
                    {fmtHour(hour)}
                  </div>
                  {calDates.map((d, di) => {
                    const appts = (calData[di] ?? []).filter((a: any) => new Date(a.startsAt).getHours() === hour)
                    return (
                      <div key={d} className="border-l border-slate-100 p-1">
                        {hour === 12 && appts.length === 0 ? (
                          <div className="h-full flex items-center justify-center">
                            <span className="text-[9px] font-semibold text-slate-300 uppercase tracking-widest">{t('appointments.lunch')}</span>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            {appts.map((a: any) => {
                              const c = CAL_COLOR[a.status] ?? CAL_COLOR.PENDING
                              return (
                                <div key={a.id} className={`${c.wrap} rounded p-1.5 hover:shadow-md transition-all cursor-pointer`}>
                                  <p className={`text-[10px] font-bold ${c.title} leading-tight truncate`}>{a.patient.fullName}</p>
                                  <p className={`text-[9px] ${c.sub} truncate`}>Dr. {a.doctor.user.fullName}</p>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── side panel ── */}
        <div className="col-span-12 lg:col-span-4 space-y-4">

          {/* today summary */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">{t('appointments.todaySummary')}</h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: t('appointments.confirmed'),  value: confirmed, cls: 'text-blue-600' },
                { label: t('appointments.pending'),    value: pending,   cls: 'text-amber-600' },
                { label: t('appointments.checkedIn'),  value: checkedIn, cls: 'text-indigo-600' },
                { label: t('appointments.inProgress'), value: inConsult, cls: 'text-purple-600' },
              ].map(({ label, value, cls }) => (
                <div key={label} className="bg-slate-50 p-3 rounded-lg">
                  <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">{label}</p>
                  <p className={`text-2xl font-bold ${cls}`}>{value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* whatsapp reminders */}
          <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-5 shadow-sm">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="text-sm font-semibold text-emerald-900 flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-emerald-600" />
                  {t('appointments.whatsapp')}
                </h3>
                <p className="text-xs text-emerald-700 mt-0.5">
                  {whatsappEnabled ? t('appointments.whatsappEnabled') : t('appointments.whatsappDisabled')}
                </p>
              </div>
              <button
                onClick={toggleWhatsapp}
                className={`w-10 h-5 rounded-full flex items-center px-0.5 transition-colors duration-200 ${whatsappEnabled ? 'bg-emerald-500 justify-end' : 'bg-slate-300 justify-start'}`}
              >
                <div className="w-4 h-4 bg-white rounded-full shadow-sm" />
              </button>
            </div>
            <div className="space-y-2">
              {todayAppts.filter((a: any) => a.status === 'CONFIRMED').slice(0, 4).map((a: any) => {
                const lastReminder = a.reminders?.[0]
                const isSending = sendingId === a.id
                const alreadySent = lastReminder?.status === 'SENT'
                const hasFailed   = lastReminder?.status === 'FAILED'
                return (
                  <div key={a.id} className="flex items-center justify-between p-2 bg-white/70 rounded-lg border border-emerald-200/50 gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-emerald-900 truncate">{a.patient.fullName}</p>
                      <p className="text-[10px] text-emerald-600">
                        {new Date(a.startsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {alreadySent && (
                        <span className="flex items-center gap-1 text-[10px] text-emerald-700 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {t('appointments.reminderSent')}
                        </span>
                      )}
                      {hasFailed && !alreadySent && (
                        <span className="flex items-center gap-1 text-[10px] text-red-600 font-semibold">
                          <XCircle className="w-3.5 h-3.5" /> {t('appointments.reminderFailed')}
                        </span>
                      )}
                      {!alreadySent && (
                        <button
                          onClick={() => sendReminder.mutate(a.id)}
                          disabled={isSending || !a.patient.phone}
                          title={!a.patient.phone ? 'No phone number' : undefined}
                          className="flex items-center gap-1 px-2 py-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[10px] font-bold rounded-md transition-colors"
                        >
                          {isSending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                          {isSending ? t('appointments.reminderSending') : t('appointments.sendReminder')}
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
              {todayAppts.filter((a: any) => a.status === 'CONFIRMED').length === 0 && (
                <p className="text-xs text-emerald-600 text-center py-3 opacity-70">{t('appointments.noConfirmed')}</p>
              )}
            </div>
          </div>

          {/* queue view */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-slate-900">{t('appointments.queueView')}</h3>
              <span className="text-xs text-slate-400 bg-slate-50 px-2 py-0.5 rounded-full">{queue.length} {t('appointments.active')}</span>
            </div>
            <div className="space-y-3">
              {queue.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">{t('appointments.noActive')}</p>
              ) : queue.map((a: any) => {
                const initials = a.patient.fullName.split(' ').map((n: string) => n[0]).join('').slice(0, 2)
                return (
                  <div key={a.id} className="flex gap-3 pb-3 border-b border-slate-50 last:border-0 last:pb-0">
                    <div className="h-9 w-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-xs font-bold shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between items-start gap-1">
                        <p className="text-sm font-bold text-slate-900 truncate">{a.patient.fullName}</p>
                        <span className="text-[10px] font-bold text-slate-400 shrink-0">
                          {new Date(a.startsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 truncate">{t('common.dr')} {a.doctor.user.fullName}</p>
                      <div className="mt-1.5">
                        {allowed.length > 1 ? (
                          <select value={a.status}
                            onChange={e => updateStatus.mutate({ id: a.id, status: e.target.value })}
                            className={`text-[9px] font-bold px-2 py-0.5 rounded outline-none border-0 cursor-pointer ${BADGE[a.status]}`}>
                            {allowed.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                          </select>
                        ) : (
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded ${BADGE[a.status]}`}>
                            {a.status.replace(/_/g, ' ')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* waitlist table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        {/* header + filter bar */}
        <div className="px-6 py-4 border-b border-slate-100 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-slate-900">{t('appointments.waitlist')}</h3>
              {hasActiveFilter && (
                <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-bold rounded-full">
                  {tableAppts.length}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {hasActiveFilter && (
                <button onClick={clearFilters}
                  className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700 border border-slate-200 rounded-lg px-2.5 py-1.5 hover:bg-slate-50 transition-colors">
                  <X className="w-3 h-3" /> {t('appointments.clearFilters')}
                </button>
              )}
              <button
                onClick={() => exportToCSV(
                  `appointments-${filterFrom}-${filterTo}`,
                  ['Date', 'Time', 'Patient', 'Phone', 'Doctor', 'Status', 'Reason'],
                  tableAppts.map((a: any) => [
                    new Date(a.startsAt).toLocaleDateString(),
                    new Date(a.startsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    a.patient.fullName,
                    a.patient.phone ?? '',
                    `Dr. ${a.doctor.user.fullName}`,
                    a.status,
                    a.reason ?? '',
                  ])
                )}
                disabled={tableAppts.length === 0}
                className="flex items-center gap-1.5 text-xs text-slate-600 hover:text-slate-800 border border-slate-200 rounded-lg px-2.5 py-1.5 hover:bg-slate-50 disabled:opacity-40 transition-colors">
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
              <button onClick={() => qc.invalidateQueries({ queryKey: ['appt-table'] })}
                className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
                <RefreshCw className="w-4 h-4 text-slate-400" />
              </button>
            </div>
          </div>

          {/* filter controls */}
          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-slate-400 shrink-0" />
            <button
              onClick={setThisWeek}
              className={`text-xs px-2.5 py-1.5 rounded-lg border transition-colors font-medium ${
                filterFrom === today && filterTo === in7days
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              Next 7 days
            </button>

            {(user?.role === 'ADMIN' || user?.role === 'RECEPTIONIST') && (
              <select value={filterDoctor} onChange={e => setFilterDoctor(e.target.value)}
                className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-600 bg-white">
                <option value="">{t('appointments.allDoctors')}</option>
                {allDoctors.map((d: any) => (
                  <option key={d.id} value={d.id}>{d.user.fullName}</option>
                ))}
              </select>
            )}

            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-600 bg-white">
              <option value="">{t('appointments.allStatuses')}</option>
              {['PENDING','CONFIRMED','CHECKED_IN','IN_CONSULTATION','COMPLETED','CANCELLED','NO_SHOW'].map(s => (
                <option key={s} value={s}>{t(`status.${s}`)}</option>
              ))}
            </select>

            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-400">{t('appointments.filterFrom')}</span>
              <input type="date" value={filterFrom} onChange={e => setFilterFrom(e.target.value)}
                className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-600 bg-white" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-400">{t('appointments.filterTo')}</span>
              <input type="date" value={filterTo} min={filterFrom} onChange={e => setFilterTo(e.target.value)}
                className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-600 bg-white" />
            </div>
          </div>
        </div>

        {tableLoading ? (
          <div className="flex items-center justify-center py-14">
            <Loader2 className="w-5 h-5 animate-spin text-slate-300" />
          </div>
        ) : tableAppts.length === 0 ? (
          <div className="text-center py-14 text-slate-400 text-sm">
            {hasActiveFilter ? t('appointments.noResults') : t('appointments.noAppointments')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100">
                  <th className="px-6 py-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{t('appointments.table.patient')}</th>
                  <th className="px-6 py-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{t('appointments.table.doctor')}</th>
                  <th className="px-6 py-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{t('appointments.table.time')}</th>
                  <th className="px-6 py-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{t('appointments.table.reason')}</th>
                  <th className="px-6 py-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{t('appointments.table.status')}</th>
                  <th className="px-6 py-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{t('invoice.receipt')}</th>
                  {canCreate && <th className="px-6 py-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Reschedule</th>}
                  {allowed.length > 1 && (
                    <th className="px-6 py-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider text-right">{t('appointments.table.update')}</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tableAppts.map((a: any) => (
                  <tr key={a.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 text-xs font-bold shrink-0">
                          {a.patient.fullName.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{a.patient.fullName}</p>
                          <p className="text-[10px] text-slate-400">{a.patient.phone}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">{t('common.dr')} {a.doctor.user.fullName}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {new Date(a.startsAt).toLocaleDateString([], { day: 'numeric', month: 'short' })}
                      {' '}
                      {new Date(a.startsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-blue-50 text-blue-700 text-[10px] font-bold rounded">
                        {a.reason ?? t('dashboard.noReason')}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 text-[10px] font-bold rounded-full ${BADGE[a.status]}`}>
                        {t(`status.${a.status}`)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {a.status === 'COMPLETED' && (
                        <button
                          onClick={() => setInvoiceApptId(a.id)}
                          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors bg-indigo-50 hover:bg-indigo-100 text-indigo-700"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          {a.invoice
                            ? <span className={a.invoice.status === 'PAID' ? 'text-emerald-700' : 'text-amber-700'}>
                                {t(`invoice.${a.invoice.status}`)}
                              </span>
                            : t('invoice.button')
                          }
                        </button>
                      )}
                    </td>
                    {canCreate && (
                      <td className="px-6 py-4">
                        {!['COMPLETED','CANCELLED','NO_SHOW'].includes(a.status) && (
                          <button
                            onClick={() => setRescheduleAppt({
                              id: a.id,
                              patientName: a.patient.fullName,
                              doctorId: a.doctor.id,
                              currentStartsAt: a.startsAt,
                            })}
                            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-violet-50 hover:bg-violet-100 text-violet-700 transition-colors"
                          >
                            Reschedule
                          </button>
                        )}
                      </td>
                    )}
                    {allowed.length > 1 && (
                      <td className="px-6 py-4 text-right">
                        <select defaultValue={a.status}
                          onChange={e => updateStatus.mutate({ id: a.id, status: e.target.value })}
                          className="text-xs border border-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-600">
                          {allowed.map(s => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
                        </select>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <AppointmentModal
          onClose={() => setShowModal(false)}
          onSuccess={() => { setShowModal(false); qc.invalidateQueries({ queryKey: ['appt-day'] }) }}
        />
      )}

      {invoiceApptId && (
        <InvoiceModal
          appointmentId={invoiceApptId}
          onClose={() => setInvoiceApptId(null)}
        />
      )}

      {rescheduleAppt && (
        <RescheduleModal
          appointment={rescheduleAppt}
          onClose={() => setRescheduleAppt(null)}
        />
      )}
    </div>
  )
}

/* ─── new appointment modal ──────────────────────────────── */
function AppointmentModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState({ patientId: '', doctorId: '', date: '', startsAt: '', reason: '' })
  const [loading, setLoading] = useState(false)
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))
  const { t } = useTranslation()

  const { data: patients = [] } = useQuery({ queryKey: ['patients'], queryFn: () => api.get('/patients').then(r => r.data) })
  const { data: doctors = [] }  = useQuery({ queryKey: ['doctors'],  queryFn: () => api.get('/doctors').then(r => r.data) })
  const { data: slots = [], isLoading: loadingSlots } = useQuery({
    queryKey: ['slots', form.doctorId, form.date],
    queryFn: () => api.get(`/doctors/${form.doctorId}/slots?date=${form.date}`).then(r => r.data),
    enabled: !!form.doctorId && !!form.date,
  })

  const handleSubmit = async (e: { preventDefault(): void }) => {
    e.preventDefault()
    if (!form.startsAt) { toast.error(t('appointments.modal.selectSlot')); return }
    setLoading(true)
    try {
      await api.post('/appointments', { patientId: form.patientId, doctorId: form.doctorId, startsAt: form.startsAt, reason: form.reason || undefined })
      toast.success('Appointment created')
      onSuccess()
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? 'Failed to create appointment')
    } finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 bg-white">
          <h2 className="font-semibold text-gray-900">{t('appointments.modal.title')}</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('appointments.modal.patient')} *</label>
            <select required value={form.patientId} onChange={e => set('patientId', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">{t('appointments.modal.selectPatient')}</option>
              {patients.map((p: any) => <option key={p.id} value={p.id}>{p.fullName} — {p.phone}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('appointments.modal.doctor')} *</label>
            <select required value={form.doctorId} onChange={e => { set('doctorId', e.target.value); set('startsAt', '') }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">{t('appointments.modal.selectDoctor')}</option>
              {doctors.map((d: any) => <option key={d.id} value={d.id}>{d.user.fullName} — {d.specialization}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('appointments.modal.date')} *</label>
            <input required type="date" value={form.date} min={new Date().toISOString().split('T')[0]}
              onChange={e => { set('date', e.target.value); set('startsAt', '') }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          {form.doctorId && form.date && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('appointments.modal.timeSlot')} *</label>
              {loadingSlots ? (
                <div className="flex items-center gap-2 text-sm text-gray-400"><Loader2 className="w-4 h-4 animate-spin" /></div>
              ) : slots.length === 0 ? (
                <p className="text-sm text-gray-400">{t('appointments.modal.noSlots')}</p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {slots.map((slot: any) => (
                    <button key={slot.start} type="button" disabled={!slot.available}
                      onClick={() => set('startsAt', slot.start)}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-all ${
                        form.startsAt === slot.start ? 'bg-blue-600 text-white border-blue-600'
                          : slot.available ? 'border-gray-200 hover:border-blue-300 hover:bg-blue-50'
                          : 'border-gray-100 text-gray-300 cursor-not-allowed bg-gray-50'
                      }`}>
                      {new Date(slot.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('appointments.modal.reason')}</label>
            <textarea value={form.reason} onChange={e => set('reason', e.target.value)} rows={2}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50">{t('common.cancel')}</button>
            <button type="submit" disabled={loading}
              className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium px-4 py-2 rounded-lg flex items-center justify-center gap-2">
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? t('appointments.modal.submitting') : t('appointments.modal.submit')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
