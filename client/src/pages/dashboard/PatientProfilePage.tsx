import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import { useAuthStore } from '../../store/auth.store'
import toast from 'react-hot-toast'
import {
  ArrowLeft, Phone, Mail, MapPin, Calendar, User,
  ClipboardList, Pencil, Trash2, FileText, X, Loader2, CheckCircle, Clock
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import MedicalCertificateModal from '../../components/MedicalCertificateModal'

const STATUS_COLORS: Record<string, string> = {
  PENDING:        'bg-amber-50 text-amber-700',
  CONFIRMED:      'bg-blue-50 text-blue-700',
  CHECKED_IN:     'bg-indigo-50 text-indigo-700',
  IN_CONSULTATION:'bg-purple-50 text-purple-700',
  COMPLETED:      'bg-emerald-50 text-emerald-700',
  CANCELLED:      'bg-red-50 text-red-600',
  NO_SHOW:        'bg-slate-100 text-slate-500',
}

export default function PatientProfilePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const qc = useQueryClient()
  const { t } = useTranslation()
  const [showEdit, setShowEdit] = useState(false)
  const [showConfirmDelete, setShowConfirmDelete] = useState(false)
  const [showCertificate, setShowCertificate] = useState(false)
  const canEdit = user?.role === 'ADMIN' || user?.role === 'RECEPTIONIST'
  const canDelete = user?.role === 'ADMIN'

  const { data: patient, isLoading } = useQuery({
    queryKey: ['patient', id],
    queryFn: () => api.get(`/patients/${id}`).then(r => r.data),
    enabled: !!id,
  })

  const deletePatient = useMutation({
    mutationFn: () => api.delete(`/patients/${id}`),
    onSuccess: () => {
      toast.success(t('profile.deleted'))
      qc.invalidateQueries({ queryKey: ['patients'] })
      navigate('/dashboard/patients')
    },
    onError: (err: any) => toast.error(err.response?.data?.error ?? t('profile.deleteFailed')),
  })

  const updatePatient = useMutation({
    mutationFn: (data: any) => api.put(`/patients/${id}`, data),
    onSuccess: () => {
      toast.success(t('profile.updated'))
      qc.invalidateQueries({ queryKey: ['patient', id] })
      qc.invalidateQueries({ queryKey: ['patients'] })
      setShowEdit(false)
    },
    onError: (err: any) => toast.error(err.response?.data?.error ?? t('profile.updateFailed')),
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
      </div>
    )
  }

  if (!patient) {
    return (
      <div className="text-center py-24 text-gray-400">
        <User className="w-10 h-10 mx-auto mb-3 opacity-50" />
        <p>{t('profile.notFound')}</p>
      </div>
    )
  }

  const totalAppts = patient.appointments?.length ?? 0
  const completed  = patient.appointments?.filter((a: any) => a.status === 'COMPLETED').length ?? 0
  const lastVisit  = patient.appointments?.find((a: any) => a.status === 'COMPLETED')
  const age = patient.dateOfBirth
    ? Math.floor((Date.now() - new Date(patient.dateOfBirth).getTime()) / (1000 * 60 * 60 * 24 * 365.25))
    : null
  const initials = patient.fullName.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div className="max-w-5xl mx-auto space-y-6">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="w-14 h-14 rounded-2xl bg-blue-600 flex items-center justify-center text-white text-xl font-bold shrink-0">
            {initials}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{patient.fullName}</h1>
            <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
              {patient.phone && <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{patient.phone}</span>}
              {patient.email && <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" />{patient.email}</span>}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={() => setShowCertificate(true)}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors">
            <FileText className="w-4 h-4" /> {t('certificate.button')}
          </button>
          {canEdit && (
            <button onClick={() => setShowEdit(true)}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors">
              <Pencil className="w-4 h-4" /> {t('profile.edit')}
            </button>
          )}
          {canDelete && (
            <button onClick={() => setShowConfirmDelete(true)}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-red-200 text-red-600 text-sm font-medium rounded-lg hover:bg-red-50 transition-colors">
              <Trash2 className="w-4 h-4" /> {t('profile.delete')}
            </button>
          )}
        </div>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: t('profile.totalVisits'),     value: totalAppts, icon: Calendar,     color: 'bg-blue-500' },
          { label: t('profile.completed'),        value: completed,  icon: CheckCircle,  color: 'bg-emerald-500' },
          { label: t('profile.age'),              value: age != null ? `${age} ${t('profile.years')}` : '—', icon: User, color: 'bg-violet-500' },
          { label: t('profile.medicalRecords'),   value: patient.medicalRecords?.length ?? 0, icon: ClipboardList, color: 'bg-amber-500' },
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

        {/* Patient info card */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <h2 className="font-semibold text-gray-900">{t('profile.patientInfo')}</h2>
          <InfoRow icon={Phone}    label={t('patients.colPhone')}  value={patient.phone} />
          <InfoRow icon={Mail}     label={t('patients.colEmail')}  value={patient.email} />
          <InfoRow icon={User}     label={t('patients.colGender')} value={patient.gender ? t(`patients.${patient.gender.toLowerCase()}`) : null} />
          <InfoRow icon={Calendar} label={t('patients.modal.dob')} value={patient.dateOfBirth ? new Date(patient.dateOfBirth).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' }) : null} />
          <InfoRow icon={MapPin}   label={t('patients.modal.address')} value={patient.address} />
          {lastVisit && (
            <InfoRow icon={Clock} label={t('profile.lastVisit')}
              value={new Date(lastVisit.startsAt).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })} />
          )}
        </div>

        {/* Appointments history */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">{t('profile.appointmentHistory')}</h2>
          </div>
          {patient.appointments?.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Calendar className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">{t('profile.noAppointments')}</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {patient.appointments.map((appt: any) => (
                <div key={appt.id} className="px-5 py-4 flex items-center justify-between gap-4 hover:bg-gray-50">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                      <Calendar className="w-4 h-4 text-blue-600" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {t('common.dr')} {appt.doctor.user.fullName}
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(appt.startsAt).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                        {' · '}
                        {new Date(appt.startsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {appt.reason && (
                      <span className="text-xs text-gray-400 hidden sm:block max-w-[120px] truncate">{appt.reason}</span>
                    )}
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[appt.status]}`}>
                      {t(`status.${appt.status}`)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Medical Records ── */}
      {patient.medicalRecords?.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">{t('records.title')}</h2>
          </div>
          <div className="divide-y divide-gray-100">
            {patient.medicalRecords.map((rec: any) => (
              <div key={rec.id} className="px-5 py-4">
                <p className="text-xs text-gray-400 mb-2">
                  {new Date(rec.createdAt).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {rec.symptoms && <RecordField label={t('records.modal.symptoms')} value={rec.symptoms} />}
                  {rec.diagnosisNotes && <RecordField label={t('records.modal.diagnosis')} value={rec.diagnosisNotes} />}
                  {rec.prescription && <RecordField label={t('records.modal.prescription')} value={rec.prescription} />}
                  {rec.additionalNotes && <RecordField label={t('records.modal.notes')} value={rec.additionalNotes} />}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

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
            <p className="text-sm text-gray-600">{t('profile.deleteConfirm', { name: patient.fullName })}</p>
            <div className="flex gap-3 pt-1">
              <button onClick={() => setShowConfirmDelete(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50">
                {t('common.cancel')}
              </button>
              <button onClick={() => deletePatient.mutate()} disabled={deletePatient.isPending}
                className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white text-sm font-medium px-4 py-2 rounded-lg flex items-center justify-center gap-2">
                {deletePatient.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                {deletePatient.isPending ? t('common.deleting') : t('common.delete')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Medical Certificate Modal ── */}
      {showCertificate && (
        <MedicalCertificateModal
          patient={patient}
          onClose={() => setShowCertificate(false)}
        />
      )}

      {/* ── Edit Modal ── */}
      {showEdit && (
        <EditPatientModal
          patient={patient}
          onClose={() => setShowEdit(false)}
          onSubmit={d => updatePatient.mutate(d)}
          loading={updatePatient.isPending}
        />
      )}
    </div>
  )
}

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

function RecordField({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-gray-50 rounded-lg p-3">
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">{label}</p>
      <p className="text-sm text-gray-700 whitespace-pre-line">{value}</p>
    </div>
  )
}

function EditPatientModal({ patient, onClose, onSubmit, loading }: {
  patient: any; onClose: () => void; onSubmit: (d: any) => void; loading: boolean
}) {
  const { t } = useTranslation()
  const [form, setForm] = useState({
    fullName:    patient.fullName    ?? '',
    phone:       patient.phone       ?? '',
    email:       patient.email       ?? '',
    dateOfBirth: patient.dateOfBirth ? patient.dateOfBirth.split('T')[0] : '',
    gender:      patient.gender      ?? '',
    address:     patient.address     ?? '',
  })
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({
      ...form,
      email:       form.email       || undefined,
      dateOfBirth: form.dateOfBirth || undefined,
      gender:      form.gender      || undefined,
      address:     form.address     || undefined,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 bg-white">
          <h2 className="font-semibold text-gray-900">{t('profile.editTitle')}</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('patients.modal.fullName')} *</label>
            <input required value={form.fullName} onChange={e => set('fullName', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('patients.modal.phone')} *</label>
            <input required value={form.phone} onChange={e => set('phone', e.target.value)} minLength={6}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('patients.modal.email')}</label>
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('patients.modal.dob')}</label>
              <input type="date" value={form.dateOfBirth} onChange={e => set('dateOfBirth', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('patients.modal.gender')}</label>
              <select value={form.gender} onChange={e => set('gender', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">{t('patients.modal.genderSelect')}</option>
                <option value="MALE">{t('patients.modal.male')}</option>
                <option value="FEMALE">{t('patients.modal.female')}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('patients.modal.address')}</label>
              <input value={form.address} onChange={e => set('address', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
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
