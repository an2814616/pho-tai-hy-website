@echo off
rem Bam dup de chay demo qua ngrok. Chi tiet: start-demo.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-demo.ps1" %*
pause
