import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const NAV_ITEMS = [
  { to: '/', label: 'หน้าหลัก', icon: '🏠' },
  { to: '/businesses', label: 'ธุรกิจ', icon: '🏪' },
  { to: '/history', label: 'ประวัติรายรับ', icon: '📜' },
  { to: '/summary', label: 'สรุปรายรับ', icon: '📊' },
]

const MOBILE_NAV_ITEMS = [
  { to: '/', label: 'หน้าหลัก', icon: '🏠' },
  { to: '/businesses', label: 'ธุรกิจ', icon: '🏪' },
  { to: '/history', label: 'ประวัติ', icon: '📜' },
]

export default function Layout({ children }) {
  const navigate = useNavigate()
  const { logout } = useAuth()
  const sheetUrl = import.meta.env.VITE_GOOGLE_SHEET_URL
  const [quickActionOpen, setQuickActionOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const handleLogout = async () => {
    setLoggingOut(true)
    await logout() // เปลี่ยน authenticated เป็น false ทำให้ App.jsx redirect ไปหน้า Login เองอัตโนมัติ
  }

  return (
    <div className="min-h-screen bg-canvas md:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-gray-100 bg-surface md:flex md:flex-col">
        <div className="flex items-center gap-2 px-5 py-5 text-lg font-bold text-primary-700">
          <span aria-hidden="true">💰</span>
          <span>ระบบรายรับ</span>
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-3">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'
                }`
              }
            >
              <span aria-hidden="true">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="m-3 space-y-2">
          {sheetUrl && (
            <a
              href={sheetUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-500 hover:bg-gray-50"
            >
              📑 เปิด Google Sheets
            </a>
          )}
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-500 hover:bg-gray-50 disabled:opacity-60"
          >
            🚪 ออกจากระบบ
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-surface/90 px-4 py-3 backdrop-blur md:hidden">
          <div className="flex items-center gap-2 font-bold text-primary-700">
            <span aria-hidden="true">💰</span>
            <span>ระบบรายรับ</span>
          </div>
          <div className="flex items-center gap-2">
            {sheetUrl && (
              <a
                href={sheetUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="เปิด Google Sheets"
                className="rounded-lg border border-gray-200 px-2 py-1 text-sm text-gray-500"
              >
                📑
              </a>
            )}
            <button
              onClick={handleLogout}
              disabled={loggingOut}
              aria-label="ออกจากระบบ"
              className="rounded-lg border border-gray-200 px-2 py-1 text-sm text-gray-500 disabled:opacity-60"
            >
              🚪
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-4 pb-24 md:px-8 md:py-8 md:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile bottom navigation + quick action */}
      <div className="fixed inset-x-0 bottom-0 z-20 md:hidden">
        {quickActionOpen && (
          <div className="absolute inset-x-0 bottom-full mb-2 flex justify-center px-4">
            <div className="flex w-full max-w-sm gap-2 rounded-2xl border border-gray-100 bg-surface p-2 shadow-card">
              <button
                onClick={() => {
                  setQuickActionOpen(false)
                  navigate('/record/transfer')
                }}
                className="flex flex-1 flex-col items-center gap-1 rounded-xl px-3 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <span className="text-xl" aria-hidden="true">📷</span>
                สแกนสลิป
              </button>
              <button
                onClick={() => {
                  setQuickActionOpen(false)
                  navigate('/record/cash')
                }}
                className="flex flex-1 flex-col items-center gap-1 rounded-xl px-3 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <span className="text-xl" aria-hidden="true">💵</span>
                เงินสด
              </button>
            </div>
          </div>
        )}
        <nav className="relative flex items-stretch border-t border-gray-100 bg-surface">
          {MOBILE_NAV_ITEMS.slice(0, 2).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex flex-1 flex-col items-center gap-0.5 py-2.5 text-xs ${
                  isActive ? 'text-primary-700' : 'text-gray-400'
                }`
              }
            >
              <span className="text-lg" aria-hidden="true">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}

          <div className="flex flex-1 items-center justify-center">
            <button
              onClick={() => setQuickActionOpen((v) => !v)}
              aria-label="บันทึกรายรับ"
              aria-expanded={quickActionOpen}
              className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-primary-600 text-2xl text-white shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 focus-visible:ring-offset-2"
            >
              {quickActionOpen ? '✕' : '+'}
            </button>
          </div>

          {MOBILE_NAV_ITEMS.slice(2).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-1 flex-col items-center gap-0.5 py-2.5 text-xs ${
                  isActive ? 'text-primary-700' : 'text-gray-400'
                }`
              }
            >
              <span className="text-lg" aria-hidden="true">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
          <NavLink
            to="/summary"
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-0.5 py-2.5 text-xs ${
                isActive ? 'text-primary-700' : 'text-gray-400'
              }`
            }
          >
            <span className="text-lg" aria-hidden="true">📊</span>
            สรุป
          </NavLink>
        </nav>
      </div>
    </div>
  )
}
