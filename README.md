# Banco Sean Hope (BancoXYZ)

App móvil con **Expo** (SDK 54), **React Native**, **TypeScript**, **Expo Router**, **Redux Toolkit** y **TanStack Query** para el flujo de la prueba BancoXYZ: inicio de sesión, saldo, transferencias con fecha e historial con filtros.

## Requisitos

- **Node.js** 20 LTS o superior (recomendado para Expo SDK 54).
- Cuenta de desarrollo en [Expo](https://expo.dev) si usas builds o servicios asociados.
- Para Android: Android Studio / emulador o dispositivo con depuración USB.
- Para iOS (solo macOS): Xcode o simulador.

## Instalación

```bash
npm install
```


```bash
cp .env.example .env
```

## Ejecutar la aplicación

```bash
npx expo start
```

Desde el menú de Expo puedes abrir **Android**, **iOS** o **web**. También puedes usar:

```bash
npm run android
npm run ios
npm run web
```

## Credenciales de prueba (API)

| # | Nombre          | Correo              | Contraseña |
|---|-----------------|---------------------|------------|
| 1 | Gabriel Topaz   | gabriel@topaz.com   | 1111       |
| 2 | Alejo Topaz     | alejo@topaz.com     | 2222       |
| 3 | Wilson Topaz    | wilson@topaz.com    | 3333       |

La API puede aceptar el token de prueba `fake-jwt-token` en entornos simplificados; en la app normal el **Bearer** se obtiene tras el login.

## Pruebas unitarias (Jest)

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
npx tsc --noEmit
```
