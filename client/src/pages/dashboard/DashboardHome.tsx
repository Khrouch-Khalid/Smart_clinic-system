import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client'
import { Calendar, Users, CheckCircle, Loader2, Clock } from 'lucide-react'
import { useAuthStore } from '../../store/auth.store'
import { useTranslation } from 'react-i18next'

const statusColors: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-700',
  CONFIRMED: 'bg-blue-100 text-blue-700',
  CHECKED_IN: 'bg-indigo-100 text-indigo-700',
  IN_CONSULTATION: 'bg-purple-100 text-purple-700',
  COMPLETED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-red-100 text-red-700',
  NO_SHOW: 'bg-gray-100 text-gray-600',
}

export default function DashboardHome() {
  const { user } = useAuthStore()
  const { t } = useTranslation()
  const today = new Date().toISOString().split('T')[0]

  const { data: appointments = [], isLoading: loadingAppts } = useQuery({
    queryKey: ['appointments-today', user?.id],
    queryFn: async () => {
      const params = new URLSearchParams({ date: today })
      if (user?.role === 'DOCTOR') {
        const me = await api.get('/auth/me').then(r => r.data)
        if (me.doctorProfile?.id) params.set('doctorId', me.doctorProfile.id)
      }
      return api.get(`/appointments?${params}`).then(r => r.data)
    },
  })

  const { data: patients = [], isLoading: loadingPatients } = useQuery({
    queryKey: ['patients-count'],
    queryFn: () => api.get('/patients').then(r => r.data),
    enabled: user?.role !== 'DOCTOR',
  })

  const greeting = () => {
    const h = new Date().getHours()
    if (h < 12) return t('dashboard.morning')
    if (h < 18) return t('dashboard.afternoon')
    return t('dashboard.evening')
  }

  const stats = user?.role === 'DOCTOR'
    ? [
        { label: t('dashboard.todayAppointments'), value: appointments.length, icon: Calendar, color: 'bg-blue-500', loading: loadingAppts },
        { label: t('dashboard.inProgress'), value: appointments.filter((a: any) => a.status === 'IN_CONSULTATION').length, icon: Clock, color: 'bg-purple-500', loading: loadingAppts },
        { label: t('dashboard.completedToday'), value: appointments.filter((a: any) => a.status === 'COMPLETED').length, icon: CheckCircle, color: 'bg-green-500', loading: loadingAppts },
      ]
    : [
        { label: t('dashboard.todayAppointments'), value: appointments.length, icon: Calendar, color: 'bg-blue-500', loading: loadingAppts },
        { label: t('dashboard.totalPatients'), value: patients.length, icon: Users, color: 'bg-emerald-500', loading: loadingPatients },
        { label: t('dashboard.completedToday'), value: appointments.filter((a: any) => a.status === 'COMPLETED').length, icon: CheckCircle, color: 'bg-violet-500', loading: loadingAppts },
      ]

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          {greeting()}, {user?.fullName?.split(' ')[0]} 👋
        </h1>
        <p className="text-gray-500 mt-1">
          {user?.role === 'DOCTOR' ? t('dashboard.doctorSubtitle') : t('dashboard.subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {stats.map(({ label, value, icon: Icon, color, loading }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4">
            <div className={`w-12 h-12 ${color} rounded-xl flex items-center justify-center shrink-0`}>
              <Icon className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500">{label}</p>
              {loading ? <Loader2 className="w-5 h-5 animate-spin text-gray-400 mt-1" /> : (
                <p className="text-2xl font-bold text-gray-900">{value}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="font-semibold text-gray-900">
            {user?.role === 'DOCTOR' ? t('dashboard.myAppointmentsToday') : t('dashboard.todayAppointmentsSection')}
          </h2>
        </div>
        {loadingAppts ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
          </div>
        ) : appointments.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <Calendar className="w-10 h-10 mx-auto mb-3 opacity-50" />
            <p>{t('dashboard.noAppointments')}</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {appointments.map((appt: any) => (
              <div key={appt.id} className="px-6 py-4 flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">{appt.patient.fullName}</p>
                  <p className="text-sm text-gray-500">
                    {user?.role === 'DOCTOR'
                      ? appt.reason ?? t('dashboard.noReason')
                      : `${t('common.dr')} ${appt.doctor.user.fullName} · ${appt.reason ?? t('dashboard.noReason')}`}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-gray-500">
                    {new Date(appt.startsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusColors[appt.status]}`}>
                    {t(`status.${appt.status}`)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
