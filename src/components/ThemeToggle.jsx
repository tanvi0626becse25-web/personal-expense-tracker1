import { useEffect, useState } from 'react'

function ThemeToggle({ className = '' }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('ledgerly_theme') || 'light')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('ledgerly_theme', theme)
    window.dispatchEvent(new Event('ledgerly:theme'))
  }, [theme])

  useEffect(() => {
    const syncTheme = () => setTheme(localStorage.getItem('ledgerly_theme') || 'light')
    window.addEventListener('storage', syncTheme)
    window.addEventListener('ledgerly:theme', syncTheme)
    return () => {
      window.removeEventListener('storage', syncTheme)
      window.removeEventListener('ledgerly:theme', syncTheme)
    }
  }, [])

  return (
    <button
      type="button"
      className={className}
      onClick={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
    >
      <span aria-hidden="true">{theme === 'dark' ? '☼' : '◐'}</span>
      <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
    </button>
  )
}

export default ThemeToggle
