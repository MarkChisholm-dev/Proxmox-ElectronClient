import { app, BrowserWindow, Menu, shell, session } from "electron";
import fs from "node:fs";
import path from "node:path";

const DEFAULT_PROXMOX_URL =
  "https://192.168.1.200:8006/#v1:0:=qemu%2F100:4:31::::8::";
const DEFAULT_ALLOW_INSECURE_CERTIFICATE = true;

type AppConfig = {
  url: string;
  host: string;
  allowInsecureCertificate: boolean;
};

let mainWindow: BrowserWindow | null = null;

function parseIni(contents: string): Record<string, string> {
  const values: Record<string, string> = {};
  let section = "";

  for (const rawLine of contents.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || line.startsWith(";")) {
      continue;
    }
    const sectionMatch = line.match(/^\[([^\]]+)\]$/);
    if (sectionMatch) {
      section = sectionMatch[1].trim().toLowerCase();
      continue;
    }
    const separator = line.indexOf("=");
    if (separator === -1) {
      continue;
    }
    const key = line.slice(0, separator).trim().toLowerCase();
    const value = line.slice(separator + 1).trim();
    values[section ? `${section}.${key}` : key] = value;
  }

  return values;
}

function findConfigFile(): string | undefined {
  const candidates = [
    process.env.PROXMOX_CONFIG,
    // Flatpak maps Electron's userData directory to a writable per-app path.
    // Check it before bundled files so installed users can edit their config.
    path.join(app.getPath("userData"), "proxmox.ini"),
    path.join(process.cwd(), "proxmox.ini"),
    path.join(app.getAppPath(), "proxmox.ini"),
  ].filter((candidate): candidate is string => Boolean(candidate));

  return candidates.find((candidate) => fs.existsSync(candidate));
}

function loadConfig(): AppConfig {
  const configFile = findConfigFile();
  const values = configFile ? parseIni(fs.readFileSync(configFile, "utf8")) : {};
  const url = values["proxmox.url"] || values.url || DEFAULT_PROXMOX_URL;
  const parsedUrl = new URL(url);
  const allowInsecureCertificate =
    (values["proxmox.allow_insecure_certificate"] || values.allow_insecure_certificate || String(DEFAULT_ALLOW_INSECURE_CERTIFICATE)).toLowerCase() !== "false";

  return {
    url,
    host: parsedUrl.hostname,
    allowInsecureCertificate,
  };
}

function createWindow(config: AppConfig): void {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 960,
    minHeight: 640,
    title: "Proxmox Desktop",
    icon: path.join(app.getAppPath(), "assets", "proxmox-logo.png"),
    backgroundColor: "#1f2937",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.loadURL(config.url);

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://") || url.startsWith("http://")) {
      void shell.openExternal(url);
    }
    return { action: "deny" };
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function createMenu(): void {
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: "Proxmox",
      submenu: [
        { label: "Reload", accelerator: "CmdOrCtrl+R", click: () => mainWindow?.webContents.reload() },
        { label: "Force Reload", accelerator: "CmdOrCtrl+Shift+R", click: () => mainWindow?.webContents.reloadIgnoringCache() },
        { type: "separator" },
        { role: "quit" },
      ],
    },
    {
      label: "View",
      submenu: [
        { role: "toggleDevTools" },
        { role: "togglefullscreen" },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.whenReady().then(() => {
  const config = loadConfig();

  // Proxmox installations commonly use a self-signed certificate. Keep this
  // exception narrowly scoped to the configured Proxmox host.
  session.defaultSession.setCertificateVerifyProc((request, callback) => {
    if (config.allowInsecureCertificate && request.hostname === config.host) {
      callback(0);
      return;
    }
    callback(-3);
  });

  createMenu();
  createWindow(config);

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow(config);
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
