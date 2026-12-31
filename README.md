# Twelve Grapes

At midnight on New Year's Eve, Spain eats one grape on each of the twelve chimes. Paquito, a hamster, watched my whole year. Feed him a grape on every bell and he tells you one true thing about each month of 2026, with more and more grapes in his cheeks.

By August you will need the subtitles. The subtitles do not help.

## Play

**https://twelve-grapes.ceja-pontejos.workers.dev** (turn the sound on)

It is a static site with no build step. To run it yourself, serve the folder and open it:

```
python -m http.server 5630
```

Click, tap or press space on every bell. A month you miss dries into a raisin. After midnight the grapes sit on the clock: pick one to read what he was trying to say.

**Give him your year** writes twelve lines of your own into a link. They live in the part of the address after `#`, which browsers do not send to the server.

Add `?q=low` or `?q=high` to force the graphics quality.

## How it works

| File | What it does |
| --- | --- |
| `js/year.js` | The twelve memories, the function that garbles speech by number of grapes, and the link format |
| `js/hamster.js` | The hamster: shell fur, a body deformed on the processor, and cheeks that grow by volume with a lump for each grape |
| `js/stage.js` | Square, clock, table, grapes, cat, fireworks and confetti |
| `js/look.js` | Light from the square for everything shiny, the reflection in the tray, shadows and woven linen |
| `js/game.js` | The broadcast: bells, timing of the jokes, midnight and the archive |
| `js/sound.js` | Sound, and the filter that muffles him as he fills up |
| `js/main.js` | Renderer, camera and automatic resolution |

One number, how full his cheeks are, drives the shape of the face, the filter on his voice, and the width and weight of the subtitle font.

## Credits

- [three.js](https://threejs.org) (MIT), in `vendor/`
- [realistic](https://github.com/Haoming9527/realistic) by Haoming9527 (MIT), in `vendor/realistic/`: the brass, silver and stone, the contact shadows, and the advice on looking at photographs first
- [Anybody](https://github.com/Etcetera-Type-Co/Anybody) typeface (SIL Open Font License), in `fonts/`
- Voices, sound effects and music generated with ElevenLabs
- Built with Claude Code
