const { app, BrowserWindow, shell, session } = require("electron");

const START_URL = "https://xyock.github.io/xyock/xyock.html";
const TRUSTED_HOSTS = new Set(["xyock.github.io", "github.com", "accounts.google.com"]);

function isTrustedUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    return TRUSTED_HOSTS.has(url.hostname)
      || url.hostname.endsWith(".supabase.co")
      || url.hostname.endsWith(".githubusercontent.com");
  } catch {
    return false;
  }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1360, height: 900, minWidth: 360, minHeight: 560,
    show: false, autoHideMenuBar: true, backgroundColor: "#0a0a0a", title: "XYOCK",
    webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true }
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isTrustedUrl(url)) return { action: "allow" };
    shell.openExternal(url).catch(() => {});
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (event, url) => {
    if (isTrustedUrl(url)) return;
    event.preventDefault();
    shell.openExternal(url).catch(() => {});
  });

  win.once("ready-to-show", () => win.show());
  win.loadURL(START_URL).catch(() => win.show());
}

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback, details) => {
    const origin = details?.requestingUrl || webContents.getURL();
    const allowed = isTrustedUrl(origin)
      && ["media", "notifications", "clipboard-read", "clipboard-sanitized-write"].includes(permission);
    callback(Boolean(allowed));
  });
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
