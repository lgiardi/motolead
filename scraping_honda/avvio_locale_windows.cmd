@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Cartella: %CD%
echo.
echo Installazione dipendenze Python...
python -m pip install -r requirements.txt
if errorlevel 1 (
  echo Prova: py -m pip install -r requirements.txt
  py -m pip install -r requirements.txt
)
echo.
echo Avvia Tor Browser, poi premi un tasto per la verifica...
pause >nul
python verifica_tor_prima_scraping.py
if errorlevel 1 (
  py verifica_tor_prima_scraping.py
)
echo.
pause
