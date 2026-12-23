@echo off
setlocal EnableExtensions
title Instalar Hu Gao
set "SRC=%~dp0"
set "DST=%LOCALAPPDATA%\Hu Gao\extension"

echo.
echo  ============================================================
echo   AVISO - Instalador da Hu Gao
echo  ============================================================
echo.
echo   Este script vai:
echo     1. copiar a extensao para:
echo        %DST%
echo     2. APAGAR a versao anterior dessa pasta, se ela existir
echo     3. abrir a pasta e o Brave em brave://extensions
echo.
echo   A pasta em AppData passa a ser a INSTALACAO: nao apague.
echo   A pasta de onde o script roda (Area de Trabalho, Downloads)
echo   pode ser apagada depois.
echo.
echo   No Brave, depois de copiar, clique em "Recarregar" na
echo   extensao Hu Gao. Na primeira vez: modo desenvolvedor,
echo   "Carregar sem compactacao" e escolha a pasta acima.
echo.
if /I "%~1"=="nolaunch" goto :run
if /I "%~1"=="yes" goto :run
choice /C SN /N /M " Continuar? [S] Sim  [N] Nao: "
if errorlevel 2 (
  echo.
  echo  Cancelado. Nada foi alterado.
  pause
  exit /b 0
)

:run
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

echo.
pause
