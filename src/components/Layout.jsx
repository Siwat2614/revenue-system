import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { Wallet, Home, Store, Receipt, BarChart3, Sheet, Plus, X } from 'lucide-react'
import AddRevenueMenu from './AddRevenueMenu'

const NAV_ITEMS = [
  { to: '/', label: 'หน้าหลัก', Icon: Home },
  { to: '/businesses', label: 'ธุรกิจ', Icon: Store },
  { to: '/history', label: 'ประวัติรายรับ', Icon: Receipt },
  { to: '/summary', label: 'สรุปรายรับ', Icon: BarChart3 },
]

const MOBILE_NAV_ITEMS = [
  { to: '/', label: 'หน้าหลัก', Icon: Home },
  { to: '/businesses', label: 'ธุรกิจ', Icon: Store },
  { to: '/history', label: 'ประวัติ', Icon: Receipt },
]

export default function Layout({ children }) {
  const sheetUrl = import.meta.env.VITE_GOOGLE_SHEET_URL
  const [quickActionOpen, setQuickActionOpen] = useState(false)

  return (
    <div className="min-h-screen bg-canvas md:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-gray-100 bg-surface md:flex md:flex-col">
        <div className="flex items-center gap-2 px-5 py-5 text-lg font-bold text-primary-700">
          <Wallet size={22} aria-hidden="true" />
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
              <item.Icon size={18} aria-hidden="true" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        {sheetUrl && (
          <a
            href={sheetUrl}
            target="_blank"
            rel="noreferrer"
            className="m-3 flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-500 hover:bg-gray-50"
          >
            <Sheet size={16} aria-hidden="true" />
            เปิด Google Sheets
          </a>
        )}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-surface/90 px-4 py-3 backdrop-blur md:hidden">
          <div className="flex items-center gap-2 font-bold text-primary-700">
            <Wallet size={20} aria-hidden="true" />
            <span>ระบบรายรับ</span>
          </div>
          {sheetUrl && (
            <a
              href={sheetUrl}
              target="_blank"
              rel="noreferrer"
              aria-label="เปิด Google Sheets"
              className="rounded-lg border border-gray-200 p-1.5 text-gray-500"
            >
              <Sheet size={16} aria-hidden="true" />
            </a>
          )}
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-4 pb-24 md:px-8 md:py-8 md:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile bottom navigation + quick action */}
      <div className="fixed inset-x-0 bottom-0 z-20 md:hidden">
        {quickActionOpen && (
          <div className="absolute inset-x-0 bottom-full mb-2 flex justify-center px-4">
            <AddRevenueMenu className="w-full max-w-sm" onNavigate={() => setQuickActionOpen(false)} />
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
              <item.Icon size={20} aria-hidden="true" />
              {item.label}
            </NavLink>
          ))}

          <div className="flex flex-1 items-center justify-center">
            <button
              onClick={() => setQuickActionOpen((v) => !v)}
              aria-label="บันทึกรายรับ"
              aria-expanded={quickActionOpen}
              className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-primary-600 text-white shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 focus-visible:ring-offset-2"
            >
              {quickActionOpen ? <X size={26} /> : <Plus size={26} />}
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
              <item.Icon size={20} aria-hidden="true" />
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
            <BarChart3 size={20} aria-hidden="true" />
            สรุป
          </NavLink>
        </nav>
      </div>
    </div>
  )
}
