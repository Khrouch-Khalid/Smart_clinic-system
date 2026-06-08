import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import toast from 'react-hot-toast'
import { ClipboardList, Loader2, Plus, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import AISuggestButton from '../../components/AISuggestButton'
import VoiceDictateButton from '../../components/VoiceDictateButton'

export default function MedicalRecordsPage() {
  const qc = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [selectedApptId, setSelectedApptId] = useState('')
  const { t } = useTranslation()

  const { data: me } = useQuery({ queryKey: ['me'], queryFn: () => api.get('/auth/me').then(r => r.data) })

  const { data: appointments = [] } = useQuery({
    queryKey: ['doctor-appointments', me?.doctorProfile?.id],
    queryFn: () => api.get(`/appointments?doctorId=${me.doctorProfile.id}`).then(r => r.data),
    enabled: !!me?.doctorProfile?.id,
  })

  const eligible = appointments.filter((a: any) =>
    ['IN_CONSULTATION', 'COMPLETED'].includes(a.status) && !a.medicalRecord
  )

  const { data: recentAppts = [], isLoading } = useQuery({
    queryKey: ['completed-appointments', me?.doctorProfile?.id],
    queryFn: () => api.get(`/appointments?doctorId=${me.doctorProfile.id}&status=COMPLETED`).then(r => r.data),
    enabled: !!me?.doctorProfile?.id,
  })

  const createRecord = useMutation({
    mutationFn: (data: any) => api.post('/medical-records', data),
    onSuccess: () => {
      toast.success('Medical record saved')
      qc.invalidateQueries({ queryKey: ['doctor-appointments'] })
      qc.invalidateQueries({ queryKey: ['completed-appointments'] })
      setShowModal(false)
    },
    onError: (err: any) => toast.error(err.response?.data?.error ?? 'Failed to save'),
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('records.title')}</h1>
        {eligible.length > 0 && (
          <button onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <Plus className="w-4 h-4" /> {t('records.new')}
          </button>
        )}
      </div>

      {eligible.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
          <p className="text-sm font-medium text-amber-800">
            {t('records.waiting', { count: eligible.length })}
          </p>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-gray-400" /></div>
        ) : recentAppts.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <ClipboardList className="w-10 h-10 mx-auto mb-3 opacity-50" />
            <p>{t('records.noCompleted')}</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-start px-6 py-3 font-medium text-gray-600">{t('records.patient')}</th>
                <th className="text-start px-6 py-3 font-medium text-gray-600">{t('records.date')}</th>
                <th className="text-start px-6 py-3 font-medium text-gray-600">{t('records.reason')}</th>
                <th className="text-start px-6 py-3 font-medium text-gray-600">{t('records.record')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {recentAppts.map((appt: any) => (
                <tr key={appt.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium text-gray-900">{appt.patient.fullName}</td>
                  <td className="px-6 py-4 text-gray-600">
                    {new Date(appt.startsAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                  </td>
                  <td className="px-6 py-4 text-gray-600">{appt.reason ?? '—'}</td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => { setSelectedApptId(appt.id); setShowModal(true) }}
                      className="text-blue-600 hover:underline text-sm"
                    >
                      {appt.medicalRecord ? t('records.viewEdit') : t('records.addRecord')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <RecordModal
          appointmentId={selectedApptId}
          appointments={eligible}
          onClose={() => { setShowModal(false); setSelectedApptId('') }}
          onSubmit={(d: any) => createRecord.mutate(d)}
          loading={createRecord.isPending}
        />
      )}
    </div>
  )
}

function RecordModal({ appointmentId, appointments, onClose, onSubmit, loading }: any) {
  const [form, setForm] = useState({
    appointmentId: appointmentId || '',
    symptoms: '', diagnosisNotes: '', prescription: '', additionalNotes: ''
  })
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))
  const { t } = useTranslation()

  const selectedAppt = appointments.find((a: any) => a.id === form.appointmentId)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 bg-white">
          <h2 className="font-semibold text-gray-900">{t('records.modal.title')}</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={e => { e.preventDefault(); onSubmit({ ...form, symptoms: form.symptoms || undefined, diagnosisNotes: form.diagnosisNotes || undefined, prescription: form.prescription || undefined, additionalNotes: form.additionalNotes || undefined }) }}
          className="p-6 space-y-4">

          {!appointmentId && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('records.modal.appointment')} *</label>
              <select required value={form.appointmentId} onChange={e => set('appointmentId', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">{t('records.modal.selectAppointment')}</option>
                {appointments.map((a: any) => (
                  <option key={a.id} value={a.id}>
                    {a.patient.fullName} — {new Date(a.startsAt).toLocaleDateString()}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Symptoms */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-sm font-medium text-gray-700">{t('records.modal.symptoms')}</label>
              <VoiceDictateButton
                onTranscript={text => set('symptoms', form.symptoms ? form.symptoms + ' ' + text : text)}
              />
            </div>
            <textarea value={form.symptoms} onChange={e => set('symptoms', e.target.value)} rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </div>

          {/* AI suggest button */}
          <AISuggestButton
            symptoms={form.symptoms}
            reason={selectedAppt?.reason}
            onSuggest={({ diagnosisNotes, prescription }) =>
              setForm(f => ({ ...f, diagnosisNotes, prescription }))
            }
          />

          {/* Diagnosis */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-sm font-medium text-gray-700">{t('records.modal.diagnosis')}</label>
              <VoiceDictateButton
                onTranscript={text => set('diagnosisNotes', form.diagnosisNotes ? form.diagnosisNotes + ' ' + text : text)}
              />
            </div>
            <textarea value={form.diagnosisNotes} onChange={e => set('diagnosisNotes', e.target.value)} rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </div>

          {/* Prescription */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-sm font-medium text-gray-700">{t('records.modal.prescription')}</label>
              <VoiceDictateButton
                onTranscript={text => set('prescription', form.prescription ? form.prescription + ' ' + text : text)}
              />
            </div>
            <textarea value={form.prescription} onChange={e => set('prescription', e.target.value)} rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </div>

          {/* Additional notes */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-sm font-medium text-gray-700">{t('records.modal.notes')}</label>
              <VoiceDictateButton
                onTranscript={text => set('additionalNotes', form.additionalNotes ? form.additionalNotes + ' ' + text : text)}
              />
            </div>
            <textarea value={form.additionalNotes} onChange={e => set('additionalNotes', e.target.value)} rows={2}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50">{t('common.cancel')}</button>
            <button type="submit" disabled={loading}
              className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium px-4 py-2 rounded-lg flex items-center justify-center gap-2">
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? t('records.modal.submitting') : t('records.modal.submit')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
