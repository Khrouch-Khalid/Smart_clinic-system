import { useState } from 'react'
import { X, Printer, FileText } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'

interface Props {
  patient: any
  onClose: () => void
}

export default function MedicalCertificateModal({ patient, onClose }: Props) {
  const { t, i18n } = useTranslation()
  const isAr = i18n.language === 'ar'

  const [selectedApptId, setSelectedApptId] = useState<string>(
    patient.appointments?.[0]?.id ?? ''
  )
  const [purpose, setPurpose] = useState('')

  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => api.get('/settings').then(r => r.data),
    staleTime: 5 * 60_000,
  })

  const appointment = patient.appointments?.find((a: any) => a.id === selectedApptId)
  const doctorName  = appointment?.doctor?.user?.fullName ?? ''
  const specialization = appointment?.doctor?.specialization ?? ''

  const certNo = selectedApptId
    ? `CERT-${selectedApptId.slice(0, 8).toUpperCase()}`
    : '—'

  const certDate = appointment
    ? new Date(appointment.startsAt).toLocaleDateString(isAr ? 'ar-MA' : 'fr-MA', {
        day: 'numeric', month: 'long', year: 'numeric',
      })
    : new Date().toLocaleDateString(isAr ? 'ar-MA' : 'fr-MA', {
        day: 'numeric', month: 'long', year: 'numeric',
      })

  const patientDob = patient.dateOfBirth
    ? new Date(patient.dateOfBirth).toLocaleDateString(isAr ? 'ar-MA' : 'fr-MA', {
        day: 'numeric', month: 'long', year: 'numeric',
      })
    : '—'

  const age = patient.dateOfBirth
    ? Math.floor((Date.now() - new Date(patient.dateOfBirth).getTime()) / (365.25 * 24 * 3600 * 1000))
    : null

  function buildPrintHTML() {
    const clinicName    = settings?.clinicName ?? 'Smart Clinic'
    const clinicAddress = settings?.address    ?? ''
    const clinicPhone   = settings?.phone      ?? ''
    const clinicEmail   = settings?.email      ?? ''

    const dir = isAr ? 'rtl' : 'ltr'
    const fontFamily = isAr
      ? "'Cairo', 'Arial', sans-serif"
      : "'Times New Roman', 'Georgia', serif"

    const genderLabel = patient.gender === 'MALE'
      ? (isAr ? 'ذكر' : 'M')
      : patient.gender === 'FEMALE'
        ? (isAr ? 'أنثى' : 'F')
        : '—'

    return `<!DOCTYPE html>
<html dir="${dir}" lang="${isAr ? 'ar' : 'fr'}">
<head>
  <meta charset="UTF-8" />
  <title>${isAr ? 'شهادة طبية' : 'Certificat Médical'}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: ${fontFamily};
      font-size: 13px;
      color: #1a1a1a;
      background: white;
      padding: 20mm 22mm;
      line-height: 1.6;
    }

    /* ── letterhead ── */
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 6mm;
      padding-bottom: 4mm;
      border-bottom: 2px solid #1e3a5f;
    }
    .clinic-name {
      font-size: 20px;
      font-weight: 700;
      color: #1e3a5f;
      letter-spacing: 0.5px;
    }
    .clinic-meta {
      font-size: 11px;
      color: #555;
      text-align: ${isAr ? 'left' : 'right'};
      line-height: 1.8;
    }

    /* ── title ── */
    .cert-title {
      text-align: center;
      margin: 6mm 0 8mm;
    }
    .cert-title h1 {
      font-size: 22px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 2px;
      color: #1e3a5f;
      border-top: 1px solid #ccc;
      border-bottom: 1px solid #ccc;
      padding: 3mm 0;
      display: inline-block;
    }

    /* ── meta row ── */
    .meta-row {
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      color: #666;
      margin-bottom: 8mm;
    }

    /* ── body text ── */
    .body-text {
      margin-bottom: 6mm;
      font-size: 13.5px;
    }
    .body-text strong { color: #1e3a5f; }

    /* ── patient table ── */
    .patient-table {
      width: 100%;
      border-collapse: collapse;
      margin: 5mm 0 7mm;
      font-size: 13px;
    }
    .patient-table td {
      padding: 2.5mm 3mm;
      border: 1px solid #ddd;
    }
    .patient-table td:first-child {
      width: 38%;
      font-weight: 600;
      background: #f4f7fb;
      color: #1e3a5f;
    }

    /* ── purpose ── */
    .purpose-box {
      border: 1px solid #ddd;
      border-radius: 3px;
      padding: 4mm;
      min-height: 28mm;
      margin-bottom: 10mm;
      font-size: 13px;
      background: #fafafa;
      white-space: pre-wrap;
    }

    /* ── signature ── */
    .signature-section {
      display: flex;
      justify-content: ${isAr ? 'flex-start' : 'flex-end'};
      margin-top: 10mm;
    }
    .signature-box {
      text-align: center;
      width: 65mm;
    }
    .signature-box .sig-name {
      font-weight: 700;
      font-size: 14px;
      color: #1e3a5f;
    }
    .signature-box .sig-spec {
      font-size: 12px;
      color: #555;
      margin-bottom: 12mm;
    }
    .signature-line {
      border-top: 1px solid #333;
      padding-top: 2mm;
      font-size: 11px;
      color: #777;
    }

    /* ── footer ── */
    .footer {
      margin-top: 14mm;
      padding-top: 3mm;
      border-top: 1px solid #ddd;
      font-size: 10px;
      color: #999;
      text-align: center;
    }

    @media print {
      body { padding: 15mm 18mm; }
    }
  </style>
</head>
<body>

  <!-- Letterhead -->
  <div class="header">
    <div>
      <div class="clinic-name">${clinicName}</div>
    </div>
    <div class="clinic-meta">
      ${clinicAddress ? `<div>${clinicAddress}</div>` : ''}
      ${clinicPhone   ? `<div>${isAr ? 'هاتف' : 'Tél'}: ${clinicPhone}</div>` : ''}
      ${clinicEmail   ? `<div>${isAr ? 'بريد' : 'Email'}: ${clinicEmail}</div>` : ''}
    </div>
  </div>

  <!-- Title -->
  <div class="cert-title">
    <h1>${isAr ? 'شهادة طبية' : 'Certificat Médical'}</h1>
  </div>

  <!-- Meta -->
  <div class="meta-row">
    <span>${isAr ? 'رقم' : 'N°'}: <strong>${certNo}</strong></span>
    <span>${isAr ? 'بتاريخ' : 'Le'}: <strong>${certDate}</strong></span>
  </div>

  <!-- Doctor paragraph -->
  <div class="body-text">
    ${isAr
      ? `أنا الطبيب/الطبيبة الموقع(ة) أدناه، <strong>د. ${doctorName}</strong>، اختصاصي(ة) في <strong>${specialization || '—'}</strong>،`
      : `Je soussigné(e), <strong>Dr ${doctorName}</strong>, spécialiste en <strong>${specialization || '—'}</strong>,`
    }
    <br />
    ${isAr
      ? `أشهد بأنني قمت بفحص المريض(ة):`
      : `certifie avoir examiné ce jour le(la) patient(e) :`
    }
  </div>

  <!-- Patient table -->
  <table class="patient-table">
    <tr>
      <td>${isAr ? 'الاسم الكامل' : 'Nom et prénom'}</td>
      <td><strong>${patient.fullName}</strong></td>
    </tr>
    <tr>
      <td>${isAr ? 'تاريخ الميلاد' : 'Date de naissance'}</td>
      <td>${patientDob}${age != null ? ` (${age} ${isAr ? 'سنة' : 'ans'})` : ''}</td>
    </tr>
    <tr>
      <td>${isAr ? 'الجنس' : 'Sexe'}</td>
      <td>${genderLabel}</td>
    </tr>
    ${patient.phone ? `<tr><td>${isAr ? 'الهاتف' : 'Téléphone'}</td><td>${patient.phone}</td></tr>` : ''}
  </table>

  <!-- Purpose -->
  <div class="body-text">
    ${isAr ? 'الغرض من الشهادة / الملاحظات الطبية:' : 'Motif / Observations médicales :'}
  </div>
  <div class="purpose-box">${purpose || (isAr ? '...' : '...')}</div>

  <!-- Signature -->
  <div class="signature-section">
    <div class="signature-box">
      <div class="sig-name">د. ${doctorName}</div>
      <div class="sig-spec">${specialization}</div>
      <div class="signature-line">${isAr ? 'الختم والتوقيع' : 'Cachet et signature'}</div>
    </div>
  </div>

  <!-- Footer -->
  <div class="footer">
    ${certNo} — ${clinicName}${clinicAddress ? ' — ' + clinicAddress : ''}
  </div>

</body>
</html>`
  }

  function handlePrint() {
    const html = buildPrintHTML()
    const win = window.open('', '_blank', 'width=820,height=1100')
    if (!win) return
    win.document.write(html)
    win.document.close()
    win.focus()
    setTimeout(() => { win.print() }, 500)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl max-h-[92vh] flex flex-col">

        {/* Modal header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center">
              <FileText className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="font-semibold text-gray-900">{t('certificate.title')}</h2>
              <p className="text-xs text-gray-500">{patient.fullName}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Form */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">

          {/* Appointment picker */}
          {patient.appointments?.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">{t('certificate.appointment')}</label>
              <select
                value={selectedApptId}
                onChange={e => setSelectedApptId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('certificate.noAppointment')}</option>
                {patient.appointments.map((a: any) => (
                  <option key={a.id} value={a.id}>
                    {new Date(a.startsAt).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })}
                    {' — '}{t('common.dr')} {a.doctor.user.fullName}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Purpose */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">{t('certificate.purpose')}</label>
            <textarea
              value={purpose}
              onChange={e => setPurpose(e.target.value)}
              rows={4}
              placeholder={t('certificate.purposePlaceholder')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          {/* Preview card */}
          <div className="border border-gray-200 rounded-xl overflow-hidden">
            <div className="bg-gray-50 px-4 py-2 border-b border-gray-200">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('certificate.preview')}</p>
            </div>
            <div className="p-5 space-y-3 text-sm text-gray-700 bg-white" style={{ fontFamily: "'Times New Roman', serif" }}>
              <div className="text-center">
                <p className="text-lg font-bold text-blue-900 tracking-wider uppercase border-b border-t border-gray-300 py-1 inline-block px-4">
                  {t('certificate.docTitle')}
                </p>
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>{certNo}</span>
                <span>{certDate}</span>
              </div>
              {doctorName && (
                <p>
                  <strong>Dr. {doctorName}</strong>
                  {specialization && ` — ${specialization}`}
                </p>
              )}
              <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
                <div><span className="text-gray-400">{t('certificate.patient')}: </span><strong>{patient.fullName}</strong></div>
                {patientDob !== '—' && <div><span className="text-gray-400">{t('certificate.dob')}: </span>{patientDob}</div>}
                {patient.gender && <div><span className="text-gray-400">{t('certificate.gender')}: </span>{t(`patients.${patient.gender.toLowerCase()}`)}</div>}
              </div>
              {purpose && (
                <div className="bg-gray-50 rounded-lg p-3 text-xs text-gray-600 whitespace-pre-wrap border border-gray-200">
                  {purpose}
                </div>
              )}
              <div className="flex justify-end pt-2">
                <div className="text-center text-xs text-gray-500 border-t border-gray-300 pt-2 w-40">
                  <p className="font-semibold text-gray-800">Dr. {doctorName}</p>
                  <p>{t('certificate.stamp')}</p>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            {t('common.cancel')}
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors shadow-sm"
          >
            <Printer className="w-4 h-4" />
            {t('certificate.print')}
          </button>
        </div>

      </div>
    </div>
  )
}
