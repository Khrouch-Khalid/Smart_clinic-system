import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../../store/auth.store'
import {
  LayoutDashboard, Calendar, Users, UserRound,
  LogOut, Menu, X, Stethoscope, ClipboardList, Languages, BarChart2, Settings, Users2, Receipt
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { switchLanguage } from '../../i18n'
import NotificationBell from '../NotificationBell'
import VoiceAssistant from '../VoiceAssistant'
import ErrorBoundary from '../ErrorBoundary'

export default function DashboardLayout() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { t, i18n } = useTranslation()

  const navByRole: Record<string, { to: string; label: string; icon: any; end?: boolean }[]> = {
    ADMIN: [
      { to: '/dashboard', label: t('nav.overview'), icon: LayoutDashboard, end: true },
      { to: '/dashboard/appointments', label: t('nav.appointments'), icon: Calendar },
      { to: '/dashboard/patients', label: t('nav.patients'), icon: Users },
      { to: '/dashboard/doctors', label: t('nav.doctors'), icon: UserRound },
      { to: '/dashboard/analytics', label: t('nav.analytics'), icon: BarChart2 },
      { to: '/dashboard/invoices',  label: t('nav.invoices'),  icon: Receipt },
      { to: '/dashboard/staff',     label: 'Staff',            icon: Users2 },
      { to: '/dashboard/settings',  label: t('nav.settings'),  icon: Settings },
    ],
    RECEPTIONIST: [
      { to: '/dashboard', label: t('nav.overview'), icon: LayoutDashboard, end: true },
      { to: '/dashboard/appointments', label: t('nav.appointments'), icon: Calendar },
      { to: '/dashboard/patients', label: t('nav.patients'), icon: Users },
      { to: '/dashboard/invoices',  label: t('nav.invoices'),  icon: Receipt },
    ],
    DOCTOR: [
      { to: '/dashboard', label: t('nav.overview'), icon: LayoutDashboard, end: true },
      { to: '/dashboard/my-schedule', label: t('nav.mySchedule'), icon: Calendar },
      { to: '/dashboard/medical-records', label: t('nav.medicalRecords'), icon: ClipboardList },
    ],
  }

  const handleLogout = () => { logout(); navigate('/login') }
  const links = navByRole[user?.role ?? 'RECEPTIONIST'] ?? []

  return (
    <div className="flex h-screen bg-gray-50">
      <aside className={`fixed inset-y-0 z-50 w-64 bg-white border-gray-200 transform transition-transform duration-200 lg:static lg:translate-x-0 ${
        i18n.language === 'ar'
          ? `right-0 border-l ${sidebarOpen ? 'translate-x-0' : 'translate-x-full'}`
          : `left-0 border-r ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`
      }`}>
        <div className="flex flex-col h-full">
          <div className="flex items-center gap-2 px-6 py-5 border-b border-gray-200">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <Stethoscope className="w-5 h-5 text-white" />
            </div>
            <span className="font-semibold text-gray-900">Smart Clinic</span>
          </div>

          <nav className="flex-1 px-3 py-4 space-y-1">
            {links.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                  }`
                }
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="px-3 py-4 border-t border-gray-200 space-y-1">
            {/* Language toggle */}
            <button
              onClick={switchLanguage}
              className="flex items-center gap-3 w-full px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <Languages className="w-5 h-5" />
              <span>{t('lang.switch')}</span>
              <span className="ms-auto text-xs font-bold bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">
                {t('lang.label')}
              </span>
            </button>

            <div className="flex items-center gap-3 px-3 py-2">
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-semibold text-sm">
                {user?.fullName?.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{user?.fullName}</p>
                <p className="text-xs text-gray-500 capitalize">{user?.role?.toLowerCase()}</p>
              </div>
            </div>
            <button onClick={handleLogout} className="flex items-center gap-3 w-full px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
              <LogOut className="w-5 h-5" />
              {t('common.signOut')}
            </button>
          </div>
        </div>
      </aside>

      {sidebarOpen && <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="p-2 rounded-lg hover:bg-gray-100 lg:hidden">
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <span className="font-semibold text-gray-900 lg:hidden">Smart Clinic</span>
          </div>
          <div className="flex items-center gap-2">
            {(user?.role === 'ADMIN' || user?.role === 'RECEPTIONIST') && <NotificationBell />}
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6">
          <ErrorBoundary key={location.pathname}>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
      <VoiceAssistant />
    </div>
  )
}
