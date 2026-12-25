# Prism Letter

[Open Prism Letter](https://peterkuo.github.io/prism-letter/) · [All Web Apps](https://peterkuo.github.io/webApps/)

A quiet optical stationery card for iPhone, iPad, Android phones and tablets, and desktop browsers. Write 1–3 short lines into a URL hash fragment (`#m=...`) and send the link. Your reader tilts their phone or glides a finger across thick matte cotton paper to steer a soft prism dispersion beam — the hidden ink reveals itself only where the light falls.

## Privacy and link storage

- **Zero uploads**: Your note lives exclusively inside the URL fragment (`#m=...`), which browsers never transmit to static web servers.
- **No account, no external CDN**: Every asset (including the procedural cotton-paper canvas texture and icons) runs locally in the browser.
- **Poetic obfuscation, not encryption**: Anyone holding the link can inspect the fragment or switch Light mode to **Lit**. Do not put passwords or sensitive secrets in a letter link.

## Features

- **Optical reveal**: Real DOM text revealed through a synchronized radial mask and a Canvas2D chromatic dispersion beam (soft amber, rose, cyan, and violet fringes plus delicate sunlit dust motes).
- **Procedural cotton paper**: Three archival paper tones (**Cotton**, **Washi**, **Mist**) synthesized on canvas without external images.
- **Controls**: Touch/mouse glide, optional mobile **Tilt** (`DeviceOrientationEvent`, HTTPS required with iOS permission flow), keyboard arrow nudging, and Light mode cycling (**Prism** → **Wide** → **Lit** for full reading and native text selection/copying).
- **Share & compose**: Write 1–3 lines (up to 240 characters), preview the live `#m=...` link, seal it onto the paper, or share via the native share sheet / clipboard with Undo clear.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/prism-letter/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments (`#m=...`), user input and actions. Local previews, offline launches and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it. Both modes can use their last complete copy offline.

With the page focused, use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone single-file copy that stays on the downloaded version even online.

For iPhone and iPad, use Safari’s Share menu and **Add to Home Screen**. For Android phones and tablets, open Chrome’s menu and choose **Install** or **Add to Home screen**.

Automatic uses the browser’s primary language or English if unsupported. All 18 interface languages are included. Only the language preference is saved locally.

## Version history

Open Help (`?`) and expand **Version history** while online to open or download archived older releases in isolated tabs.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Open [the local preview](http://127.0.0.1:4173/). All 18 localized directory names are defined in `tools/directory-names.json`. On an authorized release on clean `main`, `node tools/publish.mjs` verifies the preview version, archives any prior published release, pushes to `origin/main`, and syncs the shared public directory.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
