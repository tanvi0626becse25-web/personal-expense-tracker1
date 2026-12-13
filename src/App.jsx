import { Routes, Route } from 'react-router-dom'
import { useEffect, useState } from 'react'
import Home from './pages/Home.jsx'
import About from './pages/About.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Transactions from './pages/Transactions.jsx'
import Analytics from './pages/Analytics.jsx'
import Calendar from './pages/Calendar.jsx'
import Subscriptions from './pages/Subscriptions.jsx'
import SplitCalculator from './pages/SplitCalculator.jsx'
import Planner from './pages/Planner.jsx'

// App.jsx only wires up routes. Each route renders one page component.
// This keeps navigation logic separate from page content, which makes
// the project easy to explain in a viva: "routing lives here, pages live in /pages".
function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/transactions" element={<Transactions />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/calendar" element={<Calendar />} />
        <Route path="/subscriptions" element={<Subscriptions />} />
        <Route path="/split" element={<SplitCalculator />} />
        <Route path="/planner" element={<Planner />} />
        <Route path="/no-spend" element={<Planner view="challenge" />} />
        <Route path="/emergency-fund" element={<Planner view="emergency" />} />
        <Route path="*" element={<Home />} />
      </Routes>
      <ToastHost />
    </>
  )
}

function ToastHost() {
  const [toast, setToast] = useState(null)
  useEffect(() => {
    function handleToast(event) {
      setToast({ ...event.detail, id: Date.now() })
      window.setTimeout(() => setToast(null), 3200)
    }
    window.addEventListener('ledgerly:toast', handleToast)
    return () => window.removeEventListener('ledgerly:toast', handleToast)
  }, [])
  return toast ? <div key={toast.id} className={`toast-message ${toast.tone || ''}`} role="status">{toast.message}</div> : null
}

export default App
