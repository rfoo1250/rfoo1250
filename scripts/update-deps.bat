@echo off
rem Bumps frontend + backend deps to latest (majors included), installs, recompiles Sass.
rem Check `git diff */package.json` and test before committing: majors can break.
setlocal
cd /d "%~dp0.."
where npm >nul 2>nul || (echo npm not found: install Node.js first & exit /b 1)

for %%d in (frontend backend) do (
    echo == %%d ==
    pushd %%d
    call npx --yes npm-check-updates -u || exit /b 1
    call npm install || exit /b 1
    popd
)

call scripts\compile-sass.bat || exit /b 1
