@echo off
cd /d "%~dp0"
echo Descargando catalogo de Mercadona...
rem Node de Windows recibe 403 de Mercadona; el de WSL funciona.
wsl --cd "%~dp0" -e bash -lc "node scripts/catalogo.js && node scripts/construir.js && node scripts/test.js" || goto :error
git diff --quiet web/data/datos.json
if not errorlevel 1 (
  echo Los precios no han cambiado. Nada que publicar.
  goto :fin
)
git add web/data/datos.json
git -c user.name=jgase -c user.email=noreply@localhost commit -m "Actualizar precios" || goto :error
git push || goto :error
echo Hecho: GitHub publicara en Netlify en 1-2 minutos.
goto :fin
:error
echo.
echo ERROR: algo ha fallado, revisa el mensaje de arriba.
:fin
pause
