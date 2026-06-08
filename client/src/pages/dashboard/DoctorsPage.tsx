import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { api } from '../../api/client'
import toast from 'react-hot-toast'
import { UserRound, Loader2, Plus, X, CalendarDays, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export default function DoctorsPage() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [showModal, setShowModal] = useState(false)
  const [scheduleDoc, setScheduleDoc] = useState<any>(null)
  const { t } = useTranslation()

  const { data: doctors = [], isLoading } = useQuery({
    queryKey: ['doctors'],
    queryFn: () => api.get('/doctors').then(r => r.data),
  })

  const createDoctor = useMutation({
    mutationFn: (data: any) => api.post('/doctors', data),
    onSuccess: () => { toast.success('Doctor created'); qc.invalidateQueries({ queryKey: ['doctors'] }); setShowModal(false) },
    onError: (err: any) => toast.error(err.response?.data?.error ?? 'Failed to create doctor'),
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('doctors.title')}</h1>
        <button onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
          <Plus className="w-4 h-4" /> {t('doctors.add')}
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-gray-400" /></div>
      ) : doctors.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <UserRound className="w-10 h-10 mx-auto mb-3 opacity-50" />
          <p>{t('doctors.noDoctors')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {doctors.map((doc: any) => (
            <div key={doc.id} className="bg-white rounded-xl border border-gray-200 p-5 hover:border-blue-300 hover:shadow-sm transition-all cursor-pointer relative group"
              onClick={() => navigate(`/dashboard/doctors/${doc.id}`)}>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-semibold">
                  {doc.user.fullName.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 truncate">{doc.user.fullName}</p>
                  <p className="text-sm text-gray-500 truncate">{doc.specialization}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-blue-400 shrink-0 transition-colors" />
              </div>
              <div className="text-sm text-gray-500 mb-3">{doc.user.email}</div>
              <div className="flex items-center justify-between text-sm mb-3">
                <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${doc.isAvailable ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                  {doc.isAvailable ? t('doctors.available') : t('doctors.unavailable')}
                </span>
                {doc.consultationFee && (
                  <span className="text-gray-500">${Number(doc.consultationFee).toFixed(0)} {t('doctors.perVisit')}</span>
                )}
              </div>

              <div className="mt-2 pt-3 border-t border-gray-100">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs text-gray-400">{t('doctors.workingDays')}</p>
                  <button onClick={e => { e.stopPropagation(); setScheduleDoc(doc) }}
                    className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium">
                    <CalendarDays className="w-3.5 h-3.5" /> {t('doctors.manage')}
                  </button>
                </div>
                {doc.availabilities?.filter((a: any) => a.isActive).length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {doc.availabilities.filter((a: any) => a.isActive).map((a: any) => (
                      <span key={a.id} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded">
                        {t(`days.${a.dayOfWeek}`)}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded">
                    {t('doctors.noSchedule')}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <DoctorModal
          onClose={() => setShowModal(false)}
          onSubmit={d => createDoctor.mutate(d)}
          loading={createDoctor.isPending}
        />
      )}

      {scheduleDoc && (
        <ScheduleModal
          doctor={scheduleDoc}
          onClose={() => { setScheduleDoc(null); qc.invalidateQueries({ queryKey: ['doctors'] }) }}
        />
      )}
    </div>
  )
}

function ScheduleModal({ doctor, onClose }: { doctor: any; onClose: () => void }) {
  const DEFAULT_START = '09:00'
  const DEFAULT_END = '17:00'
  const { t } = useTranslation()

  const initial: Record<number, { active: boolean; start: string; end: string }> = {}
  for (let d = 0; d <= 6; d++) {
    const existing = doctor.availabilities?.find((a: any) => a.dayOfWeek === d && a.isActive)
    initial[d] = existing
      ? { active: true, start: existing.startTime, end: existing.endTime }
      : { active: false, start: DEFAULT_START, end: DEFAULT_END }
  }

  const [days, setDays] = useState(initial)
  const [saving, setSaving] = useState(false)

  function toggle(d: number) {
    setDays(prev => ({ ...prev, [d]: { ...prev[d], active: !prev[d].active } }))
  }
  function setTime(d: number, field: 'start' | 'end', val: string) {
    setDays(prev => ({ ...prev, [d]: { ...prev[d], [field]: val } }))
  }

  async function save() {
    setSaving(true)
    try {
      for (let d = 0; d <= 6; d++) {
        const { active, start, end } = days[d]
        if (active) {
          await api.post(`/doctors/${doctor.id}/availability`, {
            dayOfWeek: d, startTime: start, endTime: end, slotMinutes: 30,
          })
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
            <p className="text-xs text-gray-500 mt-0.5">{doctor.user.fullName} · {t('doctors.schedule.slots')}</p>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-6 space-y-3">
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

function DoctorModal({ onClose, onSubmit, loading }: { onClose: () => void; onSubmit: (d: any) => void; loading: boolean }) {
  const [form, setForm] = useState({ fullName: '', email: '', password: '', phone: '', specialization: '', bio: '', consultationFee: '' })
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))
  const { t } = useTranslation()

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 bg-white">
          <h2 className="font-semibold text-gray-900">{t('doctors.modal.title')}</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={e => { e.preventDefault(); onSubmit({ ...form, phone: form.phone || undefined, bio: form.bio || undefined, consultationFee: form.consultationFee ? Number(form.consultationFee) : undefined }) }}
          className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('doctors.modal.fullName')} *</label>
              <input required value={form.fullName} onChange={e => set('fullName', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('doctors.modal.email')} *</label>
              <input required type="email" value={form.email} onChange={e => set('email', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('doctors.modal.password')} *</label>
              <input required type="password" value={form.password} onChange={e => set('password', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('doctors.modal.specialization')} *</label>
              <input required value={form.specialization} onChange={e => set('specialization', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('doctors.modal.phone')}</label>
              <input value={form.phone} onChange={e => set('phone', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('doctors.modal.fee')}</label>
              <input type="number" value={form.consultationFee} onChange={e => set('consultationFee', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('doctors.modal.bio')}</label>
              <textarea value={form.bio} onChange={e => set('bio', e.target.value)} rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50">{t('common.cancel')}</button>
            <button type="submit" disabled={loading}
              className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium px-4 py-2 rounded-lg flex items-center justify-center gap-2">
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? t('doctors.modal.submitting') : t('doctors.modal.submit')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
