@echo off
REM Script para firmar XML en Windows
REM Obtiene la ruta del directorio donde está el script
set "DIR=%~dp0"
REM Ejecuta Java desde la JVM embebida (si existe) o usa Java del sistema
if exist "%DIR%jre\Contents\Home\bin\java.exe" (
    "%DIR%jre\Contents\Home\bin\java.exe" -Dfile.encoding=UTF-8 -jar "%DIR%firma-sri.jar" %*
) else (
    java -Dfile.encoding=UTF-8 -jar "%DIR%firma-sri.jar" %*
)

