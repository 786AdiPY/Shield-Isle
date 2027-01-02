# Sword Isles, installable version

This folder is the whole game. It needs no game server and no build step. It only has to be served over HTTPS, because browsers refuse to install an app from a file on disk.

## Put it online

**Netlify (quickest).** Open app.netlify.com/drop and drag this folder onto the page. You get an HTTPS address.

**GitHub Pages.** Copy the contents of this folder into a repository. In Settings, Pages, choose the branch and the folder. GitHub Pages serves from the top of a branch or from `/docs`.

**Any other static host** works too. All paths are relative, so a subfolder is fine.

## Install it

- **Android, Windows, Mac, Linux (Chrome or Edge):** open the address and tap "Install the game" on the title screen.
- **iPhone and iPad (Safari):** tap Share, then "Add to Home Screen".

After the first visit the game opens and plays without a connection. Saves stay on the device.

## Try it on your computer first

Run `npx serve` in this folder and open the address it prints. Browsers treat localhost as secure, so installing works there. On a phone you need the HTTPS address.

## Play together on one Wi-Fi

Up to four players, one war. One computer is the host, everyone else needs only a browser.

1. Install Node.js 18 or newer from https://nodejs.org on the computer.
2. On Windows, open `play-on-wifi.bat`. Anywhere else, run `node play-on-wifi.mjs` in this folder.
3. On that computer open `http://localhost:8080` and press "Play on this Wi-Fi". The first one in is the host.
4. On the phones, on the same Wi-Fi, scan the square on the host's screen or type the address shown beside it. Press "Play on this Wi-Fi".
5. Everyone picks a kingdom. The host picks the map and starts.

The host's browser runs the war, so keep that window open. If the phones cannot reach the address, allow Node.js through the firewall for private networks. Guest Wi-Fi networks often keep devices apart, use the normal one.

If a player drops out, the computer leads his kingdom until he opens the address again.

## Updating

Upload the new files over the old ones, always including `sw.js`. Its version number changes with every build. Players get the new version in the background, and it takes over the next time they are on the title screen.
