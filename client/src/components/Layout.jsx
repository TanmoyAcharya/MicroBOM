import { NavLink } from 'react-router-dom';
import { HiOutlineHome, HiOutlineCube, HiOutlineClipboardList, HiOutlineCog, HiOutlineChartBar, HiOutlineExclamationCircle, HiOutlineCheckCircle } from 'react-icons/hi';

const nav = [
  { to: '/', label: 'Dashboard', icon: HiOutlineHome },
  { to: '/items', label: 'Items / Materials', icon: HiOutlineCube },
  { to: '/boms', label: 'Bill of Materials', icon: HiOutlineClipboardList },
  { to: '/production', label: 'Production', icon: HiOutlineCog },
  { to: '/inventory', label: 'Inventory', icon: HiOutlineChartBar },
  { to: '/finished-goods', label: 'Finished Goods', icon: HiOutlineCheckCircle },
  { to: '/wastage', label: 'Wastage', icon: HiOutlineExclamationCircle },
];

export default function Layout({ children }) {
  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col shrink-0">
        <div className="px-6 py-5 border-b border-slate-700">
          <h1 className="text-xl font-bold tracking-tight">
            <span className="text-emerald-400">Micro</span>BOM
          </h1>
          <p className="text-xs text-slate-400 mt-1">Simple BOM Management</p>
        </div>
        <nav className="flex-1 py-4 overflow-y-auto">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-6 py-2.5 text-sm transition-colors ${
                  isActive
                    ? 'bg-slate-800 text-emerald-400 border-r-2 border-emerald-400'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="px-6 py-4 border-t border-slate-700 text-xs text-slate-500">
          MicroBOM v1.0
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        <div className="p-6 max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
