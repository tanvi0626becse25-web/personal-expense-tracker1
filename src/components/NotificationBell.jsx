import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  dismissNotification,
  getBudget,
  getNotifications,
  getSubscriptions,
  getTransactions,
  markAllNotificationsRead,
  refreshSystemNotifications,
  updateNotification,
} from '../utils/storage.js'

const PANEL_WIDTH = 385
const GAP = 8

// Notification trigger + dropdown. Lives in the top bar, right next to the
// theme toggle. The panel opens to the right of the icon (left edge aligned
// with the trigger) and is clamped so it never leaves the viewport.
function NotificationBell() {
  const [notifications, setNotifications] = useState(() => getNotifications())
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState({ left: GAP, top: 70, width: PANEL_WIDTH })
  const wrapRef = useRef(null)
  const triggerRef = useRef(null)

  useEffect(() => {
    const sync = () => {
      refreshSystemNotifications(getTransactions(), getBudget(), getSubscriptions())
      setNotifications(getNotifications())
    }
    sync()
    window.addEventListener('ledgerly:notifications', sync)
    window.addEventListener('ledgerly:subscriptions', sync)
    window.addEventListener('storage', sync)
    const interval = window.setInterval(sync, 60_000)
    return () => {
      window.removeEventListener('ledgerly:notifications', sync)
      window.removeEventListener('ledgerly:subscriptions', sync)
      window.removeEventListener('storage', sync)
      window.clearInterval(interval)
    }
  }, [])

  const place = useCallback(() => {
    const el = triggerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const vw = document.documentElement.clientWidth
    const width = Math.min(PANEL_WIDTH, vw - GAP * 2)
    // Open towards the right from the icon; shift left only if it would overflow.
    const left = Math.max(GAP, Math.min(rect.left, vw - width - GAP))
    setPos({ left, top: rect.bottom + GAP, width })
  }, [])

  useLayoutEffect(() => {
    if (!open) return undefined
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open, place])

  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); triggerRef.current?.focus() } }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const unread = notifications.filter((item) => !item.read).length

  return (
    <div className="notification-wrap" ref={wrapRef}>
      <button
        type="button"
        ref={triggerRef}
        className="notification-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`Notifications, ${unread} unread`}
        title="Notifications"
      >
        <span aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg></span>
        <span className="notification-label">Notifications</span>
        {unread > 0 && <span className="notification-count">{unread}</span>}
      </button>
      {open && (
        <section
          className="notification-panel"
          aria-label="Notification centre"
          style={{ left: pos.left, top: pos.top, width: pos.width }}
        >
          <div className="notification-panel-head">
            <div><strong>Notifications</strong><span>{unread} unread</span></div>
            <button type="button" className="notification-mark-all" onClick={() => setNotifications(markAllNotificationsRead())}>Mark all read</button>
          </div>
          <div className="notification-list">
            {notifications.length === 0 ? (
              <div className="notification-empty">You’re all caught up.</div>
            ) : notifications.map((item) => (
              <article className={`notification-item ${item.read ? 'is-read' : ''}`} key={item.id}>
                <button type="button" className="notification-copy" onClick={() => setNotifications(updateNotification(item.id, { read: true }))}>
                  <span className={`notification-kind ${item.kind || 'activity'}`} aria-hidden="true">
                    {item.kind === 'renewal' ? '↻' : item.kind === 'budget' ? '!' : '•'}
                  </span>
                  <span><strong>{item.title}</strong><small>{item.message}</small><time>{new Date(item.createdAt).toLocaleString()}</time></span>
                </button>
                <button type="button" className="notification-dismiss" onClick={() => setNotifications(dismissNotification(item.id))} aria-label={`Dismiss ${item.title}`}>×</button>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

export default NotificationBell
