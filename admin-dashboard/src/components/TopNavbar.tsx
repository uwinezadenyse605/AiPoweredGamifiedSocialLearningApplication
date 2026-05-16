import type { NavGroup, AdminSection } from '../admin/types'
import { ShieldCheck, LogOut, Sun, Moon } from 'lucide-react'

type Props = {
  navGroups: NavGroup[]
  activeSection: AdminSection
  setActiveSection: (s: AdminSection) => void
  theme: 'light' | 'dark'
  setTheme: (t: 'light' | 'dark') => void
  onSignOut: () => void
}

export default function TopNavbar({ navGroups, activeSection, setActiveSection, theme, setTheme, onSignOut }: Props) {
  return (
    <header className="top-navbar panel">
      <div className="sidebar-header">
        <div className="app-brand">
          <div className="brand-logo"><ShieldCheck size={28} /></div>
          <h2>Admin Dashboard</h2>
        </div>
      </div>

      <nav className="dashboard-nav">
        {navGroups.map((group) => (
          <div className="nav-group" key={group.title}>
            <div className="nav-group-items">
              {group.items.map((item) => (
                <button
                  key={item.targetId}
                  className={activeSection === item.targetId ? 'nav-link active' : 'nav-link'}
                  onClick={() => setActiveSection(item.targetId as AdminSection)}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button className="ghost" style={{ marginRight: '1rem', padding: '0.6rem' }} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Toggle theme">
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button className="sign-out-btn" onClick={onSignOut}>
          <LogOut size={18} />
          <span>Sign out</span>
        </button>
      </div>
    </header>
  )
}
