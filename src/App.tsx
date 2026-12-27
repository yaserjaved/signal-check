import { useMemo, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { analyse, withOn, MIN_CHECKED, type Report, type Row, type Signal, type Verdict } from './core/engine'
import { makeSample } from './core/sample'
import { fromCsv, toCsv } from './core/csv'

const sample = makeSample()
const pct = (x: number) => `${Math.round(x * 100)}%`
const LABEL: Record<Verdict, string> = { run: 'Can run alone', person: 'Needs a person', early: 'Too early to tell', off: 'Switch it off' }
const TONE: Record<Verdict, string> = { run: 'text-kept', person: 'text-ink', early: 'text-faded', off: 'text-lost' }
const proven = (r: Report) => new Set(r.signals.filter(s => s.verdict === 'run' || s.verdict === 'person').map(s => s.name))
const same = (a: Set<string>, b: Set<string>) => a.size === b.size && [...a].every(x => b.has(x))

export default function App() {
  const [rows, setRows] = useState<Row[]>(sample)
  const [horizon, setHorizon] = useState(90)
  const [bar, setBar] = useState(33)
  const [off, setOff] = useState<Set<string>>(new Set())
  const [open, setOpen] = useState<string | null>(null)
  const r = useMemo(() => analyse(rows, horizon, bar / 100), [rows, horizon, bar])
  const on = new Set(r.signals.map(s => s.name).filter(n => !off.has(n)))
  const all = useMemo(() => withOn(r, new Set(r.signals.map(s => s.name))), [r])
  const now = withOn(r, on), keep = proven(r), isProven = same(on, keep)
  const flip = (n: string) => setOff(o => { const x = new Set(o); if (!x.delete(n)) x.add(n); return x })
  const load = (x: Row[]) => { setRows(x); setOff(new Set()); setOpen(null); scrollTo({ top: 0 }) }
  const scale = Math.max(0.5, ...r.signals.map(s => s.high))

  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-[760px] items-center px-4">
          <span className="flex items-center gap-2 font-semibold"><img src="./icon.svg" alt="" className="size-6" />Signal Check</span>
          <p className="ml-auto text-sm text-faded">Built by <a className="link font-medium text-ink" href="https://www.linkedin.com/in/yaserjaved" target="_blank" rel="noopener">Yaser Javed</a></p>
        </div>
      </header>

      <main className="mx-auto max-w-[760px] px-4 pb-20">
        <h1 className="mt-8 text-[28px] leading-[1.15] sm:mt-12 sm:text-4xl">Which churn alerts can you trust?</h1>
        <p className="mt-3 max-w-[56ch] text-faded">Every alert here is checked against what the customer did next. The ones that keep being right can run without anyone watching.</p>
        {rows === sample
          ? <p className="mt-3 text-sm text-faded">Example with 400 invented customers over one year.</p>
          : <p className="mt-3 text-sm text-faded">Your file: {r.accounts.toLocaleString('en')} customers. <button className="link text-ink" onClick={() => load(sample)}>Back to the example</button></p>}

        <section aria-label="Result" className="sticky top-0 z-10 -mx-4 mt-6 border-y bg-ground px-4 py-4 sm:mx-0 sm:rounded-xl sm:border sm:bg-paper sm:px-5">
          <dl className="grid grid-cols-3 gap-3" aria-live="polite">
            <Stat value={now.perWeek.toFixed(now.perWeek < 10 ? 1 : 0)} label="alerts a week" was={isSameAs(now.perWeek, all.perWeek) ? null : all.perWeek.toFixed(0)} />
            <Stat value={pct(now.right)} label="turn out right" was={isSameAs(now.right, all.right) ? null : pct(all.right)} />
            <Stat value={`${now.caught} of ${now.exits}`} label="leavers caught" was={now.caught === all.caught ? null : String(all.caught)} />
          </dl>
          <button onClick={() => setOff(isProven ? new Set() : new Set(r.signals.map(s => s.name).filter(n => !keep.has(n))))} className={`ctl mt-4 w-full ${isProven ? 'border bg-paper' : 'bg-ink text-white'}`}>
            {isProven ? 'Turn every alert back on' : 'Keep only the alerts that work'}
          </button>
        </section>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <h2 className="text-lg">The alerts</h2>
          <div role="group" aria-label="Count an alert as right if the customer leaves within" className="flex items-center gap-1 text-sm">
            <span className="mr-1 text-faded">Leaves within</span>
            {[30, 60, 90].map(h => <button key={h} aria-pressed={h === horizon} onClick={() => { setHorizon(h); setOff(new Set()) }} className="min-h-11 rounded-lg px-2.5 text-faded aria-pressed:bg-ink aria-pressed:text-white">{h}<span className="sr-only"> days</span></button>)}
            <span aria-hidden className="text-faded">days</span>
          </div>
        </div>

        <ul className="mt-2 overflow-hidden rounded-xl border bg-paper">
          {r.signals.map(s => <Item key={s.name} s={s} r={r} scale={scale} on={on.has(s.name)} flip={() => flip(s.name)} open={open === s.name} toggle={() => setOpen(o => o === s.name ? null : s.name)} />)}
        </ul>
        <p className="mt-3 text-sm text-faded">The thin line marks any customer picked at random: {pct(r.base)} of them leave within {horizon} days. An alert has to beat that clearly.</p>

        <section className="mt-10">
          <label htmlFor="bar" className="flex items-baseline justify-between gap-4"><span className="text-lg font-semibold tracking-tight">How often must an alert be right to run alone?</span><output className="fig text-lg">{bar}%</output></label>
          <input id="bar" type="range" min={10} max={70} value={bar} onChange={e => setBar(+e.target.value)} style={{ '--at': `${(bar - 10) / 0.6}%` } as React.CSSProperties} />
          <p className="text-sm text-faded">A quiet task can afford to be wrong more often than a message to a customer.</p>
        </section>

        <OwnData load={load} />
        <How horizon={horizon} />
      </main>
    </>
  )
}
const isSameAs = (a: number, b: number) => Math.abs(a - b) < 1e-9

function Stat({ value, label, was }: { value: string; label: string; was: string | null }) {
  return <div className="flex flex-col-reverse justify-end"><dt className="text-sm leading-snug text-faded">{label}<span className="block min-h-5">{was && <>was {was}</>}</span></dt><dd className="fig text-2xl leading-tight tracking-tight whitespace-nowrap sm:text-3xl">{value}</dd></div>
}

function Item({ s, r, scale, on, flip, open, toggle }: { s: Signal; r: Report; scale: number; on: boolean; flip: () => void; open: boolean; toggle: () => void }) {
  const at = (x: number) => `${Math.min(100, x / scale * 100)}%`, id = `d-${s.name.replace(/\W+/g, '-')}`
  return (
    <li className="border-b last:border-0">
      <div className="flex items-start gap-3 p-4 sm:px-5">
        <button onClick={toggle} aria-expanded={open} aria-controls={id} className={`min-w-0 flex-1 text-left transition-opacity ${on ? '' : 'opacity-45'}`}>
          <span className="flex items-start gap-1.5 font-medium">{s.name}<ChevronDown aria-hidden className={`mt-1 size-4 shrink-0 text-faded transition-transform ${open ? 'rotate-180' : ''}`} /></span>
          <span className="mt-0.5 block text-sm text-faded"><b className={`font-medium ${TONE[s.verdict]}`}>{LABEL[s.verdict]}</b> · right {s.hits} of {s.checked} times</span>
          <span aria-hidden className="relative mt-3 block h-2 rounded-full bg-tint">
            <span className={`absolute inset-y-0 left-0 rounded-full transition-[width] duration-300 ${s.verdict === 'run' ? 'bg-gain' : s.verdict === 'off' ? 'bg-loss' : s.verdict === 'person' ? 'bg-ink' : 'bg-edge'}`} style={{ width: at(s.rate) }} />
            <span className="absolute -inset-y-1 w-px bg-ink/60" style={{ left: at(r.base) }} />
          </span>
        </button>
        <button role="switch" aria-checked={on} aria-label={`Use the alert: ${s.name}`} onClick={flip} className="grid h-11 w-12 shrink-0 place-items-center"><span className={`block h-6 w-10 rounded-full p-0.5 transition-colors ${on ? 'bg-ink' : 'bg-edge/60'}`}><span className={`block size-5 rounded-full bg-white transition-transform ${on ? 'translate-x-4' : ''}`} /></span></button>
      </div>
      <div id={id} hidden={!open} className="px-4 pb-5 sm:px-5">{open && <Detail s={s} r={r} />}</div>
    </li>
  )
}

function why(s: Signal, r: Report) {
  const x = r.base ? s.rate / r.base : 0, times = `${x < 10 ? x.toFixed(1).replace('.0', '') : Math.round(x)} times`
  if (s.verdict === 'early') return `It has only been checked ${s.checked} ${s.checked === 1 ? 'time' : 'times'}. Wait for at least ${MIN_CHECKED} before you trust it or drop it.`
  if (s.verdict === 'run') return `These customers are ${times} as likely to leave as anyone else, and that held up in both halves of the period. Let it create the task by itself.`
  if (s.verdict === 'person') return `These customers are ${times} as likely to leave as anyone else, but it is wrong too often to run alone. Have someone look first.`
  if (s.early !== null && s.late !== null && s.early > r.base * 2 && s.late <= r.base * 2) return `It worked at first, then stopped. It was right ${pct(s.early)} of the time in the first half and ${pct(s.late)} in the second.`
  return `Customers who set this off are barely more likely to leave than anyone else. It costs time and tells you very little.`
}

function Detail({ s, r }: { s: Signal; r: Report }) {
  return (
    <div className="rounded-lg bg-ground p-4">
      <p className="max-w-[58ch]">{why(s, r)}</p>
      <div className="mt-4 grid grid-cols-2 gap-4 sm:max-w-md">
        <Dots share={s.rate} label="customers with this alert" tone={s.verdict === 'off' ? 'bg-loss' : s.verdict === 'run' ? 'bg-gain' : 'bg-ink'} />
        <Dots share={r.base} label="customers at random" tone="bg-edge" />
      </div>
      <dl className="mt-5 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        <Fact k="Typical warning" v={s.lead === null ? 'None yet' : `${s.lead} days before they leave`} />
        <Fact k="Likely true rate" v={`${pct(s.low)} to ${pct(s.high)}`} />
        <Fact k="First half" v={s.early === null ? 'Too few' : `${pct(s.early)} right`} />
        <Fact k="Second half" v={s.late === null ? 'Too few' : `${pct(s.late)} right`} />
      </dl>
    </div>
  )
}
const Fact = ({ k, v }: { k: string; v: string }) => <div className="flex justify-between gap-3 border-b pb-2"><dt className="text-faded">{k}</dt><dd className="fig text-right">{v}</dd></div>
function Dots({ share, label, tone }: { share: number; label: string; tone: string }) {
  const n = Math.round(share * 100)
  return <figure><div aria-hidden className="grid grid-cols-10 gap-[3px]">{Array.from({ length: 100 }, (_, i) => <span key={i} className={`aspect-square rounded-full ${i < n ? tone : 'bg-line'}`} />)}</div><figcaption className="mt-2 text-sm leading-snug"><b className="fig">{n} in 100</b> <span className="text-faded">{label} leave</span></figcaption></figure>
}

function OwnData({ load }: { load: (r: Row[]) => void }) {
  const [note, setNote] = useState<{ bad: boolean; text: string } | null>(null), input = useRef<HTMLInputElement>(null)
  const read = async (f?: File) => {
    if (!f) return
    const x = fromCsv(await f.text())
    if ('error' in x) setNote({ bad: true, text: x.error })
    else { setNote(x.skipped ? { bad: false, text: `${x.skipped} lines were skipped because something was missing or the date could not be read.` } : null); load(x.rows) }
    if (input.current) input.current.value = ''
  }
  const save = () => { const u = URL.createObjectURL(new Blob([toCsv(sample)], { type: 'text/csv' })), a = document.createElement('a'); a.href = u; a.download = 'signal-check-example.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000) }
  return (
    <section className="mt-12 border-t pt-8">
      <h2 className="text-lg">Try it on your own alerts</h2>
      <p className="mt-2 max-w-[60ch] text-faded">Use a CSV with three columns: account, event and date. An event is <b className="font-medium text-ink">joined</b>, <b className="font-medium text-ink">left</b>, <b className="font-medium text-ink">saved</b> or the name of an alert. The file stays in your browser.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <label className="ctl cursor-pointer bg-ink text-white focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent">Open a CSV<input ref={input} type="file" accept=".csv,text/csv" className="sr-only" onChange={e => read(e.target.files?.[0])} /></label>
        <button onClick={save} className="ctl border bg-paper">Download the example</button>
      </div>
      {note && <p role="alert" className={`mt-3 text-sm ${note.bad ? 'text-lost' : 'text-faded'}`}>{note.text}</p>}
    </section>
  )
}

function How({ horizon }: { horizon: number }) {
  return (
    <section className="mt-12 border-t pt-8">
      <h2 className="text-lg">How it decides</h2>
      <ul className="mt-3 grid max-w-[62ch] list-disc gap-2 pl-5 text-faded marker:text-edge">
        <li>An alert is right if the customer left, or had to be saved, within {horizon} days after it. Alerts from the last {horizon} days are left out, because the ending isn't known yet.</li>
        <li>To stay on, it must be clearly more than twice as good as picking a customer at random, in both halves of the period. That removes alerts that were only lucky for a while.</li>
        <li>With fewer than {MIN_CHECKED} cases it makes no decision.</li>
      </ul>
      <h3 className="mt-6">What it can't tell you</h3>
      <p className="mt-2 max-w-[62ch] text-faded">If someone calls a customer and they stay, the alert looks wrong when it did its job. Mark those customers as "saved" so the alert gets the credit. It also can't say why a customer left, only which alerts saw it coming.</p>
    </section>
  )
}
