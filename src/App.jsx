import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase, configured } from './supabase.js'
import { DEFAULT_GOALS } from './defaults.js'
import { addDays, DOW, fmt, monthStart, parse, prettyDay, today, weekDays } from './dates.js'
import Join from './Join.jsx'
import GoalsEditor from './GoalsEditor.jsx'
import MealPhoto from './MealPhoto.jsx'
import { isMealGoal } from './photos.js'

const LS_KEY = 'habit-duel-session'
const loadSession = () => {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY)) || null
  } catch {
    return null
  }
}

export default function App() {
  const [session, setSession] = useState(loadSession)

  if (!configured) {
    return (
      <div className="wrap">
        <h1>Habit Duel</h1>
        <p className="card">
          Supabase isn't configured yet. Copy <code>.env.example</code> to <code>.env</code>, fill in your project URL and
          anon key, then restart. See the README.
        </p>
      </div>
    )
  }
  if (!session) {
    return (
      <Join
        onJoin={(s) => {
          try {
            localStorage.setItem(LS_KEY, JSON.stringify(s))
          } catch {}
          setSession(s)
        }}
      />
    )
  }
  return (
    <Main
      session={session}
      onLeave={() => {
        try {
          localStorage.removeItem(LS_KEY)
        } catch {}
        setSession(null)
      }}
    />
  )
}

function Main({ session, onLeave }) {
  const { household, name: me } = session
  const [goals, setGoals] = useState([])
  const [checkins, setCheckins] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const [day, setDay] = useState(today())
  const [viewing, setViewing] = useState(me) // whose daily list is shown
  const [range, setRange] = useState('week') // week | month
  const [editing, setEditing] = useState(false)

  const load = useCallback(async () => {
    const since = addDays(today(), -92)
    const [g, c] = await Promise.all([
      supabase.from('goals').select('*').eq('household', household).order('sort').order('created_at'),
      supabase.from('checkins').select('*').eq('household', household).gte('day', since),
    ])
    if (g.error || c.error) {
      setError((g.error || c.error).message)
      return
    }
    setError('')
    setGoals(g.data)
    setCheckins(c.data)
    setLoaded(true)
  }, [household])

  useEffect(() => {
    load()
    const ch = supabase
      .channel('hd-' + household)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'checkins', filter: `household=eq.${household}` }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'goals', filter: `household=eq.${household}` }, load)
      .subscribe()
    const onVisible = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      supabase.removeChannel(ch)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [household, load])

  // First time this person joins: seed their starter goals.
  useEffect(() => {
    if (!loaded) return
    if (goals.some((g) => g.member === me)) return
    supabase
      .from('goals')
      .insert(DEFAULT_GOALS.map((g, i) => ({ ...g, household, member: me, sort: i })))
      .then(load)
  }, [loaded]) // eslint-disable-line

  const members = useMemo(() => {
    const set = new Set(goals.map((g) => g.member))
    set.add(me)
    return [me, ...[...set].filter((m) => m !== me).sort()]
  }, [goals, me])

  const goalById = useMemo(() => Object.fromEntries(goals.map((g) => [g.id, g])), [goals])

  // points[member][day] = number
  const points = useMemo(() => {
    const p = {}
    for (const c of checkins) {
      const g = goalById[c.goal_id]
      if (!g) continue
      p[c.member] ??= {}
      p[c.member][c.day] = (p[c.member][c.day] || 0) + g.points
    }
    return p
  }, [checkins, goalById])

  const sumRange = (member, days) => days.reduce((a, d) => a + (points[member]?.[d] || 0), 0)

  const week = weekDays(day)
  const monthDays = useMemo(() => {
    const start = monthStart(day)
    const out = []
    let d = start
    while (d.slice(0, 7) === start.slice(0, 7)) {
      out.push(d)
      d = addDays(d, 1)
    }
    return out
  }, [day])
  const rangeDays = range === 'week' ? week : monthDays

  const ticked = useMemo(() => {
    const s = new Set()
    for (const c of checkins) if (c.day === day) s.add(c.goal_id)
    return s
  }, [checkins, day])

  const toggle = async (goal) => {
    if (goal.member !== me) return
    const on = ticked.has(goal.id)
    // optimistic update
    if (on) setCheckins((cs) => cs.filter((c) => !(c.goal_id === goal.id && c.day === day)))
    else setCheckins((cs) => [...cs, { id: 'tmp-' + goal.id + day, household, member: me, goal_id: goal.id, day }])
    const res = on
      ? await supabase.from('checkins').delete().eq('goal_id', goal.id).eq('day', day)
      : await supabase.from('checkins').insert({ household, member: me, goal_id: goal.id, day })
    if (res.error) setError(res.error.message)
    load()
  }

  const viewedGoals = goals.filter((g) => g.member === viewing)
  const isMine = viewing === me
  const dayPoints = points[viewing]?.[day] || 0
  const dayMax = viewedGoals.reduce((a, g) => a + g.points, 0)

  const maxTotal = Math.max(1, ...members.map((m) => sumRange(m, rangeDays)))
  const leader = [...members].sort((a, b) => sumRange(b, rangeDays) - sumRange(a, rangeDays))
  const tied = leader.length > 1 && sumRange(leader[0], rangeDays) === sumRange(leader[1], rangeDays)

  return (
    <div className="wrap">
      <header className="top">
        <div>
          <h1>Habit Duel</h1>
          <div className="sub">
            Household <code>{household}</code>
          </div>
        </div>
        <button className="ghost" onClick={() => setEditing(true)}>
          Goals
        </button>
      </header>

      {error && <div className="error">{error}</div>}

      {/* ---------- Overview (weekly / monthly) ---------- */}
      <section className="card">
        <div className="row between">
          <h2>{range === 'week' ? 'This week' : parse(day).toLocaleDateString(undefined, { month: 'long' })}</h2>
          <div className="seg small">
            <button className={range === 'week' ? 'on' : ''} onClick={() => setRange('week')}>
              Week
            </button>
            <button className={range === 'month' ? 'on' : ''} onClick={() => setRange('month')}>
              Month
            </button>
          </div>
        </div>

        {members.map((m) => {
          const total = sumRange(m, rangeDays)
          return (
            <div key={m} className="scoreRow">
              <div className="who">
                {m}
                {!tied && leader[0] === m && total > 0 ? ' 👑' : ''}
              </div>
              <div className="bar">
                <div className={'fill' + (m === me ? ' me' : '')} style={{ width: `${(total / maxTotal) * 100}%` }} />
              </div>
              <div className="total">{total}</div>
            </div>
          )
        })}

        {range === 'week' && (
          <table className="strip">
            <thead>
              <tr>
                <th />
                {week.map((d, i) => (
                  <th key={d}>
                    <button
                      className={'dayBtn' + (d === day ? ' sel' : '') + (d === today() ? ' today' : '')}
                      onClick={() => d <= today() && setDay(d)}
                    >
                      {DOW[i]}
                      <small>{parse(d).getDate()}</small>
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m}>
                  <td className="name">{m}</td>
                  {week.map((d) => (
                    <td key={d} className={d === day ? 'sel' : ''} onClick={() => d <= today() && setDay(d)}>
                      {points[m]?.[d] || '·'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* ---------- Daily checklist ---------- */}
      <section className="card">
        <div className="row between">
          <button className="ghost" onClick={() => setDay(addDays(day, -1))} aria-label="Previous day">
            ‹
          </button>
          <div className="center">
            <h2>{day === today() ? 'Today' : prettyDay(day)}</h2>
            {day === today() && <div className="sub">{prettyDay(day)}</div>}
          </div>
          <button className="ghost" onClick={() => setDay(addDays(day, 1))} disabled={day >= today()} aria-label="Next day">
            ›
          </button>
        </div>

        {/* Switcher: whose day am I looking at */}
        <div className="seg">
          {members.map((m) => (
            <button key={m} className={viewing === m ? 'on' : ''} onClick={() => setViewing(m)}>
              {m === me ? `${m} (you)` : m}
            </button>
          ))}
        </div>

        <div className="dayScore">
          <strong>{dayPoints}</strong> / {dayMax} pts {!isMine && <span className="sub"> · view only</span>}
        </div>

        <ul className="goals">
          {viewedGoals.map((g) => {
            const on = ticked.has(g.id)
            return (
              <li key={g.id} className="goalItem">
                <label className={'goal' + (on ? ' done' : '') + (isMine ? '' : ' ro')}>
                  <input type="checkbox" checked={on} disabled={!isMine} onChange={() => toggle(g)} />
                  <span className="gname">{g.name}</span>
                  <span className="pts">+{g.points}</span>
                </label>
                {isMine && isMealGoal(g.name) && <MealPhoto goalId={g.id} day={day} />}
              </li>
            )
          })}
          {viewedGoals.length === 0 && <li className="sub">No goals yet.</li>}
        </ul>
      </section>

      {editing && (
        <GoalsEditor
          me={me}
          household={household}
          goals={goals.filter((g) => g.member === me)}
          onClose={() => setEditing(false)}
          onChanged={load}
          onLeave={onLeave}
        />
      )}
    </div>
  )
}
