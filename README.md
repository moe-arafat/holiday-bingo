# Christmas Bingo

A two-player bingo site for Moe and Hyeiin. Each player writes 16 goals, shuffles them onto a 4×4 card once, and marks squares through December 31, 2027 UTC. After that the cards are read-only and the final score stays up.

The page theme follows the America/Toronto calendar: winter, spring, summer, and fall, with New Year's, Valentine's, Halloween, and Christmas taking over on their dates. Auto is the default. Either player can preview another theme from the header picker; that choice stays in the browser only.

There is no sign-up. Usernames are `moe` and `hyeiin` (case does not matter).

## Environment variables

| Name | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection string. On Vercel this comes from Neon. |
| `MOE_PASSWORD_HASH` | bcrypt hash of Moe's password. |
| `HYEIIN_PASSWORD_HASH` | bcrypt hash of Hyeiin's password. |
| `SESSION_SECRET` | Secret used to sign the session cookie. At least 16 characters. |

Copy `.env.example` to `.env.local` and fill these in. Do not commit `.env` or `.env.local`.

Neon hosts (including `*.neon.tech`) are queried with `@neondatabase/serverless`. A `localhost` URL uses `pg` so you can develop against a throwaway Postgres. The SQL is the same either way.

## Hash a password

```bash
npm run hash-password -- 'your password'
```

The command prints a bcrypt hash and does not print the password back. Put that hash in `MOE_PASSWORD_HASH` or `HYEIIN_PASSWORD_HASH`.

In a `.env` or `.env.local` file, escape every `$` as `\$`. Next.js expands `$NAME` while loading those files, and an unescaped hash gets truncated so login never matches. Single quotes do not stop that.

```
MOE_PASSWORD_HASH=\$2b\$12\$...
```

On Vercel, paste the hash from the command into the dashboard as-is. Dashboard env vars are not expanded.

A session cookie is `httpOnly`, `SameSite=Lax`, and `Secure` in production. Signed-in use renews the cookie and token so the 400-day window slides forward. Log out still clears the session.

## Run locally

```bash
npm install
cp .env.example .env.local
# fill in DATABASE_URL, both password hashes, and SESSION_SECRET
npm run db:migrate
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

`npm run db:migrate` creates the tables if they are missing. It is safe to run more than once.

Other checks:

```bash
npm test
npm run lint
npm run build
```

## Deploying on Vercel

The GitHub repository is linked to Vercel. A push to a pull request builds a preview deployment. Production deploys from `main`.

- Framework preset: Next.js
- Install command: `npm install`
- Build command: `npm run build`
- Node.js 22 or newer

Set `DATABASE_URL`, `MOE_PASSWORD_HASH`, `HYEIIN_PASSWORD_HASH`, and `SESSION_SECRET` for Production and Preview. The Neon integration from the Vercel Marketplace can provide `DATABASE_URL`.

`npm run build` runs the migration first when `DATABASE_URL` is already set. The server also migrates on startup, and the first database call migrates if that has not happened yet. A fresh deploy does not need a separate migration step. You can still run `npm run db:migrate` yourself.

Players only change their own card. The friend's card is visible and read-only. The page polls every 3 seconds and pauses while the tab is hidden.
