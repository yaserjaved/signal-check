/** One line of the log. `event` is an alert name, or one of: joined, left, saved. `day` counts days since 1970. */
export type Row = { account: string; event: string; day: number }
export type Verdict = 'run' | 'person' | 'off' | 'early'
type Alert = { account: string; signal: string; day: number; hit: boolean | null; lead: number | null }
export type Signal = { name: string; alerts: number; checked: number; hits: number; rate: number; low: number; high: number; early: number | null; late: number | null; lead: number | null; verdict: Verdict }
export type Report = { horizon: number; accounts: number; weeks: number; base: number; exits: { account: string; day: number }[]; alerts: Alert[]; signals: Signal[] }

const REPEAT = 30 // the same alert on the same customer within 30 days is one alert
export const MIN_CHECKED = 20
const Z = 1.645 // 90% range

/** Wilson range: where the true rate probably sits, given how few cases we saw. */
export function range(k: number, n: number): [number, number] {
  if (!n) return [0, 1]
  const p = k / n, d = 1 + Z * Z / n, mid = p + Z * Z / (2 * n), w = Z * Math.sqrt(p * (1 - p) / n + Z * Z / (4 * n * n))
  return [Math.max(0, (mid - w) / d), Math.min(1, (mid + w) / d)]
}
const median = (xs: number[]) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2) }

/** `bar`: how often an alert must be right before it may run without a person. */
export function analyse(rows: Row[], horizon: number, bar = 1 / 3): Report {
  const acc = new Map<string, { start: number; left: number; outs: number[] }>()
  let begin = Infinity, end = -Infinity
  for (const r of rows) {
    begin = Math.min(begin, r.day); end = Math.max(end, r.day)
    const a = acc.get(r.account) ?? { start: Infinity, left: Infinity, outs: [] }
    a.start = Math.min(a.start, r.day)
    if (r.event === 'left') { a.left = Math.min(a.left, r.day); a.outs.push(r.day) }
    if (r.event === 'saved') a.outs.push(r.day)
    acc.set(r.account, a)
  }
  const next = (outs: number[], day: number) => { const o = outs.filter(x => x > day && x <= day + horizon); return o.length ? Math.min(...o) : null }
  const stop = end - horizon // later than this, we cannot know the ending yet

  let seen = 0, gone = 0
  for (const a of acc.values()) for (let t = begin; t <= stop; t += 7) if (a.start <= t && t < a.left) { seen++; if (next(a.outs, t) !== null) gone++ }
  const base = seen ? gone / seen : 0

  const last = new Map<string, number>(), alerts: Alert[] = []
  for (const r of rows.filter(r => !['joined', 'left', 'saved'].includes(r.event)).sort((a, b) => a.day - b.day)) {
    const a = acc.get(r.account)!, key = `${r.account}\n${r.event}`, prev = last.get(key)
    if (r.day >= a.left || (prev !== undefined && r.day - prev < REPEAT)) continue
    last.set(key, r.day)
    const out = next(a.outs, r.day)
    alerts.push({ account: r.account, signal: r.event, day: r.day, hit: r.day <= stop ? out !== null : null, lead: out === null ? null : out - r.day })
  }

  const half = (begin + stop) / 2
  const part = (xs: Alert[]) => xs.length >= 5 ? xs.filter(x => x.hit).length / xs.length : null
  const signals = [...new Set(alerts.map(a => a.signal))].map((name): Signal => {
    const all = alerts.filter(a => a.signal === name), known = all.filter(a => a.hit !== null), hits = known.filter(a => a.hit)
    const [low, high] = range(hits.length, known.length), rate = known.length ? hits.length / known.length : 0
    const early = part(known.filter(a => a.day < half)), late = part(known.filter(a => a.day >= half))
    // Worth acting on: clearly more than twice as likely to leave as anyone else, in both halves of the period.
    const real = low > base * 2 && (early ?? rate) > base * 2 && (late ?? rate) > base * 2
    const verdict: Verdict = known.length < MIN_CHECKED ? 'early' : !real ? 'off' : rate >= bar ? 'run' : 'person'
    return { name, alerts: all.length, checked: known.length, hits: hits.length, rate, low, high, early, late, lead: median(hits.map(h => h.lead!)), verdict }
  }).sort((a, b) => ORDER[a.verdict] - ORDER[b.verdict] || b.low - a.low)

  return { horizon, accounts: acc.size, weeks: Math.max(1, (end - begin) / 7), base, signals, alerts, exits: [...acc].flatMap(([account, a]) => a.outs.map(day => ({ account, day }))) }
}
const ORDER: Record<Verdict, number> = { run: 0, person: 1, early: 2, off: 3 }

/** What the team would have seen with only these alerts switched on. */
export function withOn(r: Report, on: Set<string>) {
  const live = r.alerts.filter(a => on.has(a.signal)), known = live.filter(a => a.hit !== null)
  const caught = r.exits.filter(x => live.some(a => a.account === x.account && a.day < x.day && a.day >= x.day - r.horizon)).length
  return { perWeek: live.length / r.weeks, right: known.length ? known.filter(a => a.hit).length / known.length : 0, caught, exits: r.exits.length }
}
