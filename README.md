# Mini Játékok

Telefonra méretezett webalkalmazás: Darts 301, Amőba, Négy a sorban. Nincs build lépés.

## Feltöltés GitHubra (GitHub Pages)
1. github.com → **New repository** (legyen *Public*), pl. `mini-jatekok`.
2. **Add file → Upload files**, húzd be az összes fájlt (a mappát ne, csak a tartalmát), majd **Commit changes**.
3. **Settings → Pages → Source: Deploy from a branch**, Branch: `main`, mappa: `/ (root)`, **Save**.
4. Pár perc múlva él: `https://FELHASZNALONEVED.github.io/mini-jatekok/`

## Kétjátékos mód
Az egyik telefonon: Games → **Szoba létrehozása**. A másikon írjátok be az 5 jegyű kódot, vagy küldjétek el a meghívó linket.

- A kapcsolat WebRTC-vel megy (PeerJS ingyenes nyilvános szervere párosítja a telefonokat), ezért internet is kell.
- Egy weboldal nem látja, ki van még a Wi-Fi-n, ezért kell a kód. Más hálózatról is működhet.
- Vendég- vagy iskolai Wi-Fi néha tiltja az eszközök közti kapcsolatot.
- Ha az egyik telefon lezárja a képernyőt, a kapcsolat megszakadhat; ilyenkor hozzatok létre új szobát.

## Új menüpont
Az `index.html`-ben cseréld le az egyik `Coming soon` gombot.
