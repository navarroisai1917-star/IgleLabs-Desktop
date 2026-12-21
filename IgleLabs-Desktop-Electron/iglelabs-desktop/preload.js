const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desktop", {
  isElectron: true,

  saveFile: async (name, blob) => {
    const buffer = await blob.arrayBuffer();
    return ipcRenderer.invoke(
      "file:save",
      { name, data: new Uint8Array(buffer) }
    );
  },

  openFile: () => ipcRenderer.invoke("file:open"),

  readFilePath: (filePath) =>
    ipcRenderer.invoke("file:read-path", filePath),

  onMenuAction: (callback) => {
    const listener = (_event, action) => callback(action);
    ipcRenderer.on("menu:action", listener);
    return () => ipcRenderer.removeListener("menu:action", listener);
  },

  onOpenFilePath: (callback) => {
    const listener = (_event, filePath) => callback(filePath);
    ipcRenderer.on("file:open-path", listener);
    return () => ipcRenderer.removeListener("file:open-path", listener);
  }
});
