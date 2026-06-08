import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { api } from '../../api/client'
import { useAuthStore } from '../../store/auth.store'
import toast from 'react-hot-toast'
import { Users, Loader2, Search, Plus, X, ChevronRight, Download } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { exportToCSV } from '../../utils/exportCSV'

export default function PatientsPage() {
  const { user } = useAuthStore()
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const canCreate = user?.role === 'ADMIN' || user?.role === 'RECEPTIONIST'
  const { t } = useTranslation()
  const navigate = useNavigate()

  const { data: patients = [], isLoading } = useQuery({
    queryKey: ['patients', search],
    queryFn: () => api.get(`/patients${search ? `?search=${search}` : ''}`).then(r => r.data),
  })

  const createPatient = useMutation({
    mutationFn: (data: any) => api.post('/patients', data),
    onSuccess: () => {
      toast.success('Patient created')
      qc.invalidateQueries({ queryKey: ['patients'] })
      setShowModal(false)
    },
    onError: (err: any) => toast.error(err.response?.data?.error ?? 'Failed to create patient'),
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('patients.title')}</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => exportToCSV(
              'patients',
              ['Name', 'Phone', 'Email', 'Gender', 'Date of Birth', 'Address', 'Appointments', 'Registered'],
              patients.map((p: any) => [
                p.fullName,
                p.phone,
                p.email ?? '',
                p.gender ?? '',
                p.dateOfBirth ? new Date(p.dateOfBirth).toLocaleDateString() : '',
                p.address ?? '',
                p._count?.appointments ?? 0,
                new Date(p.createdAt).toLocaleDateString(),
              ])
            )}
            disabled={patients.length === 0}
            className="flex items-center gap-2 border border-gray-300 hover:bg-gray-50 disabled:opacity-40 text-gray-700 text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <Download className="w-4 h-4" /> Export CSV
          </button>
          {canCreate && (
            <button onClick={() => setShowModal(true)}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
              <Plus className="w-4 h-4" /> {t('patients.new')}
            </button>
          )}
        </div>
      </div>

      <div className="relative mb-6 max-w-sm">
        <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input type="text" placeholder={t('patients.searchPlaceholder')} value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full ps-9 pe-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-gray-400" /></div>
        ) : patients.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <Users className="w-10 h-10 mx-auto mb-3 opacity-50" />
            <p>{t('patients.noPatients')}</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-start px-6 py-3 font-medium text-gray-600">{t('patients.colName')}</th>
                <th className="text-start px-6 py-3 font-medium text-gray-600">{t('patients.colPhone')}</th>
                <th className="text-start px-6 py-3 font-medium text-gray-600">{t('patients.colEmail')}</th>
                <th className="text-start px-6 py-3 font-medium text-gray-600">{t('patients.colGender')}</th>
                <th className="text-start px-6 py-3 font-medium text-gray-600">{t('patients.colAppointments')}</th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {patients.map((p: any) => (
                <tr key={p.id}
                  onClick={() => navigate(`/dashboard/patients/${p.id}`)}
                  className="hover:bg-blue-50 cursor-pointer transition-colors">
                  <td className="px-6 py-4 font-medium text-gray-900">{p.fullName}</td>
                  <td className="px-6 py-4 text-gray-600">{p.phone}</td>
                  <td className="px-6 py-4 text-gray-600">{p.email ?? '—'}</td>
                  <td className="px-6 py-4 text-gray-600 capitalize">
                    {p.gender ? t(`patients.${p.gender.toLowerCase()}`) : '—'}
                  </td>
                  <td className="px-6 py-4 text-gray-600">{p._count?.appointments ?? 0}</td>
                  <td className="px-6 py-4 text-gray-400"><ChevronRight className="w-4 h-4" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && <PatientModal onClose={() => setShowModal(false)} onSubmit={d => createPatient.mutate(d)} loading={createPatient.isPending} />}
    </div>
  )
}

function PatientModal({ onClose, onSubmit, loading }: { onClose: () => void; onSubmit: (d: any) => void; loading: boolean }) {
  const [form, setForm] = useState({ fullName: '', phone: '', email: '', dateOfBirth: '', gender: '', address: '' })
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))
  const { t } = useTranslation()

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="font-semibold text-gray-900">{t('patients.modal.title')}</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={e => { e.preventDefault(); onSubmit({ ...form, email: form.email || undefined, dateOfBirth: form.dateOfBirth || undefined, gender: form.gender || undefined, address: form.address || undefined }) }}
          className="p-6 space-y-4">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('patients.modal.fullName')} *</label>
              <input required value={form.fullName} onChange={e => set('fullName', e.target.value)}
                placeholder={t('patients.modal.namePlaceholder')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('patients.modal.phone')} *</label>
              <input required value={form.phone} onChange={e => set('phone', e.target.value)}
                placeholder={t('patients.modal.phonePlaceholder')} minLength={6}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('patients.modal.email')}</label>
                <input type="email" value={form.email} onChange={e => set('email', e.target.value)}
                  placeholder={t('patients.modal.emailPlaceholder')}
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
                  placeholder={t('patients.modal.addressPlaceholder')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50">{t('common.cancel')}</button>
            <button type="submit" disabled={loading}
              className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium px-4 py-2 rounded-lg flex items-center justify-center gap-2">
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? t('patients.modal.submitting') : t('patients.modal.submit')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
