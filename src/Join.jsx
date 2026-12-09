import React, { useState } from 'react'

const randomCode = () => {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(4))
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')
}

export default function Join({ onJoin }) {
  const [name, setName] = useState('')
  const [code, setCode] = useState('')

  const submit = (e) => {
    e.preventDefault()
    if (!name.trim() || code.trim().length < 4) return
    onJoin({ name: name.trim(), household: code.trim().toLowerCase() })
  }

  return (
    <div className="wrap">
      <h1>Habit Duel</h1>
      <form className="card" onSubmit={submit}>
        <label className="field">
          Your name
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Adi" autoFocus />
        </label>
        <label className="field">
          Household code
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Paste your partner's 4-character code, or create one" />
        </label>
        <div className="row">
          <button type="button" className="ghost" onClick={() => setCode(randomCode())}>
            Create a new code
          </button>
          <button type="submit" disabled={!name.trim() || code.trim().length < 4}>
            Join
          </button>
        </div>
        <p className="sub">
          One of you creates a code and shares it with the other (WhatsApp is fine). Keep it private: anyone with the code
          can see your scores.
        </p>
      </form>
    </div>
  )
}
