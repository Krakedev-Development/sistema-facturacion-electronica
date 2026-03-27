#!/bin/bash
# Obtiene la ruta del directorio donde está el script
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Ejecuta Java del sistema (compatible con Linux, macOS y Windows WSL)
exec java -Dfile.encoding=UTF-8 -jar "$DIR/firma-sri.jar" "$@"