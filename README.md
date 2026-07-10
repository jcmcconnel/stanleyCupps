# The Hitch-hiker's Guide to the Office: Quest for the Printer

A standalone LucasArts-style point-and-click adventure for **Windows**.

**Player:** Stanley Cupps — new intern at Aurorabis Ventures  
**Goal:** Find a printer, print the quarterly report, deliver it to the CEO.

## Play (Windows)

1. Install [Node.js](https://nodejs.org/) (LTS) if needed.
2. Double-click **`play.bat`**, or from this folder run:

```bat
node server.js
```

3. Open **http://127.0.0.1:8765/** in your browser.

No build step. No npm install required.

## How to play

- Choose a **verb** (Walk, Look, Pick up, Use, Talk to), then click a hotspot in the scene.
- Click inventory items to select them, then **Use** on a target.
- Scrollable rooms: walk toward the edges of Cubeville / the street.
- Act 2: wait for the **WALK** sign (or click the walk sign), then use the **crosswalk**. Jaywalking always fails.
- After printing the report, click **Return to Office** to deliver it.

## Acts

1. **Coffee Pot Chaos** — Cubeville + Break Room; bribe the Angry Woman with coffee.
2. **Don't be Chicken** — Cross the street to Dinkdos (closed since 2014).
3. **An Electric Personality** — Cardboard house, sparking cable, printer, CEO reveal.

## Tests

```bat
node tests/run-tests.js
```

Exercises the shipped `game/engine.js` puzzle logic for Acts 1–3 (no GUI).

## Project layout

| Path | Role |
|------|------|
| `index.html` | Game shell |
| `game/content.js` | Story, hotspots, dialogue |
| `game/engine.js` | Pure inventory / puzzle / act state |
| `js/main.js` | Browser UI input loop |
| `js/render.js` | Canvas scenes |
| `server.js` | Local static server |
| `play.bat` | Windows launcher |
| `tests/run-tests.js` | Automated progression tests |
