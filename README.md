<div align="center">

# 🩺 Clinic Finder

**Type a city. Get the clinics worth emailing.**

A Windows app that searches Google in your own Chrome, visits each clinic's website, and hands you a sorted list of emails for primary care clinics in Southern California.

`Version 5.5.2` · `Windows` · `Southern California` · `All rights reserved`

[I just want to use it](#-for-everyone) · [I write code](#-for-developers) · [License](LICENSE) · [Terms](TERMS.md) · [Privacy](PRIVACY.md)

<img src="docs/screen.png" alt="Clinic Finder showing a list of clinics that are ready to email" width="820">

<sub>The clinics in this picture are made up.</sub>

</div>

> [!IMPORTANT]
> You can read this code, but you need **written permission** to use it, copy it or build on it. See the [license](LICENSE).

---

## 🧭 What it does

Imagine an assistant who googles "family medicine in Walnut", opens every result, looks for an email, checks the address is nearby, and writes down why each clinic did or didn't make the list. That is this app.

```mermaid
flowchart LR
  A([You type a city]) --> B[Search Google and Maps]
  B --> C[Open each website]
  C --> D[Check social pages and the state Medi-Cal list]
  D --> E{Sort}
  E --> F([✅ Ready])
  E --> G([🔎 Check first])
  E --> H([📁 Already yours])
  E --> I([🗑️ Removed])
```

| List | What it means |
| --- | --- |
| ✅ **Ready** | A nearby primary care clinic with an email that looks like its own |
| 🔎 **Check first** | Something is unclear, and the app tells you what |
| 📁 **Already yours** | It is in the leads file you loaded |
| 🗑️ **Removed** | Dentists, hospitals, directories and so on, each with a reason |

---

## 👋 For everyone

No coding needed. You need a Windows PC, Google Chrome, and permission from the owner to use the app.

**1. Let the app use your Chrome**

Copy this into Chrome's address bar and press Enter, then tick **Allow remote debugging for this browser instance**:

```
chrome://inspect/#remote-debugging
```

> [!WARNING]
> While that box is ticked, a program you allow can control your Chrome, including accounts you are signed in to. Only click **Allow** for Clinic Finder, and untick the box when you finish.

**2. Open the app**

Double-click **Clinic Finder 5.5.2**. Keep the black window open while it works. If Windows warns you, check the file came from the owner before you run it.

**3. Load your leads file** *(optional)*

Press **Load my leads file** and pick an Excel (.xlsx) or .csv file. Clinics in it go to *Already yours*. The app only reads the file.

**4. Search**

Type one or more cities, pick a distance, and press **Search**. Click **Allow** when Chrome asks.

**5. Download**

Open a list and press **Download this list**. It opens in Excel.

<details>
<summary><b>Something isn't working</b></summary>

| You see | Do this |
| --- | --- |
| "Tick Allow remote debugging" | Do step 1 again. Chrome forgets it when it restarts |
| "Google is asking you to confirm you are a person" | Answer it in Chrome. The app makes a sound, waits, then carries on |
| "Not found in Southern California" | Check the spelling, or type the ZIP code |
| "Google pages could not be read" | Close other heavy tabs and search that city again |
| Clinics you never want to see | Add them to `never show.txt` in the *Clinic Finder 5.5 data* folder |

</details>

---

## 🛠 For developers

Plain JavaScript on [Bun](https://bun.sh), with one dependency. It drives Chrome over the DevTools Protocol and serves its own screen on `127.0.0.1`. You need the owner's permission to run or change it.

```bash
bun install
bun test
bun run build     # out/Clinic Finder 5.5.2.exe
```

| File | Does |
| --- | --- |
| `src/engine.js` | Runs the searches, reads websites and social pages, sorts results |
| `src/fit.js` | Decides which clinics and emails to keep |
| `src/place.js` | Reads addresses and measures distance |
| `src/known.js` | Reads a leads file (.xlsx or .csv) |
| `src/browser.js` | Talks to Chrome |
| `src/core.js` | Helpers for links, emails and phone numbers |
| `src/main.js`, `src/ui.html` | Settings, saved files, local server and screen |
| `src/zips.json` | California ZIP codes |

**Good to know**

- **One tab for Google.** `steady()` gives a frozen page a fresh tab and tries again, so one bad page can't end a search.
- **Social pages go last.** Facebook and Instagram are heavy, so they never load beside Google.
- **Doubt is not deletion.** `doubts()` sends unclear clinics to *Check first* with the reason.
- **Tests use a fake browser.** `test/engine.test.js` freezes pages on purpose and needs no internet.
- **Human checks are for humans.** The app pauses and waits. Changes that try to get around them are not welcome.

See the [changelog](CHANGELOG.md) for what changed and [third-party notices](THIRD-PARTY.md) for the parts made by others.

---

## 📜 The rules

- **[License](LICENSE):** all rights reserved. Ask before you use it.
- **[Terms and conditions](TERMS.md):** what you agree to when you use it.
- **[Privacy policy](PRIVACY.md):** what stays on your PC and what is sent where.

Want permission, or found a problem? [Open an issue](../../issues). Issues are public, so don't post clinic lists or personal details.
