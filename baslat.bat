@echo off
title Anadolu Yolculugu - Oyun Sunucusu
echo ========================================================
echo   ANADOLU YOLCULUGU BASLATILIYOR...
echo   Acildiginda tarayicinizdan http://localhost:8080 adresine gidin.
echo ========================================================

netstat -ano | findstr ":3306 " | findstr "LISTENING" >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    if defined MYSQL_HOME if exist "%MYSQL_HOME%\bin\mysqld.exe" (
        echo [MySQL] Veritabani sunucusu otomatik baslatiliyor...
        start "Anadolu MySQL" /MIN "%MYSQL_HOME%\bin\mysqld.exe"
        timeout /t 3 /nobreak >nul
    ) else (
        echo [UYARI] MySQL 3306 portunda calismiyor. Lutfen MySQL servisini baslatin.
    )
)

call "%~dp0mvnw.cmd" spring-boot:run
pause
