<h1 align="center">Brink</h1>

<p align="center">A two-minute browser piece in which a line crosses a relief and the cut beneath it sounds.<br>Mikoto Miura, 2026. After a rule by Yuusuke Harada.</p>

<p align="center">
  <a href="https://mikotomiura.github.io/what-the-rule-leaves-open/"><img alt="Open the piece" src="https://img.shields.io/badge/open-the%20piece-a23a45"></a>
  <a href="https://mikotomiura.github.io/what-the-rule-leaves-open/recordings.html"><img alt="Recordings and audio" src="https://img.shields.io/badge/recordings-and%20audio-2b4c86"></a>
  <a href="LICENSE"><img alt="Code: MIT" src="https://img.shields.io/badge/code-MIT-2f6f9f"></a>
  <a href="LICENSE-art"><img alt="Piece, images and sound: CC BY 4.0" src="https://img.shields.io/badge/piece%2C%20images%20%26%20sound-CC%20BY%204.0-d66e28"></a>
  <a href="https://doi.org/10.5281/zenodo.25656289"><img alt="DOI 10.5281/zenodo.25656289" src="https://img.shields.io/badge/DOI-10.5281%2Fzenodo.25656289-1682d4"></a>
</p>

<p align="center"><b>English</b> | <a href="README.ja.md">日本語</a></p>

<p align="center"><a href="https://mikotomiura.github.io/what-the-rule-leaves-open/"><img alt="The piece at nine times its speed, without sound: ground appears behind a red line, a rift opens, the tops are cut off, dust settles, the relief is pressed down" src="media/piece.gif" width="720"></a></p>
<p align="center"><sub>The piece at nine times its speed, without sound.</sub></p>

> An abyss lying in the depths of the heart, and a fierce impulse with nowhere to go. The moment they are brought out into the world, they are mercilessly pared away by the outline called reality. I must grind my own body to powder to round off their sharpness, and force them into a shape this world can receive.

## See and hear it

| | |
|---|---|
| [The piece](https://mikotomiura.github.io/what-the-rule-leaves-open/) | Runs by itself for two minutes and begins again. Touch it: the line comes to your hand, the form gives way, a sound answers. Sound starts after the first touch. `f` for full screen. |
| [Recordings and six audio examples](https://mikotomiura.github.io/what-the-rule-leaves-open/recordings.html?lang=en) | The maker's words; the piece and the workbench as video; the sound of the cut under different choices. In English and Japanese, with a switch. |
| [The workbench](https://mikotomiura.github.io/what-the-rule-leaves-open/workbench.html?lang=en) | A test page on which the three choices below can be changed one at a time. |
| [An earlier version](https://mikotomiura.github.io/what-the-rule-leaves-open/alt/flow.html) | Begins with ten strips of relief, each with twice as many points as the one before. |

Every page is a single file and sends nothing over the network. A desktop browser with WebGL2 and floating-point render targets is needed; headphones, or speakers that reach low, are best. To run it offline, download the repository and open `index.html`.

## What the rule leaves open

The rule turns two coordinates of feeling, valence and arousal, into a relief. It does not say how many points to compute (the *grid*), whether to soften the places where the surface becomes infinitely steep (the *rounding*), or on what scale to write the heights (the *export*). Each of these changes what is seen and heard.

<p align="center"><img alt="Five states of the workbench: relief, one wave of the cut, particles and partials for grids of 32 and 1024 points, with rounding, and for the shallow surface on two height scales" src="media/choices.png" width="820"></p>

## Files

| | |
|---|---|
| `index.html`, `workbench.html`, `alt/flow.html`, `map.jsonld` | built by `python3 tools/build.py`; not edited by hand |
| `web/` | sources: `core.js` (relief and cut), `voice.js` (sound), `score.js` (order of events), `piece.html` (drawing) |
| `tests/` | `node --test tests/*.test.mjs` compares the piece with values made by the generator of the rule ([10.5281/zenodo.23681773](https://doi.org/10.5281/zenodo.23681773)) |
| `records/` | sounds and values of the workbench (`v0/`), counts of particles (`particle-check/`), the centroid of all partials and of the played ones (`band-centroid/`), the levelling of the wind (`levelling/`), two rejected endings (`endings/`) and other checks |
| `tools/` | recordings, audio examples and figures: `node tools/figures.mjs raw`, then `uv run --with matplotlib --with pillow --with numpy python tools/figures.py raw figures`. These need Chrome on macOS and ffmpeg |
| `media/` | recordings, audio examples and images |
| `concept.txt` | the text that accompanies the piece, in Japanese and English |

### Where the numbers in the report come from

| Number | File |
|---|---|
| Centroids and level differences for each grid, rounding and export (279 to 1416 Hz, 18.7 and 40.3 dB below) | `records/v0/values.json`, made by `node tools/render_wav.mjs <new name>` |
| Centroid of the played partials only (1416, 1230, about 1160 Hz) | `records/band-centroid/result.txt`, made by `run.mjs` beside it |
| Partials between 512 and 1024 points (54 dB or more below the strongest) and those folded back by the grid | `records/grid-limits/result.txt`, made by `run.mjs` beside it |
| Share of the surface that holds half of the particles (21.3, 1.9, 19.3 %) | `records/particle-check/result.txt`, made by `run.mjs` beside it |
| Fall of the wind when the relief is pressed down (16.5, 1.6 and 4.4 dB) | `records/levelling/result.txt`, made by `run.mjs` beside it |

Comments in the code are in Japanese.

## Versions

1.2.0 gives the piece its own title, *Brink* (Japanese: *ふち*, *fuchi*), and makes its motion smoother and its picture finer. Left to run by itself, it sounds the same as before. Versions 1.0.0 and 1.1.0 were released under the title *What the Rule Leaves Open*, which stays in the address of this repository and in the title of the report.

## How it was made

Miura set the theme, wrote the words, looked and listened, and decided what to keep. The code, the sound synthesis and the English translations were written with a generative AI system (Claude) at the author's direction; it also proposed forms for the scenes, computed the values and drew the figures; Codex was used to review code. The rule is by Yuusuke Harada ([10.21203/rs.3.rs-8696852/v1](https://doi.org/10.21203/rs.3.rs-8696852/v1)); its mathematics is studied in [10.5281/zenodo.23760676](https://doi.org/10.5281/zenodo.23760676).

## License and citation

Code: MIT (`LICENSE`). The piece as seen and heard, images, recordings, audio and texts: CC BY 4.0 (`LICENSE-art`). To cite, see `CITATION.cff`.
