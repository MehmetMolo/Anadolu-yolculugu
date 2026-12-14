@echo off
setlocal
cd /d "%~dp0"

if not defined JAVA_HOME (
    for /f "usebackq delims=" %%J in (`powershell -NoProfile -Command "$line = (java -XshowSettings:properties -version 2>&1 | Select-String 'java.home\s*=' | Select-Object -First 1).Line; if ($line) { ($line -split '=', 2)[1].Trim() }"`) do (
        set "JAVA_HOME=%%J"
    )
)

where mvn >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    call mvn %*
    exit /b %ERRORLEVEL%
)

set "MAVEN_VERSION=3.9.9"
set "WRAPPER_DIR=%USERPROFILE%\.m2\wrapper\dists\apache-maven-%MAVEN_VERSION%"
set "MAVEN_BIN=%WRAPPER_DIR%\apache-maven-%MAVEN_VERSION%\bin\mvn.cmd"

if not exist "%MAVEN_BIN%" (
    echo [Anadolu Yolculugu] Maven 3.9.9 indiriliyor, lutfen bekleyin...
    if not exist "%WRAPPER_DIR%" mkdir "%WRAPPER_DIR%"
    powershell -NoProfile -ExecutionPolicy Bypass -Command "$ProgressPreference = 'SilentlyContinue'; [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -UseBasicParsing -Uri 'https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.9.9/apache-maven-3.9.9-bin.zip' -OutFile '%WRAPPER_DIR%\maven.zip'; Expand-Archive -Path '%WRAPPER_DIR%\maven.zip' -DestinationPath '%WRAPPER_DIR%' -Force; Remove-Item '%WRAPPER_DIR%\maven.zip'"
)

call "%MAVEN_BIN%" %*
endlocal
