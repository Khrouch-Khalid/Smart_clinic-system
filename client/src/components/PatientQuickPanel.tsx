import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'
import { useTranslation } from 'react-i18next'
import { X, Phone, Mail, MapPin, User, ExternalLink, Loader2, FileText, Calendar } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

const statusColors: Record<string, string> = {
  PENDING:         'bg-yellow-100 text-yellow-700',
  CONFIRMED:       'bg-blue-100 text-blue-700',
  CHECKED_IN:      'bg-indigo-100 text-indigo-700',
  IN_CONSULTATION: 'bg-purple-100 text-purple-700',
  COMPLETED:       'bg-emerald-100 text-emerald-700',
  CANCELLED:       'bg-red-100 text-red-600',
  NO_SHOW:         'bg-gray-100 text-gray-500',
}

interface Props {
  patientId: string
  onClose: () => void
}

export default function PatientQuickPanel({ patientId, onClose }: Props) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const isAr = i18n.language === 'ar'

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  const { data: patient, isLoading } = useQuery({
    queryKey: ['patient', patientId],
    queryFn: () => api.get(`/patients/${patientId}`).then(r => r.data),
    staleTime: 30_000,
  })

  const age = patient?.dateOfBirth
    ? Math.floor((Date.now() - new Date(patient.dateOfBirth).getTime()) / (365.25 * 24 * 3600 * 1000))
    : null

  const lastVisit = patient?.appointments?.find((a: any) => a.status === 'COMPLETED')

  return (
    <>
      {/* backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[1px]"
        onClick={onClose}
      />

      {/* panel */}
      <div className={`fixed top-0 ${isAr ? 'left-0' : 'right-0'} z-50 h-full w-full max-w-sm bg-white shadow-2xl flex flex-col animate-slide-in`}>

        {/* header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
              <User className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <p className="font-semibold text-gray-900 leading-tight">
                {isLoading ? '—' : patient?.fullName}
              </p>
              {age !== null && (
                <p className="text-xs text-gray-500">
                  {age} {t('profile.years')}
                  {patient?.gender && ` · ${t(`patients.${patient.gender.toLowerCase()}`)}`}
                </p>
              )}
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        {/* body */}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            </div>
          ) : patient ? (
            <div className="divide-y divide-gray-100">

              {/* contact */}
              <div className="px-5 py-4 space-y-2.5">
                {patient.phone && (
                  <div className="flex items-center gap-2.5 text-sm text-gray-700">
                    <Phone className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span>{patient.phone}</span>
                  </div>
                )}
                {patient.email && (
                  <div className="flex items-center gap-2.5 text-sm text-gray-700">
                    <Mail className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span className="truncate">{patient.email}</span>
                  </div>
                )}
                {patient.address && (
                  <div className="flex items-center gap-2.5 text-sm text-gray-700">
                    <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span>{patient.address}</span>
                  </div>
                )}
                {lastVisit && (
                  <div className="flex items-center gap-2.5 text-xs text-gray-500">
                    <Calendar className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span>
                      {t('profile.lastVisit')}: {new Date(lastVisit.startsAt).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                )}
              </div>

              {/* stats row */}
              <div className="px-5 py-3 grid grid-cols-3 gap-3">
                {[
                  { label: t('profile.totalVisits'),  value: patient.appointments?.length ?? 0 },
                  { label: t('profile.completed'),     value: patient.appointments?.filter((a: any) => a.status === 'COMPLETED').length ?? 0 },
                  { label: t('profile.medicalRecords'),value: patient.medicalRecords?.length ?? 0 },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-gray-50 rounded-lg p-2.5 text-center">
                    <p className="text-lg font-bold text-gray-900">{value}</p>
                    <p className="text-[10px] text-gray-500 leading-tight mt-0.5">{label}</p>
                  </div>
                ))}
              </div>

              {/* last medical records */}
              {patient.medicalRecords?.length > 0 && (
                <div className="px-5 py-4">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" /> {t('profile.medicalRecords')}
                  </p>
                  <div className="space-y-3">
                    {patient.medicalRecords.slice(0, 3).map((rec: any) => (
                      <div key={rec.id} className="bg-gray-50 rounded-lg p-3 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <p className="text-[11px] font-semibold text-gray-500">
                            {rec.appointment
                              ? new Date(rec.appointment.startsAt).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })
                              : new Date(rec.createdAt).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })
                            }
                          </p>
                          {rec.doctor && (
                            <p className="text-[10px] text-gray-400">{t('common.dr')} {rec.doctor.user.fullName}</p>
                          )}
                        </div>
                        {rec.diagnosisNotes && (
                          <p className="text-xs text-gray-700 line-clamp-2">
                            <span className="font-medium text-gray-500">{t('records.modal.diagnosis')}: </span>
                            {rec.diagnosisNotes}
                          </p>
                        )}
                        {rec.prescription && (
                          <p className="text-xs text-gray-600 line-clamp-1">
                            <span className="font-medium text-gray-500">{t('records.modal.prescription')}: </span>
                            {rec.prescription}
                          </p>
                        )}
                        {rec.symptoms && (
                          <p className="text-xs text-gray-500 line-clamp-1">
                            <span className="font-medium">{t('records.modal.symptoms')}: </span>
                            {rec.symptoms}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* recent appointments */}
              {patient.appointments?.length > 0 && (
                <div className="px-5 py-4">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" /> {t('profile.appointmentHistory')}
                  </p>
                  <div className="space-y-2">
                    {patient.appointments.slice(0, 5).map((appt: any) => (
                      <div key={appt.id} className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs text-gray-700 font-medium truncate">
                            {new Date(appt.startsAt).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })}
                          </p>
                          <p className="text-[10px] text-gray-400 truncate">
                            {t('common.dr')} {appt.doctor.user.fullName}
                            {appt.reason && ` · ${appt.reason}`}
                          </p>
                        </div>
                        <span className={`shrink-0 text-[10px] px-2 py-0.5 rounded-full font-medium ${statusColors[appt.status]}`}>
                          {t(`status.${appt.status}`)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          ) : (
            <p className="text-center text-sm text-gray-400 py-16">{t('profile.notFound')}</p>
          )}
        </div>

        {/* footer */}
        <div className="px-5 py-3 border-t border-gray-200 shrink-0">
          <button
            onClick={() => navigate(`/dashboard/patients/${patientId}`)}
            className="w-full flex items-center justify-center gap-2 py-2 text-sm font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            {t('profile.patientInfo')}
          </button>
        </div>

      </div>
    </>
  )
}
