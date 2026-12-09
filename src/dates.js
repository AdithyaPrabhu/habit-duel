// All dates are local-time 'YYYY-MM-DD' strings.
const pad = (n) => String(n).padStart(2, '0')
export const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parse = (s) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const today = () => fmt(new Date())
export const addDays = (s, n) => {
  const d = parse(s)
  d.setDate(d.getDate() + n)
  return fmt(d)
}
// Monday-based week
export const weekStart = (s) => {
  const d = parse(s)
  const dow = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - dow)
  return fmt(d)
}
export const weekDays = (s) => {
  const start = weekStart(s)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}
export const monthStart = (s) => s.slice(0, 8) + '01'
export const DOW = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
export const prettyDay = (s) =>
  parse(s).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })
