import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar.jsx'
import AppTopbar from '../components/AppTopbar.jsx'
import { getCurrentUser, getPlanner, savePlanner } from '../utils/storage.js'
import { formatCurrency, formatLocalDate } from '../utils/calculations.js'

const emptyGoal = { name: '', target: '', saved: '', contribution: '' }

function Planner({ view = 'all' }) {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [planner, setPlanner] = useState({ goals: [], challenge: null })
  const [goal, setGoal] = useState(emptyGoal)
  const [challengeDays, setChallengeDays] = useState(7)
  const [todaySaved, setTodaySaved] = useState('')
  const [fund, setFund] = useState({ expenses: '', months: 6, saved: '' })

  useEffect(() => { const current = getCurrentUser(); if (!current) navigate('/login'); else { setUser(current); setPlanner(getPlanner()) } }, [navigate])
  function persist(next) { setPlanner(next); savePlanner(next) }
  function addGoal(event) { event.preventDefault(); if (!goal.name.trim() || Number(goal.target) <= 0 || Number(goal.contribution) <= 0) return; persist({ ...planner, goals: [{ ...goal, id: crypto.randomUUID?.() || String(Date.now()), name: goal.name.trim(), target: Number(goal.target), saved: Number(goal.saved) || 0, contribution: Number(goal.contribution) }, ...planner.goals] }); setGoal(emptyGoal) }
  function removeGoal(id) { persist({ ...planner, goals: planner.goals.filter((item) => item.id !== id) }) }
  function startChallenge() { persist({ ...planner, challenge: { days: challengeDays, start: formatLocalDate(), checked: {}, saved: 0 } }) }
  function toggleToday() { if (!planner.challenge) return; const date = formatLocalDate(); const checked = { ...planner.challenge.checked }; if (checked[date]) delete checked[date]; else checked[date] = Number(todaySaved) || 0; persist({ ...planner, challenge: { ...planner.challenge, checked, saved: Object.values(checked).reduce((sum, amount) => sum + Number(amount), 0) } }); setTodaySaved('') }
  const challenge = planner.challenge
  const streak = useMemo(() => { if (!challenge) return 0; let count = 0; const cursor = new Date(`${formatLocalDate()}T00:00:00`); while (challenge.checked[formatLocalDate(cursor)]) { count += 1; cursor.setDate(cursor.getDate() - 1) } return count }, [challenge])
  const targetFund = (Number(fund.expenses) || 0) * (Number(fund.months) || 0)

  return <div className="app-shell"><Sidebar user={user} /><main className="app-main"><AppTopbar />
    <div className="app-header"><div><h1>{view === 'challenge' ? 'No-spend challenge' : view === 'emergency' ? 'Emergency fund calculator' : 'Financial planner'}</h1><p className="sub">{view === 'challenge' ? 'Challenge yourself to avoid unnecessary spending and build a streak.' : view === 'emergency' ? 'Calculate the cash reserve you need for essential expenses.' : 'Turn your next purchase, safety net, and spending habits into a clear plan.'}</p></div></div>
    <div className="planner-grid">
      {view !== 'challenge' && view !== 'emergency' && <section className="panel"><div className="panel-head"><div><span className="panel-kicker">Wishlist & purchase planner</span><h3>Save for what matters</h3></div></div>
        <form className="planner-form" onSubmit={addGoal}><input aria-label="Goal name" placeholder="e.g. New laptop" value={goal.name} onChange={(e) => setGoal({ ...goal, name: e.target.value })}/><input aria-label="Target amount" type="number" min="1" placeholder="Target ₹" value={goal.target} onChange={(e) => setGoal({ ...goal, target: e.target.value })}/><input aria-label="Amount saved" type="number" min="0" placeholder="Saved ₹" value={goal.saved} onChange={(e) => setGoal({ ...goal, saved: e.target.value })}/><input aria-label="Monthly contribution" type="number" min="1" placeholder="Monthly ₹" value={goal.contribution} onChange={(e) => setGoal({ ...goal, contribution: e.target.value })}/><button className="btn btn-primary">Add goal</button></form>
        <div className="goal-list">{planner.goals.length ? planner.goals.map((item) => { const left = Math.max(0, item.target - item.saved); const months = left ? Math.ceil(left / item.contribution) : 0; const percentage = Math.min(100, (item.saved / item.target) * 100); return <article className="goal-row" key={item.id}><div><strong>{item.name}</strong><span>{formatCurrency(item.saved)} saved of {formatCurrency(item.target)}</span><div className="goal-meter"><i style={{ width: `${percentage}%` }} /></div><small>{left ? `${formatCurrency(item.contribution)}/month · about ${months} month${months === 1 ? '' : 's'} to go` : 'Goal reached — ready to purchase!'}</small></div><button className="btn btn-outline btn-sm" onClick={() => removeGoal(item.id)}>Remove</button></article> }) : <p className="planner-empty">Add a wish to see its estimated finish time.</p>}</div>
      </section>}
      {view !== 'emergency' && <section className="panel"><div className="panel-head"><div><span className="panel-kicker">No-spend challenge</span><h3>Build a mindful streak</h3></div></div>
        {!challenge ? <><p className="planner-copy">Commit to avoiding unnecessary spending for 7 or 30 days.</p><div className="challenge-start"><select value={challengeDays} onChange={(e) => setChallengeDays(Number(e.target.value))}><option value={7}>7-day challenge</option><option value={30}>30-day challenge</option></select><button className="btn btn-primary" onClick={startChallenge}>Start challenge</button></div></> : <><div className="challenge-score"><div><b>{streak}</b><span>day streak</span></div><div><b>{Object.keys(challenge.checked).length}/{challenge.days}</b><span>days completed</span></div><div><b>{formatCurrency(challenge.saved)}</b><span>saved</span></div></div><div className="challenge-actions"><input type="number" min="0" placeholder="Money saved today (₹)" value={todaySaved} onChange={(e) => setTodaySaved(e.target.value)} /><button className="btn btn-primary" onClick={toggleToday}>{challenge.checked[formatLocalDate()] ? 'Undo today' : 'Mark today no-spend'}</button></div><button className="text-button" onClick={() => persist({ ...planner, challenge: null })}>End challenge</button></>}
      </section>}
      {view !== 'challenge' && <section className="panel emergency-panel"><div className="panel-head"><div><span className="panel-kicker">Emergency fund</span><h3>Know your safety-net target</h3></div></div><div className="emergency-form"><label>Essential monthly expenses<input type="number" min="0" placeholder="₹ 0" value={fund.expenses} onChange={(e) => setFund({ ...fund, expenses: e.target.value })}/></label><label>Months of cover<select value={fund.months} onChange={(e) => setFund({ ...fund, months: Number(e.target.value) })}><option value={3}>3 months</option><option value={6}>6 months</option><option value={9}>9 months</option><option value={12}>12 months</option></select></label><label>Already saved<input type="number" min="0" placeholder="₹ 0" value={fund.saved} onChange={(e) => setFund({ ...fund, saved: e.target.value })}/></label></div><div className="fund-result"><span>Recommended fund</span><b>{formatCurrency(targetFund)}</b><small>{Math.max(0, targetFund - (Number(fund.saved) || 0)) > 0 ? `${formatCurrency(Math.max(0, targetFund - (Number(fund.saved) || 0)))} still to build` : 'Your target is covered.'}</small></div></section>}
    </div>
  </main></div>
}
export default Planner
