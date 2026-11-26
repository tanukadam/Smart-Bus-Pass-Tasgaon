import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Layouts
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './components/common/ProtectedRoute';

// Public Pages
import HomePage from './pages/public/HomePage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import ConductorRegisterPage from './pages/public/ConductorRegisterPage';
import ForgotPasswordPage from './pages/public/ForgotPasswordPage';
import PublicRoutesPage from './pages/public/PublicRoutesPage';
import PublicLiveMapPage from './pages/public/PublicLiveMapPage';

// Passenger Pages
import PassengerDashboard from './pages/passenger/PassengerDashboard';
import ApplyPassPage from './pages/passenger/ApplyPassPage';
import MyPassesPage from './pages/passenger/MyPassesPage';
import PaymentPage from './pages/passenger/PaymentPage';
import TrackBusPassengerPage from './pages/passenger/TrackBusPassengerPage';
import ComplaintsPage from './pages/passenger/ComplaintsPage';

// Conductor Pages
import ConductorDashboard from './pages/conductor/ConductorDashboard';
import ScanQrPage from './pages/conductor/ScanQrPage';
import ShiftHistoryPage from './pages/conductor/ShiftHistoryPage';
import GpsEmitterPage from './pages/conductor/GpsEmitterPage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminApplicationsPage from './pages/admin/AdminApplicationsPage';
import AdminRoutesPage from './pages/admin/AdminRoutesPage';
import AdminBusesPage from './pages/admin/AdminBusesPage';
import AdminDutyPage from './pages/admin/AdminDutyPage';
import AdminPassesPage from './pages/admin/AdminPassesPage';
import AdminComplaintsPage from './pages/admin/AdminComplaintsPage';

function App() {
  return (
    <Routes>
      {/* Public Pages */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        
        {/* Authentication Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/login/conductor" element={<LoginPage defaultRole="CONDUCTOR" />} />
        <Route path="/login/passenger" element={<LoginPage defaultRole="PASSENGER" />} />
        <Route path="/login/admin" element={<LoginPage defaultRole="ADMIN" />} />

        {/* Registration Routes */}
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/register/passenger" element={<RegisterPage />} />
        <Route path="/register/conductor" element={<ConductorRegisterPage />} />

        {/* Account Recovery */}
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />

        {/* Transit Information */}
        <Route path="/routes" element={<PublicRoutesPage />} />
        <Route path="/live-map" element={<PublicLiveMapPage />} />
      </Route>

      {/* Passenger Protected Routes */}
      <Route element={<ProtectedRoute allowedRoles={['PASSENGER']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/passenger/dashboard" element={<PassengerDashboard />} />
          <Route path="/passenger/apply" element={<ApplyPassPage />} />
          <Route path="/passenger/passes" element={<MyPassesPage />} />
          <Route path="/passenger/payment/:id" element={<PaymentPage />} />
          <Route path="/passenger/payment" element={<PaymentPage />} />
          <Route path="/passenger/track" element={<TrackBusPassengerPage />} />
          <Route path="/passenger/complaints" element={<ComplaintsPage />} />
        </Route>
      </Route>

      {/* Conductor Protected Routes */}
      <Route element={<ProtectedRoute allowedRoles={['CONDUCTOR']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/conductor/dashboard" element={<ConductorDashboard />} />
          <Route path="/conductor/scan" element={<ScanQrPage />} />
          <Route path="/conductor/history" element={<ShiftHistoryPage />} />
          <Route path="/conductor/gps" element={<GpsEmitterPage />} />
        </Route>
      </Route>

      {/* Admin Protected Routes */}
      <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/applications" element={<AdminApplicationsPage />} />
          <Route path="/admin/routes" element={<AdminRoutesPage />} />
          <Route path="/admin/buses" element={<AdminBusesPage />} />
          <Route path="/admin/duty" element={<AdminDutyPage />} />
          <Route path="/admin/passes" element={<AdminPassesPage />} />
          <Route path="/admin/complaints" element={<AdminComplaintsPage />} />
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
