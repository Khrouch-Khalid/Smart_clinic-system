import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import toast from 'react-hot-toast'
import {
  Users2, Plus, Loader2, X, ShieldCheck, Stethoscope,
  PowerOff, KeyRound, Eye, EyeOff, CheckCircle2, XCircle
} from 'lucide-react'

const ROLE_META: Record<string, { label: string; color: string; icon: any }> = {
  DOCTOR:       { label: 'Doctor',       color: 'bg-blue-100 text-blue-700',   icon: Stethoscope },
  RECEPTIONIST: { label: 'Receptionist', color: 'bg-violet-100 text-violet-700', icon: ShieldCheck },
}

export default function StaffPage() {
  const qc = useQueryClient()
  const [showCreate, setShowCreate]   = useState(false)
  const [resetTarget, setResetTarget] = useState<{ id: string; name: string } | null>(null)

  const { data: staff = [], isLoading } = useQuery({
    queryKey: ['staff'],
    queryFn: () => api.get('/staff').then(r => r.data),
  })

  const toggle = useMutation({
    mutationFn: (id: string) => api.patch(`/staff/${id}/toggle`),
    onSuccess: () => { toast.success('Status updated'); qc.invalidateQueries({ queryKey: ['staff'] }) },
    onError:   () => toast.error('Failed to update status'),
  })

  const doctors       = staff.filter((u: any) => u.role === 'DOCTOR')
  const receptionists = staff.filter((u: any) => u.role === 'RECEPTIONIST')

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Staff Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">{staff.length} team members</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm">
          <Plus className="w-4 h-4" /> New Staff Member
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        {[
          { label: 'Doctors',        value: doctors.length,       active: doctors.filter((u:any)=>u.isActive).length,       iconBg: 'bg-blue-50',   iconColor: 'text-blue-600',   icon: Stethoscope },
          { label: 'Receptionists',  value: receptionists.length, active: receptionists.filter((u:any)=>u.isActive).length, iconBg: 'bg-violet-50', iconColor: 'text-violet-600', icon: ShieldCheck },
        ].map(({ label, value, active, iconBg, iconColor, icon: Icon }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${iconBg}`}>
              <Icon className={`w-6 h-6 ${iconColor}`} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{value}</p>
              <p className="text-xs text-gray-500">{label} · {active} active</p>
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-gray-300" />
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                {['Member', 'Role', 'Email', 'Phone', 'Status', 'Actions'].map(h => (
                  <th key={h} className="px-6 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {staff.map((u: any) => {
                const meta = ROLE_META[u.role]
                const Icon = meta.icon
                return (
                  <tr key={u.id} className={`hover:bg-gray-50 transition-colors ${!u.isActive ? 'opacity-50' : ''}`}>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-sm shrink-0">
                          {u.fullName.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-900">{u.fullName}</p>
                          {u.doctorProfile && (
                            <p className="text-xs text-gray-400">{u.doctorProfile.specialization}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${meta.color}`}>
                        <Icon className="w-3 h-3" /> {meta.label}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{u.email}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{u.phone ?? '—'}</td>
                    <td className="px-6 py-4">
                      {u.isActive
                        ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"><CheckCircle2 className="w-3.5 h-3.5" /> Active</span>
                        : <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-400"><XCircle className="w-3.5 h-3.5" /> Inactive</span>
                      }
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toggle.mutate(u.id)}
                          title={u.isActive ? 'Deactivate account' : 'Activate account'}
                          className={`p-1.5 rounded-lg transition-colors ${u.isActive ? 'hover:bg-red-50 text-red-500' : 'hover:bg-emerald-50 text-emerald-600'}`}
                        >
                          <PowerOff className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setResetTarget({ id: u.id, name: u.fullName })}
                          title="Reset password"
                          className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-500 transition-colors"
                        >
                          <KeyRound className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {staff.length === 0 && (
            <div className="text-center py-16 text-gray-400">
              <Users2 className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm font-medium">No staff members yet</p>
              <p className="text-xs mt-1">Click "New Staff Member" to add one</p>
            </div>
          )}
        </div>
      )}

      {showCreate && (
        <CreateStaffModal
          onClose={() => setShowCreate(false)}
          onSuccess={() => { setShowCreate(false); qc.invalidateQueries({ queryKey: ['staff'] }) }}
        />
      )}

      {resetTarget && (
        <ResetPasswordModal
          target={resetTarget}
          onClose={() => setResetTarget(null)}
        />
      )}
    </div>
  )
}

/* ─── Create Staff Modal ─────────────────────────────────── */
function CreateStaffModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState({
    fullName: '', email: '', password: '', phone: '',
    role: 'RECEPTIONIST' as 'DOCTOR' | 'RECEPTIONIST',
    specialization: '', bio: '', consultationFee: '',
  })
  const [showPwd, setShowPwd] = useState(false)
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  const create = useMutation({
    mutationFn: () => api.post('/staff', {
      fullName:  form.fullName,
      email:     form.email,
      password:  form.password,
      phone:     form.phone || undefined,
      role:      form.role,
      ...(form.role === 'DOCTOR' && {
        specialization:  form.specialization || undefined,
        bio:             form.bio || undefined,
        consultationFee: form.consultationFee ? Number(form.consultationFee) : undefined,
      }),
    }),
    onSuccess,
    onError: (err: any) => toast.error(err.response?.data?.error ?? 'Failed to create staff member'),
  })

  const INPUT = 'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 bg-white">
          <h2 className="font-semibold text-gray-900">New Staff Member</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg"><X className="w-5 h-5" /></button>
        </div>

        <form onSubmit={e => { e.preventDefault(); create.mutate() }} className="p-6 space-y-4">
          {/* Role picker */}
          <div className="grid grid-cols-2 gap-3">
            {(['RECEPTIONIST', 'DOCTOR'] as const).map(r => (
              <button key={r} type="button" onClick={() => set('role', r)}
                className={`flex items-center gap-2 px-4 py-3 rounded-xl border-2 text-sm font-semibold transition-all ${
                  form.role === r ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-200 text-gray-500 hover:border-gray-300'
                }`}>
                {r === 'DOCTOR' ? <Stethoscope className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
                {r === 'DOCTOR' ? 'Doctor' : 'Receptionist'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
              <input required value={form.fullName} onChange={e => set('fullName', e.target.value)} className={INPUT} placeholder="Dr. John Smith" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
              <input required type="email" value={form.email} onChange={e => set('email', e.target.value)} className={INPUT} placeholder="john@clinic.com" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input value={form.phone} onChange={e => set('phone', e.target.value)} className={INPUT} placeholder="+212 6XXXXXXXX" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Temporary Password *</label>
              <div className="relative">
                <input required type={showPwd ? 'text' : 'password'} value={form.password}
                  onChange={e => set('password', e.target.value)} className={INPUT} placeholder="Min. 6 characters" />
                <button type="button" onClick={() => setShowPwd(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Doctor-only fields */}
          {form.role === 'DOCTOR' && (
            <div className="border-t border-gray-100 pt-4 space-y-4">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Doctor Profile</p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Specialization</label>
                  <input value={form.specialization} onChange={e => set('specialization', e.target.value)} className={INPUT} placeholder="Cardiology" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Consultation Fee</label>
                  <input type="number" min="0" value={form.consultationFee} onChange={e => set('consultationFee', e.target.value)} className={INPUT} placeholder="150" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
                  <textarea value={form.bio} onChange={e => set('bio', e.target.value)} rows={2}
                    className={INPUT + ' resize-none'} placeholder="Short professional bio..." />
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={create.isPending}
              className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-semibold px-4 py-2 rounded-lg flex items-center justify-center gap-2">
              {create.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              {create.isPending ? 'Creating...' : 'Create Account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

/* ─── Reset Password Modal ───────────────────────────────── */
function ResetPasswordModal({ target, onClose }: { target: { id: string; name: string }; onClose: () => void }) {
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd]   = useState(false)

  const reset = useMutation({
    mutationFn: () => api.patch(`/staff/${target.id}/reset-password`, { newPassword: password }),
    onSuccess: () => { toast.success(`Password reset for ${target.name}`); onClose() },
    onError:   (err: any) => toast.error(err.response?.data?.error ?? 'Failed to reset password'),
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl w-full max-w-sm shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="font-semibold text-gray-900">Reset Password</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={e => { e.preventDefault(); reset.mutate() }} className="p-6 space-y-4">
          <p className="text-sm text-gray-600">
            Set a new temporary password for <span className="font-semibold">{target.name}</span>.
          </p>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">New Password *</label>
            <div className="relative">
              <input required type={showPwd ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
                placeholder="Min. 6 characters" minLength={6}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <button type="button" onClick={() => setShowPwd(p => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={reset.isPending}
              className="flex-1 bg-amber-500 hover:bg-amber-600 disabled:bg-amber-300 text-white text-sm font-semibold px-4 py-2 rounded-lg flex items-center justify-center gap-2">
              {reset.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              {reset.isPending ? 'Saving...' : 'Reset Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
