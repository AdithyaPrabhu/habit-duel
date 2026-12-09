import React, { useState } from 'react'
import { supabase } from './supabase.js'

export default function GoalsEditor({ me, household, goals, onClose, onChanged, onLeave }) {
  const [name, setName] = useState('')
  const [points, setPoints] = useState(1)
  const [err, setErr] = useState('')

  const run = async (p) => {
    const { error } = await p
    if (error) setErr(error.message)
    else setErr('')
    onChanged()
  }

  const add = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    const sort = goals.reduce((m, g) => Math.max(m, g.sort), -1) + 1
    await run(supabase.from('goals').insert({ household, member: me, name: name.trim(), points: Number(points) || 1, sort }))
    setName('')
    setPoints(1)
  }

  const remove = (g) => {
    if (window.confirm(`Remove "${g.name}"? Its past ticks are removed too.`)) run(supabase.from('goals').delete().eq('id', g.id))
  }

  return (
    <div className="modal" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="row between">
          <h2>My goals</h2>
          <button className="ghost" onClick={onClose}>
            Done
          </button>
        </div>
        {err && <div className="error">{err}</div>}

        <ul className="goals">
          {goals.map((g) => (
            <li key={g.id} className="editRow">
              <input
                className="grow"
                defaultValue={g.name}
                onBlur={(e) => e.target.value.trim() && e.target.value !== g.name && run(supabase.from('goals').update({ name: e.target.value.trim() }).eq('id', g.id))}
              />
              <input
                className="num"
                type="number"
                min="1"
                defaultValue={g.points}
                onBlur={(e) => Number(e.target.value) !== g.points && Number(e.target.value) > 0 && run(supabase.from('goals').update({ points: Number(e.target.value) }).eq('id', g.id))}
              />
              <button className="ghost danger" onClick={() => remove(g)} aria-label="Remove goal">
                ✕
              </button>
            </li>
          ))}
        </ul>

        <form className="editRow" onSubmit={add}>
          <input className="grow" value={name} onChange={(e) => setName(e.target.value)} placeholder="New goal" />
          <input className="num" type="number" min="1" value={points} onChange={(e) => setPoints(e.target.value)} />
          <button type="submit">Add</button>
        </form>

        <p className="sub">Points apply to future and past ticks alike. Only you can edit your goals.</p>
        <button className="ghost danger" onClick={onLeave}>
          Leave this household on this phone
        </button>
      </div>
    </div>
  )
}
