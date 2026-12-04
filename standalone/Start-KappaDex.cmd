@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto missingnode
node -e "if(+process.versions.node.split('.')[0]<20)process.exit(1)"
if errorlevel 1 goto missingnode
set "PORT=4180"
node -e "fetch('http://127.0.0.1:4180/api/health',{signal:AbortSignal.timeout(800)}).then(r=>r.json()).then(x=>{if(x.application!=='KappaDex Live')process.exit(1)}).catch(()=>process.exit(1))"
if not errorlevel 1 goto openbrowser
start "KappaDex server" cmd /k node server.mjs
node -e "(async()=>{for(let i=0;i<120;i++){try{let r=await fetch('http://127.0.0.1:4180/api/health',{signal:AbortSignal.timeout(500)});if(r.ok&&(await r.json()).application==='KappaDex Live')return}catch{}await new Promise(r=>setTimeout(r,250))}process.exit(1)})()"
if errorlevel 1 (
 echo KappaDex did not report ready. Check the server window for port, library or data errors.
 pause
 exit /b 1
)
:openbrowser
start "" http://127.0.0.1:4180/
exit /b 0
:missingnode
echo Install Node.js 20 or newer from https://nodejs.org/ and try again.
pause
exit /b 1
