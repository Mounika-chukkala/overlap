# Overlap

A cold-email workspace for people who want to work at startups in India.

You add your background. Overlap ranks a database of founders by what you actually share with them (school, employer, city, a public interest), then drafts a short email that can only use those facts. You edit it. A test send opens your own mail app, addressed to you. Founder inboxes stay closed.

This is an original tool built for the Proofr founding-intern assignment. [Mapped](https://mpped.com) is the reference for the job to be done: background, a ranked list, a profile, a reviewable draft, and a tracker. The audience here is startups in India, and the drafts are templates with a fact check rather than a model call.

## Run it

Node 22 or newer.

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The API is on port 4000. The client proxies `/api` to it.

A hosted copy, with the same database and no install, is at [https://mounika-chukkala.github.io/overlap/](https://mounika-chukkala.github.io/overlap/).

`npm run build` then `npm start` serves the built client and the API together at [http://localhost:4000](http://localhost:4000).

- **Add your background** uploads a PDF or pasted text, or start from the demo profile.
- **Try the demo profile** on the home page loads a sample person (IIT Madras, ex-Razorpay, grew up in Chennai) so the whole flow is clickable without a resume.
- **People** is the ranked list. Open someone to see why they ranked, their background, and the draft.
- **Send test to me** needs your own email on the background form. It does not email the founder.
- **Tracker** is who you drafted and what you marked next: test sent, replied, meeting, or passed.

Your profile, drafts, and tracker are stored in MongoDB, keyed by an id this browser keeps. No account, no API key. If `MONGO_URI` is unset, the API starts an embedded MongoDB and writes it to `data/mongo`. Set `MONGO_URI` in `.env` when you want your own MongoDB.

## Checks

```bash
npm run check
npm run check:mx
npm run build
npm start
```

`check` ranks three profiles, checks that drafts do not invent a shared school or leak an address, and parses `public/sample-resume.txt`.

`check:mx` asks DNS where each company domain receives mail and writes `data/mx.json`. It does not contact anyone. On 6 December 2026, 96 of 96 domains in this database had MX records.

## Database, in one paragraph

123 founders at 96 Indian startups, chosen as companies I would want to work at, compiled in December 2026 from public company pages, founder interviews, and press bios. Education is blank where I was not sure. No personal emails are stored. To find mail for real: use an address the founder already published, otherwise confirm the domain has MX and verify one pattern (`first@domain`) with a bulk verifier, about $5–$25 per 1,000 founders. This sample only ran the MX check. Every profile in the tool states that source and that cost.

## No keys

Nothing in this repo calls a paid API. Do not add provider keys. `.env.example` is empty on purpose.

## Submission

The methodology, with the headings the brief asks for, is in [docs/METHODOLOGY.md](docs/METHODOLOGY.md). Paste it into a Google Doc and set the link to “anyone with the link”.

Put this in the form’s database note:

> 123 founders at 96 Indian startups I would want to work at, compiled from public company pages, founder interviews, and press bios. Education is blank where I was not sure. No personal emails are stored. Finding mail: a published address first, otherwise one pattern (first@domain) after an MX check, then a bulk verifier at about $5–$25 per 1,000 founders. This sample checked MX on all 96 domains (all accept mail) and did not buy inbox verification. The tool does not email founders.

Hours spent, the GitHub link, and the hosted or local setup link go on the form in your own words. Fill in the hours yourself.

## Layout

- `client/` React app: home, workspace, email method
- `server/` Express API: founders, profiles, PDF parse. Seeds MongoDB on startup
- `lib/founders.ts` the curated records that get seeded
- `lib/match.ts` and `lib/draft.ts` the rank and the note
- `lib/extract.ts` the resume reader
- `data/mx.json` the domain check
- `docs/METHODOLOGY.md` the write-up
