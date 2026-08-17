import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
import { ToastProvider } from './context/ToastContext'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Businesses from './pages/Businesses'
import RecordRevenue from './pages/RecordRevenue'
import TransactionHistory from './pages/TransactionHistory'
import TransactionDetail from './pages/TransactionDetail'
import MonthlySummary from './pages/MonthlySummary'

function AppRoutes() {
  return (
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
  )
}

export default function App() {
  return (
    <AppProvider>
      <ToastProvider>
        <HashRouter>
          <AppRoutes />
        </HashRouter>
      </ToastProvider>
    </AppProvider>
  )
}
