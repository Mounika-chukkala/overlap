# Overlap - methodology

Overlap is a cold-email tool for people who want to work at startups in India. Mapped is the reference for the job to be done. The database, the ranking, and the emails are mine.

## Approach

The brief asks for five things that work on a real sample:

1. Add a background from a resume or a short form.
2. Rank people, with a reason.
3. Open a profile.
4. Review a short personal email, then send a test to yourself.
5. Track what happened next.

It also asks for a database of Indian startups I would want to work at, and an honest account of how founder emails would be found and checked. It asks me not to email real founders.

Overlap drafts the note and opens a test send to my own address. It does not store a personal inbox, and it has no button that emails a founder.

There is no model in the running app. A draft is a template filled from facts. The subject is "Interested in [the role] at [company]." The first line says why that company is on the list. The next lines name the sender's own work. If there is a real overlap, such as the same employer or the same college, that gets its own sentence. If there is no shared school or employer, the note says so. I would rather send a plain note than one that invented a campus.

A reviewer can load the demo profile and see the rank explain itself. Harshil Mathur and Shashank Kumar are at the top because the sample person worked at Razorpay. Pratyush Kumar is next because he taught at IIT Madras and has a Chennai tie, which matches a hometown of Chennai.

## Data sourcing

The list is 123 founders at 96 companies, compiled in December 2026.

I picked companies I would want to work at: payments, developer tools, consumer, logistics, climate, health, and education. Some are still small enough that a note to the founder is plausible. Some are large, and the product marks those as a long shot, meaning the same draft should go to a hiring manager.

Sources were public company pages, founder interviews, and press bios. I did not scrape LinkedIn, and I did not buy a people database. Where a campus or a past employer is a normal part of the public story, it is in the record. Where I was not sure, the field is blank. Blank means I would not bet an email on it. Reeju Datta, Abhinav Asthana, and Vimal Kumar are in the list with education left empty on purpose.

Company stage (bootstrapped, private, public) will go stale. I would re-check a row before using it for real outreach.

## Email-finding method

I would find a founder email in this order:

1. Use an address they have already published, on the company site, a press page, a personal site, a talk, or a paper. Record the URL and the date.
2. If nothing is published, check that the company domain can receive mail (DNS MX). Then try one pattern: first@domain.
3. Verify that one address with a bulk verifier. If it is invalid, and the domain is not a catch-all, try first.last@ once. Then stop.
4. A person reads the draft and sends it from their own mailbox. The tool never sends on its own.

I would not scrape a site whose terms forbid it, and I would not probe a thousand inboxes from a laptop. Catch-all domains stay "unknown", because a verifier often says yes to every pattern on those domains.

What this sample actually did: on 6 December 2026, MX was checked for all 96 domains, and all 96 can receive mail. That does not prove harshil@razorpay.com exists. The product shows the pattern with a stamp that says it is not a send address. No personal inbox is stored.

Cost per 1,000 founders, if I did this for real: the pattern and the MX check are free. Inbox verification is about $4 to $15 per 1,000 checks at NeverBounce, ZeroBounce, or MillionVerifier. One check each, plus a second only when the first fails, is about $5 to $25 per 1,000 founders. Hunter or Apollo cost more, often $50 to $200 per 1,000, because the credit buys a search. I would not buy that until I had checked the first hundred by hand. This assignment did not buy verification credits.

## Matching and personalisation

The rank is a sum of points in lib/match.ts.

| Fact | Points |
| --- | --- |
| You worked at their company | 52 |
| Same college | 40 |
| Same earlier employer | 36 |
| You studied where they taught | 32 |
| Same high school | 30 |
| You grew up in a city they are tied to | 24 |
| Same interest they have talked about in public | 20 |
| Same current city | 8 |
| Sector you asked for | 8 |
| Each matching skill, capped at 12 | 6 |

City is cheap because so much of the list is in Bengaluru. A shared city should not beat a shared college. Three skills cannot outrank a real employer. The profile lists every point in words, so a rank can be argued with.

The draft can sell work that is already on the profile. It cannot invent a shared school or employer.

- The demo person worked at Razorpay and studied at IIT Madras. Harshil's note says "I worked at Razorpay." It does not mention IIT, because he did not go there.
- Pratyush Kumar's note says "I went to IIT Madras, where you have taught." It does not say they both attended, because he attended IIT Bombay and taught at Madras.
- Someone with no school and no employer on the profile gets a note that says so.

An interest counts only if the founder has talked about it in public. Nithin Kamath can match running. A football hobby is not attached to a founder who has never mentioned it. The word "Education" as a resume heading is not treated as an interest.

## Tools and AI used

I built the app in Cursor, with Grok as the coding assistant: the client, the API, the founder records, the matcher, the drafts, the MX script, and this write-up.

Nothing in the running product calls a model. The same profile always produces the same order and the same note, so a wrong sentence is easy to spot.

PDF text uses unpdf on the server. A .txt file and pasted text are read in the browser. MX checks use Node's DNS, not an email API.

## Tech stack and architecture

The brief says any framework is fine. I used TypeScript, React, Vite, Express, and MongoDB, because that is the stack I can explain line by line.

- The browser shows the home page, the workspace, and the email-method page.
- Express serves the founders, saves each person's profile, and reads PDF text.
- The founder list lives in lib/founders.ts. On startup the API seeds it into MongoDB and then reads it back.
- Ranking and drafts run in the browser, on the list that came from MongoDB. They are plain functions.
- There is no account. The browser keeps a random id, and the API stores that person's work under it.
- If MONGO_URI is set, the API uses that database. If it is not, it starts an embedded MongoDB in data/mongo. npm install and npm run dev need no API keys and no separate database install.

I skipped login because the hard part of this assignment is the list and the judgment, not accounts.

## Costs

Running this build costs nothing. There is no model bill, no email provider, and no paid database.

Hosting a small version for a reviewer fits on a free tier. A few hundred users would still be mostly hosting, on the order of $0 to $20 a month, because ranking and drafts do not call an API.

The first real cost is data. Verifying 1,000 founder inboxes is about $5 to $25. Buying search credits as well is about $50 to $200. Refreshing the bios is time. I would rather pay a person to re-read the public pages than pay a model to guess the gaps.

If I later added a model to shorten a note, it would run only after a check that every name in the output was already in the facts. Until that check exists, the template is what gets shown.

## Limitations and trade-offs

The resume reader takes colleges from the education section and employers from the experience section. A line that does not look like a school or a job can still be missed. The form is the correction. I would not trust it unattended.

Bios go stale. A few education lines come from public profiles that are widely repeated, not from a page I archived in the repo. I left fields blank instead of filling them.

MX only proves the domain receives mail. There is no inbox verification in this sample.

There is no Gmail connection and no reply detection. The tracker is a log the user updates.

One browser keeps one profile. A different browser starts a new one. I did not add accounts.

Large-company founders stay in the list, with a warning. The draft is still a good note to a hiring manager. I did not pretend the founder will read it.

Test sends use a mailto link, so they open the user's own mail app. I did not run a mail server, because that would be a new place for a key and a new way to email the wrong person.

## Beyond the product (brownie points)

If I owned this, I would not try to be Mapped with a different industry. I would keep the rule the drafts already follow: do not write a sentence you cannot point at.

What I would add, in order:

1. If the only overlap is a city, do not draft an email. City-only notes are how cold email becomes spam.
2. For a long-shot company, write to a hiring manager or an early engineer, not the founder. The draft stays. The recipient changes.
3. Put a last-read date on every row, and queue anything older than 90 days.
4. Let a local model shorten a note only if a checker confirms every name was already in the facts. If the check fails, show the template.
5. Send from the user's own Gmail or Outlook, with a delay and a daily cap. Detect replies only on threads the tool sent. Do not ask for the whole inbox.
6. Retire a pattern after one bounce or two ignores.

At a larger scale the matcher can stay a plain function over a table. The scarce thing is a founder record someone is willing to defend. I would keep the list smaller than Mapped's until each row had a source and a date.

Overlap is for the first job at an Indian startup. It wins by being the tool that refuses to flatter. The user should be able to read their own draft out loud and not flinch.
