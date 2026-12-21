const {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  Menu
} = require("electron");

const path = require("path");
const fs = require("fs/promises");

const APP_NAME = "IgleLabs";
const isMac = process.platform === "darwin";

let mainWindow = null;
let pendingFiles = [];

const gotLock = app.requestSingleInstanceLock();

function isIlabsFile(filePath) {
  return typeof filePath === "string" &&
    path.extname(filePath).toLowerCase() === ".ilabs";
}

function getIlabsArgument(argv) {
  return argv.find((arg) => isIlabsFile(arg)) || null;
}

function queueOrOpenFile(filePath) {
  if (!isIlabsFile(filePath)) return;

  if (!mainWindow || mainWindow.isDestroyed() ||
      mainWindow.webContents.isLoading()) {
    pendingFiles.push(filePath);
    return;
  }

  mainWindow.webContents.send("file:open-path", filePath);
}

function flushPendingFiles() {
  if (!mainWindow || mainWindow.isDestroyed()) return;

  const files = pendingFiles.splice(0);
  for (const filePath of files) {
    queueOrOpenFile(filePath);
  }
}

function sendMenuAction(action) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("menu:action", action);
  }
}

async function openIlabsDialog() {
  if (!mainWindow) return;

  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Abrir proyecto de IgleLabs",
    properties: ["openFile"],
    filters: [
      { name: "Proyecto de IgleLabs", extensions: ["ilabs"] }
    ]
  });

  if (!result.canceled && result.filePaths.length) {
    queueOrOpenFile(result.filePaths[0]);
  }
}

function createMenu() {
  const template = [
    {
      label: "Archivo",
      submenu: [
        {
          label: "Nuevo",
          accelerator: "CmdOrCtrl+N",
          click: () => sendMenuAction("new")
        },
        {
          label: "Abrir...",
          accelerator: "CmdOrCtrl+O",
          click: openIlabsDialog
        },
        {
          label: "Guardar como .ilabs...",
          accelerator: "CmdOrCtrl+S",
          click: () => sendMenuAction("save")
        },
        { type: "separator" },
        { label: "Salir", role: "quit" }
      ]
    },
    {
      label: "Edición",
      submenu: [
        { label: "Deshacer", role: "undo" },
        { label: "Rehacer", role: "redo" },
        { type: "separator" },
        { label: "Copiar", role: "copy" },
        { label: "Pegar", role: "paste" }
      ]
    },
    {
      label: "Ver",
      submenu: [
        { label: "Pantalla completa", role: "togglefullscreen" },
        {
          label: "Herramientas de desarrollo",
          accelerator: "F12",
          click: () => mainWindow?.webContents.toggleDevTools()
        }
      ]
    }
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  mainWindow = new BrowserWindow({
    title: APP_NAME,
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: "#1e1f23",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, "app", "index.html"));

  mainWindow.webContents.on("did-finish-load", flushPendingFiles);

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

if (gotLock) {
  app.on("second-instance", (_event, argv) => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
    const filePath = getIlabsArgument(argv);
    if (filePath) queueOrOpenFile(filePath);
  });

  // macOS entrega aquí los archivos abiertos desde Finder.
  app.on("open-file", (event, filePath) => {
    event.preventDefault();
    queueOrOpenFile(filePath);
  });

  ipcMain.handle("file:save", async (_event, options) => {
    const { name, data } = options || {};

    if (typeof name !== "string" ||
        !(data instanceof Uint8Array)) {
      throw new Error("Datos de archivo inválidos.");
    }

    const ext = path.extname(name).toLowerCase();
    const allowed = [".ilabs", ".jpg", ".jpeg", ".png", ".zip", ".mp4"];

    if (!allowed.includes(ext)) {
      throw new Error("Formato de archivo no permitido.");
    }

    const labels = {
      ".ilabs": "Proyecto de IgleLabs",
      ".jpg": "Imagen JPG",
      ".jpeg": "Imagen JPG",
      ".png": "Imagen PNG",
      ".zip": "Archivo ZIP",
      ".mp4": "Video MP4"
    };

    const result = await dialog.showSaveDialog(mainWindow, {
      title: "Guardar archivo",
      defaultPath: name,
      filters: [{ name: labels[ext], extensions: [ext.slice(1)] }]
    });

    if (result.canceled || !result.filePath) {
      return { canceled: true };
    }

    await fs.writeFile(result.filePath, Buffer.from(data));
    return { canceled: false, filePath: result.filePath };
  });

  ipcMain.handle("file:open", async () => {
    if (!mainWindow) return null;

    const result = await dialog.showOpenDialog(mainWindow, {
      title: "Abrir proyecto de IgleLabs",
      properties: ["openFile"],
      filters: [{ name: "Proyecto de IgleLabs", extensions: ["ilabs"] }]
    });

    if (result.canceled || !result.filePaths.length) return null;

    const filePath = result.filePaths[0];
    return {
      name: path.basename(filePath),
      text: await fs.readFile(filePath, "utf8")
    };
  });

  ipcMain.handle("file:read-path", async (_event, filePath) => {
    if (!isIlabsFile(filePath)) {
      throw new Error("Solo se pueden abrir archivos .ilabs.");
    }

    return {
      name: path.basename(filePath),
      text: await fs.readFile(filePath, "utf8")
    };
  });

  app.whenReady().then(() => {
    if (isMac) {
      app.setAboutPanelOptions({ applicationName: APP_NAME });
    }

    createWindow();
    createMenu();

    const initialFile = getIlabsArgument(process.argv);
    if (initialFile) queueOrOpenFile(initialFile);

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on("window-all-closed", () => {
    if (!isMac) app.quit();
  });
} else {
  app.quit();
}
