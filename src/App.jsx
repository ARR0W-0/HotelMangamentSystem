import { Navigate, Route, Routes } from 'react-router-dom'
import LoginPage from './pages/LoginPage.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import AdminLayout from './layout/AdminLayout.jsx'
import ReceptionLayout from './layout/ReceptionLayout.jsx'
import HousekeeperLayout from './layout/HousekeeperLayout.jsx'
import AdminDashboardPage from './pages/AdminDashboardPage.jsx'
import AdminRoomsPage from './pages/AdminRoomsPage.jsx'
import AdminStaffPage from './pages/AdminStaffPage.jsx'
import AdminBookingsPage from './pages/AdminBookingsPage.jsx'
import AdminGuestsPage from './pages/AdminGuestsPage.jsx'
import AdminAttendancePage from './pages/AdminAttendancePage.jsx'
import AdminReportsPage from './pages/AdminReportsPage.jsx'
import ReceptionDashboardPage from './pages/ReceptionDashboardPage.jsx'
import ReceptionBookingsPage from './pages/ReceptionBookingsPage.jsx'
import ReceptionManagePage from './pages/ReceptionManagePage.jsx'
import ReceptionCheckinPage from './pages/ReceptionCheckinPage.jsx'
import ReceptionCheckoutPage from './pages/ReceptionCheckoutPage.jsx'
import ReceptionRoomsPage from './pages/ReceptionRoomsPage.jsx'
import ReceptionGuestsPage from './pages/ReceptionGuestsPage.jsx'
import ReceptionAttendancePage from './pages/ReceptionAttendancePage.jsx'
import HousekeeperDashboardPage from './pages/HousekeeperDashboardPage.jsx'
import HousekeeperTasksPage from './pages/HousekeeperTasksPage.jsx'
import HousekeeperRoomsPage from './pages/HousekeeperRoomsPage.jsx'
import HousekeeperAttendancePage from './pages/HousekeeperAttendancePage.jsx'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="rooms" element={<AdminRoomsPage />} />
          <Route path="staff" element={<AdminStaffPage />} />
          <Route path="bookings" element={<AdminBookingsPage />} />
          <Route path="guests" element={<AdminGuestsPage />} />
          <Route path="reports" element={<AdminReportsPage />} />
          <Route path="attendance" element={<AdminAttendancePage />} />
        </Route>

        <Route path="/reception" element={<ReceptionLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<ReceptionDashboardPage />} />
          <Route path="bookings" element={<ReceptionBookingsPage />} />
          <Route path="manage" element={<ReceptionManagePage />} />
          <Route path="checkin" element={<ReceptionCheckinPage />} />
          <Route path="checkout" element={<ReceptionCheckoutPage />} />
          <Route path="rooms" element={<ReceptionRoomsPage />} />
          <Route path="guests" element={<ReceptionGuestsPage />} />
          <Route path="attendance" element={<ReceptionAttendancePage />} />
        </Route>

        <Route path="/housekeeper" element={<HousekeeperLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<HousekeeperDashboardPage />} />
          <Route path="tasks" element={<HousekeeperTasksPage />} />
          <Route path="rooms" element={<HousekeeperRoomsPage />} />
          <Route path="attendance" element={<HousekeeperAttendancePage />} />
        </Route>
      </Route>
    </Routes>
  )
}

export default App
