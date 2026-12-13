import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar.jsx'
import AppTopbar from '../components/AppTopbar.jsx'
import TransactionForm from '../components/TransactionForm.jsx'
import TransactionTable from '../components/TransactionTable.jsx'
import {
  getTransactions,
  addTransaction,
  updateTransaction,
  deleteTransaction,
  getCurrentUser,
} from '../utils/storage.js'
import { filterAndSortTransactions, EXPENSE_CATEGORIES, INCOME_CATEGORIES, calculateTotals, formatCurrency } from '../utils/calculations.js'
import { exportTransactionsToCSV } from '../utils/csvExport.js'

const allCategories = [...new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])]

function Transactions() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState(null)

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [minAmount, setMinAmount] = useState('')
  const [maxAmount, setMaxAmount] = useState('')
  const [sort, setSort] = useState('newest')

  useEffect(() => {
    const currentUser = getCurrentUser()
    if (!currentUser) {
      navigate('/login')
      return
    }
    setUser(currentUser)
    setTransactions(getTransactions())
  }, [navigate])

  function handleSave(transactionData) {
    let updated
    if (editingTransaction) {
      updated = updateTransaction(editingTransaction.id, transactionData)
    } else {
      updated = addTransaction(transactionData)
    }
    setTransactions(updated)
    setShowForm(false)
    setEditingTransaction(null)
  }

  function handleEdit(transaction) {
    setEditingTransaction(transaction)
    setShowForm(true)
  }

  function handleDelete(id) {
    const confirmed = window.confirm('Delete this transaction? This cannot be undone.')
    if (!confirmed) return
    const updated = deleteTransaction(id)
    setTransactions(updated)
  }

  function handleCancelForm() {
    setShowForm(false)
    setEditingTransaction(null)
  }

  const filtered = filterAndSortTransactions(transactions, {
    search,
    type: typeFilter,
    category: categoryFilter,
    startDate,
    endDate,
    minAmount,
    maxAmount,
    sort,
  })
  const filteredTotals = calculateTotals(filtered)
  const categories = [...new Set([...allCategories, ...transactions.map((item) => item.category).filter(Boolean)])]
  const hasFilters = search || typeFilter !== 'all' || categoryFilter !== 'all' || startDate || endDate || minAmount !== '' || maxAmount !== '' || sort !== 'newest'

  function clearFilters() {
    setSearch('')
    setTypeFilter('all')
    setCategoryFilter('all')
    setStartDate('')
    setEndDate('')
    setMinAmount('')
    setMaxAmount('')
    setSort('newest')
  }

  function handleExport() {
    exportTransactionsToCSV(filtered, 'ledgerly-transactions.csv')
  }

  return (
    <div className="app-shell">
      <Sidebar user={user} />

      <main className="app-main">
        <AppTopbar />
        <div className="app-header">
          <div>
            <h1>Transactions</h1>
            <p className="sub">Add, edit, filter and export your income and expenses.</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>
            + Add transaction
          </button>
        </div>

        <div className="toolbar">
          <div className="toolbar-filters">
            <input
              type="text"
              className="toolbar-search"
              placeholder="Search title or description"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="all">All types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <label className="filter-field"><span>From</span><input aria-label="Start date" type="date" value={startDate} max={endDate || undefined} onChange={(e) => setStartDate(e.target.value)} /></label>
            <label className="filter-field"><span>To</span><input aria-label="End date" type="date" value={endDate} min={startDate || undefined} onChange={(e) => setEndDate(e.target.value)} /></label>
            <label className="filter-field"><span>Min ₹</span><input aria-label="Minimum amount" type="number" min="0" step="0.01" value={minAmount} onChange={(e) => setMinAmount(e.target.value)} /></label>
            <label className="filter-field"><span>Max ₹</span><input aria-label="Maximum amount" type="number" min="0" step="0.01" value={maxAmount} onChange={(e) => setMaxAmount(e.target.value)} /></label>
            <select aria-label="Sort transactions" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
              <option value="highest">Highest amount</option><option value="lowest">Lowest amount</option>
            </select>
          </div>
          <div className="toolbar-actions">
            {hasFilters && <button className="btn btn-outline btn-sm" onClick={clearFilters}>Clear filters</button>}
            <button className="btn btn-outline btn-sm" onClick={handleExport}>
              Export CSV
            </button>
          </div>
        </div>

        <div className="filtered-summary" aria-live="polite">
          <strong>{filtered.length} matching transaction{filtered.length === 1 ? '' : 's'}</strong>
          <span>Income {formatCurrency(filteredTotals.income)}</span>
          <span>Expenses {formatCurrency(filteredTotals.expenses)}</span>
          <span>Net {formatCurrency(filteredTotals.balance)}</span>
        </div>
        <TransactionTable
          transactions={filtered}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      </main>

      {showForm && (
        <TransactionForm
          editingTransaction={editingTransaction}
          onSave={handleSave}
          onCancel={handleCancelForm}
        />
      )}
    </div>
  )
}

export default Transactions
