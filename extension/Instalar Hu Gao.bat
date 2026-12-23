@echo off
setlocal EnableExtensions
title Instalar Hu Gao
set "SRC=%~dp0"
set "DST=%LOCALAPPDATA%\Hu Gao\extension"

echo.
echo  Hu Gao - instalacao permanente
echo  de:   %SRC%
echo  para: %DST%
echo.

if not exist "%SRC%manifest.json" (
  echo  manifest.json nao encontrado nesta pasta.
  pause
  exit /b 1
)

if exist "%DST%" rmdir /s /q "%DST%"
if not exist "%LOCALAPPDATA%\Hu Gao" mkdir "%LOCALAPPDATA%\Hu Gao"
xcopy "%SRC%*" "%DST%\" /E /I /H /Y >nul
if errorlevel 1 (
  echo  Falha ao copiar os arquivos.
  pause
  exit /b 1
)

echo  Copiado para: %DST%
echo  Essa pasta e a instalacao: nao apague.
echo.

if /I "%~1"=="nolaunch" exit /b 0

start "" "%DST%"
if exist "%ProgramFiles%\BraveSoftware\Brave-Browser\Application\brave.exe" (
  start "" "%ProgramFiles%\BraveSoftware\Brave-Browser\Application\brave.exe" "brave://extensions"
) else if exist "%ProgramFiles(x86)%\BraveSoftware\Brave-Browser\Application\brave.exe" (
  start "" "%ProgramFiles(x86)%\BraveSoftware\Brave-Browser\Application\brave.exe" "brave://extensions"
) else (
  echo  Abra brave://extensions manualmente.
)

echo  No Brave: modo desenvolvedor -^> Carregar sem compactacao -^> escolha a pasta acima.
echo.
pause
