import { expect, test } from 'vitest'
import { analyse, range, type Row } from './engine'
import { makeSample } from './sample'
import { fromCsv, toCsv } from './csv'
const r = (account: string, event: string, day: number): Row => ({ account, event, day })

test('an alert is right only if the customer leaves after it, inside the window', () => {
  const x = analyse([r('a', 'joined', 0), r('a', 'X', 100), r('a', 'left', 150), r('b', 'joined', 0), r('b', 'X', 100), r('b', 'left', 250), r('c', 'joined', 0), r('c', 'X', 110), r('c', 'left', 110), r('d', 'joined', 400)], 90)
  expect(x.signals[0]).toMatchObject({ alerts: 2, checked: 2, hits: 1, lead: 50 })
})
test('alerts too recent to judge are not counted as wrong', () => {
  const x = analyse([r('a', 'joined', 0), r('a', 'X', 350), r('b', 'joined', 0), r('b', 'left', 20), r('c', 'joined', 365)], 90)
  expect(x.signals[0]).toMatchObject({ alerts: 1, checked: 0, verdict: 'early' })
})
test('repeats within 30 days count once', () => {
  const x = analyse([r('a', 'joined', 0), r('a', 'X', 10), r('a', 'X', 20), r('a', 'X', 45), r('b', 'joined', 365)], 90)
  expect(x.signals[0].alerts).toBe(2)
})
test('a saved customer counts as a real risk', () => {
  const x = analyse([r('a', 'joined', 0), r('a', 'X', 10), r('a', 'saved', 40), r('b', 'joined', 365)], 90)
  expect(x.signals[0].hits).toBe(1)
})
test('range matches a known Wilson value and narrows with more cases', () => {
  const [l, h] = range(5, 10); expect(l).toBeCloseTo(0.269, 2); expect(h).toBeCloseTo(0.731, 2)
  expect(range(50, 100)[0]).toBeGreaterThan(l)
})
test('sample: every verdict appears and the fading alert is switched off', () => {
  const x = analyse(makeSample(), 90)
  expect(new Set(x.signals.map(s => s.verdict)).size).toBe(4)
  expect(x.signals.find(s => s.name.includes('pricing'))!.verdict).toBe('off')
})
test('the sample survives a trip through CSV', () => {
  const back = fromCsv(toCsv(makeSample())); if ('error' in back) throw Error(back.error)
  expect(back.skipped).toBe(0); expect(analyse(back.rows, 90).signals).toEqual(analyse(makeSample(), 90).signals)
})
test('bad files explain themselves', () => {
  expect(fromCsv('a,b\n1,2')).toHaveProperty('error'); expect(fromCsv('account,event,date\na,left,31/12/2026')).toHaveProperty('error')
})
