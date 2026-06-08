import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client'
import { useTranslation } from 'react-i18next'
import { Receipt, Loader2, Download, X } from 'lucide-react'
import { exportToCSV } from '../../utils/exportCSV'
import InvoiceModal from '../../components/InvoiceModal'

const STATUS_COLORS: Record<string, string> = {
  PAID:      'bg-emerald-50 text-emerald-700',
  UNPAID:    'bg-amber-50 text-amber-700',
  CANCELLED: 'bg-gray-100 text-gray-500',
}

export default function InvoicesPage() {
  const { t, i18n } = useTranslation()
  const [statusFilter, setStatusFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string | null>(null)

  const params = new URLSearchParams()
  if (statusFilter) params.set('status', statusFilter)
  if (dateFrom)     params.set('dateFrom', dateFrom)
  if (dateTo)       params.set('dateTo', dateTo)

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ['invoices', statusFilter, dateFrom, dateTo],
    queryFn: () => api.get(`/invoices?${params.toString()}`).then(r => r.data),
  })

  const currency = invoices[0]?.currency ?? 'MAD'
  const paid     = (invoices as any[]).filter(i => i.status === 'PAID')
  const unpaid   = (invoices as any[]).filter(i => i.status === 'UNPAID')
  const revenue  = paid.reduce((sum, i) => sum + Number(i.amount), 0)
  const hasFilters = statusFilter || dateFrom || dateTo

  function clearFilters() {
    setStatusFilter('')
    setDateFrom('')
    setDateTo('')
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('invoices.title')}</h1>
          <p className="text-sm text-gray-500 mt-0.5">{t('invoices.subtitle')}</p>
        </div>
        <button
          onClick={() => exportToCSV(
            'invoices',
            ['Invoice No.', 'Patient', 'Doctor', 'Date', 'Amount', 'Currency', 'Status'],
            (invoices as any[]).map(inv => [
              `INV-${inv.id.slice(0, 8).toUpperCase()}`,
              inv.appointment.patient.fullName,
              inv.appointment.doctor.user.fullName,
              new Date(inv.appointment.startsAt).toLocaleDateString(),
              Number(inv.amount).toFixed(2),
              inv.currency,
              inv.status,
            ])
          )}
          disabled={(invoices as any[]).length === 0}
          className="flex items-center gap-2 border border-gray-300 hover:bg-gray-50 disabled:opacity-40 text-gray-700 text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label={t('invoices.totalInvoices')} value={(invoices as any[]).length} />
        <StatCard label={t('invoices.paid')}          value={paid.length}   color="emerald" />
        <StatCard label={t('invoices.unpaid')}        value={unpaid.length} color="amber" />
        <StatCard label={t('invoices.revenue')}       value={`${revenue.toFixed(2)} ${currency}`} color="blue" />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">{t('invoices.allStatuses')}</option>
          <option value="PAID">{t('invoice.PAID')}</option>
          <option value="UNPAID">{t('invoice.UNPAID')}</option>
          <option value="CANCELLED">{t('invoice.CANCELLED')}</option>
        </select>
        <input
          type="date"
          value={dateFrom}
          onChange={e => setDateFrom(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <input
          type="date"
          value={dateTo}
          onChange={e => setDateTo(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        {hasFilters && (
          <button
            onClick={clearFilters}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 border border-gray-300 rounded-lg px-3 py-2 transition-colors"
          >
            <X className="w-3.5 h-3.5" /> {t('invoices.clearFilters')}
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
          </div>
        ) : (invoices as any[]).length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <Receipt className="w-10 h-10 mx-auto mb-3 opacity-50" />
            <p>{t('invoices.noInvoices')}</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-start px-6 py-3 font-medium text-gray-600">{t('invoices.colInvoiceNo')}</th>
                <th className="text-start px-6 py-3 font-medium text-gray-600">{t('invoices.colPatient')}</th>
                <th className="text-start px-6 py-3 font-medium text-gray-600">{t('invoices.colDoctor')}</th>
                <th className="text-start px-6 py-3 font-medium text-gray-600">{t('invoices.colDate')}</th>
                <th className="text-start px-6 py-3 font-medium text-gray-600">{t('invoices.colAmount')}</th>
                <th className="text-start px-6 py-3 font-medium text-gray-600">{t('invoices.colStatus')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(invoices as any[]).map(inv => (
                <tr
                  key={inv.id}
                  onClick={() => setSelectedAppointmentId(inv.appointmentId)}
                  className="hover:bg-blue-50 cursor-pointer transition-colors"
                >
                  <td className="px-6 py-4 font-mono text-gray-700 font-medium">
                    INV-{inv.id.slice(0, 8).toUpperCase()}
                  </td>
                  <td className="px-6 py-4 font-medium text-gray-900">
                    {inv.appointment.patient.fullName}
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {t('common.dr')} {inv.appointment.doctor.user.fullName}
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {new Date(inv.appointment.startsAt).toLocaleDateString(
                      i18n.language === 'ar' ? 'ar-MA' : 'fr-MA',
                      { day: 'numeric', month: 'short', year: 'numeric' }
                    )}
                  </td>
                  <td className="px-6 py-4 font-semibold text-gray-900">
                    {Number(inv.amount).toFixed(2)} {inv.currency}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[inv.status] ?? 'bg-gray-100 text-gray-500'}`}>
                      {t(`invoice.${inv.status}`)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selectedAppointmentId && (
        <InvoiceModal
          appointmentId={selectedAppointmentId}
          onClose={() => setSelectedAppointmentId(null)}
        />
      )}
    </div>
  )
}

function StatCard({ label, value, color }: {
  label: string
  value: string | number
  color?: 'emerald' | 'amber' | 'blue'
}) {
  const colorMap = { emerald: 'text-emerald-700', amber: 'text-amber-700', blue: 'text-blue-700' }
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <p className="text-xs text-gray-500 font-medium uppercase tracking-wide mb-1">{label}</p>
      <p className={`text-2xl font-bold ${color ? colorMap[color] : 'text-gray-900'}`}>{value}</p>
    </div>
  )
}
