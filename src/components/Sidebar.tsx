import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Users, BookOpen, TrendingDown,
  TrendingUp, Wallet, BarChart3, Settings, Sprout, X, Menu, CalendarRange
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useState } from 'react'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/farmers', icon: Users, label: 'Farmers' },
  { to: '/ledger', icon: BookOpen, label: 'Farmer Ledger' },
  { to: '/seasons', icon: CalendarRange, label: 'Crop Seasons' },
  { to: '/expenses', icon: TrendingDown, label: 'Expenses' },
  { to: '/income', icon: TrendingUp, label: 'Crop Income' },
  { to: '/advances', icon: Wallet, label: 'Cash Advances' },
  { to: '/reports', icon: BarChart3, label: 'Reports' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

function SidebarContent({ onClose }: { onClose?: () => void }) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-4 py-5 border-b border-green-800">
        <div className="w-9 h-9 bg-green-400 rounded-lg flex items-center justify-center shadow-inner">
          <Sprout size={22} className="text-green-900" />
        </div>
        <div>
          <div className="text-white font-bold text-sm leading-tight">Agriculture ERP</div>
          <div className="text-green-300 text-xs">Farm Management System</div>
        </div>
        {onClose && (
          <button onClick={onClose} className="ml-auto text-green-300 hover:text-white md:hidden">
            <X size={20} />
          </button>
        )}
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onClose}
            className={({ isActive }) => cn(
              'sidebar-item',
              isActive
                ? 'bg-green-700/60 text-white font-semibold'
                : 'text-green-100 hover:bg-green-800/50 hover:text-white'
            )}
          >
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="px-4 py-4 border-t border-green-800">
        <div className="text-xs text-green-400 text-center">
          © 2024 Agri ERP v1.0 · PKR
        </div>
      </div>
    </div>
  )
}

export function Sidebar() {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <>
      <aside className="hidden md:flex w-60 bg-green-900 flex-col h-screen sticky top-0 no-print">
        <SidebarContent />
      </aside>

      <button
        onClick={() => setMobileOpen(true)}
        className="fixed top-4 left-4 z-40 md:hidden bg-green-700 text-white p-2 rounded-lg shadow-lg no-print"
      >
        <Menu size={20} />
      </button>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden no-print">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-60 bg-green-900">
            <SidebarContent onClose={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}
    </>
  )
}
