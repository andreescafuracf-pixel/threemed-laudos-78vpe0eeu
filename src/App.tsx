/* Main App Component - Handles routing (using react-router-dom) */
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider } from '@/hooks/use-auth'

import NotFound from './pages/NotFound'
import PatientLogin from './pages/PatientLogin'
import PatientExams from './pages/PatientExams'
import PrivacyPolicy from './pages/PrivacyPolicy'
import AdminLogin from './pages/AdminLogin'
import Dashboard from './pages/Dashboard'
import Patients from './pages/Patients'
import PatientDetail from './pages/PatientDetail'
import NewExamQuick from './pages/NewExamQuick'
import ExamsList from './pages/ExamsList'
import StaffManagement from './pages/StaffManagement'
import AuditReports from './pages/AuditReports'
import SettingsSimple from './pages/SettingsSimple'

import { ProtectedAdminRoute } from './components/ProtectedAdminRoute'

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner richColors position="top-right" />
        <Routes>
          {/* Default entry redirects to public Patient Portal */}
          <Route path="/" element={<Navigate to="/portal" replace />} />

          {/* Portal do Paciente (área pública e segura) */}
          <Route path="/portal" element={<PatientLogin />} />
          <Route path="/portal/meus-exames" element={<PatientExams />} />

          {/* LGPD item 1/3: Política de Privacidade pública (com seção do DPO) */}
          <Route path="/politica-de-privacidade" element={<PrivacyPolicy />} />

          {/* Login Administrativo (colaboradores e administradores) */}
          <Route path="/login" element={<AdminLogin />} />

          {/* Área Administrativa (protegida por autenticação) */}
          <Route path="/admin" element={<ProtectedAdminRoute />}>
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="pacientes" element={<Patients />} />
            <Route path="pacientes/:id" element={<PatientDetail />} />
            <Route path="novo-exame" element={<NewExamQuick />} />
            <Route path="exames" element={<ExamsList />} />
            <Route path="colaboradores" element={<StaffManagement />} />
            <Route path="relatorios" element={<AuditReports />} />
            <Route path="configuracoes" element={<SettingsSimple />} />
          </Route>

          {/* 404 Route */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </TooltipProvider>
    </AuthProvider>
  </BrowserRouter>
)

export default App
