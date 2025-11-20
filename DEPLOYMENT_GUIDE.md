# 🚀 Complete Deployment Guide - Watch-Together Platform

This guide will walk you through deploying your Watch-Together Platform to production using **free hosting services**.

## 📋 Prerequisites

- [x] GitHub account (you already have the repo at `soy56/watch-together-platform`)
- [ ] MongoDB Atlas account (free tier)
- [ ] Render account (free tier)
- [ ] Vercel account (free tier)

---

## Step 1: Set Up MongoDB Atlas (Database)

### 1.1 Create MongoDB Atlas Account
1. Go to [https://www.mongodb.com/cloud/atlas/register](https://www.mongodb.com/cloud/atlas/register)
2. Sign up with Google or email
3. Choose the **FREE** tier (M0 Sandbox)

### 1.2 Create a Cluster
1. Click **"Build a Database"**
2. Select **FREE** tier (M0)
3. Choose a cloud provider (AWS recommended)
4. Select a region close to you
5. Click **"Create Cluster"** (takes 3-5 minutes)

### 1.3 Configure Database Access
1. Click **"Database Access"** in the left sidebar
2. Click **"Add New Database User"**
3. Choose **"Password"** authentication
4. Username: `watchtogether`
5. Password: Click **"Autogenerate Secure Password"** and **SAVE IT**
6. User Privileges: **"Read and write to any database"**
7. Click **"Add User"**

### 1.4 Configure Network Access
1. Click **"Network Access"** in the left sidebar
2. Click **"Add IP Address"**
3. Click **"Allow Access from Anywhere"** (0.0.0.0/0)
4. Click **"Confirm"**

### 1.5 Get Connection String
1. Click **"Database"** in the left sidebar
2. Click **"Connect"** on your cluster
3. Choose **"Connect your application"**
4. Copy the connection string (looks like: `mongodb+srv://watchtogether:<password>@cluster0.xxxxx.mongodb.net/`)
5. Replace `<password>` with the password you saved earlier
6. Add database name at the end: `mongodb+srv://watchtogether:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/watchtogether`
7. **SAVE THIS CONNECTION STRING** - you'll need it for Render

---

## Step 2: Deploy Backend to Render

### 2.1 Create Render Account
1. Go to [https://render.com](https://render.com)
2. Sign up with GitHub (easiest option)
3. Authorize Render to access your GitHub repositories

### 2.2 Create Web Service
1. Click **"New +"** → **"Web Service"**
2. Connect your GitHub repository: `soy56/watch-together-platform`
3. If not visible, click **"Configure account"** and grant access

### 2.3 Configure Service Settings
Fill in the following:

- **Name**: `watch-together-backend`
- **Region**: Choose closest to you
- **Branch**: `main`
- **Root Directory**: `backend`
- **Runtime**: `Node`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Plan**: **Free**

### 2.4 Add Environment Variables
Click **"Advanced"** → **"Add Environment Variable"** and add these:

| Key | Value |
|-----|-------|
| `NODE_ENV` | `production` |
| `MONGODB_URI` | Your MongoDB connection string from Step 1.5 |
| `JWT_SECRET` | Any random string (e.g., `my-super-secret-jwt-key-12345`) |
| `SESSION_SECRET` | Any random string (e.g., `my-session-secret-67890`) |
| `CORS_ORIGIN` | `*` |

### 2.5 Deploy
1. Click **"Create Web Service"**
2. Wait for deployment (5-10 minutes)
3. Once deployed, you'll see a URL like: `https://watch-together-backend.onrender.com`
4. **SAVE THIS URL** - you'll need it for the frontend

### 2.6 Verify Backend
1. Click on your deployed URL
2. You should see: `{"status":"OK","message":"Watch Together Platform API root","health":"/health"}`
3. Visit `https://YOUR-URL.onrender.com/health` to verify it's working

---

## Step 3: Deploy Frontend to Vercel

### 3.1 Create Vercel Account
1. Go to [https://vercel.com/signup](https://vercel.com/signup)
2. Sign up with GitHub
3. Authorize Vercel to access your repositories

### 3.2 Import Project
1. Click **"Add New..."** → **"Project"**
2. Find and select `soy56/watch-together-platform`
3. Click **"Import"**

### 3.3 Configure Project Settings
- **Framework Preset**: Other
- **Root Directory**: `frontend`
- **Build Command**: Leave empty (static site)
- **Output Directory**: Leave empty
- **Install Command**: Leave empty

### 3.4 Deploy
1. Click **"Deploy"**
2. Wait for deployment (2-3 minutes)
3. You'll get a URL like: `https://watch-together-platform.vercel.app`

---

## Step 4: Connect Frontend to Backend

Now we need to update the frontend to use your live backend URL.

### 4.1 Update Frontend Configuration
You need to edit `frontend/app.js` to point to your Render backend URL. I'll help you with this in the next step.

**Your Backend URL**: `https://YOUR-RENDER-URL.onrender.com`

---

## Step 5: Test Your Live Platform

### 5.1 Open Your Live Site
Visit your Vercel URL: `https://watch-together-platform.vercel.app`

### 5.2 Test Features
1. **Register**: Create a new account
2. **Login**: Sign in with your credentials
3. **Create Room**: Create a watch-together room
4. **Test Video**: Add a YouTube video URL
5. **Test Chat**: Send messages in the chat
6. **Test Sync**: Open in two browser windows and verify sync

---

## 🎉 You're Live!

Your Watch-Together Platform is now deployed and accessible worldwide!

- **Frontend**: `https://watch-together-platform.vercel.app`
- **Backend**: `https://watch-together-backend.onrender.com`
- **Database**: MongoDB Atlas

---

## 🔧 Troubleshooting

### Backend Issues
- **Check Render Logs**: Go to Render dashboard → Your service → Logs
- **MongoDB Connection**: Verify your connection string is correct
- **Environment Variables**: Double-check all env vars are set

### Frontend Issues
- **API Connection**: Make sure backend URL is correct in `app.js`
- **CORS Errors**: Verify `CORS_ORIGIN=*` is set on Render
- **Redeploy**: Push changes to GitHub, Vercel auto-deploys

### Socket.io Issues
- **WebSocket Support**: Render free tier supports WebSockets
- **Connection Timeout**: First request may be slow (cold start)

---

## 📝 Important Notes

> **Free Tier Limitations**:
> - Render: Service sleeps after 15 minutes of inactivity (first request takes ~30 seconds)
> - MongoDB Atlas: 512 MB storage limit
> - Vercel: Unlimited bandwidth for personal projects

> **Making a User Admin**:
> ```javascript
> // Connect to MongoDB Atlas and run:
> db.users.updateOne(
>   { email: "your-email@example.com" },
>   { $set: { role: "admin" } }
> )
> ```

---

## 🚀 Next Steps

1. **Custom Domain**: Add your own domain on Vercel (free)
2. **SSL Certificate**: Automatically provided by both Render and Vercel
3. **Monitoring**: Set up uptime monitoring (e.g., UptimeRobot)
4. **Analytics**: Add Google Analytics or similar

---

**Need Help?** Check the logs on Render and Vercel dashboards for detailed error messages.
