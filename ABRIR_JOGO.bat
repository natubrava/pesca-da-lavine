@echo off
title Jogo de Barco e Pescaria
echo ===================================================
echo   INICIANDO O JOGO DE BARCO E PESCARIA 3D...
echo ===================================================
echo.
echo Abrindo o jogo no navegador...
timeout /t 2 /nobreak >nul
start http://localhost:3000
echo.
echo Executando o servidor local...
npm run dev -- --host
