# Signal Check

Live: [yaserjaved.cv/signal-check](https://yaserjaved.cv/signal-check/)

![Signal Check: nine meerkats in a meadow, one per churn alert, each with how often it was right](docs/screenshot.png)

Customer teams get a lot of churn alerts, and many of them are noise. Signal Check compares every past alert with what the customer did next, and shows which alerts can run alone, which need a person and which to switch off.

Each alert is a meerkat on lookout. The good ones hold binoculars, the noisy ones shout, and switching an alert off sends its meerkat down the burrow.

The example uses 400 invented customers over one year. You can also open your own CSV.

## What it shows

In the example, keeping only the alerts that work cuts them from 35 a week to 7.5. They turn out right 34% of the time instead of 14%, and still catch 53 of the 63 customers who left.

![The same meadow with only the proven alerts still standing](docs/after.png)

Open an alert to see why it got its verdict, how early it warns you, and whether it held up over time.

![One alert compared with customers picked at random](docs/alert.png)

<p align="center"><img src="docs/mobile.png" width="280" alt="Signal Check on a phone"></p>

## How it decides

1. An alert is right if the customer left, or had to be saved, within 30, 60 or 90 days after it. You pick the window.
2. Alerts too recent to judge are left out, because the ending isn't known yet. The same alert on the same customer within 30 days counts once.
3. Each alert is compared with a customer picked at random. To stay on, it must be clearly more than twice as good, in both halves of the period. That removes alerts that were only lucky for a while.
4. "Clearly" means the low end of a 90% Wilson range, so a few lucky cases aren't enough. With fewer than 20 cases it makes no decision.
5. An alert that passes can run alone if it is right often enough. You set that bar on the page.

It has limits. If someone calls a customer and they stay, the alert looks wrong when it did its job, so mark those customers as `saved`. It also can't say why a customer left, only which alerts saw it coming.

The logic lives in `src/core/engine.ts`, with tests in `src/core/engine.test.ts`.

## Your own data

A CSV with three columns. `event` is `joined`, `left`, `saved` or the name of an alert:

```csv
account,event,date
acme,joined,2026-01-05
acme,Nobody has logged in for 2 weeks,2026-03-02
acme,left,2026-04-10
```

## Run it

```bash
npm install
npm run dev      # local dev server
npx vitest run   # tests
npm run build    # static build in dist/
```

## Stack

React, TypeScript, Vite, Tailwind, Papa Parse, Vitest. It runs fully in the browser, and no data leaves the page.
