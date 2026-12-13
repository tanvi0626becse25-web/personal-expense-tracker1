import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar.jsx'
import AppTopbar from '../components/AppTopbar.jsx'
import { addSubscription, deleteSubscription, getCurrentUser, getSubscriptions, updateSubscription } from '../utils/storage.js'
import { EXPENSE_CATEGORIES, formatCurrency, formatLocalDate } from '../utils/calculations.js'

const emptyForm = {
  name: '',
  category: 'Bills',
  amount: '',
  frequency: 'monthly',
  nextPaymentDate: formatLocalDate(),
  notes: '',
}

function monthlyEquivalent(subscription) {
  const amount = Number(subscription.amount) || 0
  if (subscription.frequency === 'yearly') return amount / 12
  if (subscription.frequency === 'weekly') return amount * 52 / 12
  return amount
}

function SubscriptionForm({ editing, onCancel, onSave }) {
  const [form, setForm] = useState(editing || emptyForm)
  const [error, setError] = useState('')
  function change(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }
  function submit(event) {
    event.preventDefault()
    if (!form.name.trim() || !form.nextPaymentDate || Number(form.amount) <= 0 || !Number.isFinite(Number(form.amount))) {
      setError('Add a name, a valid amount, and the next payment date.')
      return
    }
    onSave({ ...form, name: form.name.trim(), amount: Number(form.amount) })
  }
  return (
    <div className="modal-overlay" onMouseDown={(event) => event.target === event.currentTarget && onCancel()}>
      <form className="modal subscription-form" onSubmit={submit}>
        <div className="modal-head"><h2>{editing ? 'Edit subscription' : 'Add subscription'}</h2><button type="button" className="modal-close" onClick={onCancel} aria-label="Close">×</button></div>
        <div className="field"><label htmlFor="subscription-name">Name</label><input id="subscription-name" value={form.name} onChange={(event) => change('name', event.target.value)} required autoFocus placeholder="e.g. Music streaming" /></div>
        <div className="subscription-form-grid">
          <div className="field"><label htmlFor="subscription-category">Category</label>
            <select id="subscription-category" value={form.category} onChange={(event) => change('category', event.target.value)}>
              {[...new Set([...EXPENSE_CATEGORIES, form.category])].map((category) => <option key={category}>{category}</option>)}
            </select>
          </div>
          <div className="field"><label htmlFor="subscription-amount">Amount (₹)</label><input id="subscription-amount" type="number" min="0.01" step="0.01" value={form.amount} onChange={(event) => change('amount', event.target.value)} required /></div>
          <div className="field"><label htmlFor="subscription-frequency">Billing frequency</label>
            <select id="subscription-frequency" value={form.frequency} onChange={(event) => change('frequency', event.target.value)}>
              <option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="yearly">Yearly</option>
            </select>
          </div>
          <div className="field"><label htmlFor="subscription-next-date">Next payment date</label><input id="subscription-next-date" type="date" value={form.nextPaymentDate} onChange={(event) => change('nextPaymentDate', event.target.value)} required /></div>
        </div>
        <div className="field"><label htmlFor="subscription-notes">Notes (optional)</label><textarea id="subscription-notes" rows="2" value={form.notes || ''} onChange={(event) => change('notes', event.target.value)} placeholder="Anything to remember about this payment" /></div>
        {error && <p className="field-error" role="alert">{error}</p>}
        <div className="modal-actions"><button type="button" className="btn btn-outline btn-block" onClick={onCancel}>Cancel</button><button className="btn btn-primary btn-block">Save subscription</button></div>
      </form>
    </div>
  )
}

function Subscriptions() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [items, setItems] = useState([])
  const [editing, setEditing] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')

  useEffect(() => {
    const currentUser = getCurrentUser()
    if (!currentUser) { navigate('/login'); return }
    setUser(currentUser)
    setItems(getSubscriptions())
  }, [navigate])

  const categories = [...new Set(items.map((item) => item.category).filter(Boolean))]
  const visibleItems = useMemo(() => items
    .filter((item) => (category === 'all' || item.category === category) && item.name.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => a.nextPaymentDate.localeCompare(b.nextPaymentDate)), [items, category, search])
  const monthlyTotal = items.reduce((sum, item) => sum + monthlyEquivalent(item), 0)
  const now = new Date(`${formatLocalDate()}T00:00:00`)
  const upcoming = items.filter((item) => {
    const days = Math.ceil((new Date(`${item.nextPaymentDate}T00:00:00`) - now) / 86400000)
    return days >= 0 && days <= 30
  }).sort((a, b) => a.nextPaymentDate.localeCompare(b.nextPaymentDate))

  function save(data) {
    const updated = editing ? updateSubscription(editing.id, data) : addSubscription(data)
    setItems(updated)
    setEditing(null)
    setShowForm(false)
  }
  function edit(item) {
    setEditing(item)
    setShowForm(true)
  }
  function remove(item) {
    if (!window.confirm(`Delete ${item.name} from your subscriptions?`)) return
    setItems(deleteSubscription(item.id))
  }
  function closeForm() {
    setShowForm(false)
    setEditing(null)
  }

  return (
    <div className="app-shell">
      <Sidebar user={user} />
      <main className="app-main">
        <AppTopbar />
        <div className="app-header">
          <div><h1>Subscriptions</h1><p className="sub">Keep recurring costs and upcoming renewals in view. Payments are not processed here.</p></div>
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ Add subscription</button>
        </div>
        <div className="stat-cards subscription-stats">
          <div className="stat-card"><div className="label">Active subscriptions</div><div className="value">{items.length}</div></div>
          <div className="stat-card expense"><div className="label">Estimated monthly cost</div><div className="value">{formatCurrency(monthlyTotal)}</div></div>
          <div className="stat-card balance"><div className="label">Upcoming in 30 days</div><div className="value">{upcoming.length}</div></div>
        </div>
        {upcoming.length > 0 && <section className="panel upcoming-panel">
          <div className="panel-head"><div><span className="panel-kicker">Next 30 days</span><h3>Upcoming renewals</h3></div><span className="small-chip">{upcoming.length} due</span></div>
          <div className="renewal-list">{upcoming.map((item) => {
            const days = Math.ceil((new Date(`${item.nextPaymentDate}T00:00:00`) - now) / 86400000)
            return <div className="renewal-row" key={item.id}><span className="renewal-icon">↻</span><div><strong>{item.name}</strong><small>{item.category} · {days === 0 ? 'Due today' : `Due in ${days} day${days === 1 ? '' : 's'}`}</small></div><b>{formatCurrency(item.amount)}</b></div>
          })}</div>
        </section>}

        <section className="panel">
          <div className="panel-head subscription-list-heading"><div><span className="panel-kicker">Your recurring costs</span><h3>All subscriptions</h3></div>
            <div className="subscription-filters">
              <label className="sr-only" htmlFor="subscription-search">Search subscriptions</label>
              <input id="subscription-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name" />
              <label className="sr-only" htmlFor="subscription-category-filter">Filter category</label>
              <select id="subscription-category-filter" value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">All categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select>
            </div>
          </div>
          {visibleItems.length ? <div className="subscription-list">{visibleItems.map((item) => (
            <article className="subscription-row" key={item.id}>
              <div className="subscription-symbol" aria-hidden="true">↻</div>
              <div className="subscription-main"><strong>{item.name}</strong><span>{item.category} · {item.frequency[0].toUpperCase() + item.frequency.slice(1)}</span>{item.notes && <small>{item.notes}</small>}</div>
              <div className="subscription-cost"><strong>{formatCurrency(item.amount)}</strong><span>Next: {new Date(`${item.nextPaymentDate}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span></div>
              <div className="row-actions"><button className="btn btn-outline btn-sm" onClick={() => edit(item)}>Edit</button><button className="btn btn-danger btn-sm" onClick={() => remove(item)}>Delete</button></div>
            </article>
          ))}</div> : <div className="empty-state"><h3>{items.length ? 'No subscriptions match' : 'No subscriptions yet'}</h3><p>{items.length ? 'Try a different search or category.' : 'Add recurring payments to see upcoming renewals and monthly cost estimates.'}</p>{!items.length && <button className="btn btn-outline btn-sm" onClick={() => setShowForm(true)}>Add your first subscription</button>}</div>}
        </section>
      </main>
      {showForm && <SubscriptionForm editing={editing} onCancel={closeForm} onSave={save} />}
    </div>
  )
}

export default Subscriptions
