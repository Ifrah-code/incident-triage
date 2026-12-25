#AI Incident Triage Assistant

Triaging an incident often means searching old tickets for a similar problem. This app finds similar resolved incidents and asks the Gemini API to suggest a priority, likely cause and next steps. A person makes the final decision.

![App screenshot](docs/screenshot 1.png)

![Second app screenshot](docs/screenshot 2.png)
## Features

- Log incidents, set priority and record resolutions
- Find up to three similar resolved incidents using shared keywords
- Get an AI suggestion that uses past fixes as context
- Fall back to manual triage if the AI call fails

## Tech stack

Java 21, Spring Boot, Spring Data JPA, MySQL, React (Vite), Gemini API

## How it works

React UI → Spring Boot REST API → MySQL (incidents) and Gemini API (suggestions)

## Run locally

You need Java 21, MySQL, Node.js and a Gemini API key.

1. Create the database: `CREATE DATABASE triage;`
2. Set your MySQL username and password in `src/main/resources/application.properties`. Do not commit real passwords.
3. Set the `GEMINI_API_KEY` environment variable in your IDE's run configuration.
4. Run `IncidentTriageApplication` as a Spring Boot app.
5. Start the frontend:

```bash
cd frontend
npm install
npm run dev
```

6. Open http://localhost:5173

## API

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/incidents` | Create an incident |
| GET | `/api/incidents` | List incidents |
| GET | `/api/incidents/{id}` | View one incident |
| PATCH | `/api/incidents/{id}` | Set priority or resolution |
| GET | `/api/incidents/{id}/similar` | Find similar resolved incidents |
| GET | `/api/incidents/{id}/suggest` | Get an AI suggestion |

## Evaluation

Run on 20 simulated incidents against 6 resolved ones (`node evaluate.mjs`, using an empty database).

- The matching past incident was in the top three in 18 of 20 cases.
- The AI priority matched the expected label in 10 of 20 cases. All 10 mismatches were more urgent than expected.

This is a small, hand-written test set, not a measure of production accuracy.

## Limitations and next steps

- Keyword matching can miss incidents described in different words
- No login or role-based access yet
- Limited input validation and no unit tests yet
- The prompt needs tuning to reduce over-escalation, tested on new incidents
