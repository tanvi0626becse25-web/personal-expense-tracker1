import { useEffect, useState } from 'react'
import ThemeToggle from './ThemeToggle.jsx'
import NotificationBell from './NotificationBell.jsx'
import Avatar from './Avatar.jsx'
import { getCurrentUser } from '../utils/storage.js'

// Slim top bar shown above the content of every signed-in page.
// Dark Mode toggle and Notifications sit together on the left; on phones (where the sidebar's
// profile block is hidden) a small avatar button opens the profile instead.
function AppTopbar() {
  const [user, setUser] = useState(() => getCurrentUser())

  useEffect(() => {
    const sync = () => setUser(getCurrentUser())
    window.addEventListener('ledgerly:profile', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('ledgerly:profile', sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  return (
    <div className="app-topbar">
      <div className="topbar-controls">
        <ThemeToggle className="theme-toggle-top" />
        <NotificationBell />
      </div>
      <button
        type="button"
        className="topbar-profile"
        onClick={() => window.dispatchEvent(new Event('ledgerly:open-profile'))}
        aria-label="Open profile"
        title="Profile"
      >
        <Avatar user={user} size={32} />
      </button>
    </div>
  )
}

export default AppTopbar
