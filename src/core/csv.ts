import Papa from 'papaparse'
import type { Row } from './engine'
const iso = (day: number) => new Date(day * 864e5).toISOString().slice(0, 10)
export const toCsv = (rows: Row[]) => Papa.unparse(rows.map(r => ({ account: r.account, event: r.event, date: iso(r.day) })))
export function fromCsv(text: string): { rows: Row[]; skipped: number } | { error: string } {
  const out = Papa.parse<Record<string, string>>(text.trim(), { header: true, skipEmptyLines: 'greedy', transformHeader: h => h.trim().toLowerCase() })
  const missing = ['account', 'event', 'date'].filter(c => !out.meta.fields?.includes(c))
  if (missing.length) return { error: `The file has no column called ${missing.map(m => `"${m}"`).join(' or ')}. It needs three columns: account, event and date.` }
  const rows: Row[] = []; let skipped = 0
  for (const r of out.data) {
    const account = r.account?.trim(), raw = r.event?.trim(), m = /^(\d{4})-(\d\d)-(\d\d)/.exec(r.date?.trim() ?? '')
    const t = m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN
    if (!account || !raw || Number.isNaN(t) || iso(t / 864e5) !== m![0]) { skipped++; continue }
    const low = raw.toLowerCase()
    rows.push({ account, event: ['joined', 'left', 'saved'].includes(low) ? low : raw, day: t / 864e5 })
  }
  if (!rows.length) return { error: 'No line could be read. Dates should look like 2026-12-16.' }
  if (!rows.some(r => r.event === 'left' || r.event === 'saved')) return { error: 'No customer in this file has left, so there is nothing to check the alerts against. Add lines where the event is "left".' }
  if (!rows.some(r => !['joined', 'left', 'saved'].includes(r.event))) return { error: 'There are no alerts in this file. Add a line each time an alert went off.' }
  return { rows, skipped }
}
