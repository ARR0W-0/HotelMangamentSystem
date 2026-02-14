import { Navigate, Route, Routes } from 'react-router-dom'
import LoginPage from './pages/LoginPage.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import AdminLayout from './layout/AdminLayout.jsx'
import AdminDashboardPage from './pages/AdminDashboardPage.jsx'
import AdminRoomsPage from './pages/AdminRoomsPage.jsx'
import AdminStaffPage from './pages/AdminStaffPage.jsx'
import AdminBookingsPage from './pages/AdminBookingsPage.jsx'
import AdminGuestsPage from './pages/AdminGuestsPage.jsx'
import ReceptionLayout from './layout/ReceptionLayout.jsx'
import ReceptionDashboardPage from './pages/ReceptionDashboardPage.jsx'
import ReceptionRoomsPage from './pages/ReceptionRoomsPage.jsx'
import ReceptionBookingsPage from './pages/ReceptionBookingsPage.jsx'
import ReceptionGuestsPage from './pages/ReceptionGuestsPage.jsx'
import HousekeeperLayout from './layout/HousekeeperLayout.jsx'
import HousekeeperDashboardPage from './pages/HousekeeperDashboardPage.jsx'
import HousekeeperRoomsPage from './pages/HousekeeperRoomsPage.jsx'
import HousekeeperTasksPage from './pages/HousekeeperTasksPage.jsx'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="rooms" element={<AdminRoomsPage />} />
          <Route path="staff" element={<AdminStaffPage />} />
          <Route path="bookings" element={<AdminBookingsPage />} />
          <Route path="guests" element={<AdminGuestsPage />} />
        </Route>

        <Route path="/reception" element={<ReceptionLayout />}>
          <Route path="dashboard" element={<ReceptionDashboardPage />} />
          <Route path="rooms" element={<ReceptionRoomsPage />} />
          <Route path="bookings" element={<ReceptionBookingsPage />} />
          <Route path="guests" element={<ReceptionGuestsPage />} />
        </Route>

        <Route path="/housekeeper" element={<HousekeeperLayout />}>
          <Route path="dashboard" element={<HousekeeperDashboardPage />} />
          <Route path="rooms" element={<HousekeeperRoomsPage />} />
          <Route path="tasks" element={<HousekeeperTasksPage />} />
        </Route>
      </Route>
    </Routes>
  )
}

export default App
