import { useState, useEffect, useRef } from 'react'
import { api } from '../api/client'
import { useTranslation } from 'react-i18next'
import { Mic, MicOff, Loader2, X, Volume2 } from 'lucide-react'

const SR: any = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition

type State = 'idle' | 'listening' | 'thinking' | 'speaking' | 'error'

export default function VoiceAssistant() {
  const { i18n } = useTranslation()
  const isAr = i18n.language === 'ar'

  const [state, setState]       = useState<State>('idle')
  const [transcript, setTranscript] = useState('')
  const [answer, setAnswer]     = useState('')
  const [error, setError]       = useState('')
  const [open, setOpen]         = useState(false)

  const recogRef = useRef<any>(null)

  useEffect(() => () => {
    recogRef.current?.abort()
    window.speechSynthesis?.cancel()
  }, [])

  // Hide if browser has no SpeechRecognition
  if (!SR) return null

  function reset() {
    setState('idle')
    setTranscript('')
    setAnswer('')
    setError('')
  }

  function dismiss() {
    recogRef.current?.abort()
    window.speechSynthesis?.cancel()
    setOpen(false)
    reset()
  }

  async function ask(text: string) {
    setState('thinking')
    try {
      const { data } = await api.post('/ai/voice-query', {
        query:    text,
        language: isAr ? 'ar' : 'en',
      })
      setAnswer(data.answer)
      speak(data.answer)
    } catch (err: any) {
      const msg = err.response?.data?.error ?? 'Request failed'
      setError(msg)
      setState('error')
    }
  }

  function speak(text: string) {
    const synth = window.speechSynthesis
    if (!synth) { setState('idle'); return }

    synth.cancel()
    const utt  = new SpeechSynthesisUtterance(text)
    utt.lang   = isAr ? 'ar-SA' : 'fr-FR'
    utt.rate   = 0.95
    utt.onstart = () => setState('speaking')
    utt.onend   = () => setState('idle')
    utt.onerror = () => setState('idle')
    synth.speak(utt)
  }

  function startListening() {
    if (!open) setOpen(true)
    reset()
    setState('listening')
    setTranscript('')

    const recog = new SR()
    recog.lang            = isAr ? 'ar-SA' : 'fr-FR'
    recog.continuous      = false
    recog.interimResults  = true

    recog.onresult = (e: any) => {
      const interim = Array.from(e.results as any[])
        .map((r: any) => r[0].transcript)
        .join('')
      setTranscript(interim)
      if (e.results[e.results.length - 1].isFinal) {
        recogRef.current?.stop()
        ask(interim)
      }
    }

    recog.onerror = () => setState('idle')
    recog.onend   = () => {
      if (state === 'listening') setState('idle')
    }

    recogRef.current = recog
    recog.start()
  }

  function stopListening() {
    recogRef.current?.stop()
    setState('idle')
  }

  const stateConfig = {
    idle:      { ring: 'bg-violet-600 hover:bg-violet-700 shadow-violet-200', icon: <Mic className="w-6 h-6" /> },
    listening: { ring: 'bg-red-500 shadow-red-200 animate-pulse',             icon: <MicOff className="w-6 h-6" /> },
    thinking:  { ring: 'bg-amber-500 shadow-amber-200',                        icon: <Loader2 className="w-6 h-6 animate-spin" /> },
    speaking:  { ring: 'bg-emerald-500 shadow-emerald-200',                    icon: <Volume2 className="w-6 h-6" /> },
    error:     { ring: 'bg-red-400 shadow-red-200',                            icon: <Mic className="w-6 h-6" /> },
  }

  const cfg = stateConfig[state]

  return (
    <div className={`fixed bottom-6 ${isAr ? 'left-6' : 'right-6'} z-50 flex flex-col items-end gap-3`}>

      {/* Response / status bubble */}
      {open && (
        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 w-72 overflow-hidden">
          {/* header */}
          <div className="flex items-center justify-between px-4 py-3 bg-violet-600 text-white">
            <span className="text-sm font-semibold flex items-center gap-2">
              <Mic className="w-4 h-4" />
              AI Assistant
            </span>
            <button onClick={dismiss} className="p-0.5 hover:bg-white/20 rounded-full transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-4 py-4 space-y-3 min-h-[80px]">
            {/* Transcript */}
            {transcript && (
              <div className="text-xs text-gray-500 italic border-l-2 border-violet-300 pl-2">
                "{transcript}"
              </div>
            )}

            {/* State label */}
            {state === 'listening' && (
              <div className="flex items-center gap-2 text-sm text-red-600">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                Listening...
              </div>
            )}
            {state === 'thinking' && (
              <div className="flex items-center gap-2 text-sm text-amber-600">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Thinking...
              </div>
            )}

            {/* Answer */}
            {answer && (
              <div className="text-sm text-gray-800 leading-relaxed bg-violet-50 rounded-xl px-3 py-2.5 border border-violet-100">
                {answer}
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="text-sm text-red-600 bg-red-50 rounded-xl px-3 py-2.5 border border-red-100">
                {error}
              </div>
            )}

            {/* Idle hint */}
            {state === 'idle' && !answer && !error && (
              <p className="text-xs text-gray-400 text-center py-2">
                Click the mic and ask anything about appointments or schedules.
              </p>
            )}
          </div>

          {/* Ask again button after answer */}
          {(state === 'idle' || state === 'error') && (answer || error) && (
            <div className="px-4 pb-4">
              <button
                onClick={startListening}
                className="w-full py-2 text-xs font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 rounded-lg transition-colors"
              >
                Ask another question
              </button>
            </div>
          )}
        </div>
      )}

      {/* Floating mic button */}
      <button
        onClick={state === 'listening' ? stopListening : startListening}
        className={`w-14 h-14 rounded-full flex items-center justify-center text-white shadow-lg transition-all duration-200 ${cfg.ring}`}
        title="Voice Assistant"
      >
        {cfg.icon}
      </button>
    </div>
  )
}
