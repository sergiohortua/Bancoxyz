# Banco Sean Hope (BancoXYZ)

App móvil con **Expo** (SDK 54), **React Native**, **TypeScript**, **Expo Router**, **Redux Toolkit** y **TanStack Query** para el flujo de la prueba BancoXYZ: inicio de sesión, saldo, transferencias con fecha y opción de programar transferencia e historial con filtro por destinatario.

## Requisitos

- **Node.js** 20 LTS o superior (recomendado para Expo SDK 54).
- Para Android: Android Studio / emulador o dispositivo con depuración USB.
- Para iOS (solo macOS): Xcode o simulador.

## Instalación

- Clonar el repositorio con git clone xxxxxxx
- Abrir el proyecto en tu IDE preferido.
- Desde la terminal ejecutar:

```bash
npm install
```

Cuando se instalen las dependencias ejecuta desde la terminal:

## 1. Para Android:

```bash
npm run android
```
Tambien en la carpeta scripts existe un archivo que al ejecutarlo con:
```bash
bash scripts/open-android-studio.sh
```
abre android studio y puedes generar un apk para compartir. 

## 2. Para iOS:

```bash
npm run ios
```

## 3. Para web (Es importante que sepas que en web solo verás la pantalla de inicio de sesión. Si usas cualquier credencial no te servirá porque faltan permisos de CORS).

```bash
npm run web
```

## Credenciales de prueba (API)

| # | Nombre          | Correo              | Contraseña |
|---|-----------------|---------------------|------------|
| 1 | Gabriel Topaz   | gabriel@topaz.com   | 1111       |
| 2 | Alejo Topaz     | alejo@topaz.com     | 2222       |
| 3 | Wilson Topaz    | wilson@topaz.com    | 3333       |

## Pruebas unitarias (Jest)

Ejecuta desde la terminal:

```bash
npm test
```

Modo observación (vuelve a ejecutar al cambiar código):

```bash
npm run test:watch
```

## Calidad de código

```bash
npm run lint
```
