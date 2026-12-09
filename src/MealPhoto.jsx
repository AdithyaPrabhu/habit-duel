import React, { useEffect, useRef, useState } from 'react'
import { compress, deletePhoto, getPhoto, requestPersist, savePhoto } from './photos.js'

// Camera button + thumbnail for one meal goal on one day. Stored on this phone only.
export default function MealPhoto({ goalId, day }) {
  const [blob, setBlob] = useState(null)
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [big, setBig] = useState(false)
  const [err, setErr] = useState('')
  const input = useRef(null)

  useEffect(() => {
    let live = true
    setBlob(null)
    getPhoto(goalId, day).then((b) => live && setBlob(b || null)).catch(() => {})
    return () => {
      live = false
    }
  }, [goalId, day])

  useEffect(() => {
    if (!blob) return setUrl('')
    const u = URL.createObjectURL(blob)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [blob])

  const pick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    setErr('')
    try {
      const small = await compress(file)
      await savePhoto(goalId, day, small)
      requestPersist()
      setBlob(small)
    } catch {
      setErr("Couldn't save the photo")
    }
    setBusy(false)
  }

  const remove = async () => {
    await deletePhoto(goalId, day)
    setBlob(null)
    setBig(false)
  }

  return (
    <>
      {url ? (
        <button className="thumb" onClick={() => setBig(true)} aria-label="View meal photo">
          <img src={url} alt="Meal" />
        </button>
      ) : (
        <button className="cam" disabled={busy} onClick={() => input.current.click()} aria-label="Add meal photo" title="Add photo (stays on this phone)">
          {busy ? '…' : '📷'}
        </button>
      )}
      <input ref={input} type="file" accept="image/*" hidden onChange={pick} />
      {err && <span className="sub photoErr">{err}</span>}
      {big && (
        <div className="modal viewer" onClick={() => setBig(false)}>
          <div className="viewerBox" onClick={(e) => e.stopPropagation()}>
            <img src={url} alt="Meal" />
            <div className="sub viewerNote">{Math.round(blob.size / 1024)} KB · stays on this phone</div>
            <div className="viewerBtns">
              <button className="ghost" onClick={() => input.current.click()}>Retake</button>
              <button className="ghost danger" onClick={remove}>Delete</button>
              <button onClick={() => setBig(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
