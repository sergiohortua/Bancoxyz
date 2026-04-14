#!/usr/bin/env bash
# Abre la carpeta native android/ en Android Studio (macOS).
# Si no existe android/, primero ejecuta: npx expo prebuild --platform android

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ANDROID_DIR="$ROOT/android"

if [[ ! -d "$ANDROID_DIR" ]]; then
  echo "No existe la carpeta \"android/\" en la raíz del proyecto." >&2
  echo "En Expo, se crea al generar el código nativo. Ejecuta:" >&2
  echo "  npx expo prebuild --platform android" >&2
  echo "o una vez:" >&2
  echo "  npm run android" >&2
  exit 1
fi

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "Este script está pensado para macOS. Abre manualmente en Android Studio:" >&2
  echo "  $ANDROID_DIR" >&2
  exit 1
fi

if ! open -a "Android Studio" "$ANDROID_DIR"; then
  echo "No se pudo abrir con \"Android Studio\". Abre Android Studio a mano:" >&2
  echo "  File → Open → $ANDROID_DIR" >&2
  exit 1
fi

echo "Abriendo en Android Studio: $ANDROID_DIR"
