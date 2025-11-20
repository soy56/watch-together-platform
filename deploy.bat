@echo off
echo ========================================
echo Watch-Together Platform - Quick Deploy
echo ========================================
echo.

echo [Step 1/4] Adding all files to Git...
git add .

echo.
echo [Step 2/4] Committing changes...
git commit -m "Deploy: Watch-Together Platform with Admin Video System"

echo.
echo [Step 3/4] Opening GitHub to create repository...
echo.
echo Please create a repository on GitHub:
echo 1. Name: watch-together-platform
echo 2. Make it PUBLIC
echo 3. Do NOT initialize with README
echo.
start https://github.com/new

echo.
echo [Step 4/4] Waiting for you to create the repository...
echo.
set /p GITHUB_URL="Paste your repository URL (e.g., https://github.com/username/watch-together-platform.git): "

echo.
echo Pushing to GitHub...
git remote add origin %GITHUB_URL%
git branch -M main
git push -u origin main

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo SUCCESS! Code pushed to GitHub!
    echo ========================================
    echo.
    echo Now deploying to hosting platforms...
    echo.
    
    REM Open Render for backend deployment
    echo Opening Render for backend deployment...
    start https://dashboard.render.com/select-repo?type=web
    
    timeout /t 3 >nul
    
    REM Open Vercel for frontend deployment  
    echo Opening Vercel for frontend deployment...
    start https://vercel.com/new
    
    echo.
    echo ========================================
    echo DEPLOYMENT INSTRUCTIONS:
    echo ========================================
    echo.
    echo RENDER (Backend):
    echo 1. Connect your GitHub repository
    echo 2. Root Directory: backend
    echo 3. Build Command: npm install
    echo 4. Start Command: npm start
    echo 5. Add environment variables:
    echo    - MONGODB_URI (from MongoDB Atlas)
    echo    - JWT_SECRET (any random string)
    echo    - CORS_ORIGIN=*
    echo.
    echo VERCEL (Frontend):
    echo 1. Import your GitHub repository
    echo 2. Root Directory: frontend
    echo 3. Click Deploy!
    echo.
    echo After deployment:
    echo - Update frontend/app.js with your Render backend URL
    echo - Push changes to GitHub
    echo - Vercel will auto-redeploy
    echo.
    pause
) else (
    echo.
    echo [ERROR] Failed to push to GitHub
    echo Please check your repository URL and try again
    pause
)
