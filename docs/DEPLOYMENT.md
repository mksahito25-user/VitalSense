# Deployment (Vercel + Neon)

1. Create a project on [neon.tech](https://neon.tech) and copy the connection string.
2. Create the tables once from your computer:
   `DATABASE_URL="<neon url>" npm run db:migrate`
3. On [vercel.com](https://vercel.com) import the GitHub repository.
4. Add `DATABASE_URL`, plus any optional variables from `.env.example`.
5. Deploy, then register a test account and complete one screening.

Run step 2 again whenever a new migration is added.

Before real users: clinician sign-off, verified hospital data, a shared rate limiter,
a privacy policy, and a review of the data protection rules that apply to you.
