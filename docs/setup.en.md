# Open a local branch of Tishina

[Русский](setup.md) · [Back to README](../README.en.md)

The first run requires internet access, Node.js 20 or later and npm. I recommend the [LTS release](https://nodejs.org/en/download). Skip installation if you already have both tools.

On GitHub, choose **Code → Download ZIP** and extract the archive. Find the folder containing `package.json`, `src` and `tools`. If you cloned the repository, use the repository root. Run the project commands in this folder.

## macOS

Install Node.js LTS using the macOS installer (`.pkg`). Open a new Terminal window, type `cd` followed by a space, drag the project folder from Finder into Terminal and press Enter.

```sh
node --version
npm --version
npm start
```

## Windows

Install Node.js LTS for Windows (`.msi`) with npm. Open the project folder in File Explorer, type `powershell` in the address bar and press Enter.

```powershell
node --version
npm.cmd --version
npm.cmd start
```

Using `npm.cmd` works even if PowerShell blocks `npm.ps1`. Leave your execution policy as it is.

## Linux

Open a terminal in the project folder. If `node --version` reports 20 or later and `npm --version` prints a version, run `npm start` directly. Docker is optional.

### Install Node.js

If you need Node.js, prepare the tools for [nvm](https://github.com/nvm-sh/nvm#installing-and-updating). Use only the command for your distribution.

| System | Command |
| --- | --- |
| Ubuntu, Debian, Linux Mint | `sudo apt update && sudo apt install curl ca-certificates` |
| Kali Linux, Parrot Security | `sudo apt update && sudo apt install curl ca-certificates` |
| Fedora | `sudo dnf install curl ca-certificates` |
| Arch Linux | `sudo pacman -S --needed curl ca-certificates` |

Follow the nvm instructions above as your regular user. Reopen the terminal in the project folder. In Bash or Zsh, install and select the Node.js 22 line used for the container checks.

```sh
nvm install 22
nvm use 22
```

### Start the server

Run these commands without `sudo` on all seven distributions.

```sh
node --version
npm --version
npm start
```

In a new terminal, use `nvm use 22` to select the same version again. [Repeat the Docker checks](containers.en.md).

## Check the result

On first launch the project installs locked dependencies, reads 13 images from `assets/`, downloads the wolf’s voice from marcella.solutions and verifies all 14 files. Wait for the address to appear in the terminal, then visit [http://127.0.0.1:8813/magnum-opus](http://127.0.0.1:8813/magnum-opus). The server is local to your computer. Surgut remains where it was.

On a Mac, move the pointer over the poster and swipe left with two fingers. You can also drag left with a mouse or Tab to the poster and press →. Use “К дивану” to return.

Keep the terminal open. Press **Ctrl+C** (Control on macOS too) to stop. Restart after editing the source. For a server-free preview, open `dist/portable.html` after the first build. It includes a snapshot of the weather and visitor count. Music still needs internet access.

## Troubleshooting

**Missing package.json.** Check that you extracted the archive and opened the folder containing the file. It may be one level deeper.

**Port 8813 in use.** Stop the earlier server or choose another port. On macOS and Linux, run `PORT=8820 npm start`. In PowerShell, run both commands below.

```powershell
$env:PORT = "8820"
npm.cmd start
```

Open the address printed in the terminal. In this example it ends in `:8820/magnum-opus`. Open a new PowerShell window to return to the default port.

**Media download failed.** Check that [the site](https://marcella.solutions/magnum-opus) is reachable. If it is down or the files changed, use a previously saved `media/` folder from the same version next to `package.json`. The ZIP includes the images. The voice clip is downloaded separately. See [the media guide](acceptance.md#медиафайлы) in Russian.
