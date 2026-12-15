# 🌍 The Lottery of Birth

**Live demo:** https://lottery-of-birth-three.vercel.app

About 134 million babies are born every year, and none of them choose where. **Spin the globe** and you're born somewhere on Earth, weighted by real birth data. Then you **play your whole life** as an animated cartoon game: make choices, play mini-games, and see how far you get from the starting point you were dealt.

## How it works
- **Real data:** a Python script pulls 12 indicators for 196 countries from the World Bank API (births, life expectancy, income, schooling, electricity, internet, extreme poverty, fertility, unemployment, plus each capital's coordinates).
- **Weighted by births, not population:** about 1 in 6 players is born in India, just like real babies. A 3D globe (d3-geo + Natural Earth shapes) spins, slows down and zooms into your country.
- **The life game:** a JavaScript generator plays your life chapter by chapter. Your country's real numbers set the odds (finishing school, getting online, job rejections from the unemployment rate, number of kids from the fertility rate, lifespan), and your choices nudge them: study or play, stay in school or work, confess your crush, start a business, save or travel.
- **Life stats:** Money, Happiness, Health and Smarts start from your country's numbers and change after every chapter. The report card compares your **birth luck** (where you were born) with your **life score** (what you did with it).
- **Mini-games:** a job interview, catching your first paycheck, and catching babies from the stork. Scores change outcomes.
- **Cartoon scenes:** every chapter is an original SVG animation. Characters grow from toddler to grandparent, walk with a real walk cycle, and have skin tones and hairstyles common in their region.
- **Stella the stork:** the narrator speaks with an accent matched to the country (browser text-to-speech), greets you in the local language, and plays original background music in the style of the region (made with the Web Audio API).
- **Challenge a friend:** every life comes from a random seed. A challenge link gives a friend the exact same luck, so the only difference is their choices.

## Tech stack
| Layer | Tech |
|---|---|
| Frontend | React + Vite, SVG + CSS animations, d3-geo, Web Audio + Speech APIs, deployed on Vercel |
| Backend | Python + FastAPI, deployed on Render |
| Data | World Bank Open Data API |

## Observability
Every API request can be traced from the browser to the backend:
- **Request IDs:** the frontend creates a unique ID for each call and sends it in an `X-Request-ID` header. The backend logs it and returns it, and error messages show a short Error ID that can be searched in the logs.
- **Structured logs:** the backend writes one JSON line per request with the request ID, path, status code and response time. No IP addresses or personal data are logged.
- **Clear errors:** the app shows a different message for an invalid life link, a server error, and a server that can't be reached.
- **Datadog APM:** running the backend with `ddtrace-run` sends traces to Datadog, and each log line includes its `dd.trace_id` so logs and traces link together.

![A Datadog APM trace of a request to /api/born](docs/datadog-trace.png)

**What I learned:** the first time I tested this, an error that looked like "Couldn't reach the server" was really the browser rejecting a request from the wrong origin (CORS). The logs showed the rejected preflight requests right away. Tracing locally also showed that rolling a life takes only a few milliseconds on the server, so any slowness users feel comes from the network or the server starting up, not the simulation code.

## Security
- **CORS allowlist:** the API only accepts browser requests from this site, configured with an environment variable.
- **Input validation:** life IDs are checked against a strict pattern before use.
- **Secure randomness:** life IDs come from Python's `secrets` module.
- **Least privilege:** Render and Vercel can access only this one repository.
- **No secrets in code:** configuration lives in environment variables.

## Run it locally
```bash
# Backend
cd backend && python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt && uvicorn main:app --reload

# Optional: run with Datadog tracing (needs the Datadog Agent installed)
DD_SERVICE=lottery-of-birth-api DD_ENV=local DD_LOGS_INJECTION=true ddtrace-run uvicorn main:app

# Frontend (new terminal)
cd frontend && npm install && npm run dev
```

## Roadmap
- Global stats: where everyone has been born so far
- Rate limiting on the API
- Leaderboards for challenge links

*Each life is a simplified game based on national averages, not a prediction about any real person. Love, surprises and mini-games are just for fun.*
