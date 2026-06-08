import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import toast from 'react-hot-toast'
import {
  ArrowLeft, Phone, Mail, Stethoscope, Calendar,
  DollarSign, ClipboardList, Pencil, Trash2, X, Loader2,
  CheckCircle, Clock, ToggleLeft, ToggleRight, CalendarDays
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

const STATUS_COLORS: Record<string, string> = {
  PENDING:        'bg-amber-50 text-amber-700',
  CONFIRMED:      'bg-blue-50 text-blue-700',
  CHECKED_IN:     'bg-indigo-50 text-indigo-700',
  IN_CONSULTATION:'bg-purple-50 text-purple-700',
  COMPLETED:      'bg-emerald-50 text-emerald-700',
  CANCELLED:      'bg-red-50 text-red-600',
  NO_SHOW:        'bg-slate-100 text-slate-500',
}

const DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function DoctorProfilePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { t } = useTranslation()
  const [showEdit, setShowEdit] = useState(false)
  const [showSchedule, setShowSchedule] = useState(false)
  const [showConfirmDelete, setShowConfirmDelete] = useState(false)

  const { data: doctor, isLoading } = useQuery({
    queryKey: ['doctor', id],
    queryFn: () => api.get(`/doctors/${id}`).then(r => r.data),
    enabled: !!id,
  })

  const deleteDoctor = useMutation({
    mutationFn: () => api.delete(`/doctors/${id}`),
    onSuccess: () => {
      toast.success(t('doctorProfile.deleted'))
      qc.invalidateQueries({ queryKey: ['doctors'] })
      navigate('/dashboard/doctors')
    },
    onError: (err: any) => toast.error(err.response?.data?.error ?? t('doctorProfile.deleteFailed')),
  })

  const toggleAvailability = useMutation({
    mutationFn: () => api.put(`/doctors/${id}`, { isAvailable: !doctor.isAvailable }),
    onSuccess: () => {
      toast.success(t('doctorProfile.availabilityUpdated'))
      qc.invalidateQueries({ queryKey: ['doctor', id] })
      qc.invalidateQueries({ queryKey: ['doctors'] })
    },
    onError: (err: any) => toast.error(err.response?.data?.error ?? 'Failed'),
  })

  const updateDoctor = useMutation({
    mutationFn: (data: any) => api.put(`/doctors/${id}`, data),
    onSuccess: () => {
      toast.success(t('doctorProfile.updated'))
      qc.invalidateQueries({ queryKey: ['doctor', id] })
      qc.invalidateQueries({ queryKey: ['doctors'] })
      setShowEdit(false)
    },
    onError: (err: any) => toast.error(err.response?.data?.error ?? t('doctorProfile.updateFailed')),
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
      </div>
    )
  }
  if (!doctor) {
    return (
      <div className="text-center py-24 text-gray-400">
        <Stethoscope className="w-10 h-10 mx-auto mb-3 opacity-50" />
        <p>{t('doctorProfile.notFound')}</p>
      </div>
    )
  }

  const totalAppts   = doctor.appointments?.length ?? 0
  const completed    = doctor.appointments?.filter((a: any) => a.status === 'COMPLETED').length ?? 0
  const uniquePatients = new Set(doctor.appointments?.map((a: any) => a.patient.id)).size
  const activeSchedule = doctor.availabilities?.filter((a: any) => a.isActive) ?? []
  const initials = doctor.user.fullName.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div className="max-w-5xl mx-auto space-y-6">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="w-14 h-14 rounded-2xl bg-indigo-600 flex items-center justify-center text-white text-xl font-bold shrink-0">
            {initials}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-gray-900">{doctor.user.fullName}</h1>
              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${doctor.isAvailable ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                {doctor.isAvailable ? t('doctors.available') : t('doctors.unavailable')}
              </span>
            </div>
            <p className="text-gray-500 mt-0.5">{doctor.specialization}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Toggle availability */}
          <button onClick={() => toggleAvailability.mutate()}
            disabled={toggleAvailability.isPending}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${
              doctor.isAvailable
                ? 'border-green-200 bg-green-50 text-green-700 hover:bg-green-100'
                : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
            }`}>
            {doctor.isAvailable
              ? <ToggleRight className="w-4 h-4" />
              : <ToggleLeft className="w-4 h-4" />}
            {doctor.isAvailable ? t('doctorProfile.setUnavailable') : t('doctorProfile.setAvailable')}
          </button>

          <button onClick={() => setShowSchedule(true)}
            className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors">
            <CalendarDays className="w-4 h-4" /> {t('doctors.manage')}
          </button>

          <button onClick={() => setShowEdit(true)}
            className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors">
            <Pencil className="w-4 h-4" /> {t('doctorProfile.edit')}
          </button>

          <button onClick={() => setShowConfirmDelete(true)}
            className="flex items-center gap-2 px-3 py-2 bg-white border border-red-200 text-red-600 text-sm font-medium rounded-lg hover:bg-red-50 transition-colors">
            <Trash2 className="w-4 h-4" /> {t('doctorProfile.delete')}
          </button>
        </div>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: t('doctorProfile.totalAppointments'), value: totalAppts,      icon: Calendar,     color: 'bg-blue-500' },
          { label: t('doctorProfile.completedSessions'), value: completed,       icon: CheckCircle,  color: 'bg-emerald-500' },
          { label: t('doctorProfile.uniquePatients'),    value: uniquePatients,  icon: ClipboardList,color: 'bg-violet-500' },
          { label: t('doctorProfile.workingDays'),       value: activeSchedule.length, icon: Clock,  color: 'bg-amber-500' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
            <div className={`w-10 h-10 ${color} rounded-xl flex items-center justify-center shrink-0`}>
              <Icon className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-xs text-gray-500">{label}</p>
              <p className="text-xl font-bold text-gray-900">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Main content ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Doctor info card */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
            <h2 className="font-semibold text-gray-900">{t('doctorProfile.doctorInfo')}</h2>
            <InfoRow icon={Mail}        label={t('patients.colEmail')}     value={doctor.user.email} />
            <InfoRow icon={Phone}       label={t('patients.colPhone')}     value={doctor.user.phone} />
            <InfoRow icon={Stethoscope} label={t('doctors.modal.specialization')} value={doctor.specialization} />
            <InfoRow icon={DollarSign}  label={t('doctorProfile.fee')}
              value={doctor.consultationFee ? `${Number(doctor.consultationFee).toFixed(0)} ${t('doctorProfile.currency')}` : null} />
            {doctor.bio && (
              <div className="pt-2 border-t border-gray-100">
                <p className="text-xs text-gray-400 mb-1">{t('doctors.modal.bio')}</p>
                <p className="text-sm text-gray-700 leading-relaxed">{doctor.bio}</p>
              </div>
            )}
          </div>

          {/* Working schedule */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="font-semibold text-gray-900 mb-3">{t('doctors.schedule.title')}</h2>
            {activeSchedule.length === 0 ? (
              <p className="text-xs text-amber-600 bg-amber-50 px-3 py-2 rounded-lg">{t('doctors.noSchedule')}</p>
            ) : (
              <div className="space-y-2">
                {activeSchedule.map((a: any) => (
                  <div key={a.id} className="flex items-center justify-between text-sm">
                    <span className="font-medium text-gray-700 w-10">{t(`days.${a.dayOfWeek}`)}</span>
                    <span className="text-gray-500 text-xs">{a.startTime} — {a.endTime}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent appointments */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">{t('doctorProfile.recentAppointments')}</h2>
          </div>
          {doctor.appointments?.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Calendar className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">{t('doctorProfile.noAppointments')}</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {doctor.appointments.map((appt: any) => (
                <div key={appt.id}
                  onClick={() => navigate(`/dashboard/patients/${appt.patient.id}`)}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-gray-50 cursor-pointer transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 text-xs font-bold shrink-0">
                      {appt.patient.fullName.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{appt.patient.fullName}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(appt.startsAt).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })}
                        {' · '}
                        {new Date(appt.startsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium shrink-0 ${STATUS_COLORS[appt.status]}`}>
                    {t(`status.${appt.status}`)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Confirm Delete Modal ── */}
      {showConfirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-red-600" />
              </div>
              <h2 className="font-semibold text-gray-900">{t('common.confirmDelete')}</h2>
            </div>
            <p className="text-sm text-gray-600">{t('doctorProfile.deleteConfirm', { name: doctor.user.fullName })}</p>
            <div className="flex gap-3 pt-1">
              <button onClick={() => setShowConfirmDelete(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50">
                {t('common.cancel')}
              </button>
              <button onClick={() => deleteDoctor.mutate()} disabled={deleteDoctor.isPending}
                className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white text-sm font-medium px-4 py-2 rounded-lg flex items-center justify-center gap-2">
                {deleteDoctor.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                {deleteDoctor.isPending ? t('common.deleting') : t('common.delete')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Edit Modal ── */}
      {showEdit && (
        <EditDoctorModal
          doctor={doctor}
          onClose={() => setShowEdit(false)}
          onSubmit={d => updateDoctor.mutate(d)}
          loading={updateDoctor.isPending}
        />
      )}

      {/* ── Schedule Modal ── */}
      {showSchedule && (
        <ScheduleModal
          doctor={doctor}
          onClose={() => { setShowSchedule(false); qc.invalidateQueries({ queryKey: ['doctor', id] }) }}
        />
      )}
    </div>
  )
}

/* ── Helpers ── */
function InfoRow({ icon: Icon, label, value }: { icon: any; label: string; value?: string | null }) {
  if (!value) return null
  return (
    <div className="flex items-start gap-3">
      <div className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center shrink-0 mt-0.5">
        <Icon className="w-3.5 h-3.5 text-gray-500" />
      </div>
      <div>
        <p className="text-xs text-gray-400">{label}</p>
        <p className="text-sm font-medium text-gray-800">{value}</p>
      </div>
    </div>
  )
}

/* ── Edit Doctor Modal ── */
function EditDoctorModal({ doctor, onClose, onSubmit, loading }: {
  doctor: any; onClose: () => void; onSubmit: (d: any) => void; loading: boolean
}) {
  const { t } = useTranslation()
  const [form, setForm] = useState({
    fullName:        doctor.user.fullName      ?? '',
    email:           doctor.user.email         ?? '',
    phone:           doctor.user.phone         ?? '',
    specialization:  doctor.specialization     ?? '',
    bio:             doctor.bio                ?? '',
    consultationFee: doctor.consultationFee ? String(Number(doctor.consultationFee).toFixed(0)) : '',
    isAvailable:     doctor.isAvailable        ?? true,
  })
  const set = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 bg-white">
          <h2 className="font-semibold text-gray-900">{t('doctorProfile.editTitle')}</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={e => {
          e.preventDefault()
          onSubmit({
            fullName:        form.fullName        || undefined,
            email:           form.email           || undefined,
            phone:           form.phone           || undefined,
            specialization:  form.specialization  || undefined,
            bio:             form.bio             || undefined,
            consultationFee: form.consultationFee ? Number(form.consultationFee) : undefined,
            isAvailable:     form.isAvailable,
          })
        }} className="p-6 space-y-4">
          {/* Personal info */}
          <div className="pb-4 border-b border-gray-100">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">{t('doctorProfile.personalInfo')}</p>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('doctors.modal.fullName')} *</label>
                <input required value={form.fullName} onChange={e => set('fullName', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('doctors.modal.email')} *</label>
                  <input required type="email" value={form.email} onChange={e => set('email', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('doctors.modal.phone')}</label>
                  <input value={form.phone} onChange={e => set('phone', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
            </div>
          </div>

          {/* Professional info */}
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">{t('doctorProfile.professionalInfo')}</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('doctors.modal.specialization')} *</label>
                <input required value={form.specialization} onChange={e => set('specialization', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('doctors.modal.fee')}</label>
                <input type="number" value={form.consultationFee} onChange={e => set('consultationFee', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('doctors.modal.bio')}</label>
            <textarea value={form.bio} onChange={e => set('bio', e.target.value)} rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </div>
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-sm font-medium text-gray-700">{t('doctorProfile.available')}</span>
            <button type="button" onClick={() => set('isAvailable', !form.isAvailable)}
              className={`w-11 h-6 rounded-full flex items-center px-0.5 transition-colors ${form.isAvailable ? 'bg-green-500 justify-end' : 'bg-gray-300 justify-start'}`}>
              <div className="w-5 h-5 bg-white rounded-full shadow-sm" />
            </button>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50">{t('common.cancel')}</button>
            <button type="submit" disabled={loading}
              className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium px-4 py-2 rounded-lg flex items-center justify-center gap-2">
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? t('common.saving') : t('profile.saveChanges')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

/* ── Schedule Modal (reused from DoctorsPage) ── */
function ScheduleModal({ doctor, onClose }: { doctor: any; onClose: () => void }) {
  const DEFAULT_START    = '09:00'
  const DEFAULT_END      = '17:00'
  const DEFAULT_SLOT     = 30
  const { t } = useTranslation()

  const firstActive = doctor.availabilities?.find((a: any) => a.isActive)
  const [slotMinutes, setSlotMinutes] = useState<number>(firstActive?.slotMinutes ?? DEFAULT_SLOT)

  const initial: Record<number, { active: boolean; start: string; end: string }> = {}
  for (let d = 0; d <= 6; d++) {
    const existing = doctor.availabilities?.find((a: any) => a.dayOfWeek === d && a.isActive)
    initial[d] = existing
      ? { active: true, start: existing.startTime, end: existing.endTime }
      : { active: false, start: DEFAULT_START, end: DEFAULT_END }
  }

  const [days, setDays] = useState(initial)
  const [saving, setSaving] = useState(false)

  const toggle = (d: number) => setDays(prev => ({ ...prev, [d]: { ...prev[d], active: !prev[d].active } }))
  const setTime = (d: number, field: 'start' | 'end', val: string) =>
    setDays(prev => ({ ...prev, [d]: { ...prev[d], [field]: val } }))

  async function save() {
    setSaving(true)
    try {
      for (let d = 0; d <= 6; d++) {
        const { active, start, end } = days[d]
        if (active) {
          await api.post(`/doctors/${doctor.id}/availability`, { dayOfWeek: d, startTime: start, endTime: end, slotMinutes })
        } else {
          await api.delete(`/doctors/${doctor.id}/availability/${d}`)
        }
      }
      toast.success('Schedule saved')
      onClose()
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? 'Failed to save schedule')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 bg-white">
          <div>
            <h2 className="font-semibold text-gray-900">{t('doctors.schedule.title')}</h2>
            <p className="text-xs text-gray-500 mt-0.5">{doctor.user.fullName}</p>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg"><X className="w-5 h-5" /></button>
        </div>

        {/* Slot duration — global for all days */}
        <div className="px-6 pt-4 pb-2 flex items-center gap-3">
          <span className="text-sm font-medium text-gray-700 shrink-0">Slot duration</span>
          <select value={slotMinutes} onChange={e => setSlotMinutes(Number(e.target.value))}
            className="px-2 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
            {[15, 20, 30, 45, 60].map(m => <option key={m} value={m}>{m} min</option>)}
          </select>
        </div>

        <div className="px-6 pb-4 space-y-3">
          {[0, 1, 2, 3, 4, 5, 6].map(d => (
            <div key={d} className={`flex items-center gap-3 p-3 rounded-xl border transition-colors ${days[d].active ? 'border-blue-200 bg-blue-50/50' : 'border-gray-100 bg-gray-50'}`}>
              <button onClick={() => toggle(d)}
                className={`w-10 h-5 rounded-full flex items-center px-0.5 transition-colors shrink-0 ${days[d].active ? 'bg-blue-600 justify-end' : 'bg-gray-300 justify-start'}`}>
                <div className="w-4 h-4 bg-white rounded-full shadow-sm" />
              </button>
              <span className={`w-8 text-sm font-semibold ${days[d].active ? 'text-blue-700' : 'text-gray-400'}`}>
                {t(`days.${d}`)}
              </span>
              {days[d].active ? (
                <div className="flex items-center gap-2 flex-1">
                  <input type="time" value={days[d].start} onChange={e => setTime(d, 'start', e.target.value)}
                    className="flex-1 px-2 py-1 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
                  <span className="text-gray-400 text-xs">—</span>
                  <input type="time" value={days[d].end} onChange={e => setTime(d, 'end', e.target.value)}
                    className="flex-1 px-2 py-1 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
                </div>
              ) : (
                <span className="text-xs text-gray-400 flex-1">{t('doctors.schedule.dayOff')}</span>
              )}
            </div>
          ))}
        </div>
        <div className="px-6 pb-6 flex gap-3">
          <button onClick={onClose} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50">{t('common.cancel')}</button>
          <button onClick={save} disabled={saving}
            className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium px-4 py-2 rounded-lg flex items-center justify-center gap-2">
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {saving ? t('doctors.schedule.saving') : t('doctors.schedule.save')}
          </button>
        </div>
      </div>
    </div>
  )
}

// keep DAYS_EN to avoid unused warning
void DAYS_EN
