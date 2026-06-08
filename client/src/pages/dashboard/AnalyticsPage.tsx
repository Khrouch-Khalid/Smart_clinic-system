import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client'
import { useTranslation } from 'react-i18next'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { Users, Calendar, DollarSign, Loader2, UserRound } from 'lucide-react'

const RANGE_OPTIONS = [7, 14, 30, 90]

const STATUS_PALETTE: Record<string, string> = {
  PENDING:        '#f59e0b',
  CONFIRMED:      '#3b82f6',
  CHECKED_IN:     '#6366f1',
  IN_CONSULTATION:'#a855f7',
  COMPLETED:      '#10b981',
  CANCELLED:      '#ef4444',
  NO_SHOW:        '#94a3b8',
}

function shortDate(iso: string) {
  const d = new Date(iso + 'T12:00:00')
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

function shortName(name: string) {
  const parts = name.replace(/^د\.\s*/, '').replace(/^Dr\.\s*/i, '').trim().split(' ')
  return parts.length > 1 ? `${parts[0]} ${parts[1][0]}.` : parts[0]
}

export default function AnalyticsPage() {
  const { t } = useTranslation()
  const [range, setRange] = useState(30)

  const { data: overview, isLoading: loadingOverview } = useQuery({
    queryKey: ['analytics-overview'],
    queryFn: () => api.get('/analytics/overview').then(r => r.data),
  })

  const { data: dailyAppts = [], isLoading: loadingAppts } = useQuery({
    queryKey: ['analytics-daily-appts', range],
    queryFn: () => api.get(`/analytics/appointments-daily?days=${range}`).then(r => r.data),
  })

  const { data: dailyRevenue = [], isLoading: loadingRevenue } = useQuery({
    queryKey: ['analytics-daily-revenue', range],
    queryFn: () => api.get(`/analytics/revenue-daily?days=${range}`).then(r => r.data),
  })

  const { data: byStatus = [] } = useQuery({
    queryKey: ['analytics-by-status'],
    queryFn: () => api.get('/analytics/by-status').then(r => r.data),
  })

  const { data: doctorActivity = [] } = useQuery({
    queryKey: ['analytics-doctor-activity'],
    queryFn: () => api.get('/analytics/doctor-activity').then(r => r.data),
  })

  const apptChartData = dailyAppts.map((d: any) => ({ ...d, date: shortDate(d.date) }))
  const revenueChartData = dailyRevenue.map((d: any) => ({ ...d, date: shortDate(d.date) }))
  const doctorChartData = doctorActivity.map((d: any) => ({ ...d, name: shortName(d.name) }))

  const statsLoading = loadingOverview

  const stats = [
    {
      label: t('analytics.monthlyAppointments'),
      value: overview?.appointmentsThisMonth ?? 0,
      sub: t('analytics.todayCount', { count: overview?.appointmentsToday ?? 0 }),
      icon: Calendar,
      color: 'bg-blue-500',
      loading: statsLoading,
    },
    {
      label: t('analytics.monthRevenue'),
      value: `${(overview?.monthRevenue ?? 0).toLocaleString()} ${t('analytics.currency')}`,
      sub: t('analytics.totalRevenue', { amount: (overview?.totalRevenue ?? 0).toLocaleString() }),
      icon: DollarSign,
      color: 'bg-emerald-500',
      loading: statsLoading,
    },
    {
      label: t('analytics.totalPatients'),
      value: overview?.totalPatients ?? 0,
      sub: t('analytics.completedSessions', { count: overview?.completedTotal ?? 0 }),
      icon: Users,
      color: 'bg-violet-500',
      loading: statsLoading,
    },
    {
      label: t('analytics.activeDoctors'),
      value: overview?.totalDoctors ?? 0,
      sub: '',
      icon: UserRound,
      color: 'bg-amber-500',
      loading: statsLoading,
    },
  ]

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('analytics.title')}</h1>
          <p className="text-sm text-gray-500 mt-0.5">{t('analytics.subtitle')}</p>
        </div>
        {/* Range picker */}
        <div className="flex bg-white border border-gray-200 rounded-lg p-1 gap-1">
          {RANGE_OPTIONS.map(r => (
            <button key={r} onClick={() => setRange(r)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                range === r ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-100'
              }`}>
              {r}{t('analytics.days')}
            </button>
          ))}
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, sub, icon: Icon, color, loading }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-gray-500 leading-tight">{label}</p>
              <div className={`w-9 h-9 ${color} rounded-xl flex items-center justify-center shrink-0`}>
                <Icon className="w-4 h-4 text-white" />
              </div>
            </div>
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin text-gray-300" />
            ) : (
              <>
                <p className="text-2xl font-bold text-gray-900">{value}</p>
                {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
              </>
            )}
          </div>
        ))}
      </div>

      {/* Appointments chart */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-900 mb-5">{t('analytics.appointmentsChart')} — {t('analytics.last')} {range} {t('analytics.days')}</h2>
        {loadingAppts ? (
          <div className="flex items-center justify-center h-52"><Loader2 className="w-5 h-5 animate-spin text-gray-300" /></div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={apptChartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="apptGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false}
                interval={range <= 14 ? 0 : range <= 30 ? 3 : 6} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', fontSize: 12 }}
                labelStyle={{ fontWeight: 600 }}
              />
              <Area type="monotone" dataKey="count" name={t('analytics.appointments')}
                stroke="#3b82f6" strokeWidth={2} fill="url(#apptGrad)" dot={false} activeDot={{ r: 4 }} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Revenue chart */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-900 mb-5">{t('analytics.revenueChart')} — {t('analytics.last')} {range} {t('analytics.days')}</h2>
        {loadingRevenue ? (
          <div className="flex items-center justify-center h-52"><Loader2 className="w-5 h-5 animate-spin text-gray-300" /></div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={revenueChartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false}
                interval={range <= 14 ? 0 : range <= 30 ? 3 : 6} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', fontSize: 12 }}
                labelStyle={{ fontWeight: 600 }}
                formatter={(v: any) => [`${Number(v).toLocaleString()} ${t('analytics.currency')}`, t('analytics.revenue')]}
              />
              <Area type="monotone" dataKey="revenue" name={t('analytics.revenue')}
                stroke="#10b981" strokeWidth={2} fill="url(#revGrad)" dot={false} activeDot={{ r: 4 }} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Bottom row: doctor activity + status breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

        {/* Doctor activity bar chart */}
        <div className="lg:col-span-3 bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-900 mb-5">{t('analytics.doctorActivity')}</h2>
          {doctorChartData.length === 0 ? (
            <div className="flex items-center justify-center h-52 text-gray-400 text-sm">{t('analytics.noData')}</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={doctorChartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', fontSize: 12 }}
                />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="total"     name={t('analytics.total')}     fill="#3b82f6" radius={[4,4,0,0]} />
                <Bar dataKey="completed" name={t('analytics.completed')} fill="#10b981" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Status breakdown pie */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-900 mb-5">{t('analytics.statusBreakdown')}</h2>
          {byStatus.length === 0 ? (
            <div className="flex items-center justify-center h-52 text-gray-400 text-sm">{t('analytics.noData')}</div>
          ) : (
            <div className="flex flex-col gap-3">
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={byStatus} dataKey="count" nameKey="status"
                    cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={2}>
                    {byStatus.map((entry: any) => (
                      <Cell key={entry.status} fill={STATUS_PALETTE[entry.status] ?? '#cbd5e1'} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', fontSize: 12 }}
                    formatter={(v: any, _: any, props: any) => [v, t(`status.${props.payload.status}`)]}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5">
                {byStatus.map((s: any) => (
                  <div key={s.status} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: STATUS_PALETTE[s.status] ?? '#cbd5e1' }} />
                      <span className="text-gray-600">{t(`status.${s.status}`)}</span>
                    </div>
                    <span className="font-semibold text-gray-800">{s.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

      </div>

      {/* Doctor revenue table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">{t('analytics.revenueByDoctor')}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="text-start px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">{t('analytics.doctor')}</th>
                <th className="text-center px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">{t('analytics.total')}</th>
                <th className="text-center px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">{t('analytics.completed')}</th>
                <th className="text-end px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">{t('analytics.revenue')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {doctorActivity.map((d: any, i: number) => (
                <tr key={i} className="hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-3.5 font-medium text-gray-900">{d.name}</td>
                  <td className="px-5 py-3.5 text-center text-gray-600">{d.total}</td>
                  <td className="px-5 py-3.5 text-center">
                    <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-full">{d.completed}</span>
                  </td>
                  <td className="px-5 py-3.5 text-end font-semibold text-gray-900">
                    {Number(d.revenue).toLocaleString()} <span className="text-xs font-normal text-gray-400">{t('analytics.currency')}</span>
                  </td>
                </tr>
              ))}
              {doctorActivity.length === 0 && (
                <tr><td colSpan={4} className="px-5 py-10 text-center text-gray-400 text-sm">{t('analytics.noData')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  )
}
