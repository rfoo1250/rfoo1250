@echo off
rem One-shot setup: installs frontend + backend deps, creates backend\.dev.vars, compiles Sass.
setlocal
cd /d "%~dp0.."
where npm >nul 2>nul || (echo npm not found: install Node.js first & exit /b 1)

echo == frontend deps (sass) ==
cd frontend
call npm install || exit /b 1
cd ..

echo == backend deps ==
cd backend
call npm install || exit /b 1
cd ..
if not exist backend\.dev.vars (
    copy backend\.dev.vars.example backend\.dev.vars >nul
    echo Created backend\.dev.vars from .dev.vars.example - fill in RESEND_API_KEY, CONTACT_TO_EMAIL
)

echo == compile sass ==
call scripts\compile-sass.bat || exit /b 1

echo.
echo Done. To run:
echo   frontend: python -m http.server 8080    (then open http://localhost:8080)
echo   backend:  cd backend ^&^& npm run dev
echo   recompile sass after editing scss: scripts\compile-sass.bat
