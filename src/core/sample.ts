import type { Row } from './engine'
/** Invented customers. `caught`: share of leavers who set it off beforehand. `noise`: times a year it goes off for no reason. */
const SIGNALS: { name: string; caught: number; noise: number; lead: [number, number]; fades?: boolean }[] = [
  { name: 'Nobody has logged in for 2 weeks', caught: 0.6, noise: 0.07, lead: [14, 60] },
  { name: 'Switched off an integration', caught: 0.42, noise: 0.06, lead: [25, 85] },
  { name: 'Main contact left the company', caught: 0.42, noise: 0.18, lead: [30, 88] },
  { name: 'Fewer people use it each week', caught: 0.45, noise: 0.28, lead: [20, 80] },
  { name: 'Bill jumped by half', caught: 0.3, noise: 0.24, lead: [15, 70] },
  { name: 'Looked at the pricing page', caught: 0.7, noise: 0.5, lead: [10, 60], fades: true },
  { name: 'Asked how to export their data', caught: 0.12, noise: 0.015, lead: [5, 30] },
  { name: 'Usage dipped for one week', caught: 0.1, noise: 2.3, lead: [5, 80] },
  { name: 'Opened a support ticket', caught: 0.05, noise: 1.5, lead: [5, 80] },
]
export const DAY0 = Date.UTC(2025, 11, 1) / 864e5
export function makeSample(): Row[] {
  let s = 20261216
  const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const rows: Row[] = [], YEAR = 364
  for (let i = 1; i <= 400; i++) {
    const account = `customer-${String(i).padStart(3, '0')}`, add = (event: string, d: number) => rows.push({ account, event, day: DAY0 + Math.round(d) })
    add('joined', 0)
    const left = rnd() < 0.15 ? 30 + rnd() * (YEAR - 30) : Infinity
    for (const g of SIGNALS) {
      for (let d = -Math.log(1 - rnd()) * 365 / g.noise; d < Math.min(left, YEAR); d += -Math.log(1 - rnd()) * 365 / g.noise) add(g.name, d)
      if (left < Infinity && rnd() < g.caught && !(g.fades && left > 170)) { const d = left - (g.lead[0] + rnd() * (g.lead[1] - g.lead[0])); if (d > 0) add(g.name, d) }
    }
    if (left < Infinity) add('left', left)
  }
  rows.push({ account: 'customer-400', event: 'joined', day: DAY0 + YEAR })
  return rows
}
