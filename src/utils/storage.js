// storage.js
// localStorage helpers used by the first frontend version.

const TRANSACTIONS_KEY = 'expenseTracker_transactions'
const BUDGET_KEY = 'expenseTracker_budget'
const USERS_KEY = 'expenseTracker_users'
const SESSION_KEY = 'expenseTracker_session'
const SUBSCRIPTIONS_KEY = 'ledgerly_subscriptions'
const NOTIFICATIONS_KEY = 'ledgerly_notifications'
const PLANNER_KEY = 'ledgerly_planner'

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function createId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function announceToast(message, tone = 'success') {
  window.dispatchEvent(new CustomEvent('ledgerly:toast', { detail: { message, tone } }))
}

export function getNotifications() {
  const value = readJSON(NOTIFICATIONS_KEY, [])
  return Array.isArray(value) ? value.filter((item) =>
    item &&
    typeof item === 'object' &&
    (typeof item.id === 'string' || typeof item.id === 'number') &&
    typeof item.title === 'string' &&
    typeof item.message === 'string'
  ) : []
}

export function saveNotifications(notifications) {
  localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifications))
  window.dispatchEvent(new Event('ledgerly:notifications'))
}

export function addNotification({ title, message, kind = 'activity', dedupeKey = null }) {
  const notifications = getNotifications()
  if (dedupeKey && notifications.some((item) => item.dedupeKey === dedupeKey)) return notifications
  const updated = [{
    id: createId(),
    title,
    message,
    kind,
    dedupeKey,
    createdAt: new Date().toISOString(),
    read: false,
  }, ...notifications].slice(0, 100)
  saveNotifications(updated)
  return updated
}

export function updateNotification(id, changes) {
  const notifications = getNotifications().map((item) => item.id === id ? { ...item, ...changes } : item)
  saveNotifications(notifications)
  return notifications
}

export function markAllNotificationsRead() {
  const notifications = getNotifications().map((item) => ({ ...item, read: true }))
  saveNotifications(notifications)
  return notifications
}

export function dismissNotification(id) {
  const notifications = getNotifications().filter((item) => item.id !== id)
  saveNotifications(notifications)
  return notifications
}

export function getTransactions() {
  const value = readJSON(TRANSACTIONS_KEY, [])
  return Array.isArray(value) ? value.filter((item) =>
    item &&
    typeof item === 'object' &&
    (item.type === 'income' || item.type === 'expense') &&
    Number.isFinite(Number(item.amount)) &&
    Number(item.amount) >= 0 &&
    typeof item.date === 'string' &&
    typeof item.category === 'string'
  ).map((item) => ({
    ...item,
    amount: Number(item.amount),
    note: typeof item.note === 'string' ? item.note : '',
    title: typeof item.title === 'string' ? item.title : '',
  })) : []
}

export function saveTransactions(transactions) {
  localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions))
}

export function addTransaction(transaction) {
  const transactions = getTransactions()
  const newTransaction = {
    ...transaction,
    id: createId(),
  }
  const updated = [newTransaction, ...transactions]
  saveTransactions(updated)
  addNotification({
    title: 'Transaction added',
    message: `${newTransaction.type === 'income' ? 'Income' : 'Expense'} · ${newTransaction.category} · ${newTransaction.note || 'No description'}`,
    kind: 'transaction',
  })
  announceToast('Transaction added.')
  refreshSystemNotifications(updated, getBudget(), getSubscriptions())
  return updated
}

export function updateTransaction(id, updatedFields) {
  const transactions = getTransactions()
  const updated = transactions.map((t) =>
    t.id === id ? { ...t, ...updatedFields } : t
  )
  saveTransactions(updated)
  addNotification({
    title: 'Transaction updated',
    message: `${updatedFields.type === 'income' ? 'Income' : 'Expense'} · ${updatedFields.category} · ${updatedFields.note || 'No description'}`,
    kind: 'transaction',
  })
  announceToast('Transaction updated.')
  refreshSystemNotifications(updated, getBudget(), getSubscriptions())
  return updated
}

export function deleteTransaction(id) {
  const transactions = getTransactions()
  const removed = transactions.find((t) => t.id === id)
  const updated = transactions.filter((t) => t.id !== id)
  saveTransactions(updated)
  if (removed) {
    addNotification({
      title: 'Transaction deleted',
      message: `${removed.type === 'income' ? 'Income' : 'Expense'} · ${removed.category} · ${removed.note || 'No description'}`,
      kind: 'transaction',
    })
    announceToast('Transaction deleted.')
  }
  refreshSystemNotifications(updated, getBudget(), getSubscriptions())
  return updated
}

// ---------- Budget ----------

const DEFAULT_BUDGET = {
  totalBudget: 20000,
  categoryBudgets: {
    Food: 5000,
    Transport: 3000,
    Shopping: 4000,
    Bills: 6000,
    Entertainment: 2000,
    Education: 3000,
    Health: 2000,
    Other: 1000,
  },
}

export function getBudget() {
  const value = readJSON(BUDGET_KEY, DEFAULT_BUDGET)
  if (!value || typeof value !== 'object' || Array.isArray(value)) return DEFAULT_BUDGET
  const categoryValues = value.categoryBudgets && typeof value.categoryBudgets === 'object' && !Array.isArray(value.categoryBudgets)
    ? value.categoryBudgets
    : {}
  const categoryBudgets = { ...DEFAULT_BUDGET.categoryBudgets }
  Object.entries(categoryValues).forEach(([category, amount]) => {
    const parsed = Number(amount)
    if (Number.isFinite(parsed) && parsed >= 0) categoryBudgets[category] = parsed
  })
  const totalBudget = Number(value.totalBudget)
  return {
    totalBudget: Number.isFinite(totalBudget) && totalBudget >= 0 ? totalBudget : DEFAULT_BUDGET.totalBudget,
    categoryBudgets,
  }
}

export function saveBudget(budget) {
  localStorage.setItem(BUDGET_KEY, JSON.stringify(budget))
  refreshSystemNotifications(getTransactions(), budget, getSubscriptions())
}

export function getSubscriptions() {
  const value = readJSON(SUBSCRIPTIONS_KEY, [])
  return Array.isArray(value) ? value.filter((item) =>
    item &&
    typeof item === 'object' &&
    (typeof item.id === 'string' || typeof item.id === 'number') &&
    typeof item.name === 'string' &&
    typeof item.category === 'string' &&
    Number.isFinite(Number(item.amount)) &&
    Number(item.amount) > 0 &&
    ['weekly', 'monthly', 'yearly'].includes(item.frequency) &&
    typeof item.nextPaymentDate === 'string'
  ).map((item) => ({ ...item, amount: Number(item.amount), notes: typeof item.notes === 'string' ? item.notes : '' })) : []
}

export function saveSubscriptions(subscriptions) {
  localStorage.setItem(SUBSCRIPTIONS_KEY, JSON.stringify(subscriptions))
  refreshSystemNotifications(getTransactions(), getBudget(), subscriptions)
  window.dispatchEvent(new Event('ledgerly:subscriptions'))
}

export function addSubscription(subscription) {
  const updated = [{ ...subscription, id: createId(), createdAt: new Date().toISOString() }, ...getSubscriptions()]
  saveSubscriptions(updated)
  announceToast('Subscription saved.')
  return updated
}

export function updateSubscription(id, changes) {
  const updated = getSubscriptions().map((item) => item.id === id ? { ...item, ...changes } : item)
  saveSubscriptions(updated)
  announceToast('Subscription updated.')
  return updated
}

export function deleteSubscription(id) {
  const updated = getSubscriptions().filter((item) => item.id !== id)
  saveSubscriptions(updated)
  announceToast('Subscription deleted.')
  return updated
}

// ---------- Savings planner ----------
export function getPlanner() {
  const value = readJSON(PLANNER_KEY, { goals: [], challenge: null })
  return {
    goals: Array.isArray(value?.goals) ? value.goals.filter((goal) => goal?.name && Number(goal.target) > 0).map((goal) => ({ ...goal, target: Number(goal.target), saved: Number(goal.saved) || 0, contribution: Number(goal.contribution) || 0 })) : [],
    challenge: value?.challenge && typeof value.challenge === 'object' ? value.challenge : null,
  }
}

export function savePlanner(planner) {
  localStorage.setItem(PLANNER_KEY, JSON.stringify(planner))
  window.dispatchEvent(new Event('ledgerly:planner'))
  return planner
}

function localDateString(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function refreshSystemNotifications(transactions = getTransactions(), budget = getBudget(), subscriptions = getSubscriptions()) {
  const now = new Date()
  const monthKey = localDateString(now).slice(0, 7)
  const monthTransactions = transactions.filter((item) => item.date?.slice(0, 7) === monthKey && item.type === 'expense')
  const spend = monthTransactions.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
  const allNotifications = getNotifications()
  const validRenewalKeys = new Set()
  const validBudgetKeys = new Set()
  const generated = []

  if (Number(budget.totalBudget) > 0 && spend >= Number(budget.totalBudget) * 0.8) {
    const state = spend >= Number(budget.totalBudget) ? 'exceeded' : 'threshold'
    const key = `budget:${monthKey}:total:${state}`
    validBudgetKeys.add(key)
    generated.push({
      title: state === 'exceeded' ? 'Monthly budget exceeded' : 'Budget threshold reached',
      message: `You've used ${Math.round((spend / Number(budget.totalBudget)) * 100)}% of your monthly spending budget.`,
      kind: 'budget',
      dedupeKey: key,
    })
  }

  Object.entries(budget.categoryBudgets || {}).forEach(([category, limit]) => {
    const categorySpend = monthTransactions
      .filter((item) => item.category === category)
      .reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
    if (Number(limit) <= 0 || categorySpend < Number(limit) * 0.8) return
    const state = categorySpend >= Number(limit) ? 'exceeded' : 'threshold'
    const key = `budget:${monthKey}:${category}:${state}`
    validBudgetKeys.add(key)
    generated.push({
      title: state === 'exceeded' ? `${category} budget exceeded` : `${category} budget nearly reached`,
      message: `${category} spending is ${Math.round((categorySpend / Number(limit)) * 100)}% of its monthly limit.`,
      kind: 'budget',
      dedupeKey: key,
    })
  })

  subscriptions.forEach((subscription) => {
    if (!subscription.nextPaymentDate || !subscription.id) return
    const days = Math.ceil((new Date(`${subscription.nextPaymentDate}T00:00:00`) - new Date(`${localDateString(now)}T00:00:00`)) / 86400000)
    if (days < 0 || days > 3) return
    const key = `renewal:${subscription.id}:${subscription.nextPaymentDate}`
    validRenewalKeys.add(key)
    generated.push({
      title: 'Subscription renewal approaching',
      message: `${subscription.name} is due ${days === 0 ? 'today' : `in ${days} day${days === 1 ? '' : 's'}`}.`,
      kind: 'renewal',
      dedupeKey: key,
    })
  })

  let result = allNotifications.filter((item) => {
    if (item.kind === 'renewal' && item.dedupeKey) return validRenewalKeys.has(item.dedupeKey)
    if (item.kind === 'budget' && item.dedupeKey?.startsWith(`budget:${monthKey}:`)) return validBudgetKeys.has(item.dedupeKey)
    return true
  })

  generated.forEach((item) => {
    if (!result.some((existing) => existing.dedupeKey === item.dedupeKey)) {
      result.unshift({ ...item, id: createId(), createdAt: now.toISOString(), read: false })
    }
  })
  if (result.length !== allNotifications.length || result.some((item, index) => item.id !== allNotifications[index]?.id)) {
    saveNotifications(result.slice(0, 100))
  }
  return result
}

// ---------- Auth (frontend-only for Version 1) ----------
// Frontend-only login for the first version.
export function registerUser({ fullName, email, password }) {
  const storedUsers = readJSON(USERS_KEY, [])
  const users = Array.isArray(storedUsers) ? storedUsers.filter((user) => user && typeof user.email === 'string') : []
  const exists = users.some((u) => u.email.toLowerCase() === email.toLowerCase())
  if (exists) {
    return { success: false, message: 'An account with this email already exists.' }
  }
  const newUser = { id: createId(), fullName, email, password }
  users.push(newUser)
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
  return { success: true, user: newUser }
}

export function loginUser({ email, password }) {
  const storedUsers = readJSON(USERS_KEY, [])
  const users = Array.isArray(storedUsers) ? storedUsers.filter((user) =>
    user && typeof user.email === 'string' && typeof user.password === 'string'
  ) : []
  const user = users.find(
    (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
  )
  if (!user) {
    return { success: false, message: 'Invalid email or password.' }
  }
  localStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ id: user.id, fullName: user.fullName, email: user.email, avatar: user.avatar || '' })
  )
  return { success: true, user }
}

// Updates the signed-in user's name, email and avatar. Everything stays in
// localStorage (session + the saved users list); there is no server involved.
export function updateProfile({ fullName, email, avatar }) {
  const session = readJSON(SESSION_KEY, null)
  if (!session) return { success: false, message: 'Please log in again to edit your profile.' }
  const name = String(fullName || '').trim()
  const mail = String(email || '').trim()
  if (!name) return { success: false, message: 'Please enter your name.' }
  if (!/^\S+@\S+\.\S+$/.test(mail)) return { success: false, message: 'Please enter a valid email address.' }

  const stored = readJSON(USERS_KEY, [])
  const users = Array.isArray(stored) ? stored : []
  const clash = users.some((u) => u && u.id !== session.id && typeof u.email === 'string' && u.email.toLowerCase() === mail.toLowerCase())
  if (clash) return { success: false, message: 'Another account already uses this email.' }

  const next = users.map((u) => (u && u.id === session.id ? { ...u, fullName: name, email: mail, avatar: avatar || '' } : u))
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(next))
    const updated = { ...session, fullName: name, email: mail, avatar: avatar || '' }
    localStorage.setItem(SESSION_KEY, JSON.stringify(updated))
    window.dispatchEvent(new Event('ledgerly:profile'))
    return { success: true, user: updated }
  } catch {
    return { success: false, message: 'Could not save. The photo may be too large.' }
  }
}

export function logoutUser() {
  localStorage.removeItem(SESSION_KEY)
}

export function getCurrentUser() {
  return readJSON(SESSION_KEY, null)
}

// ---------- Sample data ----------
// Runs once, only if no transactions exist yet, so the dashboard is
// never empty during a demo - and never overwrites real user data.

