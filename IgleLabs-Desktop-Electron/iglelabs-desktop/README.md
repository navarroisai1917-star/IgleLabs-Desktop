# IgleLabs Desktop

Versión de escritorio de IgleLabs, basada en el `index.html` original del proyecto web.

## Incluye

- Aplicación Electron con aislamiento de contexto.
- Ventana de 1440 × 900 px (mínimo 1024 × 700 px).
- Diálogos nativos para guardar JPG, PNG, ZIP, MP4 y proyectos `.ilabs`.
- Apertura de proyectos `.ilabs` desde el menú, Ctrl+O o doble clic.
- Menú nativo en español.
- Asociación de archivos `.ilabs` en el instalador.
- Compilación automática para Windows y macOS mediante GitHub Actions.

## Requisitos

- Node.js 22 o superior.
- Windows para probar/compilar Windows.
- macOS para probar/compilar localmente macOS (GitHub Actions también puede compilarlo en sus runners).

## Instalar y ejecutar

Abre una terminal dentro de esta carpeta y ejecuta:

```bash
npm install
npm start
```

La primera instalación genera `package-lock.json`. Inclúyelo en el repositorio para que las instalaciones posteriores sean reproducibles.

## Crear el instalador de Windows

```bash
npm run build:win
```

El instalador NSIS estará dentro de `dist/`.

## Crear el instalador de macOS

```bash
npm run build:mac
```

El archivo DMG estará dentro de `dist/`. La compilación no incluye firma ni notarización de Apple.

## Publicar una versión con GitHub Actions

1. Sube el proyecto completo a GitHub.
2. En `package.json`, cambia `version` a la nueva versión, por ejemplo `1.0.1`.
3. Haz commit y push de los cambios.
4. Crea y publica una etiqueta:

```bash
git tag v1.0.1
git push --tags
```

GitHub Actions compilará Windows y macOS y adjuntará los instaladores a una GitHub Release.

## Archivos de proyecto

Los proyectos `.ilabs` conservan el formato propio de IgleLabs (`format: "ilabs"`, estado e imágenes). La aplicación de escritorio reutiliza la función `openIlabs(file)` del editor original.

## Aviso de Windows: “Windows protegió su PC”

El instalador no está firmado digitalmente. Windows puede mostrar SmartScreen al descargarlo o ejecutarlo. Solo continúa si verificaste que el archivo proviene del repositorio oficial que controlas. Para reducir estos avisos en una distribución pública, adquiere y configura un certificado de firma de código para Windows y firma el instalador.

## Nota de macOS

El DMG se puede generar automáticamente, pero para distribuir la aplicación fuera de pruebas se recomienda firmar y notarizarla con una cuenta Apple Developer y certificados correspondientes.

## Privacidad y almacenamiento

IgleLabs utiliza IndexedDB para sus datos locales. La información permanece asociada al perfil de usuario de Electron y no se sincroniza automáticamente con otros dispositivos.
