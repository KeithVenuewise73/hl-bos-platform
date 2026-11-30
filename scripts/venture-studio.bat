@echo off
setlocal EnableDelayedExpansion
REM ===========================================================================
REM  Herman Legacy Venture Studio - local desktop launch
REM
REM  Double-click this. It sets itself up the first time, then opens the
REM  Studio in its own window (no address bar), like an app.
REM
REM  This runs the Studio ON THIS COMPUTER ONLY (127.0.0.1). It signs you in as
REM  the platform owner without a password, which is allowed ONLY in this local
REM  mode: the Studio refuses that shortcut in production, by design.
REM  Nothing is sent anywhere. Discovery results shown on the Discovery page
REM  are read from the .hlbos\discovery folder in this folder.
REM
REM  The only prerequisite is Node 22 or newer. If it is missing, this says so
REM  and opens the one installer you need. No command prompt, ever.
REM ===========================================================================
cd /d "%~dp0\.."
set "ROOT=%CD%"
set "TOOLCHAIN=%ROOT%\.hlbos\toolchain"
set "PNPM_CJS=%TOOLCHAIN%\node_modules\pnpm\bin\pnpm.cjs"
set "PNPM_VERSION=10.34.5"
set "PORT=4500"

cls
echo.
echo   Herman Legacy Venture Studio
echo   =================================================
echo.

REM --- 1. Find Node -----------------------------------------------------------
set "NODE_EXE="
for /f "delims=" %%N in ('where node 2^>nul') do if not defined NODE_EXE set "NODE_EXE=%%N"
if not defined NODE_EXE if exist "%ProgramFiles%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"
if not defined NODE_EXE if exist "%ProgramFiles(x86)%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles(x86)%\nodejs\node.exe"
if not defined NODE_EXE if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "NODE_EXE=%LOCALAPPDATA%\Programs\nodejs\node.exe"
if not defined NODE_EXE goto :need_node

for /f "delims=" %%V in ('""%NODE_EXE%" --version" 2^>nul') do set "NODE_VER=%%V"
if not defined NODE_VER goto :need_node
echo   [ok]   Node !NODE_VER!

set "NODE_MAJOR=!NODE_VER:v=!"
for /f "tokens=1 delims=." %%M in ("!NODE_MAJOR!") do set "NODE_MAJOR=%%M"
if !NODE_MAJOR! LSS 22 goto :node_too_old

REM --- 2. Find npm beside Node, not on PATH -----------------------------------
for %%D in ("%NODE_EXE%") do set "NODE_DIR=%%~dpD"
set "NPM_CLI=%NODE_DIR%node_modules\npm\bin\npm-cli.js"
if not exist "%NPM_CLI%" set "NPM_CLI=%NODE_DIR%..\lib\node_modules\npm\bin\npm-cli.js"
if not exist "%NPM_CLI%" goto :no_npm

REM --- 3. Build tool, installed INTO THIS FOLDER at the pinned version --------
if exist "%PNPM_CJS%" (
  echo   [ok]   Build tool ready
) else (
  echo   [..]   First run: setting up the build tool. About a minute.
  "%NODE_EXE%" "%NPM_CLI%" install pnpm@%PNPM_VERSION% --prefix "%TOOLCHAIN%" --no-save --no-fund --no-audit
  if not exist "%PNPM_CJS%" goto :pnpm_failed
  echo   [ok]   Build tool installed
)

REM --- 4. Libraries -----------------------------------------------------------
if exist "%ROOT%\node_modules" (
  echo   [ok]   Libraries ready
) else (
  echo   [..]   First run: downloading libraries. A few minutes, once.
  "%NODE_EXE%" "%PNPM_CJS%" install --frozen-lockfile --filter @hl-bos/venture-studio-app...
  if errorlevel 1 goto :install_failed
  echo   [ok]   Libraries installed
)

REM --- 5. Go ------------------------------------------------------------------
echo.
echo   The Studio opens in its own window in a moment.
echo   Leave THIS black window open: it is what runs the Studio.
echo   You can minimize it. Closing it shuts the Studio down.
echo.
set "VSTUDIO_DEV_ROLE=platform_owner"
REM  Plain gotos, not an if-block: "Program Files (x86)" has a bracket in it.
if exist "%ROOT%\scripts\open-app.mjs" goto :open_app
start "" "http://127.0.0.1:%PORT%"
goto :serve
:open_app
start "" /b "%NODE_EXE%" "%ROOT%\scripts\open-app.mjs" http://127.0.0.1:%PORT%
:serve
"%NODE_EXE%" "%PNPM_CJS%" --filter @hl-bos/venture-studio-app dev
goto :eof

:need_node
echo   [--]   Node is not installed on this computer.
echo.
echo   Node is the engine the Studio runs on. It is an ordinary Windows installer:
echo   download it, double-click it, click Next until it finishes.
echo.
echo   Opening the download page now. Choose the green LTS button.
start "" "https://nodejs.org/en/download"
echo.
echo   When it has finished, close this window and double-click
echo   venture-studio.bat again. It will do everything else itself.
echo.
pause
exit /b 1

:node_too_old
echo   [--]   Node !NODE_VER! is installed, but the Studio needs 22 or newer.
echo.
echo   Opening the download page. Install the LTS version over the top of the
echo   old one - it replaces it safely.
start "" "https://nodejs.org/en/download"
echo.
echo   Then close this window and double-click venture-studio.bat again.
echo.
pause
exit /b 1

:no_npm
echo   [--]   Node is installed but looks incomplete - npm is missing.
echo   Reinstalling Node fixes this. Opening the download page.
start "" "https://nodejs.org/en/download"
pause
exit /b 1

:pnpm_failed
echo.
echo   [--]   Could not set up the build tool.
echo   Nothing is broken. This is usually the internet dropping. Try again.
echo   If it keeps happening, send Claude the lines above.
echo.
pause
exit /b 1

:install_failed
echo.
echo   [--]   Could not download the libraries.
echo   Nothing is broken. Usually the internet dropping. Try again.
echo   If it keeps happening, send Claude the lines above.
echo.
pause
exit /b 1
