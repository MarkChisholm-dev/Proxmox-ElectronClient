# Proxmox-ElectronClient
An electron client wrapper for the Proxmox Virtual Environment

An Electron desktop shell that opens the Proxmox VE web interface at:

![Proxmox Electron client screenshot](./Screenshot_20261222_165608.png)

The default address is configured in [proxmox.ini](./proxmox.ini):

```ini
[proxmox]
url=https://192.168.1.200:8006/#v1:0:=qemu%2F100:4:31::::8::
allow_insecure_certificate=true
```

Edit the `url` value and restart the app. The URL can include a Proxmox hash
route such as a selected VM or node.

## Run

```bash
npm install
npm start
```

The app accepts the self-signed certificate commonly used by Proxmox, but only
for the hostname in the configured URL. Set `allow_insecure_certificate=false`
if your server has a trusted certificate.

The app looks for configuration in this order:

1. The path in the `PROXMOX_CONFIG` environment variable, if set
2. `proxmox.ini` in Electron's user-data directory
3. `proxmox.ini` in the current working directory
4. `proxmox.ini` beside the packaged app

The window/taskbar icon uses the local Proxmox-branded icon set in
`assets/icons/`.

## Build

```bash
npm run build
```

## Build a Flatpak

On Fedora, install the Flatpak build tools first:

```bash
sudo dnf install flatpak flatpak-builder elfutils
flatpak remote-add --if-not-exists --user flathub https://dl.flathub.org/repo/flathub.flatpakrepo

Install the runtime and Electron BaseApp used by the bundle:

```bash
flatpak install --user flathub \
  org.freedesktop.Platform//24.08 \
  org.freedesktop.Sdk//24.08 \
  org.electronjs.Electron2.BaseApp//24.08
```
```

On Debian or Ubuntu, use `sudo apt install flatpak flatpak-builder elfutils`
instead.

Then build the Linux package:

```bash
npm install
npm run make:flatpak
```

Let the build finish; it may take a few minutes while Electron and the
Flatpak runtime are downloaded. Do not interrupt it with `Ctrl+C`.

If you already installed an earlier bundle, reinstall the newly built bundle
after rebuilding so it replaces the old runtime base app.

The resulting `.flatpak` bundle is written under `dist/`. Install it for the
current user with:

```bash
flatpak install --user --bundle --no-deps --no-gpg-verify ./dist/*.flatpak
```

The Flatpak has network access so it can connect to the Proxmox server. Its
editable configuration belongs in the Flatpak user-data directory; the app
also continues to read `proxmox.ini` from the project directory during local
development.

## Download the Flatpak

GitHub Actions builds a Flatpak and attaches it to each tagged GitHub Release.
Open the repository's [Releases](https://github.com/MarkChisholm-dev/Proxmox-ElectronClient/releases)
page, download the `.flatpak` file, and install it with:

```bash
flatpak install --user --bundle --no-deps --no-gpg-verify ./Proxmox-ElectronClient.flatpak
```
