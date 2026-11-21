@echo off
setlocal EnableExtensions
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js 22+ is required. & exit /b 1)
node scripts\verify-release.js || exit /b 1
node --check nexus\public\meeting-spotlight-v017.js || exit /b 1
node --check nexus\public\investment-committee-v60.js || exit /b 1
node --test nexus\tests\miniUpdateV017.test.js nexus\tests\oneDeskUnifiedV840.test.js nexus\tests\jarvisV016.test.js nexus\tests\hourlyOwnerTranscriptV63.test.js || exit /b 1
echo MINI 017 SOURCE AND FOCUSED CHECKS PASS - Windows Hermes integration remains to be validated locally.
exit /b 0
