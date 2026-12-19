# Docker acceptance checks

[Русский](containers.md) · [Run locally](setup.en.md) · [Back to README](../README.en.md)

Use `npm start` to run the site. The following checks are for anyone who needs more than one Surgut.

## Requirements

Use Node.js 20 or later, npm and Docker with Buildx and a local Linux engine. Check `docker info` and `docker buildx version`. All images target `linux/amd64`. ARM hosts need x86-64 emulation. Native ARM is outside this test.

Run commands from the repository root. In Windows PowerShell use `npm.cmd` in place of `npm`. The host does not need the project dependencies installed.

## Select distributions

```sh
npm run test:linux -- debian
```

```sh
npm run test:linux -- arch fedora mint
```

Choose any combination from the [image list](../tests/linux/images.json). The names are `ubuntu`, `debian`, `fedora`, `arch`, `kali`, `mint` and `parrot`.

## All seven

```sh
npm run test:linux
```

The first run downloads images and npm packages. The full Parrot Security image alone is about 5.9 GB compressed. Allow extra space for unpacking and the local Docker cache. Docker keeps the images and cache after the run.

## Scope

The [Dockerfile](../tests/linux/check.Dockerfile) prepares a package cache from `package-lock.json` in a separate stage. Each distribution uses the same Node.js 22.24.0 binary from the official Node image. The images are pinned by SHA-256 digest. The checks do not install Node through the distribution's package manager.

Each target runs as an unprivileged user without external network access. It runs `npm ci --offline`, builds both HTML files and performs [13 checks](../tests/compiler.test.cjs) covering compilation, media and HTTP. A [separate test](../tests/linux/start.test.cjs) runs `npm start` and compares the local server response with `dist/index.html`.

The suite generates temporary media fixtures and a weather snapshot. No host port is exposed. For browser and visual checks see the [acceptance guide](acceptance.md) in Russian.

The Mint development image `linuxmintd/mint22.3-amd64` includes Mint packages and the Zena repository. Its `/etc/os-release` identifies the base as Ubuntu 24.04. The check does not exercise Cinnamon or a desktop installation.

## Results

The runner prints a table and exits with a nonzero code on failure. Each run creates a fresh `reports/linux/run-…/summary.json` listing the systems, versions, image digests and outcomes. The verification stage runs again even if cached. Reports stay local.
