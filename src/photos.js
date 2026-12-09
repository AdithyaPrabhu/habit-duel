// Food photos live only on this device (IndexedDB). They are never uploaded.
const DB = 'habit-duel-photos'
const STORE = 'photos'
const TARGET_BYTES = 200 * 1024

export const isMealGoal = (name) => /breakfast|lunch|dinner|snack|meal|food/i.test(name)
const keyOf = (goalId, day) => `${goalId}|${day}`

let dbp
const open = () =>
  (dbp ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  }))

const tx = async (mode, fn) => {
  const db = await open()
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode)
    const r = fn(t.objectStore(STORE))
    t.oncomplete = () => resolve(r.result)
    t.onerror = () => reject(t.error)
    t.onabort = () => reject(t.error)
  })
}

export const getPhoto = (goalId, day) => tx('readonly', (s) => s.get(keyOf(goalId, day)))
export const deletePhoto = (goalId, day) => tx('readwrite', (s) => s.delete(keyOf(goalId, day)))
export const savePhoto = (goalId, day, blob) => tx('readwrite', (s) => s.put(blob, keyOf(goalId, day)))

// Ask the browser not to evict the photos under storage pressure (best effort).
export const requestPersist = () => navigator.storage?.persist?.().catch(() => {})

const toBlob = (canvas, q) => new Promise((res) => canvas.toBlob(res, 'image/jpeg', q))

// Shrink to roughly 200 KB: cap the longest side, then lower JPEG quality until it fits.
export async function compress(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  let side = 1280
  let best
  for (let attempt = 0; attempt < 4; attempt++) {
    const scale = Math.min(1, side / Math.max(bmp.width, bmp.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * scale)
    canvas.height = Math.round(bmp.height * scale)
    canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height)
    for (const q of [0.8, 0.7, 0.6, 0.5, 0.4]) {
      best = await toBlob(canvas, q)
      if (best && best.size <= TARGET_BYTES) {
        bmp.close?.()
        return best
      }
    }
    side = Math.round(side * 0.75)
  }
  bmp.close?.()
  return best
}
