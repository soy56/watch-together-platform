# Watch-Together Platform - Quick Deploy

## 🚀 Deploy in 3 Steps

### 1. Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/watch-together-platform.git
git push -u origin main
```

### 2. Deploy Backend (Render)
- Sign up: https://render.com
- New Web Service → Connect GitHub repo
- Root Directory: `backend`
- Build: `npm install`
- Start: `npm start`
- Add env vars (MongoDB URI, JWT_SECRET, etc.)

### 3. Deploy Frontend (Vercel)
- Update `frontend/app.js`: Change `API_URL` to your Render URL
- Sign up: https://vercel.com
- Import GitHub repo
- Root Directory: `frontend`
- Deploy!

**Done!** Your platform is live 🎉

See `deployment_guide.md` for detailed instructions.
