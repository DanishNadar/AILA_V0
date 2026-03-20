# AILA production package

This package is a production-ready MVP for **AILA**, a leadership conversation practice app.

## Architecture

- `frontend/` is the deployable app root for Vercel
- `frontend/api/` contains Vercel serverless functions
- `frontend/src/` contains the browser UI
- `frontend/data/scenarios.json` contains built-in scenario presets
- `frontend/data/terms.json` contains the Terms of Use and privacy copy shown before a user enters the app

## Why this version

This version is designed around three goals:

1. **Fast responses** using Groq's OpenAI-compatible API
2. **Broad compatibility** because inference and transcription run server-side instead of in the browser
3. **Easy scenario updates** for your program manager and future iterations

## Quick start

Go to `frontend/` and follow the steps in `README.md` there.

## Production recommendation

Use:

- **Vercel** for hosting
- **Groq** for chat completions and speech-to-text
- **Terms of Use gate** enabled before users can interact with the app

See `DEPLOY.md` for a step-by-step production setup.
