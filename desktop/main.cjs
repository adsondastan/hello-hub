const { app, BrowserWindow, globalShortcut, ipcMain, clipboard, shell, session } = require("electron");
const { execFile } = require("node:child_process");
const path = require("node:path");

let mainWindow;
let targetWindowHandle = null;
const isWindows = process.platform === "win32";
const devUrl = process.env.ADSON_AI_URL || "http://127.0.0.1:5173";

function runPowerShell(script) {
  return new Promise((resolve, reject) => {
    execFile("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", script],
      { windowsHide: true, timeout: 5000, maxBuffer: 1024 * 1024 },
      (error, stdout) => error ? reject(error) : resolve(String(stdout).trim()));
  });
}

async function rememberForegroundWindow() {
  if (!isWindows) return;
  const script = "Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class AdsonWindow { [DllImport(\"user32.dll\")] public static extern IntPtr GetForegroundWindow(); }'; [AdsonWindow]::GetForegroundWindow().ToInt64().ToString()";
  try {
    const handle = await runPowerShell(script);
    if (handle && handle !== "0") targetWindowHandle = handle;
  } catch (error) {
    console.error("Could not capture foreground window:", error.message);
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 820,
    minWidth: 720,
    minHeight: 600,
    show: false,
    backgroundColor: "#f6f8f7",
    title: "ADSON AI",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.loadURL(devUrl).catch(() => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.executeJavaScript("document.body.innerHTML = '<main style=\"font:16px sans-serif;padding:40px\"><h2>ADSON AI não encontrou o servidor local.</h2><p>Inicie primeiro a aplicação web com <code>npm run dev</code> e volte a abrir o ADSON AI.</p></main>'");
      mainWindow.show();
    }
  });
  mainWindow.on("closed", () => { mainWindow = null; });
}

async function activateVoiceCapture() {
  await rememberForegroundWindow();
  if (!mainWindow) {
    createWindow();
    mainWindow.webContents.once("did-finish-load", () => mainWindow && mainWindow.webContents.send("adson:global-hotkey"));
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
  if (mainWindow.webContents.isLoading()) {
    mainWindow.webContents.once("did-finish-load", () => mainWindow && mainWindow.webContents.send("adson:global-hotkey"));
    return;
  }
  mainWindow.webContents.send("adson:global-hotkey");
}

async function pasteIntoPreviousWindow(text) {
  if (!isWindows) throw new Error("A inserção automática está disponível nesta versão apenas no Windows.");
  if (!text || !String(text).trim()) throw new Error("Não há texto para inserir.");
  if (!targetWindowHandle) throw new Error("Não foi identificada a janela de destino. Volte à aplicação onde pretende escrever e use o atalho novamente.");
  clipboard.writeText(String(text));
  const handle = String(targetWindowHandle).replace(/[^0-9]/g, "");
  const script = "Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class AdsonPaste { [DllImport(\"user32.dll\")] public static extern bool SetForegroundWindow(IntPtr hWnd); [DllImport(\"user32.dll\")] public static extern bool IsWindow(IntPtr hWnd); }'; $target = [IntPtr]::new([Int64]" + handle + "); if (-not [AdsonPaste]::IsWindow($target)) { throw 'A janela de destino já não está disponível.' }; $activated = [AdsonPaste]::SetForegroundWindow($target); if (-not $activated) { throw "O Windows não permitiu activar a janela de destino. Tente novamente." }; Start-Sleep -Milliseconds 350; $ws = New-Object -ComObject WScript.Shell; $ws.SendKeys('^v')";
  await runPowerShell(script);
  return true;
}

app.whenReady().then(() => {
  if (!isWindows) console.warn("ADSON AI desktop MVP is designed for Windows.");
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(permission === "media");
  });
  session.defaultSession.setPermissionCheckHandler((_webContents, permission) => permission === "media");
  createWindow();
  const registered = globalShortcut.register("CommandOrControl+Shift+Space", activateVoiceCapture);
  if (!registered) console.error("Could not register Ctrl+Shift+Space global shortcut.");
  ipcMain.handle("adson:paste-text", async (_event, text) => pasteIntoPreviousWindow(text));
  ipcMain.handle("adson:shortcut-status", () => registered);
  app.on("activate", () => {
    if (!mainWindow) createWindow();
    else mainWindow.show();
  });
});

app.on("will-quit", () => globalShortcut.unregisterAll());
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
