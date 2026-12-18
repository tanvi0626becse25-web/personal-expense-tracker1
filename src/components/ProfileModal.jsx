import { useEffect, useRef, useState } from 'react'
import Avatar from './Avatar.jsx'
import { updateProfile } from '../utils/storage.js'

// Shrinks a chosen photo to a small square data-URL so it fits in localStorage.
function resizeImage(file, size = 160) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('read'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('decode'))
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const side = Math.min(img.width, img.height)
        canvas.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size)
        resolve(canvas.toDataURL('image/jpeg', 0.85))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

function ProfileModal({ user, onClose, onLogout }) {
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ fullName: '', email: '', avatar: '' })
  const [error, setError] = useState('')
  const fileRef = useRef(null)

  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function startEdit() {
    setForm({ fullName: user?.fullName || '', email: user?.email || '', avatar: user?.avatar || '' })
    setError('')
    setEditing(true)
  }

  async function handleFile(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) { setError('Please choose an image file.'); return }
    try {
      const avatar = await resizeImage(file)
      setForm((prev) => ({ ...prev, avatar }))
      setError('')
    } catch {
      setError('That image could not be read.')
    }
  }

  function handleSave(event) {
    event.preventDefault()
    const result = updateProfile(form)
    if (!result.success) { setError(result.message); return }
    window.dispatchEvent(new CustomEvent('ledgerly:toast', { detail: { message: 'Profile updated.', tone: 'success' } }))
    setEditing(false)
  }

  const preview = editing ? { ...user, ...form } : user

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal profile-modal" role="dialog" aria-modal="true" aria-label="Profile" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{editing ? 'Edit profile' : 'Your profile'}</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close profile">×</button>
        </div>

        <div className="profile-hero">
          <Avatar user={preview} size={84} className="profile-avatar" />
          {editing ? (
            <div className="profile-photo-actions">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => fileRef.current?.click()}>Upload photo</button>
              {form.avatar && <button type="button" className="btn btn-outline btn-sm" onClick={() => setForm((p) => ({ ...p, avatar: '' }))}>Remove</button>}
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleFile} />
            </div>
          ) : (
            <>
              <div className="profile-name">{user?.fullName || 'Guest User'}</div>
              <div className="profile-email">{user?.email || 'guest@ledgerly.app'}</div>
            </>
          )}
        </div>

        {editing ? (
          <form onSubmit={handleSave} noValidate>
            <div className="field">
              <label htmlFor="profile-name">Full name</label>
              <input id="profile-name" value={form.fullName} onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))} autoComplete="name" />
            </div>
            <div className="field">
              <label htmlFor="profile-email">Email</label>
              <input id="profile-email" type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} autoComplete="email" />
            </div>
            {error && <div className="field-error" role="alert">{error}</div>}
            <div className="modal-actions">
              <button type="button" className="btn btn-outline" onClick={() => setEditing(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Save changes</button>
            </div>
          </form>
        ) : (
          <>
            <dl className="profile-details">
              <div><dt>Full name</dt><dd>{user?.fullName || 'Guest User'}</dd></div>
              <div><dt>Email</dt><dd>{user?.email || 'guest@ledgerly.app'}</dd></div>
            </dl>
            <p className="profile-note">Details are saved only in this browser.</p>
            <div className="modal-actions">
              <button type="button" className="btn btn-outline" onClick={onLogout}>Log out</button>
              <button type="button" className="btn btn-primary" onClick={startEdit}>Edit profile</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default ProfileModal
