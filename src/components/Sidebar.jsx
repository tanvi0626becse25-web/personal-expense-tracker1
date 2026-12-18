import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import Avatar from './Avatar.jsx'
import ProfileModal from './ProfileModal.jsx'
import { getCurrentUser, logoutUser } from '../utils/storage.js'

function Sidebar({ user }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [profile, setProfile] = useState(() => user || getCurrentUser())
  const [showProfile, setShowProfile] = useState(false)

  // Keep the profile block live: pages pass `user` after mount, and edits fire an event.
  useEffect(() => { if (user) setProfile(user) }, [user])
  useEffect(() => {
    const sync = () => setProfile(getCurrentUser())
    const open = () => setShowProfile(true)
    window.addEventListener('ledgerly:profile', sync)
    window.addEventListener('ledgerly:open-profile', open)
    return () => {
      window.removeEventListener('ledgerly:profile', sync)
      window.removeEventListener('ledgerly:open-profile', open)
    }
  }, [])

  const links = [
    { path: '/dashboard', label: 'Dashboard', icon: '▦' },
    { path: '/transactions', label: 'Transactions', icon: '↔' },
    { path: '/analytics', label: 'Analytics', icon: '◒' },
    { path: '/calendar', label: 'Calendar', icon: '▦' },
    { path: '/subscriptions', label: 'Subscriptions', icon: '↻' },
    { path: '/split', label: 'Split', icon: '÷' },
    { path: '/planner', label: 'Wishlist planner', icon: '◎' },
    { path: '/no-spend', label: 'No-spend challenge', icon: '✓' },
    { path: '/emergency-fund', label: 'Emergency fund', icon: '✚' },
  ]

  function handleLogout() {
    logoutUser()
    navigate('/login')
  }

  return (
    <aside className="app-sidebar">
      <Link to="/" className="brand sidebar-brand">
        <span className="brand-mark">₹</span>
        <span>Ledgerly</span>
      </Link>

      <div className="sidebar-section-label">Overview</div>
      <ul className="app-nav">
        {links.map((link) => (
          <li key={link.path}>
            <Link to={link.path} className={location.pathname === link.path ? 'active' : ''}>
              <span className="nav-icon">{link.icon}</span>
              <span>{link.label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="sidebar-note">
        <span className="sidebar-note-mark">₹</span>
        <div>
          <strong>Stay on track</strong>
          <span>Small entries make better insights.</span>
        </div>
      </div>

      <div className="sidebar-user">
        <button type="button" className="sidebar-user-btn" onClick={() => setShowProfile(true)} aria-label="Open profile" title="View profile">
          <Avatar user={profile} size={30} />
          <div className="sidebar-user-info">
            <div className="name">{profile?.fullName || 'Guest User'}</div>
            <div className="email">{profile?.email || 'guest@ledgerly.app'}</div>
          </div>
        </button>
        <button className="sidebar-logout" onClick={handleLogout} title="Logout" aria-label="Logout">↗</button>
      </div>

      {showProfile && (
        <ProfileModal
          user={profile}
          onClose={() => setShowProfile(false)}
          onLogout={() => { setShowProfile(false); handleLogout() }}
        />
      )}
    </aside>
  )
}

export default Sidebar
