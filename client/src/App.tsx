import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import ProtectedRoute from './components/layout/ProtectedRoute'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import DashboardLayout from './components/layout/DashboardLayout'
import DashboardHome from './pages/dashboard/DashboardHome'
import AppointmentsPage from './pages/dashboard/AppointmentsPage'
import PatientsPage from './pages/dashboard/PatientsPage'
import DoctorsPage from './pages/dashboard/DoctorsPage'
import MySchedulePage from './pages/dashboard/MySchedulePage'
import MedicalRecordsPage from './pages/dashboard/MedicalRecordsPage'
import PatientProfilePage from './pages/dashboard/PatientProfilePage'
import DoctorProfilePage from './pages/dashboard/DoctorProfilePage'
import AnalyticsPage from './pages/dashboard/AnalyticsPage'
import SettingsPage from './pages/dashboard/SettingsPage'
import StaffPage from './pages/dashboard/StaffPage'
import InvoicesPage from './pages/dashboard/InvoicesPage'

const queryClient = new QueryClient()

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardHome />} />
            <Route path="appointments" element={<AppointmentsPage />} />
            <Route path="patients" element={<PatientsPage />} />
            <Route path="patients/:id" element={<PatientProfilePage />} />
            <Route
              path="doctors"
              element={
                <ProtectedRoute roles={['ADMIN']}>
                  <DoctorsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="doctors/:id"
              element={
                <ProtectedRoute roles={['ADMIN']}>
                  <DoctorProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="analytics"
              element={
                <ProtectedRoute roles={['ADMIN']}>
                  <AnalyticsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="settings"
              element={
                <ProtectedRoute roles={['ADMIN']}>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="staff"
              element={
                <ProtectedRoute roles={['ADMIN']}>
                  <StaffPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="invoices"
              element={
                <ProtectedRoute roles={['ADMIN', 'RECEPTIONIST']}>
                  <InvoicesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="my-schedule"
              element={
                <ProtectedRoute roles={['DOCTOR']}>
                  <MySchedulePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="medical-records"
              element={
                <ProtectedRoute roles={['DOCTOR']}>
                  <MedicalRecordsPage />
                </ProtectedRoute>
              }
            />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" />
    </QueryClientProvider>
  )
}
