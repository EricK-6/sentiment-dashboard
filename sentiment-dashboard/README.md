# sentiment-dashboard

Vite + React 19 frontend for the [Real-Time Sentiment Dashboard](../README.md). See the root README for architecture, deployment (AWS SAM), and the full pipeline.

## Run locally

```bash
npm install
echo "VITE_API_URL=https://<api-id>.execute-api.<region>.amazonaws.com/prod/sentiment" > .env.local
npm run dev
```

Open http://localhost:3000. Vite only reads env files at startup — restart `npm run dev` after editing `.env.local`.

With no `VITE_API_URL`, or when the API can't be reached, the dashboard runs on a built-in simulated stream with the same DynamoDB schema — so `npm run dev` alone is enough to see it. In that mode the **Try it** box scores your own sentence with a small in-browser keyword model standing in for Comprehend.

Source layout: `src/App.jsx` (data flow + layout), `src/components/`, `src/lib/` (pure helpers, tested), `src/theme.js`, `src/config.js`.

## Scripts

| Command          | What it does                                  |
| ---------------- | --------------------------------------------- |
| `npm run dev`    | Vite dev server on :3000                      |
| `npm run build`  | Production build to `build/`                  |
| `npm run preview`| Serve the production build locally            |
| `npm test`       | Run Vitest once (helpers, classifier, render) |
| `npm run test:watch` | Vitest in watch mode                      |
