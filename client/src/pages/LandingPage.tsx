import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { api } from '../api/client'
import toast from 'react-hot-toast'
import { Link } from 'react-router-dom'
import {
  Stethoscope, Calendar, Clock, Shield, Loader2,
  MessageCircle, Pill, ClipboardCheck, Phone, Mail,
  ChevronLeft, ChevronRight, MapPin, Star
} from 'lucide-react'

function useClinicSettings() {
  return useQuery({
    queryKey: ['clinic-settings-public'],
    queryFn: () => api.get('/settings').then(r => r.data),
    staleTime: 5 * 60 * 1000,
  })
}

export default function LandingPage() {
  const { data: settings } = useClinicSettings()
  const clinicName = settings?.clinicName ?? 'Smart Clinic'

  return (
    <div className="min-h-screen bg-white font-sans">
      <Navbar clinicName={clinicName} />
      <Hero clinicName={clinicName} />
      <Services />
      <DoctorsSection />
      <StatsSection />
      <BookingSection settings={settings} />
      <Footer clinicName={clinicName} />
    </div>
  )
}

/* ─── NAVBAR ─────────────────────────────────────────────── */
function Navbar({ clinicName }: { clinicName: string }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const links = ['Featured', 'Services', 'About Us', 'Doctors']
  return (
    <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-gray-100 px-6 py-4">
      <div className="max-w-6xl mx-auto flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center">
            <Stethoscope className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold text-gray-900">{clinicName}</span>
        </div>

        {/* Desktop nav */}
        <ul className="hidden md:flex items-center gap-8">
          {links.map(l => (
            <li key={l}>
              <a href={l === 'Services' ? '#services' : l === 'Doctors' ? '#doctors' : '#'} className="text-sm text-gray-600 hover:text-blue-600 transition-colors font-medium">{l}</a>
            </li>
          ))}
        </ul>

        <div className="hidden md:flex items-center gap-3">
          <Link to="/login" className="text-sm font-medium text-blue-600 hover:text-blue-700 px-4 py-2 rounded-lg border border-blue-200 hover:bg-blue-50 transition-colors">Login</Link>
          <a href="#booking" className="text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg transition-colors">Book Now</a>
        </div>

        {/* Mobile toggle */}
        <button onClick={() => setMenuOpen(o => !o)} className="md:hidden p-2 rounded-lg hover:bg-gray-100">
          <div className="w-5 h-0.5 bg-gray-600 mb-1" /><div className="w-5 h-0.5 bg-gray-600 mb-1" /><div className="w-5 h-0.5 bg-gray-600" />
        </button>
      </div>
      {menuOpen && (
        <div className="md:hidden mt-3 px-2 pb-3 space-y-1 border-t border-gray-100 pt-3">
          {links.map(l => <a key={l} href="#" className="block px-3 py-2 text-sm text-gray-700 hover:bg-blue-50 rounded-lg">{l}</a>)}
          <Link to="/login" className="block px-3 py-2 text-sm font-medium text-blue-600">Login</Link>
          <a href="#booking" className="block px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg text-center">Book Now</a>
        </div>
      )}
    </nav>
  )
}

/* ─── HERO ───────────────────────────────────────────────── */
function Hero({ clinicName }: { clinicName: string }) {
  return (
    <section className="bg-gradient-to-br from-blue-50 via-white to-blue-50 overflow-hidden">
      <div className="max-w-6xl mx-auto px-6 py-16 md:py-24 grid md:grid-cols-2 gap-12 items-center">
        {/* Left */}
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 bg-blue-100 px-3 py-1.5 rounded-full mb-6">
            <span className="w-1.5 h-1.5 bg-blue-600 rounded-full" />
            Health Tracking
          </span>
          <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 leading-tight mb-5">
            Serving Your<br />
            <span className="text-blue-600">Health Needs</span><br />
            Is Our Priority.
          </h1>
          <p className="text-gray-500 text-base leading-relaxed mb-8 max-w-sm">
            There is nothing more important than your good health — book an appointment online in seconds, no account required.
          </p>
          <a href="#booking"
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-7 py-3.5 rounded-xl shadow-lg shadow-blue-200 transition-all hover:shadow-blue-300">
            <Calendar className="w-5 h-5" />
            Make Appointment
          </a>
        </div>

        {/* Right — abstract illustration */}
        <div className="relative flex items-center justify-center">
          {/* Main circle */}
          <div className="w-72 h-72 md:w-96 md:h-96 bg-blue-600 rounded-full opacity-10 absolute" />
          <div className="relative z-10 flex flex-col items-center">
            {/* Doctor avatar */}
            <div className="w-56 h-64 md:w-72 md:h-80 bg-linear-to-b from-blue-400 to-blue-700 rounded-3xl flex items-end justify-center overflow-hidden shadow-2xl">
              <div className="w-40 h-52 bg-white/20 rounded-t-full flex items-center justify-center">
                <Stethoscope className="w-16 h-16 text-white opacity-60" />
              </div>
            </div>

            {/* Floating card top-left */}
            <div className="absolute -top-4 -left-6 bg-white rounded-2xl shadow-lg p-3 flex items-center gap-3 min-w-40">
              <div className="w-9 h-9 bg-orange-100 rounded-xl flex items-center justify-center shrink-0">
                <ClipboardCheck className="w-5 h-5 text-orange-500" />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-800">Health Tracking</p>
                <p className="text-xs text-gray-400">Up to date</p>
              </div>
            </div>

            {/* Floating card bottom-right */}
            <div className="absolute -bottom-4 -right-4 bg-white rounded-2xl shadow-lg p-3 flex items-center gap-3 min-w-40">
              <div className="w-9 h-9 bg-green-100 rounded-xl flex items-center justify-center shrink-0">
                <Shield className="w-5 h-5 text-green-500" />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-800">Contact Doctor</p>
                <p className="text-xs text-green-500">Available Now</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom stat bar */}
      <div className="max-w-6xl mx-auto px-6 pb-12">
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-5 flex flex-wrap items-center justify-around gap-4">
          {[
            { icon: Stethoscope, label: 'General Practitioners', value: 'Dr. John Smith', color: 'bg-blue-100 text-blue-600' },
            { icon: Clock, label: 'Years Experience', value: '10+ Years', color: 'bg-orange-100 text-orange-500' },
            { icon: MapPin, label: 'Place of Service', value: clinicName, color: 'bg-purple-100 text-purple-600' },
          ].map(({ icon: Icon, label, value, color }) => (
            <div key={label} className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-gray-400">{label}</p>
                <p className="text-sm font-semibold text-gray-800">{value}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ─── SERVICES ───────────────────────────────────────────── */
function Services() {
  const services = [
    { icon: Shield, title: 'Health Checkup', desc: 'Comprehensive health checkup packages tailored to your needs.', color: 'bg-blue-100 text-blue-600' },
    { icon: MessageCircle, title: 'Online Consultation', desc: 'We provide free online health consultations with our doctors.', color: 'bg-green-100 text-green-600' },
    { icon: Pill, title: 'Prescription', desc: 'Receive digital prescriptions after your consultation.', color: 'bg-orange-100 text-orange-500' },
    { icon: ClipboardCheck, title: 'Check-up Booking', desc: 'Book a check-up at any time — no waiting in line.', color: 'bg-purple-100 text-purple-600' },
  ]
  return (
    <section id="services" className="py-20 px-6 bg-white">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-extrabold text-gray-900 mb-3">Health Services For You</h2>
          <p className="text-gray-500">We are always here to listen and understand</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map(({ icon: Icon, title, desc, color }) => (
            <div key={title} className="group p-6 rounded-2xl border border-gray-100 hover:border-blue-200 hover:shadow-lg transition-all cursor-pointer">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 ${color}`}>
                <Icon className="w-7 h-7" />
              </div>
              <h3 className="font-bold text-gray-900 mb-2">{title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ─── DOCTORS SECTION ────────────────────────────────────── */
function DoctorsSection() {
  const { data: doctors = [] } = useQuery({
    queryKey: ['public-doctors'],
    queryFn: () => api.get('/doctors').then(r => r.data),
  })
  const [page, setPage] = useState(0)
  const perPage = 3
  const pages = Math.ceil(doctors.length / perPage)
  const visible = doctors.slice(page * perPage, page * perPage + perPage)

  return (
    <section id="doctors" className="py-20 px-6 bg-blue-50">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-end justify-between mb-10">
          <div>
            <h2 className="text-3xl font-extrabold text-gray-900 mb-2">Our Doctors</h2>
            <p className="text-gray-500 text-sm">We are always here to listen and understand</p>
          </div>
          {pages > 1 && (
            <div className="flex gap-2">
              <button disabled={page === 0} onClick={() => setPage(p => p - 1)}
                className="w-9 h-9 rounded-full border border-gray-200 bg-white flex items-center justify-center hover:bg-blue-600 hover:text-white hover:border-blue-600 disabled:opacity-40 transition-all">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button disabled={page === pages - 1} onClick={() => setPage(p => p + 1)}
                className="w-9 h-9 rounded-full border border-gray-200 bg-white flex items-center justify-center hover:bg-blue-600 hover:text-white hover:border-blue-600 disabled:opacity-40 transition-all">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {doctors.length === 0 ? (
          <p className="text-gray-400 text-sm text-center py-12">No doctors available at the moment.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visible.map((doc: any) => (
              <div key={doc.id} className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow border border-gray-100">
                {/* Card header */}
                <div className="bg-linear-to-br from-blue-500 to-blue-700 h-28 flex items-center justify-center">
                  <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center text-white text-2xl font-bold">
                    {doc.user.fullName.charAt(0)}
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex items-start justify-between mb-1">
                    <div>
                      <h3 className="font-bold text-gray-900">{doc.user.fullName}</h3>
                      <p className="text-sm text-blue-600">{doc.specialization}</p>
                    </div>
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${doc.isAvailable ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {doc.isAvailable ? 'Available' : 'Busy'}
                    </span>
                  </div>
                  {doc.bio && <p className="text-xs text-gray-500 mt-2 line-clamp-2">{doc.bio}</p>}
                  <div className="flex items-center gap-1 mt-3">
                    {[1,2,3,4,5].map(s => <Star key={s} className="w-3.5 h-3.5 fill-orange-400 text-orange-400" />)}
                    <span className="text-xs text-gray-400 ml-1">5.0</span>
                  </div>
                  {doc.consultationFee && (
                    <p className="text-sm font-semibold text-gray-800 mt-2">${Number(doc.consultationFee).toFixed(0)} <span className="font-normal text-gray-400">/ visit</span></p>
                  )}
                  <a href="#booking"
                    className="mt-4 block text-center text-sm font-medium text-blue-600 border border-blue-200 py-2 rounded-xl hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all">
                    Book Appointment
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

/* ─── STATS ──────────────────────────────────────────────── */
function StatsSection() {
  const stats = [
    { value: '2,500+', label: 'Patient Support' },
    { value: '16', label: 'Surgery Board' },
    { value: '40', label: 'Number of Doctors' },
    { value: '1,750', label: 'Success of Nurses' },
  ]
  return (
    <section className="py-20 px-6 bg-white">
      <div className="max-w-6xl mx-auto">
        <div className="bg-blue-600 rounded-3xl overflow-hidden">
          <div className="grid md:grid-cols-2 gap-0">
            {/* Left */}
            <div className="p-10 md:p-14 flex flex-col justify-center">
              <h2 className="text-3xl font-extrabold text-white mb-4 leading-tight">
                SmartClinic Services<br />Central Hospital
              </h2>
              <p className="text-blue-200 text-sm leading-relaxed mb-8">
                We are the largest and leading healthcare provider, dedicated to excellence in patient care and medical innovation.
              </p>
              <a href="#booking" className="self-start bg-white text-blue-600 font-semibold text-sm px-6 py-3 rounded-xl hover:bg-blue-50 transition-colors">
                Book Now
              </a>
            </div>
            {/* Right */}
            <div className="bg-blue-700 p-10 md:p-14 grid grid-cols-2 gap-8">
              {stats.map(({ value, label }) => (
                <div key={label} className="text-center">
                  <p className="text-3xl font-extrabold text-white mb-1">{value}</p>
                  <p className="text-blue-200 text-xs">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ─── BOOKING ────────────────────────────────────────────── */
function BookingSection({ settings }: { settings?: any }) {
  const [form, setForm] = useState({ fullName: '', phone: '', email: '', doctorId: '', date: '', startsAt: '', reason: '' })
  const [submitted, setSubmitted] = useState(false)
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  const { data: doctors = [] } = useQuery({
    queryKey: ['public-doctors'],
    queryFn: () => api.get('/doctors').then(r => r.data),
  })
  const { data: slots = [], isLoading: loadingSlots } = useQuery({
    queryKey: ['slots', form.doctorId, form.date],
    queryFn: () => api.get(`/doctors/${form.doctorId}/slots?date=${form.date}`).then(r => r.data),
    enabled: !!form.doctorId && !!form.date,
  })
  const booking = useMutation({
    mutationFn: (data: any) => api.post('/appointments/guest', data),
    onSuccess: () => setSubmitted(true),
    onError: (err: any) => toast.error(err.response?.data?.error ?? 'Booking failed'),
  })
  const handleSubmit = (e: { preventDefault(): void }) => {
    e.preventDefault()
    if (!form.startsAt) { toast.error('Please select a time slot'); return }
    booking.mutate({ fullName: form.fullName, phone: form.phone, email: form.email || undefined, doctorId: form.doctorId, startsAt: form.startsAt, reason: form.reason || undefined })
  }

  return (
    <section id="booking" className="py-20 px-6 bg-gray-50">
      <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12 items-start">
        {/* Left info */}
        <div className="pt-4">
          <span className="text-xs font-semibold text-blue-600 bg-blue-100 px-3 py-1.5 rounded-full">Book Appointment</span>
          <h2 className="text-3xl font-extrabold text-gray-900 mt-4 mb-4 leading-tight">
            Make an Appointment<br />With Our Specialist
          </h2>
          <p className="text-gray-500 text-sm leading-relaxed mb-8">
            Fill in the simple form — no account needed. We'll confirm your slot and send a reminder before your visit.
          </p>
          <div className="space-y-4">
            {[
              { icon: Phone, title: 'Call Us',    desc: settings?.phone   ?? '+212 600 000 000',          color: 'bg-blue-100 text-blue-600' },
              { icon: Mail,  title: 'Email Us',   desc: settings?.email   ?? 'contact@smartclinic.com',   color: 'bg-orange-100 text-orange-500' },
              { icon: MapPin,title: 'Location',   desc: settings?.address ?? '123 Medical Ave, Casablanca', color: 'bg-green-100 text-green-600' },
            ].map(({ icon: Icon, title, desc, color }) => (
              <div key={title} className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${color}`}><Icon className="w-5 h-5" /></div>
                <div><p className="text-xs text-gray-400">{title}</p><p className="text-sm font-semibold text-gray-800">{desc}</p></div>
              </div>
            ))}
          </div>
        </div>

        {/* Right form */}
        <div>
          {submitted ? (
            <div className="bg-white rounded-2xl border border-green-200 p-10 text-center shadow-sm">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Appointment Booked!</h3>
              <p className="text-gray-500 text-sm mb-6">We'll send you a WhatsApp reminder before your appointment.</p>
              <button onClick={() => { setSubmitted(false); setForm({ fullName: '', phone: '', email: '', doctorId: '', date: '', startsAt: '', reason: '' }) }}
                className="text-blue-600 hover:underline text-sm">Book another appointment</button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-200 p-8 space-y-4 shadow-sm">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Full Name *</label>
                  <input required value={form.fullName} onChange={e => set('fullName', e.target.value)} placeholder="Your full name"
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50" />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Phone *</label>
                  <input required value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+212 6XXXXXXXX"
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Email (optional)</label>
                <input type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="you@example.com"
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Doctor *</label>
                <select required value={form.doctorId} onChange={e => { set('doctorId', e.target.value); set('startsAt', '') }}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50">
                  <option value="">Select a doctor</option>
                  {doctors.map((d: any) => <option key={d.id} value={d.id}>{d.user.fullName} — {d.specialization}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Date *</label>
                <input required type="date" value={form.date} min={new Date().toISOString().split('T')[0]}
                  onChange={e => { set('date', e.target.value); set('startsAt', '') }}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50" />
              </div>
              {form.doctorId && form.date && (
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-2 uppercase tracking-wide">Time Slot *</label>
                  {loadingSlots ? (
                    <div className="flex items-center gap-2 text-sm text-gray-400 py-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading...</div>
                  ) : slots.length === 0 ? (
                    <p className="text-sm text-gray-400">No available slots for this date.</p>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {slots.map((slot: any) => (
                        <button key={slot.start} type="button" disabled={!slot.available}
                          onClick={() => set('startsAt', slot.start)}
                          className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                            form.startsAt === slot.start ? 'bg-blue-600 text-white border-blue-600 shadow-md'
                              : slot.available ? 'border-gray-200 hover:border-blue-400 hover:bg-blue-50 bg-white'
                              : 'border-gray-100 text-gray-300 cursor-not-allowed bg-gray-50'
                          }`}>
                          {new Date(slot.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Reason (optional)</label>
                <textarea value={form.reason} onChange={e => set('reason', e.target.value)} rows={2} placeholder="Brief description of your visit"
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 resize-none" />
              </div>
              <button type="submit" disabled={booking.isPending}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-lg shadow-blue-100">
                {booking.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                {booking.isPending ? 'Booking...' : 'Confirm Appointment'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}

/* ─── FOOTER ─────────────────────────────────────────────── */
function Footer({ clinicName }: { clinicName: string }) {
  return (
    <footer className="bg-gray-900 text-gray-400 pt-14 pb-8 px-6">
      <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 mb-10">
        {/* Brand */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center">
              <Stethoscope className="w-5 h-5 text-white" />
            </div>
            <span className="text-white font-bold text-lg">{clinicName}</span>
          </div>
          <p className="text-sm leading-relaxed">We are ready to help, anything that is important for your health is our responsibility.</p>
          <div className="flex gap-3 mt-5">
            {['f','t','in'].map(s => (
              <div key={s} className="w-8 h-8 rounded-full bg-gray-800 flex items-center justify-center text-xs text-gray-400 hover:bg-blue-600 hover:text-white cursor-pointer transition-colors">{s}</div>
            ))}
          </div>
        </div>

        {/* Menu */}
        <div>
          <h4 className="text-white font-semibold mb-4">Menu</h4>
          <ul className="space-y-2 text-sm">
            {['Home', 'Doctors', 'Services', 'About Us'].map(l => (
              <li key={l}><a href="#" className="hover:text-white transition-colors">{l}</a></li>
            ))}
          </ul>
        </div>

        {/* Services */}
        <div>
          <h4 className="text-white font-semibold mb-4">Services</h4>
          <ul className="space-y-2 text-sm">
            {['Check-up', 'Consultation', 'Prescription', 'Book Appointment'].map(l => (
              <li key={l}><a href="#" className="hover:text-white transition-colors">{l}</a></li>
            ))}
          </ul>
        </div>

        {/* Info */}
        <div>
          <h4 className="text-white font-semibold mb-4">Further Information</h4>
          <ul className="space-y-2 text-sm">
            {['Terms & Conditions', 'Privacy Policy', 'Contact Us'].map(l => (
              <li key={l}><a href="#" className="hover:text-white transition-colors">{l}</a></li>
            ))}
          </ul>
          <Link to="/login" className="inline-block mt-5 text-xs text-blue-400 hover:text-blue-300 transition-colors">Staff Portal →</Link>
        </div>
      </div>
      <div className="max-w-6xl mx-auto border-t border-gray-800 pt-6 text-center text-xs">
        © 2026 {clinicName}. All rights reserved.
      </div>
    </footer>
  )
}
