import { useState } from 'react'
import { api } from '../api/client'
import { useTranslation } from 'react-i18next'
import { Sparkles, Loader2, AlertTriangle } from 'lucide-react'
import toast from 'react-hot-toast'

interface Props {
  symptoms: string
  reason?: string
  patientAge?: number | null
  patientGender?: string
  onSuggest: (result: { diagnosisNotes: string; prescription: string }) => void
}

export default function AISuggestButton({ symptoms, reason, patientAge, patientGender, onSuggest }: Props) {
  const { t, i18n } = useTranslation()
  const [loading, setLoading] = useState(false)
  const [suggested, setSuggested] = useState(false)

  async function handleSuggest() {
    if (!symptoms.trim()) {
      toast(t('ai.noSymptoms'), { icon: '⚠️' })
      return
    }
    setLoading(true)
    setSuggested(false)
    try {
      const { data } = await api.post('/ai/suggest-record', {
        symptoms,
        reason:        reason        || undefined,
        patientAge:    patientAge    ?? undefined,
        patientGender: patientGender || undefined,
        language:      i18n.language === 'ar' ? 'ar' : 'en',
      })
      onSuggest(data)
      setSuggested(true)
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? t('ai.error'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleSuggest}
        disabled={loading || !symptoms.trim()}
        className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all
          bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700
          text-white shadow-sm shadow-violet-200 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading
          ? <><Loader2 className="w-4 h-4 animate-spin" /> {t('ai.suggesting')}</>
          : <><Sparkles className="w-4 h-4" /> {t('ai.suggest')}</>
        }
      </button>

      {suggested && (
        <div className="flex items-start gap-2 px-3 py-2 bg-violet-50 border border-violet-200 rounded-lg text-xs text-violet-700">
          <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0 text-violet-500" />
          {t('ai.banner')}
        </div>
      )}
    </div>
  )
}
