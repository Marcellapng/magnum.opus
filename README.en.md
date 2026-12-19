# Magnum Opus

**Tishina® Studio of Minimalism**

[Visit the studio](https://marcella.solutions/magnum-opus?utm_source=github&utm_medium=referral&utm_campaign=magnum_opus&utm_content=readme_en) · [Source](src/) · [Русский](README.md)

Someone said this work should be passed down from generation to generation. I haven't been able to renew the domain for that long *yet*.

Here is the source.

[![Magnum Opus — the worst website on the still-living internet](docs/cover.png)](https://marcella.solutions/magnum-opus?utm_source=github&utm_medium=referral&utm_campaign=magnum_opus&utm_content=readme_en_preview)

Years ago I came across a landing page that collected every sales cliché of its time. I lost the link. Years later, in the middle of a debate about AI replacing designers, I remembered that page and came up with Tishina in one night.

I made the site with AI. I picked Butyrka myself. For some reason I feel the need to clarify that.

[Behance case study](https://www.behance.net/gallery/260110349/Magnum-Opus-duel-dvuh-estetik) · [Discussion on Threads](https://www.threads.com/@marcella.solutions/post/DhBtprhkijs)

The client runs on nine [YoptaScript](https://yopta.space/) modules compiled to vanilla JavaScript. The studio offers a poster generator, a [lipstick Easter egg](src/egg.yopta) and hourly weather for Surgut.

Please leave Butyrka on the soundtrack. A small circle of aesthetes selected this timeless recording. One of them still wants it louder.

**Motion and flashing lights.** Enable reduced motion before opening if needed. “Унять хаос” pauses motion. “Унять свагу” stops the music.

## Run locally

[Setup for macOS, Windows and seven Linux distributions](docs/setup.en.md)

Unzip the repository. Open a terminal in the folder containing `package.json`. You need Node.js 20 or later, npm and an internet connection for the first run.

```sh
npm start
```

Open [the local studio](http://127.0.0.1:8813/magnum-opus). Press Ctrl+C to stop the server. If dependencies are missing on a fresh checkout, the launcher installs locked packages with lifecycle scripts disabled. It combines the 13 images in [assets](assets/) with the wolf’s voice from the public site and verifies all 14 files against [SHA-256 digests](tests/media.json). It does not execute downloaded page scripts. Subsequent runs reuse the local files.

Keep `media/` for offline builds. With dependencies and media in place, set `OFFLINE=1` to disable server updates. The self-contained `dist/portable.html` includes snapshot data. SoundCloud still needs a connection. Local builds do not send analytics to Yandex.

## Compatibility

| System | Verification |
| --- | --- |
| Windows | Started from the ZIP and ran `npm test` |
| macOS | Startup confirmed. The new trackpad gesture still needs a check on a Mac |
| Ubuntu 24.04 LTS | Tested in Docker |
| Debian 13 | Tested in Docker |
| Fedora 43 | Tested in Docker |
| Arch Linux | Tested in Docker |
| Linux Mint 22.3 | Tested in the Mint build environment based on Ubuntu 24.04 |
| Kali Linux Rolling | Tested in Docker |
| Parrot Security 7.5 | Tested in Docker |

All 14 build, startup and HTTP checks passed in each of the seven containers with Node.js 22.24.0 on Linux x86-64 and test media. I tested Chrome and WebKit separately on Windows.

[Repeat the checks](docs/containers.en.md)

## Scaling

One computer is sufficient at this stage.

## Acceptance

After ten clicks on “Сделать дороже” the visitor should owe the studio 30,000 rubles. Solvency at this stage is a regression.

Open the chat and the wolf will pick up. If your question requires no answer, wait for him to hang up.

Swipe left over the poster with two fingers on a trackpad, drag it left with the mouse or swipe left on a phone. You have three attempts to spot the fake lipstick. With a keyboard, Tab to the poster and use → and ←.

The page accepts no orders or payments. Advertising space is available [below the Surgut forecast](https://marcella.solutions/magnum-opus#surgut). All 88 × 31 pixels of it.

```sh
npm ci --ignore-scripts
npx playwright install chromium webkit
npm run test:ci -- --chromium
npm run test:ci -- --webkit
```

These checks use stand-in assets. With the original media available, run `npm test`, `npm run test:browser` and `npm run test:limits`. Append `-- --webkit` to either browser command for WebKit.

See [planned work](docs/issues/README.md) and [contribution guidelines](CONTRIBUTING.md) in Russian. Please describe what changed, how to test it and whether the situation could have been avoided. Merging a pull request does not deploy the site.

## Known issues

It works on my machine.

To investigate further, I asked for the V8 source code. [They sent it](https://github.com/v8/v8).

I was counting on that buying me a little time.

<img src="docs/support.jpg" width="188" alt="A power strip trying to plug itself in">

*Fig. 1. Technical support wiring diagram.*

**If the PNG download fails**, select “откройте картинку” below “Скачать PNG”. Long-press the poster on mobile or right-click it on desktop and save the image. If that fails, report your browser version, OS and the steps you took.

## License

[MIT](LICENSE) covers the project code and documentation. Images, animations, audio and third-party services are separate. See [media credits](docs/MEDIA.md).

[Other work by Marcella](https://marcella.solutions/?utm_source=github&utm_medium=referral&utm_campaign=magnum_opus&utm_content=readme_en_portfolio)
