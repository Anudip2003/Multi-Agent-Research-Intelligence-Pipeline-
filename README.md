# Multi-Agent Research Studio

Multi-Agent Research Studio is a web app that turns a topic into a structured report using a sequence of AI agents. A React interface shows each agent's progress and output, while an Express backend sends requests to Google's Gemini API.

## What it does

Enter a topic or choose a suggested prompt. The app runs these agents in order:

1. **Researcher** — creates initial research notes for the topic.
2. **Analyst** — analyzes and synthesizes those notes.
3. **Writer** — turns the analysis into a report.
4. **Critic** — reviews the report and displays its feedback.

The report displayed at the end is the Writer's output. The Critic's review is shown separately in its agent card; it does not currently rewrite or approve the report.

Other interface features include:

- Live pipeline progress and elapsed time.
- Expandable agent output cards and loading indicators.
- Dark and light themes.
- Copy and download actions for the report.
- Up to eight recent runs saved in the browser's local storage.
- Responsive layouts for smaller screens.

## Technology

- React 19 and Vite 8
- Express 5
- Google Gemini API (`gemini-2.5-flash`)
- ESLint

## Requirements

- Node.js 20.19+ or 22.12+ (required by Vite 8)
- npm
- A Google Gemini API key

## Getting started

Clone the repository and install dependencies for both the frontend and backend:

```bash
git clone https://github.com/Anudip2003/Multi-Agent-Research-Intelligence-Pipeline-.git
cd Multi-Agent-Research-Intelligence-Pipeline-
npm install
cd backend
npm install
```

### Configure the backend

Create a file named `backend/.env` and add your Gemini API key:

```env
GEMINI_API_KEY=your_gemini_api_key
PORT=5000
```

Keep the key on the backend. Do not put it in a frontend environment variable or commit it to source control. The repository's `.gitignore` excludes `.env` files.

### Start the app

Run the backend and frontend in separate terminals.

Terminal 1 — from the `backend` directory:

```bash
npm start
```

Terminal 2 — from the repository root:

```bash
npm run dev
```

Open the local URL printed by Vite (usually <http://localhost:5173>). The backend listens on port `5000` by default.

If the backend is hosted at a different URL, set `VITE_API_URL` for the frontend before starting/building it. For example, create a root `.env.local` file:

```env
VITE_API_URL=https://your-backend.example.com
```

This value is public frontend configuration; never put API keys in it.

## Available commands

Run these commands from the repository root:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Create the production frontend bundle in `dist/`. |
| `npm run preview` | Preview the production bundle locally (build first). |
| `npm run lint` | Run ESLint on the project. |

Run `npm start` from `backend/` to start the API server.

## Backend API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/` | Simple backend-running response. |
| `GET` | `/api/health` | Returns whether the server is running and whether `GEMINI_API_KEY` is configured. |
| `POST` | `/api/anthropic` | Sends the supplied agent messages to Gemini and returns generated text. |

The `/api/anthropic` path is a legacy name; it currently calls the Gemini API. The request expects a non-empty `messages` array containing text content. The frontend calls this endpoint once for each agent.

## Project structure

```text
.
├── backend/
│   ├── server.js             # Express API and Gemini integration
│   └── package.json
├── public/                   # Static public assets
└── src/
    ├── components/           # Pipeline, agent cards, and report UI
    ├── data/agents.js        # Agent definitions and prompts
    ├── utils/                # API client and Markdown rendering
    ├── App.jsx               # App state and agent workflow
    └── styles.css            # Application styles
```

## Notes and limitations

- Agent calls run sequentially, so a run requires four successful Gemini responses.
- Recent runs and the theme are stored in the current browser's local storage; they are not synchronized between devices.
- The app does not currently connect to a web-search provider. Treat generated research as AI-generated content, verify important claims independently, and add trusted sources when accuracy matters.
- The final report is the Writer's response. Critic feedback is available in the Critic card but is not automatically incorporated into the report.

## Troubleshooting

- **The app reports that the API key is missing:** check that `backend/.env` exists, contains `GEMINI_API_KEY=...`, and restart the backend.
- **The frontend cannot reach the backend:** confirm the backend is running and that `VITE_API_URL` points to its base URL. If it is unset, the frontend uses `http://localhost:5000`.
- **Gemini returns an error:** check that the key is valid, the Gemini API is enabled for the key, and the provider's quota is available.
- **The health endpoint is unavailable:** open <http://localhost:5000/api/health> while the backend is running.
