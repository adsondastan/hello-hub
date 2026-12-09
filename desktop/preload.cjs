const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("adsonAI", {
  onGlobalHotkey(callback) {
    const listener = () => callback();
    ipcRenderer.on("adson:global-hotkey", listener);
    return () => ipcRenderer.removeListener("adson:global-hotkey", listener);
  },
  pasteIntoPreviousWindow(text) {
    return ipcRenderer.invoke("adson:paste-text", text);
  },
  getShortcutStatus() {
    return ipcRenderer.invoke("adson:shortcut-status");
  }
});
