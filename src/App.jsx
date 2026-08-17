import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { AppProvider } from './context/AppContext'
import { ToastProvider } from './context/ToastContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Businesses from './pages/Businesses'
import RecordRevenue from './pages/RecordRevenue'
import TransactionHistory from './pages/TransactionHistory'
import TransactionDetail from './pages/TransactionDetail'
import MonthlySummary from './pages/MonthlySummary'

// พื้นที่หลังบ้านทั้งหมด (ต้อง login ก่อน) — AppProvider ถูกย้ายมาไว้ตรงนี้ (แทนที่จะห่อทั้งแอปแบบเดิม)
// เพื่อให้ businesses ยังไม่ถูกเรียกก่อน login (useEffect ใน AppProvider จะยิง getBusinesses ทันทีที่
// mount) — mount ทีหลัง auth check ผ่านแล้วเท่านั้น
function PrivateArea() {
  return (
    <AppProvider>
      <ToastProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/record/:type" element={<RecordRevenue />} />
            <Route path="/history" element={<TransactionHistory />} />
            <Route path="/history/:id" element={<TransactionDetail />} />
            <Route path="/summary" element={<MonthlySummary />} />
            <Route path="/businesses" element={<Businesses />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </ToastProvider>
    </AppProvider>
  )
}

function AppRoutes() {
  const { authenticated } = useAuth()

  return (
    <Routes>
      <Route path="/login" element={authenticated ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/*" element={authenticated ? <PrivateArea /> : <Navigate to="/login" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </AuthProvider>
  )
}
