const path = require("node:path");

module.exports = {
  packagerConfig: {
    asar: true,
    executableName: "proxmox-electron",
    icon: path.resolve(__dirname, "assets/proxmox-logo.png"),
  },
  makers: [
    {
      name: "@electron-forge/maker-flatpak",
      platforms: ["linux"],
      config: {
        options: {
          id: "com.markchisholm.ProxmoxElectron",
          productName: "Proxmox Electron Client",
          genericName: "Proxmox management client",
          description: "A desktop client for managing a Proxmox VE server.",
          runtimeVersion: "24.08",
          baseVersion: "stable",
          categories: ["Network", "System", "Utility"],
          icon: path.resolve(__dirname, "assets/proxmox-logo.png"),
          finishArgs: [
            "--share=network",
            "--share=ipc",
            "--device=dri",
            "--socket=x11",
            "--socket=wayland",
          ],
        },
      },
    },
  ],
};
