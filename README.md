<div align="center">

# VitalSense

**Symptom screening and health guidance in English, اردو and سنڌي**

Tap where it hurts, answer a few questions, and see how urgently you should get care.

![Next.js](https://img.shields.io/badge/Next.js-16-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791) ![Status](https://img.shields.io/badge/status-prototype-orange)

[![VitalSense preview: body map and triage flow](docs/media/preview.gif)](docs/media/vitalsense-demo.mp4)

[▶ Watch the full video with sound](docs/media/vitalsense-demo.mp4)

</div>

> [!WARNING]
> VitalSense is an early prototype, **not a medical device and not a diagnosis**. Its clinical rules are
> drafts that no qualified clinician has approved. In an emergency in Pakistan call **1122** or **115**.

## Why
Many people are unsure whether a symptom can wait. VitalSense asks simple questions in a familiar
language and points them to the next step.

## Screenshots

| Body map | Result | Hospitals | Urdu |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/body-map.png" width="200" alt="Body map with chest selected"> | <img src="docs/screenshots/result.png" width="200" alt="Emergency result"> | <img src="docs/screenshots/hospitals.png" width="200" alt="Hospital list"> | <img src="docs/screenshots/urdu.png" width="200" alt="Urdu dashboard"> |

## Features

| | |
| --- | --- |
| **Screening** | Body map, symptom checklist, free text or voice |
| **Safety** | Rule-based red flags and four urgency levels |
| **Languages** | English, Urdu and Sindhi, with right-to-left layouts |
| **Records** | History, PDF reports, time-limited doctor share links |
| **Family** | Separate profiles for family members |
| **Care** | Emergency numbers, hospital list and map, medicine reminders, vitals log |
| **Privacy** | AI is opt-in, and you can delete your account |

## How it works

```mermaid
flowchart LR
  A[Symptoms] --> B[Follow-up questions]
  B --> C{Safety rules}
  C --> D[Emergency]
  C --> E[Urgent]
  C --> F[Needs attention]
  C --> G[Lower urgency]
  H[AI, optional] -. reads text, explains result .-> A
```

**Urgency is decided by fixed rules, never by AI.** AI, when enabled, helps understand free text and
explain the result in plain language.

## Quick start

You need [Node.js 22.12+](https://nodejs.org) and [Docker](https://www.docker.com/products/docker-desktop/).

```bash
cp .env.example .env      # Windows cmd: copy .env.example .env
docker compose up -d
npm install
npm run db:migrate
npm run dev
```

Open <http://localhost:3000> and create an account.

## Configuration

| Variable | Required | Purpose |
| --- | :---: | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection |
| `OPENAI_API_KEY` | No | AI text understanding and voice transcription |
| `OPENAI_BASE_URL`, `OPENAI_MODEL`, `OPENAI_TRANSCRIBE_MODEL` | No | Another OpenAI-compatible provider |
| `RESEND_API_KEY`, `EMAIL_FROM` | No | Password reset emails |

Without the optional keys, text is matched by keywords, voice falls back to typing and password reset is off.

## Project structure

```
src/app/            pages and API routes
src/components/     interface
src/lib/clinical/   symptoms, questions, red-flag rules, triage
src/lib/ai/         optional AI and speech
prisma/             database schema and migrations
tests/              triage and end-to-end tests
docs/               deployment, API, clinical validation
```

## Testing

```bash
npm run lint
npm run typecheck
npm test                  # triage rules
npm run build && npm start
npm run test:e2e          # in a second terminal
```

## Known limitations
- Keyword matching misses some phrasings. Urdu and Sindhi wording needs native review.
- Age is stored in whole years.
- Hospital details are an unverified starter list.
- Rate limiting is in memory, and email addresses are not verified.

## Roadmap
- [ ] Clinician review of the safety rules
- [ ] Native review of Urdu and Sindhi
- [ ] Infant age in months
- [ ] Verified hospital data
- [ ] Email verification

## More
[Deployment](docs/DEPLOYMENT.md) · [API](docs/API.md) · [Clinical validation](docs/CLINICAL-VALIDATION.md) · [Security](SECURITY.md)
