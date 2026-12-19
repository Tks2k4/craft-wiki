---
title: Install and update
description: Install StencilCraft Developer Builds on Windows, macOS, Linux or FreeBSD, or build from source.
sidebar:
  order: 2
---

:::note[Developer Builds only for now]
StencilCraft has not cut a stable release yet. Signed nightly **Developer Builds** are published on [GitHub Releases](https://github.com/storytold/stencilcraft/releases) and available through ArtCraft Launcher.
:::

## With ArtCraft Launcher

[ArtCraft Launcher](https://github.com/storytold/craft-launcher) installs, updates and opens every app in the Craft App Suite, including StencilCraft Developer Builds. It picks the right package for your operating system and processor and notifies you when a new build is ready.

Download it from its [latest release](https://github.com/storytold/craft-launcher/releases/latest), switch to **Developer Builds** (nightlies), and press **Install** on StencilCraft's card.

## By hand

All builds are listed on StencilCraft's [GitHub Releases](https://github.com/storytold/stencilcraft/releases) page. In the file names below, `<ver>` is the version tag without the leading `v`. `SHA256SUMS.txt` lists a SHA-256 checksum for every file.

The assets vary by build. The [December 19 nightly](https://github.com/storytold/stencilcraft/releases/tag/v0.1.0-nightly.20261219.50427382449.1.gb6ba5e4bf550) uses the names below. If you need `stencilcraft-cli` and your package only includes the editor, [build the CLI from source](#build-from-source).

### Windows

Download `stencilcraft-<ver>-windows-x86_64-nightly.zip` for a 64-bit Intel or AMD PC. Extract the whole archive, then run `stencilcraft.exe` from the extracted folder.

### macOS

Choose **Apple menu › About This Mac** to check your processor. Download the matching ZIP, unzip it and drag the app into **Applications**.

| Mac | Nightly archive |
| --- | --- |
| Apple silicon (M series) | `stencilcraft-<ver>-macos-aarch64-nightly.zip` |
| Intel | `stencilcraft-<ver>-macos-x86_64-nightly.zip` |

### Linux

| Format                  | File                                            | Notes                                         |
|-------------------------|-------------------------------------------------|-----------------------------------------------|
| AppImage                | `stencilcraft-<ver>-linux-x86_64.AppImage`      | Runs on most distributions; no install needed |
| Flatpak                 | `stencilcraft-<ver>-linux-x86_64.flatpak`       | Install with `flatpak install --user <file>`  |
| Debian, Ubuntu          | `stencilcraft-<ver>-linux-x86_64.deb`           | Install with `sudo apt install ./<file>`      |
| Fedora, RHEL, openSUSE  | `stencilcraft-<ver>-linux-x86_64.rpm`           | Install with `sudo dnf install ./<file>`      |
| Arch Linux              | `stencilcraft-<ver>-linux-x86_64.pkg.tar.zst`   | Install with `sudo pacman -U <file>`          |
| Tarball                 | `stencilcraft-<ver>-linux-x86_64-nightly.tar.gz`        | Unpack anywhere                               |

On ARM64, look for `aarch64` in the package name.

### FreeBSD

FreeBSD 15.1 or later is required. FreeBSD 14.x is not supported.

Download `stencilcraft-<ver>-freebsd-x86_64.tar.gz` (or `freebsd-aarch64` for ARM64) and unpack it.

## Build from source

StencilCraft builds with Rust 1.95 or newer. The Linux desktop build also needs graphics and D-Bus development headers. On Debian or Ubuntu, install them before building the editor.

```bash
sudo apt install pkg-config libxkbcommon-dev libwayland-dev libx11-dev libxrandr-dev libxi-dev libgl1-mesa-dev libdbus-1-dev
```

Clone the repository and run the editor.

```bash
git clone https://github.com/storytold/stencilcraft.git
cd stencilcraft
cargo run --release --locked -p stencilcraft
```

To build the headless CLI as well:

```bash
cargo build --release --locked -p stencilcraft-cli
```

The binary is in `target/release/` under the repository directory. Run it from there or add that directory to your shell’s `PATH`. On Windows the executable is `stencilcraft-cli.exe`.

## Update

Use the same installation method when updating.

For a source build, open the existing checkout. On a clean `main` branch, run `git pull --ff-only` and then `cargo build --release --locked -p stencilcraft -p stencilcraft-cli`. This refreshes both binaries in `target/release/`. For a CLI-only installation, use `cargo build --release --locked -p stencilcraft-cli` after pulling. If you copied a binary elsewhere, replace that copy too.

- **ArtCraft Launcher**: notifies you when a new build is out and updates StencilCraft in place.
- **macOS app, `.deb`, `.rpm`, Arch package**: install the newer package over the existing one.
- **AppImage, Flatpak, tarball, portable zip**: download the new build and replace the old one.

## Uninstall

- **Windows**: open **Settings › Apps**, find StencilCraft and choose **Uninstall**. For the portable zip, delete its folder.
- **macOS**: move **StencilCraft** from **Applications** to the Trash.
- **Linux**: remove the package with your package manager, run `flatpak uninstall ai.storyteller.stencilcraft` for the Flatpak, or delete the AppImage or unpacked tarball.

Your `.stencilcraft` documents are not removed.
