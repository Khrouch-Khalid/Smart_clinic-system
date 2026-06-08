import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { X, Loader2, CalendarClock } from 'lucide-react'
import toast from 'react-hot-toast'
import { api } from '../api/client'

interface Props {
  appointment: {
    id: string
    patientName: string
    doctorId: string
    currentStartsAt: string
  }
  onClose: () => void
}

function localDateStr(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function RescheduleModal({ appointment, onClose }: Props) {
  const qc = useQueryClient()
  const today = localDateStr(new Date())
  const [date, setDate]       = useState(localDateStr(new Date(appointment.currentStartsAt)))
  const [startsAt, setStartsAt] = useState('')

  const { data: slots = [], isLoading: loadingSlots } = useQuery({
    queryKey: ['slots', appointment.doctorId, date],
    queryFn: () => api.get(`/doctors/${appointment.doctorId}/slots?date=${date}`).then(r => r.data),
    enabled: !!date,
  })

  const reschedule = useMutation({
    mutationFn: () => api.patch(`/appointments/${appointment.id}/reschedule`, { startsAt }),
    onSuccess: () => {
      toast.success('Appointment rescheduled')
      qc.invalidateQueries({ queryKey: ['appt-day'] })
      qc.invalidateQueries({ queryKey: ['appt-table'] })
      onClose()
    },
    onError: (err: any) => toast.error(err.response?.data?.error ?? 'Reschedule failed'),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!startsAt) { toast.error('Please select a new time slot'); return }
    reschedule.mutate()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-xl">

        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-blue-600" />
            <h2 className="font-semibold text-gray-900">Reschedule Appointment</h2>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Patient info */}
          <div className="bg-blue-50 rounded-xl px-4 py-3">
            <p className="text-xs text-blue-500 font-medium">Patient</p>
            <p className="text-sm font-semibold text-blue-900">{appointment.patientName}</p>
            <p className="text-xs text-blue-500 mt-0.5">
              Current slot: {new Date(appointment.currentStartsAt).toLocaleString([], {
                weekday: 'short', month: 'short', day: 'numeric',
                hour: '2-digit', minute: '2-digit',
              })}
            </p>
          </div>

          {/* New date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">New Date *</label>
            <input
              required type="date" value={date} min={today}
              onChange={e => { setDate(e.target.value); setStartsAt('') }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Slot picker */}
          {date && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">New Time Slot *</label>
              {loadingSlots ? (
                <div className="flex items-center gap-2 text-sm text-gray-400 py-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading slots...
                </div>
              ) : slots.filter((s: any) => s.available).length === 0 ? (
                <p className="text-sm text-gray-400">No available slots for this date.</p>
              ) : (
                <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
                  {slots.map((slot: any) => (
                    <button
                      key={slot.start} type="button" disabled={!slot.available}
                      onClick={() => setStartsAt(slot.start)}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-all ${
                        startsAt === slot.start
                          ? 'bg-blue-600 text-white border-blue-600'
                          : slot.available
                          ? 'border-gray-200 hover:border-blue-300 hover:bg-blue-50'
                          : 'border-gray-100 text-gray-300 cursor-not-allowed bg-gray-50'
                      }`}
                    >
                      {new Date(slot.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={reschedule.isPending || !startsAt}
              className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-semibold px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition-colors">
              {reschedule.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              {reschedule.isPending ? 'Saving...' : 'Confirm Reschedule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
