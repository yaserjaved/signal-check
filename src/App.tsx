import { useMemo, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { analyse, withOn, MIN_CHECKED, type Report, type Row, type Signal, type Verdict } from './core/engine'
import { makeSample } from './core/sample'
import { fromCsv, toCsv } from './core/csv'
import { Meerkat } from './Meerkat'

const sample = makeSample()
const pct = (x: number) => `${Math.round(x * 100)}%`
const MAIL = 'mailto:yaserxjaved@gmail.com?subject=Signal%20Check'
const LABEL: Record<Verdict, string> = { run: 'Can run alone', person: 'Needs a person', early: 'Too early to tell', off: 'Switch it off' }
const TONE: Record<Verdict, string> = { run: 'text-kept', person: 'text-look', early: 'text-nap', off: 'text-lost' }
const proven = (r: Report) => new Set(r.signals.filter(s => s.verdict === 'run' || s.verdict === 'person').map(s => s.name))
const same = (a: Set<string>, b: Set<string>) => a.size === b.size && [...a].every(x => b.has(x))

export default function App() {
  const [rows, setRows] = useState<Row[]>(sample)
  const [horizon, setHorizon] = useState(90)
  const [bar, setBar] = useState(33)
  const [off, setOff] = useState<Set<string>>(new Set())
  const [open, setOpen] = useState<string | null>(null)
  const [look, setLook] = useState<string | null>(null)
  const r = useMemo(() => analyse(rows, horizon, bar / 100), [rows, horizon, bar])
  const on = new Set(r.signals.map(s => s.name).filter(n => !off.has(n)))
  const all = useMemo(() => withOn(r, new Set(r.signals.map(s => s.name))), [r])
  const now = withOn(r, on), keep = proven(r), isProven = same(on, keep)
  const flip = (n: string) => { setLook(n); setOff(o => { const x = new Set(o); if (!x.delete(n)) x.add(n); return x }) }
  const load = (x: Row[]) => { setRows(x); setOff(new Set()); setOpen(null); setLook(null); scrollTo({ top: 0 }) }
  const scale = Math.max(0.5, ...r.signals.map(s => s.high))
  const seen = r.signals.find(s => s.name === look)
  const field = r.signals.slice(0, 9)

  return (
    <>
      <div aria-hidden className="meadow" />
      <header className="px-2 pt-2 sm:px-3">
        <div className="mx-auto flex min-h-12 max-w-[1180px] items-center gap-1 rounded-lg bg-chrome px-2 sm:px-3">
          <a href="#top" className="flex min-h-11 items-center gap-2 rounded-md px-1 font-display text-lg font-bold"><img src="./icon.svg" alt="" className="size-7" />Signal Check</a>
          <nav aria-label="Page" className="ml-auto flex items-center text-[15px] font-medium">
            <a className="menu max-sm:hidden" href="#alerts">The alerts</a><a className="menu max-sm:hidden" href="#yours">Your own data</a><a className="menu max-sm:hidden" href="#how">How it decides</a><a className="menu" href="#yaser">Who made this?</a>
          </nav>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-[1180px] px-2 pb-16 sm:px-3">
        <section aria-label="Result" className="win mx-auto mt-4 max-w-[980px] sm:mt-7">
          <div className="grid gap-x-10 gap-y-6 p-5 sm:p-8 md:grid-cols-[1.12fr_1fr] md:items-center">
            <div>
              <h1 className="font-display text-[40px] leading-[0.98] font-bold sm:text-[58px]">Which churn alerts can you trust?</h1>
              <p className="mt-4 max-w-[44ch] text-[17px] text-soft">Every alert is a lookout. Some spot the customers who are about to leave. Others shout at everything.</p>
              <p className="mt-2 text-sm text-soft">{rows === sample ? 'Example with 400 invented customers over one year.' : <>Your file has {r.accounts.toLocaleString('en')} customers. <button className="link text-ink" onClick={() => load(sample)}>Back to the example</button></>}</p>
            </div>
            <div className="rounded-lg border-2 border-ink/15 bg-white p-4 sm:p-5">
              <Stats now={now} all={all} />
              <button onClick={() => { setLook(null); setOff(isProven ? new Set() : new Set(r.signals.map(s => s.name).filter(n => !keep.has(n)))) }} className={`btn mt-4 w-full ${isProven ? 'btn-plain' : ''}`}>{isProven ? 'Bring every alert back' : 'Keep only the alerts that work'}</button>
            </div>
          </div>
        </section>

        <section aria-label="Lookouts" className="mx-auto mt-10 max-w-[1100px] sm:mt-14">
          <ul className="flex flex-wrap items-end justify-center gap-x-[1.5%] gap-y-5">
            {field.map((s, i) => (
              <li key={s.name} className="w-[18%] min-w-[62px] max-w-[104px] sm:w-[9.4%]">
                <button onClick={() => flip(s.name)} onPointerEnter={() => setLook(s.name)} onFocus={() => setLook(s.name)} aria-pressed={on.has(s.name)} aria-label={`${s.name}, right ${pct(s.rate)} of the time`} className="group block w-full rounded-xl" style={{ '--n': i } as React.CSSProperties}>
                  <Meerkat id={`m${i}`} verdict={s.verdict} home={!on.has(s.name)} />
                  <span className={`sign ${look === s.name ? 'bg-white' : ''} ${TONE[s.verdict]}`}>{pct(s.rate)}</span>
                </button>
              </li>
            ))}
          </ul>
          <p aria-live="polite" className="mx-auto mt-5 flex min-h-[72px] w-fit max-w-full items-center rounded-lg bg-white px-4 py-2 text-center sm:min-h-12">
            {seen ? <span><b className="font-semibold">{seen.name}</b> was right {seen.hits} of {seen.checked} times. {on.has(seen.name) ? 'Tap to send it home.' : 'Tap to bring it back.'}</span> : <span>The sign shows how often each lookout was right. Tap one to meet it.</span>}
          </p>
        </section>

        <section id="alerts" className="win mx-auto mt-12 max-w-[820px]">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 p-5 pb-3 sm:px-8 sm:pt-7">
            <h2 className="h2">Meet the lookouts</h2>
            <div role="group" aria-label="Count an alert as right if the customer leaves within" className="flex items-center gap-1 text-[15px]">
              <span className="mr-1">Leaves within</span>
              {[30, 60, 90].map(h => <button key={h} aria-pressed={h === horizon} onClick={() => { setHorizon(h); setOff(new Set()) }} className="min-h-11 min-w-11 rounded-md px-2 font-medium aria-pressed:bg-ink aria-pressed:text-white">{h}<span className="sr-only"> days</span></button>)}
              <span aria-hidden>days</span>
            </div>
          </div>
          <div className="sticky top-0 z-10 border-y-2 border-ink/10 bg-chrome px-5 py-2.5 sm:px-8"><Stats now={now} all={all} small /></div>
          <ul>{r.signals.map((s, i) => <Item key={s.name} i={i} s={s} r={r} scale={scale} on={on.has(s.name)} flip={() => flip(s.name)} open={open === s.name} toggle={() => setOpen(o => o === s.name ? null : s.name)} />)}</ul>
          <p className="px-5 py-4 text-[15px] text-soft sm:px-8">The dark line marks any customer picked at random: {pct(r.base)} of them leave within {horizon} days. An alert has to beat that clearly.</p>
          <div className="rounded-b-[14px] border-t-2 border-ink/10 bg-tint p-5 sm:px-8 sm:py-6">
            <label htmlFor="bar" className="flex items-baseline justify-between gap-4"><span className="font-display text-xl font-bold">How often must an alert be right to run alone?</span><output className="fig font-display text-2xl font-bold">{bar}%</output></label>
            <input id="bar" type="range" min={10} max={70} value={bar} onChange={e => setBar(+e.target.value)} style={{ '--at': `${(bar - 10) / 0.6}%` } as React.CSSProperties} />
            <p className="text-[15px] text-soft">A quiet task can afford to be wrong more often than a message to a customer.</p>
          </div>
        </section>

        <div className="mx-auto mt-6 grid max-w-[1100px] gap-6 lg:mt-14 lg:grid-cols-[1fr_1.15fr] lg:items-start">
          <OwnData load={load} />
          <How horizon={horizon} />
        </div>
        <Yaser />
      </main>
    </>
  )
}
const isSameAs = (a: number, b: number) => Math.abs(a - b) < 1e-9

type Now = ReturnType<typeof withOn>
function Stats({ now, all, small }: { now: Now; all: Now; small?: boolean }) {
  const list = [
    { v: now.perWeek.toFixed(now.perWeek < 10 ? 1 : 0), k: 'alerts a week', was: isSameAs(now.perWeek, all.perWeek) ? null : all.perWeek.toFixed(0) },
    { v: pct(now.right), k: 'turn out right', was: isSameAs(now.right, all.right) ? null : pct(all.right) },
    { v: `${now.caught} of ${now.exits}`, k: 'leavers caught', was: now.caught === all.caught ? null : String(all.caught) },
  ]
  if (small) return <dl className="grid grid-cols-3 gap-2">{list.map(x => <div key={x.k} className="sm:flex sm:items-baseline sm:gap-2"><dd className="fig font-display text-xl font-bold whitespace-nowrap">{x.v}</dd><dt className="text-[13px] leading-tight sm:text-[15px]">{x.k}</dt></div>)}</dl>
  return <dl aria-live="polite" className="divide-y-2 divide-ink/10">{list.map(x => <div key={x.k} className="flex items-baseline justify-between gap-3 py-2 first:pt-0"><dt className="text-[16px]">{x.k}<span className="block min-h-5 text-sm leading-5 text-soft">{x.was && <>was {x.was}</>}</span></dt><dd className="fig font-display text-[34px] leading-none font-bold whitespace-nowrap">{x.v}</dd></div>)}</dl>
}

function Item({ i, s, r, scale, on, flip, open, toggle }: { i: number; s: Signal; r: Report; scale: number; on: boolean; flip: () => void; open: boolean; toggle: () => void }) {
  const at = (x: number) => `${Math.min(100, x / scale * 100)}%`, id = `d-${s.name.replace(/\W+/g, '-')}`
  return (
    <li className="border-b-2 border-ink/10">
      <div className="flex items-start gap-3 px-5 py-4 sm:gap-5 sm:px-8">
        <span className="hidden w-14 shrink-0 self-end sm:block"><Meerkat id={`r${i}`} verdict={s.verdict} home={!on} /></span>
        <button onClick={toggle} aria-expanded={open} aria-controls={id} className={`min-w-0 flex-1 text-left transition-opacity ${on ? '' : 'opacity-55'}`}>
          <span className="flex items-start gap-1.5 text-[17px] font-semibold">{s.name}<ChevronDown aria-hidden className={`mt-1 size-5 shrink-0 text-soft transition-transform ${open ? 'rotate-180' : ''}`} /></span>
          <span className="mt-0.5 block text-[15px] text-soft"><b className={`font-semibold ${TONE[s.verdict]}`}>{LABEL[s.verdict]}.</b> Right {s.hits} of {s.checked} times.</span>
          <span aria-hidden className="relative mt-3 block h-3 rounded-full bg-ink/10">
            <span className={`absolute inset-y-0 left-0 rounded-full transition-[width] duration-300 ${s.verdict === 'run' ? 'bg-gain' : s.verdict === 'off' ? 'bg-loss' : s.verdict === 'person' ? 'bg-sky' : 'bg-doze'}`} style={{ width: at(s.rate) }} />
            <span className="absolute -inset-y-1 w-0.5 bg-ink" style={{ left: at(r.base) }} />
          </span>
        </button>
        <button role="switch" aria-checked={on} aria-label={`Use the alert: ${s.name}`} onClick={flip} className="grid h-11 w-12 shrink-0 place-items-center"><span className={`block h-6 w-10 rounded-full p-0.5 transition-colors ${on ? 'bg-kept' : 'bg-ink/35'}`}><span className={`block size-5 rounded-full bg-white transition-transform ${on ? 'translate-x-4' : ''}`} /></span></button>
      </div>
      <div id={id} hidden={!open} className="px-5 pb-5 sm:px-8">{open && <Detail s={s} r={r} />}</div>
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
    <div className="rounded-lg bg-tint p-4 sm:p-5">
      <p className="max-w-[58ch]">{why(s, r)}</p>
      <div className="mt-4 grid grid-cols-2 gap-4 sm:max-w-md">
        <Dots share={s.rate} label="customers with this alert" tone={s.verdict === 'off' ? 'bg-loss' : s.verdict === 'run' ? 'bg-gain' : 'bg-sky'} />
        <Dots share={r.base} label="customers at random" tone="bg-ink/50" />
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
const Fact = ({ k, v }: { k: string; v: string }) => <div className="flex justify-between gap-3 border-b border-ink/15 pb-2"><dt className="text-soft">{k}</dt><dd className="fig text-right">{v}</dd></div>
function Dots({ share, label, tone }: { share: number; label: string; tone: string }) {
  const n = Math.round(share * 100)
  return <figure><div aria-hidden className="grid grid-cols-10 gap-[3px]">{Array.from({ length: 100 }, (_, i) => <span key={i} className={`aspect-square rounded-full ${i < n ? tone : 'bg-ink/10'}`} />)}</div><figcaption className="mt-2 text-sm leading-snug"><b className="fig">{n} in 100</b> <span className="text-soft">{label} leave</span></figcaption></figure>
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
    <section id="yours" className="win p-5 sm:p-8">
      <h2 className="h2">Try it on your own alerts</h2>
      <p className="mt-2 max-w-[60ch] text-soft">Use a CSV with three columns: account, event and date. An event is <b className="font-medium text-ink">joined</b>, <b className="font-medium text-ink">left</b>, <b className="font-medium text-ink">saved</b> or the name of an alert. The file stays in your browser.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <label className="btn cursor-pointer focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-accent">Open a CSV<input ref={input} type="file" accept=".csv,text/csv" className="sr-only" onChange={e => read(e.target.files?.[0])} /></label>
        <button onClick={save} className="btn btn-plain">Download the example</button>
      </div>
      {note && <p role="alert" className={`mt-3 text-sm ${note.bad ? 'text-lost' : 'text-soft'}`}>{note.text}</p>}
    </section>
  )
}

function How({ horizon }: { horizon: number }) {
  return (
    <section id="how" className="win p-5 sm:p-8">
      <h2 className="h2">How it decides</h2>
      <ul className="mt-3 grid max-w-[62ch] list-disc gap-2 pl-5 text-soft marker:text-ink">
        <li>An alert is right if the customer left, or had to be saved, within {horizon} days after it. Alerts from the last {horizon} days are left out, because the ending isn't known yet.</li>
        <li>To stay on, it must be clearly more than twice as good as picking a customer at random, in both halves of the period. That removes alerts that were only lucky for a while.</li>
        <li>With fewer than {MIN_CHECKED} cases it makes no decision.</li>
      </ul>
      <h3 className="mt-6 font-display text-xl font-bold">What it can't tell you</h3>
      <p className="mt-2 max-w-[62ch] text-soft">If someone calls a customer and they stay, the alert looks wrong when it did its job. Mark those customers as "saved" so the alert gets the credit. It also can't say why a customer left, only which alerts saw it coming.</p>
    </section>
  )
}

function Yaser() {
  return (
    <section id="yaser" className="win mx-auto mt-6 max-w-[1100px] lg:mt-14">
      <div className="grid items-end gap-6 p-5 pb-0 sm:p-8 sm:pb-0 md:grid-cols-[1fr_250px]">
        <div className="pb-6 sm:pb-9">
          <h2 className="h2">I'm Yaser, and I'd like to look out for your customers</h2>
          <p className="mt-3 max-w-[60ch] text-[17px] text-soft">I've looked after B2B clients since 2021, first as a freelancer and then with my own agency. More than 70% of them came back. I live in Amsterdam, I have a computer science degree, and I'm looking for a job in customer success, sales or operations.</p>
          <div className="mt-5 flex flex-wrap gap-3"><a className="btn" href={MAIL}>Email me</a><a className="btn btn-plain" href="https://www.linkedin.com/in/yaserjaved" target="_blank" rel="noopener">See my LinkedIn</a><a className="btn btn-plain" href="https://github.com/yaserjaved/signal-check" target="_blank" rel="noopener">Read the code</a></div>
        </div>
        <div aria-hidden className="mx-auto w-[150px] md:w-[190px]"><Meerkat id="me" verdict="run" home={false} /></div>
      </div>
    </section>
  )
}
