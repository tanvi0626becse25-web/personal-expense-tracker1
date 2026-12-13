import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar.jsx'
import AppTopbar from '../components/AppTopbar.jsx'
import { addTransaction, getCurrentUser } from '../utils/storage.js'
import { formatCurrency, formatLocalDate } from '../utils/calculations.js'
import { calculateSettlement, customSharesMatchTotal, splitEqually } from '../utils/splitExpenses.js'

const makeParticipant = (id, name = '', paid = '') => ({ id, name, paid, customShare: '' })
const toCents = (value) => Number.isFinite(Number(value)) ? Math.round(Number(value) * 100) : 0

function SplitCalculator() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [title, setTitle] = useState('')
  const [total, setTotal] = useState('')
  const [mode, setMode] = useState('equal')
  const [participants, setParticipants] = useState([makeParticipant('p1', 'You'), makeParticipant('p2')])
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const currentUser = getCurrentUser()
    if (!currentUser) { navigate('/login'); return }
    setUser(currentUser)
    setParticipants([makeParticipant('p1', currentUser.fullName?.split(' ')[0] || 'You'), makeParticipant('p2')])
  }, [navigate])

  const totalCents = toCents(total)
  const shares = useMemo(() => {
    if (!totalCents || participants.length === 0) return []
    return mode === 'custom'
      ? participants.map((person) => toCents(person.customShare))
      : splitEqually(totalCents, participants.length)
  }, [totalCents, participants, mode])
  const customSharesValid = mode !== 'custom' || customSharesMatchTotal(totalCents, shares)
  const paidCents = participants.map((person) => toCents(person.paid))
  const paidMatchesTotal = paidCents.every((amount) => amount >= 0) && paidCents.reduce((sum, amount) => sum + amount, 0) === totalCents && totalCents > 0
  const validNames = participants.length >= 2 &&
    participants.every((person) => person.name.trim()) &&
    new Set(participants.map((person) => person.name.trim().toLowerCase())).size === participants.length
  const canCalculate = Number.isFinite(Number(total)) && Number(total) > 0 && validNames && customSharesValid
  const settlements = useMemo(() => {
    if (!canCalculate || !paidMatchesTotal) return []
    return calculateSettlement(participants, shares, paidCents)
  }, [canCalculate, paidMatchesTotal, participants, shares, paidCents])

  function changeParticipant(id, field, value) {
    setSaved(false)
    setParticipants((current) => current.map((person) => person.id === id ? { ...person, [field]: value } : person))
  }
  function addPerson() {
    setSaved(false)
    setParticipants((current) => [...current, makeParticipant(`p-${Date.now()}-${current.length}`)])
  }
  function removePerson(id) {
    if (participants.length <= 2) return
    setSaved(false)
    setParticipants((current) => current.filter((person) => person.id !== id))
  }
  function updateTotal(value) {
    setTotal(value)
    setSaved(false)
  }
  function handleSaveTransaction() {
    if (!canCalculate || !title.trim()) {
      setError('Add an expense title and make sure the split shares and participant names are valid.')
      return
    }
    addTransaction({ type: 'expense', amount: totalCents / 100, category: 'Other', date: formatLocalDate(), note: `Split: ${title.trim()}` })
    setError('')
    setSaved(true)
  }

  return (
    <div className="app-shell">
      <Sidebar user={user} />
      <main className="app-main">
        <AppTopbar />
        <div className="app-header"><div><h1>Split expense</h1><p className="sub">Work out fair shares and settle up without moving money.</p></div></div>
        <div className="split-layout">
          <section className="panel split-input-panel">
            <div className="panel-head"><div><span className="panel-kicker">Expense details</span><h3>Who shared this cost?</h3></div></div>
            <div className="field"><label htmlFor="split-title">Expense title</label><input id="split-title" value={title} onChange={(event) => { setTitle(event.target.value); setSaved(false) }} placeholder="e.g. Dinner out" /></div>
            <div className="field"><label htmlFor="split-total">Total amount (₹)</label><input id="split-total" type="number" min="0.01" step="0.01" value={total} onChange={(event) => updateTotal(event.target.value)} placeholder="0.00" /></div>
            <fieldset className="split-mode-field"><legend>How should the cost be split?</legend><label><input type="radio" name="split-mode" checked={mode === 'equal'} onChange={() => { setMode('equal'); setSaved(false) }} /> Equally</label><label><input type="radio" name="split-mode" checked={mode === 'custom'} onChange={() => { setMode('custom'); setSaved(false) }} /> Custom shares</label></fieldset>
            <div className="split-participants-head"><div><strong>Participants</strong><small>Enter each person’s contribution toward the total.</small></div><button type="button" className="btn btn-outline btn-sm" onClick={addPerson}>+ Add person</button></div>
            <div className="split-participants">
              {participants.map((person, index) => (
                <div className="split-participant-row" key={person.id}>
                  <div className="field"><label htmlFor={`participant-name-${person.id}`}>Name {index + 1}</label><input id={`participant-name-${person.id}`} value={person.name} onChange={(event) => changeParticipant(person.id, 'name', event.target.value)} placeholder="Participant name" /></div>
                  {mode === 'custom' && <div className="field"><label htmlFor={`participant-share-${person.id}`}>Share (₹)</label><input id={`participant-share-${person.id}`} type="number" min="0" step="0.01" value={person.customShare} onChange={(event) => changeParticipant(person.id, 'customShare', event.target.value)} placeholder="0.00" /></div>}
                  <div className="field"><label htmlFor={`participant-paid-${person.id}`}>Paid (₹)</label><input id={`participant-paid-${person.id}`} type="number" min="0" step="0.01" value={person.paid} onChange={(event) => changeParticipant(person.id, 'paid', event.target.value)} placeholder="0.00" /></div>
                  <button type="button" className="split-remove" onClick={() => removePerson(person.id)} disabled={participants.length <= 2} aria-label={`Remove ${person.name || `participant ${index + 1}`}`}>×</button>
                </div>
              ))}
            </div>
            {mode === 'custom' && !customSharesValid && totalCents > 0 && <p className="split-validation" role="alert">Custom shares must add up to {formatCurrency(totalCents / 100)}. Current total: {formatCurrency(shares.reduce((sum, share) => sum + share, 0) / 100)}.</p>}
            {canCalculate && !paidMatchesTotal && <p className="split-hint">For a balanced settlement, participant contributions need to add up to the expense total ({formatCurrency(totalCents / 100)}).</p>}
          </section>

          <section className="panel split-results">
            <div className="panel-head"><div><span className="panel-kicker">Calculation</span><h3>Shares and settlement</h3></div></div>
            {!canCalculate ? <div className="empty-state"><p>Enter an amount and at least two participant names to calculate shares.</p></div> : <>
              <div className="split-share-list">{participants.map((person, index) => <div className="split-share-row" key={person.id}><span><strong>{person.name || `Participant ${index + 1}`}</strong><small>Paid {formatCurrency(paidCents[index] / 100)}</small></span><b>{formatCurrency((shares[index] || 0) / 100)}</b></div>)}</div>
              <div className="split-total-line"><span>Total shares</span><strong>{formatCurrency(shares.reduce((sum, share) => sum + share, 0) / 100)}</strong></div>
              <div className="settlement-summary">
                <h4>Suggested settlement</h4>
                {paidMatchesTotal ? settlements.length ? settlements.map((item, index) => <p key={`${item.from}-${item.to}-${index}`}><strong>{item.from}</strong> pays <strong>{item.to}</strong> <b>{formatCurrency(item.cents / 100)}</b></p>) : <p>Everyone has already paid their share.</p> : <p>Enter contributions that add up to the total to calculate who owes whom.</p>}
              </div>
              <button type="button" className="btn btn-primary btn-block" disabled={!title.trim() || !canCalculate || saved} onClick={handleSaveTransaction}>
                {saved ? 'Saved as transaction' : 'Save total as an expense transaction'}
              </button>
              {error && <p className="field-error" role="alert">{error}</p>}
              <small className="split-save-note">Saving records the full expense amount in your regular transactions as “Other”. It does not charge participants.</small>
            </>}
          </section>
        </div>
      </main>
    </div>
  )
}

export default SplitCalculator
