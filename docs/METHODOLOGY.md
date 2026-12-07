# Overlap — methodology

A cold-email tool for people who want to work at startups in India. The reference is Mapped. The audience, the database, and the way a draft is allowed to sound are mine.

## Approach

The brief asks for five things that have to work on a real sample: add a background, rank people with a reason, open a profile, review a personal email, and track what happened next. It also asks for a database of Indian startups I would actually want to work at, and an honest account of how founder emails would be found and checked. It asks me not to email real founders.

I treated that as a product constraint, not a missing feature. Overlap will draft a note and open a test send to my own address. It will not store a personal inbox or offer a button that sends one.

Mapped’s useful idea is the overlap: rank people by what is shared, and write from that, so the email is specific without pretending. I kept that job and changed the implementation. There is no model in the running app. A draft is a template filled from the same facts that produced the rank. The subject is “Interested in [the role they asked for] at [company].” The opening says why that company is on the list. The next lines name the sender’s own work. A real overlap, such as “I worked at Razorpay” or “I went to IIT Madras, where you have taught,” is its own sentence. If there is no shared school or employer, the note says so instead of inventing one. I would rather send a plain note than a warm one that invented a campus.

The path from the brief to the product was: write the flow on one screen (background, list, profile plus draft, tracker), put a real sample of founders behind it, and make the rank explain itself in points. A reviewer can load the demo profile and see Harshil Mathur and Shashank Kumar at the top because the sample person worked at Razorpay, then Pratyush Kumar because he taught at IIT Madras and has a Chennai tie, which matches a hometown of Chennai. The points are on the profile. The email uses the same lines.

## Data sourcing

The list is 123 founders at 96 companies, compiled in December 2026. I started from companies I would want to work at as a product engineer: payments and developer tools, a few consumer and logistics companies, climate and deep tech, health, and education. I wanted a mix of founder-led companies, where a note to the founder is still plausible, and large companies, where it is not. The product says which is which.

Sources were public company pages, founder interviews, and press bios. I did not scrape LinkedIn, and I did not buy a people database. Where a campus or a past employer is a standard part of the public story, it is in the record and the matcher can use it. Where I was not sure, the field is blank. Blank means “I would not bet an email on this”, not “they have no degree”. Reeju Datta, Abhinav Asthana, Vimal Kumar, and several others are in the list with education left empty on purpose.

Each company also has a reach flag. “Plausible” means I would still write to the founder. “Long shot” means the company is large enough that the same draft should be aimed at a hiring manager. That flag is a judgment, and it is visible before anyone copies the email.

Stages (bootstrapped, private, public) are coarse and will go stale. The footer says so. I would re-check a row before using it for real outreach, and I would put a “last read” date on every record if this grew past a sample.

## Email-finding method

I would find a founder’s email in this order.

1. Use an address they have already published: the company site, a press page, a personal site, a talk, a paper. If it is public, record it with the URL and the date.
2. If nothing is published, take the company domain and check that it can receive mail (DNS MX). Then generate one candidate, `first@domain`.
3. Verify that one address with a bulk verifier. If it is invalid and the domain is not a catch-all, try a second pattern (`first.last@`). Stop after two.
4. A person reads the draft and sends it from their own mailbox. The tool never sends on its own.

I would not scrape a site whose terms forbid it, and I would not run SMTP probes against a thousand inboxes from a laptop. The verifier is the check. Catch-all domains get marked “unknown” rather than “valid”, because a verifier often says yes to every pattern on those domains.

What this sample actually did: `npm run check:mx` resolved MX for every company domain in the database. On 6 December 2026, 96 of 96 domains had MX records, so each domain can receive mail. That is not evidence that `harshil@razorpay.com` exists. The product shows the pattern with a stamp that says it is not a send address. The running app has no personal inboxes at all.

Cost per 1,000 founders, if I did this for real: pattern generation and MX are free. Inbox verification is the cash cost. Pay-as-you-go at NeverBounce, ZeroBounce, or MillionVerifier has recently been about $4 to $15 per 1,000 checks. One check per founder, and a second only when the first fails, is about $5 to $25 per 1,000 founders. Hunter or Apollo cost more because the credit buys a search, not a ping, often on the order of $50 to $200 per 1,000 domains depending on the plan. I would not buy the second vendor until I had checked the miss rate on the first hundred by hand, from public pages. These prices move. I would read the current price page before spending. This assignment did not buy verification credits.

## Matching and personalisation

The rank is a sum of weights in `lib/match.ts`. The numbers are a product decision.

| Fact | Points |
| --- | --- |
| You worked at their company | 52 |
| Same college | 40 |
| Same earlier employer | 36 |
| You studied where they taught | 32 |
| Same high school | 30 |
| You grew up in a city they are actually tied to | 24 |
| Same interest they have talked about in public | 20 |
| Same current city | 8 |
| Sector you asked for | 8 |
| Each matching skill, capped at 12 | 6 |

City is cheap because a large share of the list is in Bengaluru. A shared metro should not beat a shared college. Skill points are capped so three keywords cannot outrank a real employer. The profile lists every point in words, not only the total, so a rank can be argued with.

The draft is not allowed to invent a shared school or employer. It is allowed to sell the work already on the profile. The opening names why this company is on the list. The next lines name the sender's own employers, the skills that match the company's work, and one sentence from what they have actually shipped. A real overlap (same employer, same college, a campus where the founder taught, a public interest) is included as its own sentence. If none of those exist, the note says so, and it still makes the case from the work. Tone buttons (direct, short, warm) change the shape, not the facts. If you edit the text, a tone change will not overwrite it until you ask. An unedited draft is rebuilt when the template changes.

Two cases I cared about:

- The demo person worked at Razorpay and studied at IIT Madras. Harshil’s note says “I worked at Razorpay.” It does not mention IIT, because he did not go there. Pratyush Kumar’s note says “I went to IIT Madras, where you have taught.” It does not say he and the user both attended, because he attended IIT Bombay and taught at Madras.
- Someone who only asked for health companies, with no school or employer on the profile, gets a note that says they do not have a shared school or employer to claim. The email does not invent one.

Interests match only when the founder’s public background includes them. Nithin Kamath can match running. A football hobby does not get attached to a founder who has never mentioned it. The resume reader also ignores the word “education” as a heading, so every resume does not suddenly share an interest with anyone who has taught.

The user confirms chips before ranking. Colleges come from the education section and employers from the experience section. A heading such as “Education” is not treated as an interest.

## Tools and AI used

I built the app in Cursor, with Grok as the coding assistant: the React client, the Express API, the founder records, the matcher, the drafts, the MX script, and this write-up. The brief encourages that, and the walkthrough still has to be mine, so the rank is a file I can open and explain rather than a prompt I cannot.

Nothing in the running product calls a model. Drafts are deterministic. The same profile always produces the same order and the same note, which is what I want while the database is a sample and a wrong sentence is easy to spot.

PDF text uses `unpdf` on the server. A `.txt` file and pasted text are read in the browser. MX checks use Node’s DNS, not an email API.

## Tech stack and architecture

The brief says any framework is fine. I used TypeScript across a MERN split, because that is the stack I can sit in a walkthrough and explain line by line.

- React and Vite for the client: home, workspace, and the email-method page.
- Express for the API.
- MongoDB, through Mongoose, for the founder collection and for each person’s profile, drafts, and tracker.
- The curated founder list still lives in `lib/founders.ts`, and the API seeds that file into MongoDB on startup, then reads it back. The browser ranks whatever the API returned.

There is no account. The browser keeps a random id and the API stores that person’s work under it. If `MONGO_URI` is set, the API uses that database. If it is not, the API starts an embedded MongoDB and keeps the files in `data/mongo`, so `npm install` and `npm run dev` still need no keys and no separate database install.

The browser does the ranking and the drafting. Both are pure functions, and they run on the list that came from MongoDB. `POST /api/parse` extracts text from a PDF and returns it. The structured facts are what get saved, not the raw resume.

I chose this shape because the hard part of the assignment is the list and the judgment, not a login system. The matcher does not care whether the row came from a file or a collection. The collection is there so the data path is a real database.

The home page shows the live demo ranking from that collection, not a picture of a list.

## Costs

Running this build costs nothing. There is no model bill, no email provider, and no paid database. The embedded MongoDB is local. Hosting the client and a small MongoDB on a free tier is enough for a reviewer.

At a small scale, a few hundred users and this size of list, the cost is still mostly hosting, on the order of $0 to $20 a month, because ranking is CPU in the request or in the browser and the drafts do not call an API.

The first real cost is data, not servers. Verifying 1,000 founder inboxes the way described above is about $5 to $25 if I only pay for verification, or $50 to $200 if I also buy search credits. Refreshing the bios is time. I would rather pay a person to re-read the public pages than pay a model to guess the gaps. The same source line and the same cost are on every profile in the tool.

If I later added a model to adjust tone, I would keep it off the first draft. The template is free and auditable. A model would be a rewrite with a check that every proper noun in the output already appears in the fact list. Until that check exists, I would not turn a model on. An open local model (Ollama or similar) would keep the marginal cost at zero for a single user. It is not in this build, because the hosted demo should not depend on a GPU I do not control.

## Limitations and trade-offs

The resume reader takes colleges from the education section and employers from the experience section. A line that does not look like a school or a job can still be missed, and the form is the correction. I would not trust it unattended.

Bios go stale, and a few education lines come from public profiles that are widely repeated rather than from a page I archived in the repo. I left fields blank instead of filling them. That makes some founders harder to rank, which is the right failure.

There is no inbox verification. MX only proves the domain receives mail. Saying otherwise would have been a fake precision.

There is no Gmail connection and no reply detection. The tracker is a log the user updates. Reading an inbox would be a different product, with a different permission, and it was not needed to show the flow.

The app is one profile per browser. The id lives in that browser, and the profile lives in MongoDB, so a refresh on the same machine keeps the work. A different browser starts a new profile. I did not add accounts. That was a deliberate cut.

Large-company founders are still in the list, with a warning. I kept them because they are part of an honest “where I would work” list, and because the draft is still a good note to a hiring manager. I did not pretend the founder will read it.

Test sends depend on the user’s mail app via a `mailto:` link. If the link is too long for a client, the copy button is next to it. I did not run an SMTP server, because that would be a new place for a key and a new way to email the wrong person.

## Beyond the product (brownie points)

If I owned this, I would not try to be Mapped with a different industry skin. I would lean into the rule the drafts already follow: do not write a sentence you cannot point at.

What I would add, in order:

1. A “do not email” state. If the only overlap is a metro city, the person stays on a research list and never gets a draft. City-only notes are how cold email becomes spam.
2. Hiring managers and the first ten engineers, not only founders, once a company is marked a long shot. The draft stays. The recipient changes. This is the highest-leverage product change, and the reach flag is the start of it.
3. A last-read date on every row, and a small queue of rows older than 90 days. The database rots faster than the UI.
4. Fact-locked rewriting. A local model may shorten a note, and a checker rejects any name, company, or campus that was not in the source facts. If the checker fails, the template is what gets shown.
5. Sending from the user’s own Gmail or Outlook, after they connect it, with a delay and a daily cap. Replies would be detected only on threads the tool sent. I would not ask for full inbox access.
6. A stop rule. One bounce, or two ignores, and that domain pattern is retired. Deliverability is the cost that shows up after the verifier bill.

At a larger scale the matcher can stay a pure function over a table. The scarce thing is a founder record someone is willing to defend. I would keep the list smaller than Mapped’s tens of thousands until each row had a source and a date. A long list of guessed bios would make the emails worse, not better.

Direction, if I were the product owner: Overlap is for the first job at an Indian startup, and it wins by being the tool that refuses to flatter. The user should be able to read their own draft out loud and not flinch. That is a narrower product than “AI outreach”, and it is the one I would ship.
