# API

Responses are JSON (`{ ok, ... }`) except PDF downloads. Signed-in routes use an httpOnly session cookie.

| Route | Methods | Access |
| --- | --- | --- |
| `/api/account` | DELETE | signed in |
| `/api/ai/transcribe` | POST | signed in |
| `/api/auth/forgot` | POST | public |
| `/api/auth/login` | POST | public |
| `/api/auth/logout` | POST | public |
| `/api/auth/me` | GET | public |
| `/api/auth/register` | POST | public |
| `/api/auth/reset` | POST | public |
| `/api/consent` | GET, POST | signed in |
| `/api/education/[slug]` | GET | public |
| `/api/education` | GET | public |
| `/api/emergency-contacts` | GET, PUT | signed in |
| `/api/family-profiles` | GET, POST, DELETE | signed in |
| `/api/hospitals` | GET | public |
| `/api/medications/log` | POST | signed in |
| `/api/medications` | GET, POST, PUT, DELETE | signed in |
| `/api/profile` | GET, PUT | signed in |
| `/api/reports/[id]` | DELETE, POST | signed in |
| `/api/reports` | GET | signed in |
| `/api/screenings/[id]/doctor-summary` | GET | signed in |
| `/api/screenings/[id]/followups` | POST, GET | signed in |
| `/api/screenings/[id]/report` | GET | signed in |
| `/api/screenings/[id]` | GET, POST | signed in |
| `/api/screenings/[id]/share` | POST | signed in |
| `/api/screenings/list` | GET | signed in |
| `/api/screenings` | POST | signed in |
| `/api/share/[token]` | GET | public |
| `/api/symptoms` | GET | public |
| `/api/vitals` | GET, POST, DELETE | signed in |
