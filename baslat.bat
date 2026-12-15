@echo off
title Anadolu Yolculugu - Oyun Sunucusu
echo ========================================================
echo   ANADOLU YOLCULUGU BASLATILIYOR...
echo   Sunucu hazir oldugunda tarayiciniz otomatik acilacaktir:
echo   http://localhost:8080
echo ========================================================

netstat -ano | findstr ":3306 " | findstr "LISTENING" >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    if defined MYSQL_HOME if exist "%MYSQL_HOME%\bin\mysqld.exe" (
        echo [MySQL] Veritabani sunucusu otomatik baslatiliyor...
        start "Anadolu MySQL" /MIN "%MYSQL_HOME%\bin\mysqld.exe"
        timeout /t 3 /nobreak >nul
    ) else (
        echo [Bilgi] MySQL servisi algilanmadi; oyun sifir ayar gomulu veritabani ile acilacak.
    )
)

start "" powershell -NoProfile -WindowStyle Hidden -Command "for($i=0;$i -lt 90;$i++){Start-Sleep -Seconds 1; try{$c=New-Object System.Net.Sockets.TcpClient('127.0.0.1',8080);$c.Close();Start-Process 'http://localhost:8080';break}catch{}}"

call "%~dp0mvnw.cmd" spring-boot:run
pause
