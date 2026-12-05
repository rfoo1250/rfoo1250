@echo off
rem Update dependencies within package.json ranges, then compile Sass.
setlocal
cd /d "%~dp0.."
where npm >nul 2>nul || (echo npm not found: install Node.js first & exit /b 1)

echo == update frontend deps ==
cd frontend
call npm update || exit /b 1
cd ..

echo == update backend deps ==
cd backend
call npm update || exit /b 1
cd ..

echo == compile sass ==
call scripts\compile-sass.bat || exit /b 1

echo Done. Review the lockfile and CSS changes before committing.
