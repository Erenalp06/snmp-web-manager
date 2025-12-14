import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom'
import CredentialsPage from './pages/CredentialsPage'
import DiscoveryPage from './pages/DiscoveryPage'
import AssetsPage from './pages/AssetsPage'
import AssetDetailPage from './pages/AssetDetailPage'
import TemplatesPage from './pages/TemplatesPage'
import { Key, Search, Server, FileText, Network } from 'lucide-react'

function NavLink({ to, icon: Icon, children }: { to: string; icon: any; children: React.ReactNode }) {
  const location = useLocation()
  const isActive = location.pathname === to || (to !== '/' && location.pathname.startsWith(to))
  
  return (
    <Link
      to={to}
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
        isActive
          ? 'bg-slate-900 text-white'
          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
      }`}
    >
      <Icon className="h-4 w-4" />
      {children}
    </Link>
  )
}

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-slate-50">
        <nav className="bg-white border-b border-slate-200 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center gap-8">
                <div className="flex items-center gap-2">
                  <Network className="h-6 w-6 text-slate-900" />
                  <h1 className="text-xl font-semibold text-slate-900">SNMP Manager</h1>
                </div>
                <div className="hidden md:flex items-center gap-2">
                  <NavLink to="/assets" icon={Server}>
                    Assets
                  </NavLink>
                  <NavLink to="/discovery" icon={Search}>
                    Discovery
                  </NavLink>
                  <NavLink to="/credentials" icon={Key}>
                    Credentials
                  </NavLink>
                  <NavLink to="/templates" icon={FileText}>
                    Templates
                  </NavLink>
                </div>
              </div>
            </div>
          </div>
        </nav>

        <main className="max-w-7xl mx-auto py-8 sm:px-6 lg:px-8">
          <Routes>
            <Route path="/" element={<AssetsPage />} />
            <Route path="/credentials" element={<CredentialsPage />} />
            <Route path="/discovery" element={<DiscoveryPage />} />
            <Route path="/assets" element={<AssetsPage />} />
            <Route path="/assets/:id" element={<AssetDetailPage />} />
            <Route path="/templates" element={<TemplatesPage />} />
          </Routes>
        </main>
      </div>
    </Router>
  )
}

export default App

