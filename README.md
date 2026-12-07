# Readyhome

## URL: https://readyhome-psi.vercel.app/

Household disaster readiness, made specific. Tell it who lives in your home (adults, older people, children, babies, pets), how many days to prepare for, which hazards you face and any special needs. It works out the quantities for your emergency kit, builds a checklist you can tick off, and gives you a one-page family plan to print.

## What it covers

- Hazards: flood, earthquake, cyclone or storm, wildfire, extreme heat and power cuts
- Quantities worked out for your household: water (about 4 L per adult per day, adjusted for children, babies, pets and heat) and food energy (about 2,100 kcal per adult per day)
- Special needs: regular medication, insulin and cold-chain medicine, mobility aids, glasses and hearing aids, powered medical equipment
- A family plan with meeting places, out-of-area contact, evacuation routes, shelter, school and work arrangements, alert sources and who needs extra help
- Progress tracking that survives changes to your household, because checklist items have stable ids

The kit logic is in `src/kit.ts` with tests in `src/kit.test.ts`.

## Limits

Quantities follow commonly used humanitarian and civil-protection planning figures. Local authorities know your local hazards best, so follow their advice first.

## Stack

React, TypeScript and Vite. Data stays in your browser.

## Run it locally

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests for the core logic
npm run build      # type-check and production build
```

## Deploy to Vercel

Push this folder to its own GitHub repository, then import it at [vercel.com/new](https://vercel.com/new). Vercel detects Vite automatically (build command `npm run build`, output directory `dist`), so no configuration is needed.

## Licence

MIT
