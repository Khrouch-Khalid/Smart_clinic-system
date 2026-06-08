import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import { useTranslation } from 'react-i18next'
import { X, Printer, Receipt, CheckCircle2, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

interface Props {
  appointmentId: string
  onClose: () => void
}

export default function InvoiceModal({ appointmentId, onClose }: Props) {
  const { t, i18n } = useTranslation()
  const qc = useQueryClient()
  const isAr = i18n.language === 'ar'
  const [generated, setGenerated] = useState(false)

  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => api.get('/settings').then(r => r.data),
    staleTime: 5 * 60_000,
  })

  // Get or create the invoice
  const { data: invoice, isLoading } = useQuery({
    queryKey: ['invoice', appointmentId],
    queryFn: () =>
      api.post(`/invoices/appointment/${appointmentId}`).then(r => { setGenerated(true); return r.data }),
    staleTime: 0,
  })

  const togglePaid = useMutation({
    mutationFn: () =>
      api.patch(`/invoices/${invoice.id}/status`, {
        status: invoice.status === 'PAID' ? 'UNPAID' : 'PAID',
      }),
    onSuccess: () => {
      toast.success(invoice.status === 'PAID' ? t('invoice.markUnpaid') : t('invoice.markPaid'))
      qc.invalidateQueries({ queryKey: ['invoice', appointmentId] })
      qc.invalidateQueries({ queryKey: ['appt-table'] })
      qc.invalidateQueries({ queryKey: ['appt-day'] })
    },
    onError: () => toast.error('Failed to update status'),
  })

  function buildPrintHTML() {
    const clinicName    = settings?.clinicName ?? 'Smart Clinic'
    const clinicAddress = settings?.address    ?? ''
    const clinicPhone   = settings?.phone      ?? ''
    const clinicEmail   = settings?.email      ?? ''
    const currency      = invoice.currency ?? settings?.currency ?? 'MAD'

    const appt        = invoice.appointment
    const patientName = appt.patient.fullName
    const doctorName  = appt.doctor.user.fullName
    const spec        = appt.doctor.specialization ?? ''
    const amount      = Number(invoice.amount).toFixed(2)
    const invoiceNo   = `INV-${invoice.id.slice(0, 8).toUpperCase()}`
    const apptDate    = new Date(appt.startsAt).toLocaleDateString(isAr ? 'ar-MA' : 'fr-MA', {
      day: 'numeric', month: 'long', year: 'numeric',
    })
    const isPaid      = invoice.status === 'PAID'
    const dir         = isAr ? 'rtl' : 'ltr'
    const font        = isAr ? "'Cairo','Arial',sans-serif" : "'Arial','Helvetica',sans-serif"

    return `<!DOCTYPE html>
<html dir="${dir}" lang="${isAr ? 'ar' : 'fr'}">
<head>
  <meta charset="UTF-8"/>
  <title>${isAr ? 'فاتورة' : 'Facture'} ${invoiceNo}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap');
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:${font};font-size:13px;color:#1a1a1a;background:#fff;padding:20mm 22mm;line-height:1.6}
    .header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8mm;padding-bottom:5mm;border-bottom:2px solid #1e3a5f}
    .clinic-name{font-size:20px;font-weight:700;color:#1e3a5f}
    .clinic-meta{font-size:11px;color:#555;text-align:${isAr ? 'left' : 'right'};line-height:1.9}
    .title-row{display:flex;justify-content:space-between;align-items:center;margin-bottom:7mm}
    .invoice-title{font-size:24px;font-weight:700;color:#1e3a5f;text-transform:uppercase;letter-spacing:1px}
    .invoice-meta{font-size:11px;color:#666;text-align:${isAr ? 'left' : 'right'};line-height:1.9}
    .parties{display:grid;grid-template-columns:1fr 1fr;gap:6mm;margin-bottom:8mm}
    .party-box{background:#f4f7fb;border-radius:4px;padding:4mm}
    .party-label{font-size:10px;font-weight:700;color:#1e3a5f;text-transform:uppercase;letter-spacing:.5px;margin-bottom:2mm}
    .party-name{font-size:13px;font-weight:600;color:#111}
    .party-sub{font-size:11px;color:#666;margin-top:1mm}
    table{width:100%;border-collapse:collapse;margin-bottom:6mm}
    thead tr{background:#1e3a5f;color:#fff}
    thead th{padding:3mm 4mm;font-size:12px;font-weight:600;text-align:${isAr ? 'right' : 'left'}}
    tbody td{padding:3mm 4mm;border-bottom:1px solid #eee;font-size:13px}
    tbody tr:last-child td{border-bottom:none}
    .totals{display:flex;justify-content:${isAr ? 'flex-start' : 'flex-end'};margin-bottom:8mm}
    .totals-box{width:65mm}
    .totals-row{display:flex;justify-content:space-between;padding:2mm 0;font-size:13px;border-bottom:1px solid #eee}
    .totals-row.grand{font-weight:700;font-size:15px;color:#1e3a5f;border-bottom:none;border-top:2px solid #1e3a5f;margin-top:1mm;padding-top:3mm}
    .status-badge{display:inline-block;padding:2mm 5mm;border-radius:3px;font-size:13px;font-weight:700;${isPaid ? 'background:#dcfce7;color:#15803d' : 'background:#fef9c3;color:#92400e'}}
    .footer{margin-top:12mm;padding-top:3mm;border-top:1px solid #ddd;font-size:10px;color:#aaa;text-align:center}
    @media print{body{padding:15mm 18mm}}
  </style>
</head>
<body>
  <div class="header">
    <div><div class="clinic-name">${clinicName}</div></div>
    <div class="clinic-meta">
      ${clinicAddress ? `<div>${clinicAddress}</div>` : ''}
      ${clinicPhone   ? `<div>${isAr ? 'هاتف' : 'Tél'}: ${clinicPhone}</div>` : ''}
      ${clinicEmail   ? `<div>${isAr ? 'بريد' : 'Email'}: ${clinicEmail}</div>` : ''}
    </div>
  </div>

  <div class="title-row">
    <div class="invoice-title">${isAr ? 'فاتورة' : 'Facture'}</div>
    <div class="invoice-meta">
      <div><strong>${invoiceNo}</strong></div>
      <div>${isAr ? 'التاريخ' : 'Date'}: ${apptDate}</div>
      <div class="status-badge">${isPaid ? (isAr ? 'مدفوعة ✓' : 'Payée ✓') : (isAr ? 'غير مدفوعة' : 'Non payée')}</div>
    </div>
  </div>

  <div class="parties">
    <div class="party-box">
      <div class="party-label">${isAr ? 'المريض' : 'Patient'}</div>
      <div class="party-name">${patientName}</div>
      ${appt.patient.phone ? `<div class="party-sub">${appt.patient.phone}</div>` : ''}
      ${appt.patient.email ? `<div class="party-sub">${appt.patient.email}</div>` : ''}
    </div>
    <div class="party-box">
      <div class="party-label">${isAr ? 'الطبيب' : 'Médecin'}</div>
      <div class="party-name">${isAr ? 'د.' : 'Dr'} ${doctorName}</div>
      ${spec ? `<div class="party-sub">${spec}</div>` : ''}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>${isAr ? 'الوصف' : 'Description'}</th>
        <th style="text-align:center">${isAr ? 'الكمية' : 'Qté'}</th>
        <th style="text-align:${isAr ? 'left' : 'right'}">${isAr ? 'سعر الوحدة' : 'Prix unit.'}</th>
        <th style="text-align:${isAr ? 'left' : 'right'}">${isAr ? 'الإجمالي' : 'Total'}</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>${isAr ? 'استشارة طبية' : 'Consultation médicale'}${appt.reason ? ` — ${appt.reason}` : ''}</td>
        <td style="text-align:center">1</td>
        <td style="text-align:${isAr ? 'left' : 'right'}">${amount} ${currency}</td>
        <td style="text-align:${isAr ? 'left' : 'right'}"><strong>${amount} ${currency}</strong></td>
      </tr>
    </tbody>
  </table>

  <div class="totals">
    <div class="totals-box">
      <div class="totals-row grand">
        <span>${isAr ? 'المجموع الكلي' : 'Total général'}</span>
        <span>${amount} ${currency}</span>
      </div>
    </div>
  </div>

  <div class="footer">${invoiceNo} — ${clinicName}${clinicAddress ? ' — ' + clinicAddress : ''}</div>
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
    setTimeout(() => win.print(), 500)
  }

  const isPaid = invoice?.status === 'PAID'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl flex flex-col max-h-[90vh]">

        {/* header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-indigo-50 rounded-lg flex items-center justify-center">
              <Receipt className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h2 className="font-semibold text-gray-900">{t('invoice.title')}</h2>
              {invoice && (
                <p className="text-xs text-gray-500">INV-{invoice.id.slice(0, 8).toUpperCase()}</p>
              )}
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <Loader2 className="w-7 h-7 animate-spin text-indigo-400" />
              <p className="text-sm text-gray-500">{t('invoice.generating')}</p>
            </div>
          ) : invoice ? (
            <div className="space-y-4">

              {/* status badge */}
              <div className="flex items-center justify-between">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold ${
                  isPaid ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                }`}>
                  {isPaid && <CheckCircle2 className="w-4 h-4" />}
                  {t(`invoice.${invoice.status}`)}
                </span>
                {generated && (
                  <span className="text-xs text-gray-400">
                    {new Date(invoice.appointment.startsAt).toLocaleDateString([], {
                      day: 'numeric', month: 'short', year: 'numeric',
                    })}
                  </span>
                )}
              </div>

              {/* summary card */}
              <div className="bg-gray-50 rounded-xl p-4 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">{t('invoice.patient')}</span>
                  <span className="font-medium text-gray-900">{invoice.appointment.patient.fullName}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">{t('invoice.doctor')}</span>
                  <span className="font-medium text-gray-900">{t('common.dr')} {invoice.appointment.doctor.user.fullName}</span>
                </div>
                <div className="border-t border-gray-200 pt-3 flex justify-between items-center">
                  <span className="text-sm text-gray-500">{t('invoice.consultation')}</span>
                  <span className="text-lg font-bold text-gray-900">
                    {Number(invoice.amount).toFixed(2)} {invoice.currency}
                  </span>
                </div>
              </div>

            </div>
          ) : null}
        </div>

        {/* footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex flex-col gap-2 shrink-0">
          {invoice && (
            <button
              onClick={() => togglePaid.mutate()}
              disabled={togglePaid.isPending}
              className={`w-full py-2 rounded-lg text-sm font-semibold transition-colors ${
                isPaid
                  ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {togglePaid.isPending
                ? <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                : isPaid ? t('invoice.markUnpaid') : t('invoice.markPaid')
              }
            </button>
          )}
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="flex-1 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
            >
              {t('common.cancel')}
            </button>
            <button
              onClick={handlePrint}
              disabled={!invoice}
              className="flex-1 flex items-center justify-center gap-2 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors"
            >
              <Printer className="w-4 h-4" />
              {t('invoice.print')}
            </button>
          </div>
        </div>

      </div>
    </div>
  )
}
