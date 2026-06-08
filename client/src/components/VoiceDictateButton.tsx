import { useState, useEffect, useRef } from 'react'
import { Mic, MicOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'

interface Props {
  onTranscript: (text: string) => void
  disabled?: boolean
}

const SR: any = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition

export default function VoiceDictateButton({ onTranscript, disabled }: Props) {
  const { i18n } = useTranslation()
  const [listening, setListening] = useState(false)
  const recogRef = useRef<any>(null)

  // Cleanup on unmount
  useEffect(() => () => { recogRef.current?.abort() }, [])

  // Not supported — hide silently
  if (!SR) return null

  function toggle() {
    if (listening) {
      recogRef.current?.stop()
      return
    }

    const recog = new SR()
    recog.lang        = i18n.language === 'ar' ? 'ar-SA' : 'fr-FR'
    recog.continuous  = false
    recog.interimResults = false

    recog.onstart  = () => setListening(true)
    recog.onend    = () => setListening(false)
    recog.onerror  = () => setListening(false)

    recog.onresult = (e: any) => {
      const transcript = e.results[0]?.[0]?.transcript
      if (transcript) onTranscript(transcript)
    }

    recogRef.current = recog
    recog.start()
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={disabled}
      title={listening ? 'Stop recording' : 'Dictate'}
      className={`
        flex items-center justify-center w-7 h-7 rounded-full transition-all shrink-0
        ${listening
          ? 'bg-red-500 text-white animate-pulse shadow-md shadow-red-200'
          : 'bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-gray-700'
        }
        disabled:opacity-40 disabled:cursor-not-allowed
      `}
    >
      {listening
        ? <MicOff className="w-3.5 h-3.5" />
        : <Mic    className="w-3.5 h-3.5" />
      }
    </button>
  )
}
