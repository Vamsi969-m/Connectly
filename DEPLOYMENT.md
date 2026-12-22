# Deploy Connectly

- Frontend: Vercel (static site)
- Backend: Render (Node web service)
- Database: MongoDB Atlas

## 1. MongoDB Atlas

1. Create a free cluster at https://www.mongodb.com/cloud/atlas.
2. Create a database user with a strong password.
3. In **Network Access**, allow Render to connect. Add `0.0.0.0/0` for a simple setup.
4. Copy the connection string. Add the database name, for example:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/connectly?retryWrites=true&w=majority`

## 2. Backend on Render

1. Push the project to GitHub.
2. In Render, choose **New > Blueprint** and select the repo. Render reads `render.yaml`.
   If you do not use the Blueprint, create a **Web Service** with:
   - Root Directory: `backend`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Health Check Path: `/api/health`
3. Set these environment variables:

| Key | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `MONGO_URI` | Atlas connection string |
| `JWT_SECRET` | long random string |
| `OTP_SECRET` | long random string (optional, falls back to `JWT_SECRET`) |
| `CLIENT_URL` | your Vercel URL, for example `https://connectly.vercel.app` |
| `EMAIL_USER` | Gmail address used as the sender |
| `EMAIL_PASS` | Gmail App Password (SMTP option) |
| `EMAIL_FROM` | `Connectly <you@gmail.com>` |
| `BREVO_API_KEY` | Brevo API key (HTTPS email option) |

Do not set `PORT`. Render sets it.

### Email on Render free

Render **free** web services block outbound ports 25, 465 and 587. Gmail SMTP
cannot send email from a free Render service.

Choose one option:

- **Free:** use the Brevo HTTPS API. Create a free account at
  https://www.brevo.com, verify `EMAIL_USER` as a sender, create an API key,
  and set `BREVO_API_KEY`. The backend then sends OTP email over HTTPS.
- **Paid:** upgrade the Render service to a paid instance. Gmail SMTP on port
  465 or 587 then works with `EMAIL_USER` and `EMAIL_PASS`.

`GET https://YOUR-BACKEND.onrender.com/api/health` must return
`{"success":true,...}`.

## 3. Frontend on Vercel

1. In Vercel, choose **Add New > Project** and select the same repo.
2. Set **Root Directory** to `frontend`. The framework is detected as Vite.
3. Add an environment variable:

| Key | Value |
| --- | --- |
| `VITE_API_URL` | `https://YOUR-BACKEND.onrender.com` |

Use `https` and no trailing slash. Apply it to Production and Preview.
4. Deploy.

If you keep the Root Directory at the repo root instead, the root
`vercel.json` runs the build inside `frontend`. Set the same `VITE_API_URL`
variable in that case too.

## 4. After deploy

1. Open the Vercel URL and register a new account.
2. Check the OTP email and verify the account.
3. Log in and test one API call, for example loading Explore.
4. If the browser blocks a request, check that `CLIENT_URL` on Render matches
   the Vercel URL exactly. Vercel preview URLs (`*.vercel.app`) are allowed
   automatically.
5. Free Render services sleep after inactivity. The first request can take up
   to about one minute.
