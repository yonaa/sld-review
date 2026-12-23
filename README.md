# SLD Review

Clickable demo of a review tool for an AI symbol detector on electrical single-line diagrams (SLDs), in the Time Blocking style: dark and light, teal outline buttons, Libre Franklin and Tomorrow.

**Demo data.** Lintas Daya Grid, its substations, feeders, people and detections are fictional. The drawings are generated in the browser, not real plant.

Live: https://yonaa.github.io/sld-review/

## What it does

| Page | What it shows |
| --- | --- |
| Drawings | Eight substation SLDs with review status, detections found and left to check. Import an image to label by hand. |
| Review | The drawing with a coloured box per detection and a list beside it. Confidence threshold slider, class and status filters, mark each one correct / not a symbol / change class (picker with real symbols and part codes), add a missed symbol by clicking the drawing, bulk-accept high confidence, undo, keyboard J K A R C, zoom and fit, export CSV, JSON or an SVG with boxes. |
| Analyzer | Model results from reviewer decisions: precision and recall per class, confidence of right and wrong detections, a suggested threshold, the most common mix-ups, who reviewed what. |
| Symbol library | The 13 classes with symbol, part code, meaning and how often each appears. |

## Data library (`src/data.js`)

Seeded, so every load is the same. Each substation is laid out from a few numbers (line bays, transformers, feeders, GIS or not, CVT or surge arresters) into symbols, wires and labels. The detector output is simulated from that truth: most symbols right, some read as a look-alike class (VT/CVT, disconnector/earthing switch, CT/relay…), small symbols missed more often, false hits on text, doubled boxes on transformers. Three drawings are fully reviewed, one half, four not started.

## Build and test

```sh
./build.sh        # src/* -> index.html (single file)
node smoke.js     # jsdom smoke test
```

claude.ai artifact: https://claude.ai/artifact/MdT5sr4Tpxs68KvmFrAuNL (slug a70d9fb1-b555-41c8-8e1b-45e8e71fe5dd). Republish index.html there after every push. Download buttons do nothing inside the artifact viewer; Copy works there.

## Spacing

Comfort or Compact, in the same menu as the theme. Compact is the default with a mouse on a wide window; touch screens start on Comfort and phones always use it. Test: `node smoke-density.js`.
