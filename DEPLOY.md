# Deploy AILA to Vercel with Groq

This guide assumes you are deploying the `frontend/` folder as the Vercel project root.

## 1) Create a Groq API key

1. Sign in to Groq Console
2. Create an API key
3. In Groq Data Controls, enable **Zero Data Retention** if your organization wants the strongest privacy posture

## 2) Create a Vercel project

1. Push this project to GitHub
2. In Vercel, import the repository
3. Set the **Root Directory** to `frontend`
4. Build command: `npm run build`
5. Output directory: `dist`

## 3) Add environment variables in Vercel

Add these in the Vercel dashboard:

- `GROQ_API_KEY`
- `GROQ_CHAT_MODEL=llama-3.1-8b-instant`
- `GROQ_STT_MODEL=whisper-large-v3-turbo`
- `GROQ_ZDR_EXPECTED=1`
- `AILA_DEMO_MODE=0`
- `APP_BASE_URL=https://your-app-domain.vercel.app`

Optional:

- `AILA_APP_TITLE=AILA Leadership Studio`
- `AILA_MAX_RESPONSE_TOKENS=140`
- `AILA_MAX_COACH_TOKENS=110`
- `AILA_ALLOWED_ORIGIN=https://your-app-domain.vercel.app`

## 4) Deploy

Deploy from Vercel.

## 5) Post-deploy smoke test

1. Open the site
2. Review the Terms of Use modal
3. Accept the terms
4. Start a preset scenario
5. Send a typed response
6. Confirm the assistant streams a response
7. Confirm the coaching panel updates
8. Test the microphone flow

## 6) Add more scenarios permanently

1. Copy the shape in `frontend/data/scenario-template.json`
2. Add a new scenario object to `frontend/data/scenarios.json`
3. Run `npm run validate:scenarios`
4. Commit and redeploy

## 7) Share scenarios temporarily without redeploying

Program managers can give you a JSON file that follows the same schema.
Users can import it inside the app with the **Import Scenarios** button. This is session-only unless you add it to `scenarios.json`.
