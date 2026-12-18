import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar.jsx'
import AppTopbar from '../components/AppTopbar.jsx'
import TransactionForm from '../components/TransactionForm.jsx'
import { addTransaction, getCurrentUser, getTransactions } from '../utils/storage.js'
import { calculateTotals, formatCurrency, formatLocalDate } from '../utils/calculations.js'

const weekdayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function Calendar() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [selectedDate, setSelectedDate] = useState(formatLocalDate())
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    const currentUser = getCurrentUser()
    if (!currentUser) {
      navigate('/login')
      return
    }
    setUser(currentUser)
    setTransactions(getTransactions())
  }, [navigate])

  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const firstWeekday = new Date(month.getFullYear(), month.getMonth(), 1).getDay()
  const cells = [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)]
  while (cells.length % 7) cells.push(null)

  const byDate = useMemo(() => {
    const days = {}
    transactions.forEach((transaction) => {
      if (!transaction.date) return
      days[transaction.date] ||= { income: 0, expense: 0, transactions: [] }
      days[transaction.date][transaction.type] += Number(transaction.amount) || 0
      days[transaction.date].transactions.push(transaction)
    })
    return days
  }, [transactions])

  const selectedItems = byDate[selectedDate]?.transactions || []
  const selectedTotals = calculateTotals(selectedItems)
  const monthLabel = month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })

  function changeMonth(offset) {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1))
  }

  function selectDay(day) {
    if (!day) return
    setSelectedDate(formatLocalDate(new Date(month.getFullYear(), month.getMonth(), day)))
  }

  function goToToday() {
    const today = new Date()
    setMonth(new Date(today.getFullYear(), today.getMonth(), 1))
    setSelectedDate(formatLocalDate(today))
  }

  function saveTransaction(data) {
    setTransactions(addTransaction(data))
    setShowForm(false)
  }

  return (
    <div className="app-shell">
      <Sidebar user={user} />
      <main className="app-main">
        <AppTopbar />
        <div className="app-header">
          <div><h1>Expense calendar</h1><p className="sub">Browse income and expenses by day.</p></div>
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ Add for {selectedDate}</button>
        </div>
        <div className="calendar-layout">
          <section className="panel calendar-panel" aria-label="Monthly transaction calendar">
            <div className="calendar-toolbar">
              <div className="calendar-month-controls">
                <button className="btn btn-outline btn-sm" onClick={() => changeMonth(-1)} aria-label="Previous month">←</button>
                <h2>{monthLabel}</h2>
                <button className="btn btn-outline btn-sm" onClick={() => changeMonth(1)} aria-label="Next month">→</button>
              </div>
              <button className="btn btn-outline btn-sm" onClick={goToToday}>Today</button>
            </div>
            <div className="calendar-grid">
              {weekdayNames.map((day) => <div className="calendar-weekday" key={day}>{day}</div>)}
              {cells.map((day, index) => {
                const date = day ? formatLocalDate(new Date(month.getFullYear(), month.getMonth(), day)) : ''
                const activity = byDate[date]
                return (
                  <button
                    key={`${date || 'empty'}-${index}`}
                    className={`calendar-day ${day ? '' : 'is-blank'} ${date === selectedDate ? 'is-selected' : ''} ${date === formatLocalDate() ? 'is-today' : ''}`}
                    disabled={!day}
                    onClick={() => selectDay(day)}
                    aria-label={day ? `${date}${activity ? `, ${activity.transactions.length} transactions` : ''}` : undefined}
                    aria-pressed={date === selectedDate}
                  >
                    {day && <>
                      <span className="calendar-day-number">{day}</span>
                      {activity && <span className="calendar-dots" aria-label={`${activity.income ? 'income ' : ''}${activity.expense ? 'expense' : ''}`}>
                        {activity.income > 0 && <i className="income-dot" />}
                        {activity.expense > 0 && <i className="expense-dot" />}
                      </span>}
                      {activity && <span className="calendar-day-count">{activity.transactions.length} item{activity.transactions.length === 1 ? '' : 's'}</span>}
                    </>}
                  </button>
                )
              })}
            </div>
            <div className="calendar-legend"><span><i className="income-dot" />Income</span><span><i className="expense-dot" />Expense</span></div>
          </section>

          <section className="panel calendar-day-panel">
            <div className="panel-head">
              <div><span className="panel-kicker">Selected day</span><h3>{new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</h3></div>
              <button className="btn btn-outline btn-sm" onClick={() => setShowForm(true)}>+ Add</button>
            </div>
            <div className="calendar-day-totals">
              <div><span>Income</span><strong className="amount-income">{formatCurrency(selectedTotals.income)}</strong></div>
              <div><span>Expenses</span><strong className="amount-expense">{formatCurrency(selectedTotals.expenses)}</strong></div>
              <div><span>Net</span><strong>{formatCurrency(selectedTotals.balance)}</strong></div>
            </div>
            {selectedItems.length ? (
              <ul className="calendar-transactions">
                {selectedItems.map((item) => (
                  <li key={item.id}>
                    <span className={`tx-dot ${item.type === 'expense' ? 'expense' : ''}`} />
                    <div><strong>{item.category}</strong><small>{item.note || 'No description'}</small></div>
                    <b className={item.type === 'income' ? 'amount-income' : 'amount-expense'}>{item.type === 'income' ? '+' : '−'}{formatCurrency(item.amount)}</b>
                  </li>
                ))}
              </ul>
            ) : <div className="empty-state calendar-empty"><p>No transactions on this date.</p><button className="btn btn-outline btn-sm" onClick={() => setShowForm(true)}>Add a transaction</button></div>}
          </section>
        </div>
      </main>
      {showForm && <TransactionForm initialDate={selectedDate} onSave={saveTransaction} onCancel={() => setShowForm(false)} />}
    </div>
  )
}

export default Calendar
