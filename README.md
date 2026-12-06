# Smart Ticker — frontend source

The Smart Ticker page (`files/app/index.html` in the 2.5.3 setup package) split into source files, with a build
that puts them back together. No framework and no dependencies: Node 20 or later is all it needs.

Built from the shipped 2.5.3 page. An unchanged tree builds a page that is byte-for-byte the shipped one
(`build/baseline.json` holds its SHA-256), so the split itself changes nothing in the app.

## Commands

| Command | What it does |
|---|---|
| `npm run build` | Writes `dist/app/index.html` |
| `npm run check` | Builds, parses every script, reports files that are not included, compares with the 2.5.3 baseline |
| `npm test` | Build tests (`tests/`) |
| `npm run serve` | Serves `dist/app` on `http://127.0.0.1:4173/` (without the launcher the page shows its sample data) |

## Layout

```
app/
  index.html      page shell; each "<!--#include path-->" line is replaced by that file
  styles/         CSS, in page order
  templates/      one HTML template per screen (watch, portfolio, auctions, reports, scanner, chart, ...)
  core/           runtime, template engine, window.STS core, signed-in user, health log, API guard
  screens/        the ten screens of the base app (one file each) and their theme CSS strings
  market/         DFN market data, Tadawul classification, market windows, names, daily history
  chart/          Pro Chart, drawing tools, indicators, smart chart
  script/         PRO Script formula builder additions
  scanner/        scanner accuracy and speed
  windows/        floating windows and panels
  ui/             tabs and theme, display settings, menu order, screen fit, ticker tape
  excel/          Excel live link and exports
  cloud/          Firebase link (heartbeat, config, commands, paper-trading wallet)
  i18n/           remaining Arabic text
assets/           icons copied next to the page by the installer
build/            build.mjs, serve.mjs, baseline.json
tests/            node --test
```

## Rules

- **Load order is the order of the include lines in `app/index.html`.** Scripts are plain scripts, not ES modules
  yet: the numbered modules (`00-…` to `99-…`) patch what earlier ones define, so they must stay in number order.
- **LF line endings only.** The build stops on CRLF (`.gitattributes` keeps git from converting).
- A new file must be added to `app/index.html`; `npm run check` fails on a file that is not included.
- After the first intended change `npm run check` says "differs from shipped 2.5.3". From then on review the
  diff of `dist/app/index.html` instead, and update `build/baseline.json` at each release.

## Not in this tree

The launcher (`SmartTradeStation.exe`, Go), the setup program, the Firebase server and its rules are not here:
only their compiled or deployed forms exist in the setup package. To ship a build, copy `dist/app/index.html`
over `files/app/index.html` and rebuild the setup program, the two zips in `For IT` and `SHA256SUMS.txt`.
