import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import toast from 'react-hot-toast'
import { Loader2, Building2, DollarSign, Clock, Info } from 'lucide-react'
import { useTranslation } from 'react-i18next'

function Section({ icon: Icon, title, children }: { icon: any; title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100">
        <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center">
          <Icon className="w-4 h-4 text-blue-600" />
        </div>
        <h2 className="font-semibold text-gray-900">{title}</h2>
      </div>
      <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {children}
      </div>
    </div>
  )
}

function Field({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div className={full ? 'sm:col-span-2' : ''}>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      {children}
    </div>
  )
}

const INPUT = 'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

export default function SettingsPage() {
  const { t } = useTranslation()
  const qc = useQueryClient()

  const { data: settings, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: () => api.get('/settings').then(r => r.data),
  })

  const [form, setForm] = useState({
    clinicName:             '',
    phone:                  '',
    email:                  '',
    address:                '',
    currency:               'MAD',
    defaultConsultationFee: '',
    defaultSlotMinutes:     '30',
    workdayStart:           '08:00',
    workdayEnd:             '18:00',
  })

  useEffect(() => {
    if (!settings) return
    setForm({
      clinicName:             settings.clinicName             ?? '',
      phone:                  settings.phone                  ?? '',
      email:                  settings.email                  ?? '',
      address:                settings.address                ?? '',
      currency:               settings.currency               ?? 'MAD',
      defaultConsultationFee: settings.defaultConsultationFee != null
        ? String(Number(settings.defaultConsultationFee).toFixed(0)) : '',
      defaultSlotMinutes:     String(settings.defaultSlotMinutes ?? 30),
      workdayStart:           settings.workdayStart           ?? '08:00',
      workdayEnd:             settings.workdayEnd             ?? '18:00',
    })
  }, [settings])

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  const save = useMutation({
    mutationFn: () => api.put('/settings', {
      clinicName:             form.clinicName   || undefined,
      phone:                  form.phone        || null,
      email:                  form.email        || null,
      address:                form.address      || null,
      currency:               form.currency     || 'MAD',
      defaultConsultationFee: form.defaultConsultationFee || null,
      defaultSlotMinutes:     Number(form.defaultSlotMinutes) || 30,
      workdayStart:           form.workdayStart || '08:00',
      workdayEnd:             form.workdayEnd   || '18:00',
    }),
    onSuccess: () => {
      toast.success(t('settings.saved'))
      qc.invalidateQueries({ queryKey: ['settings'] })
    },
    onError: (err: any) => toast.error(err.response?.data?.error ?? t('settings.saveFailed')),
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('settings.title')}</h1>
        <p className="text-sm text-gray-500 mt-0.5">{t('settings.subtitle')}</p>
      </div>

      {/* Clinic Info */}
      <Section icon={Building2} title={t('settings.clinicInfo')}>
        <Field label={t('settings.clinicName')} full>
          <input value={form.clinicName} onChange={e => set('clinicName', e.target.value)}
            className={INPUT} placeholder="Smart Clinic" />
        </Field>
        <Field label={t('settings.phone')}>
          <input value={form.phone} onChange={e => set('phone', e.target.value)}
            className={INPUT} placeholder="+212 5XX-XXXXXX" />
        </Field>
        <Field label={t('settings.email')}>
          <input type="email" value={form.email} onChange={e => set('email', e.target.value)}
            className={INPUT} placeholder="clinic@example.com" />
        </Field>
        <Field label={t('settings.address')} full>
          <input value={form.address} onChange={e => set('address', e.target.value)}
            className={INPUT} placeholder="123 Rue Mohamed V, Casablanca" />
        </Field>
      </Section>

      {/* Billing & Scheduling */}
      <Section icon={DollarSign} title={t('settings.billingDefaults')}>
        <Field label={t('settings.currency')}>
          <select value={form.currency} onChange={e => set('currency', e.target.value)} className={INPUT}>
            <option value="MAD">MAD — Dirham marocain</option>
            <option value="USD">USD — US Dollar</option>
            <option value="EUR">EUR — Euro</option>
            <option value="GBP">GBP — British Pound</option>
          </select>
        </Field>
        <Field label={t('settings.defaultFee')}>
          <input type="number" min="0" value={form.defaultConsultationFee}
            onChange={e => set('defaultConsultationFee', e.target.value)}
            className={INPUT} placeholder="150" />
        </Field>
        <Field label={t('settings.defaultSlot')}>
          <select value={form.defaultSlotMinutes} onChange={e => set('defaultSlotMinutes', e.target.value)} className={INPUT}>
            <option value="15">15</option>
            <option value="20">20</option>
            <option value="30">30</option>
            <option value="45">45</option>
            <option value="60">60</option>
          </select>
        </Field>
      </Section>

      {/* Working Hours */}
      <Section icon={Clock} title={t('settings.workingHours')}>
        <Field label={t('settings.workdayStart')}>
          <input type="time" value={form.workdayStart} onChange={e => set('workdayStart', e.target.value)}
            className={INPUT} />
        </Field>
        <Field label={t('settings.workdayEnd')}>
          <input type="time" value={form.workdayEnd} onChange={e => set('workdayEnd', e.target.value)}
            className={INPUT} />
        </Field>
        <div className="sm:col-span-2 flex items-start gap-2 text-xs text-gray-500 bg-blue-50 rounded-lg px-3 py-2.5">
          <Info className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
          <span>{t('settings.workingHoursNote')}</span>
        </div>
      </Section>

      {/* Save */}
      <div className="flex justify-end">
        <button onClick={() => save.mutate()} disabled={save.isPending}
          className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-semibold rounded-lg transition-colors">
          {save.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
          {save.isPending ? t('settings.saving') : t('settings.save')}
        </button>
      </div>

    </div>
  )
}
