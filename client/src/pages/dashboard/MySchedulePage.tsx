import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import toast from 'react-hot-toast'
import { Calendar, Loader2, RefreshCw, FilePlus, FileEdit, X, Save } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import PatientQuickPanel from '../../components/PatientQuickPanel'
import AISuggestButton from '../../components/AISuggestButton'
import VoiceDictateButton from '../../components/VoiceDictateButton'

const statusColors: Record<string, string> = {
  PENDING:         'bg-yellow-100 text-yellow-700',
  CONFIRMED:       'bg-blue-100 text-blue-700',
  CHECKED_IN:      'bg-indigo-100 text-indigo-700',
  IN_CONSULTATION: 'bg-purple-100 text-purple-700',
  COMPLETED:       'bg-green-100 text-green-700',
  CANCELLED:       'bg-red-100 text-red-700',
  NO_SHOW:         'bg-gray-100 text-gray-600',
}

interface RecordForm {
  symptoms: string
  diagnosisNotes: string
  prescription: string
  additionalNotes: string
}

const emptyForm = (): RecordForm => ({
  symptoms: '', diagnosisNotes: '', prescription: '', additionalNotes: '',
})

export default function MySchedulePage() {
  const qc = useQueryClient()
  const { t } = useTranslation()

  function localDateStr(d: Date) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }
  const [date, setDate] = useState(localDateStr(new Date()))

  // quick panel state
  const [panelPatientId, setPanelPatientId] = useState<string | null>(null)

  // record modal state
  const [recordAppt, setRecordAppt] = useState<any | null>(null)
  const [form, setForm] = useState<RecordForm>(emptyForm())
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null)
  const [loadingRecord, setLoadingRecord] = useState(false)

  const { data: me } = useQuery({
    queryKey: ['me'],
    queryFn: () => api.get('/auth/me').then(r => r.data),
  })

  const { data: appointments = [], isLoading } = useQuery({
    queryKey: ['my-schedule', date, me?.doctorProfile?.id],
    queryFn: () =>
      api.get(`/appointments?date=${date}&doctorId=${me.doctorProfile.id}`).then(r => r.data),
    enabled: !!me?.doctorProfile?.id,
  })

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/appointments/${id}/status`, { status }),
    onSuccess: () => {
      toast.success('Status updated')
      qc.invalidateQueries({ queryKey: ['my-schedule'] })
    },
    onError: (err: any) => toast.error(err.response?.data?.error ?? 'Failed'),
  })

  const saveRecord = useMutation({
    mutationFn: () =>
      editingRecordId
        ? api.put(`/medical-records/${editingRecordId}`, form)
        : api.post('/medical-records', { appointmentId: recordAppt.id, ...form }),
    onSuccess: () => {
      toast.success(t('records.modal.submit'))
      closeModal()
      qc.invalidateQueries({ queryKey: ['my-schedule'] })
    },
    onError: (err: any) => toast.error(err.response?.data?.error ?? 'Failed to save record'),
  })

  async function openRecord(appt: any) {
    setRecordAppt(appt)
    setForm(emptyForm())
    setEditingRecordId(null)
    if (appt.medicalRecord?.id) {
      setLoadingRecord(true)
      try {
        const res = await api.get(`/medical-records/appointment/${appt.id}`)
        const r = res.data
        setForm({
          symptoms:       r.symptoms       ?? '',
          diagnosisNotes: r.diagnosisNotes ?? '',
          prescription:   r.prescription   ?? '',
          additionalNotes: r.additionalNotes ?? '',
        })
        setEditingRecordId(r.id)
      } finally {
        setLoadingRecord(false)
      }
    }
  }

  function closeModal() {
    setRecordAppt(null)
    setForm(emptyForm())
    setEditingRecordId(null)
  }

  function field(key: keyof RecordForm) {
    return (e: React.ChangeEvent<HTMLTextAreaElement>) =>
      setForm(f => ({ ...f, [key]: e.target.value }))
  }

  const canRecord = (appt: any) =>
    ['IN_CONSULTATION', 'COMPLETED'].includes(appt.status)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('mySchedule.title')}</h1>
      </div>

      <div className="flex gap-3 mb-6">
        <input
          type="date" value={date} onChange={e => setDate(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          onClick={() => qc.invalidateQueries({ queryKey: ['my-schedule'] })}
          className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          <RefreshCw className="w-4 h-4 text-gray-500" />
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
          </div>
        ) : appointments.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <Calendar className="w-10 h-10 mx-auto mb-3 opacity-50" />
            <p>{t('mySchedule.noAppointments')}</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-start px-6 py-3 font-medium text-gray-600">{t('mySchedule.time')}</th>
                <th className="text-start px-6 py-3 font-medium text-gray-600">{t('mySchedule.patient')}</th>
                <th className="text-start px-6 py-3 font-medium text-gray-600">{t('mySchedule.phone')}</th>
                <th className="text-start px-6 py-3 font-medium text-gray-600">{t('mySchedule.reason')}</th>
                <th className="text-start px-6 py-3 font-medium text-gray-600">{t('mySchedule.status')}</th>
                <th className="text-start px-6 py-3 font-medium text-gray-600">{t('mySchedule.action')}</th>
                <th className="text-start px-6 py-3 font-medium text-gray-600">{t('mySchedule.record')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {appointments.map((appt: any) => (
                <tr key={appt.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium text-gray-900">
                    {new Date(appt.startsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => setPanelPatientId(appt.patient.id)}
                      className="text-gray-900 font-medium hover:text-blue-600 hover:underline text-left transition-colors"
                    >
                      {appt.patient.fullName}
                    </button>
                  </td>
                  <td className="px-6 py-4 text-gray-600">{appt.patient.phone ?? '—'}</td>
                  <td className="px-6 py-4 text-gray-600">{appt.reason ?? '—'}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusColors[appt.status]}`}>
                      {t(`status.${appt.status}`)}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {['CHECKED_IN', 'IN_CONSULTATION'].includes(appt.status) && (
                      <select
                        value={appt.status}
                        onChange={e => updateStatus.mutate({ id: appt.id, status: e.target.value })}
                        className="text-xs border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="CHECKED_IN">{t('status.CHECKED_IN')}</option>
                        <option value="IN_CONSULTATION">{t('status.IN_CONSULTATION')}</option>
                        <option value="COMPLETED">{t('status.COMPLETED')}</option>
                      </select>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {canRecord(appt) && (
                      <button
                        onClick={() => openRecord(appt)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          appt.medicalRecord
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                        }`}
                      >
                        {appt.medicalRecord
                          ? <><FileEdit className="w-3.5 h-3.5" /> {t('records.viewEdit')}</>
                          : <><FilePlus className="w-3.5 h-3.5" /> {t('records.addRecord')}</>
                        }
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Patient quick panel ── */}
      {panelPatientId && (
        <PatientQuickPanel
          patientId={panelPatientId}
          onClose={() => setPanelPatientId(null)}
        />
      )}

      {/* ── Record modal ── */}
      {recordAppt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]">

            {/* header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 shrink-0">
              <div>
                <h2 className="font-semibold text-gray-900">{t('records.modal.title')}</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {recordAppt.patient.fullName} —{' '}
                  {new Date(recordAppt.startsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
              <button onClick={closeModal} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {loadingRecord ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                </div>
              ) : (
                <>
                  {/* Symptoms */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-sm font-medium text-gray-700">{t('records.modal.symptoms')}</label>
                      <VoiceDictateButton
                        onTranscript={text => setForm(f => ({ ...f, symptoms: f.symptoms ? f.symptoms + ' ' + text : text }))}
                      />
                    </div>
                    <textarea
                      rows={3}
                      value={form.symptoms}
                      onChange={field('symptoms')}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                  </div>

                  {/* AI Suggest button — between symptoms and diagnosis */}
                  <AISuggestButton
                    symptoms={form.symptoms}
                    reason={recordAppt.reason}
                    onSuggest={({ diagnosisNotes, prescription }) =>
                      setForm(f => ({ ...f, diagnosisNotes, prescription }))
                    }
                  />

                  {/* Diagnosis */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-sm font-medium text-gray-700">{t('records.modal.diagnosis')}</label>
                      <VoiceDictateButton
                        onTranscript={text => setForm(f => ({ ...f, diagnosisNotes: f.diagnosisNotes ? f.diagnosisNotes + ' ' + text : text }))}
                      />
                    </div>
                    <textarea
                      rows={3}
                      value={form.diagnosisNotes}
                      onChange={field('diagnosisNotes')}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                  </div>

                  {/* Prescription */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-sm font-medium text-gray-700">{t('records.modal.prescription')}</label>
                      <VoiceDictateButton
                        onTranscript={text => setForm(f => ({ ...f, prescription: f.prescription ? f.prescription + ' ' + text : text }))}
                      />
                    </div>
                    <textarea
                      rows={3}
                      value={form.prescription}
                      onChange={field('prescription')}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                  </div>

                  {/* Additional notes */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-sm font-medium text-gray-700">{t('records.modal.notes')}</label>
                      <VoiceDictateButton
                        onTranscript={text => setForm(f => ({ ...f, additionalNotes: f.additionalNotes ? f.additionalNotes + ' ' + text : text }))}
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={form.additionalNotes}
                      onChange={field('additionalNotes')}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                  </div>
                </>
              )}
            </div>

            {/* footer */}
            <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3 shrink-0">
              <button
                onClick={closeModal}
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={() => saveRecord.mutate()}
                disabled={saveRecord.isPending || loadingRecord}
                className="flex items-center gap-2 px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
              >
                {saveRecord.isPending
                  ? <><Loader2 className="w-4 h-4 animate-spin" /> {t('common.saving')}</>
                  : <><Save className="w-4 h-4" /> {t('records.modal.submit')}</>
                }
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
