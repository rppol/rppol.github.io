# rppol.github.io

My portfolio. Scrolling takes each project apart, and between projects the picture breaks into its own pixels and becomes the next one. Each project also has a small working version of its main idea.

It is plain HTML, CSS and JavaScript, with no library and no build step:

```sh
python3 -m http.server 8000
```

| File | What it does |
| --- | --- |
| `film.js` | The scroll film: photo layers and about 46,000 points on one WebGL 2 canvas |
| `main.js` | The text that goes with the film, and the six demos |
| `assets/film` | The layers, with smaller copies for phones in `s/` |

With reduced motion, or without WebGL 2, the page shows still pictures with the same text.

The product pictures are generated with an image model and cut into layers. The LORA screens and clip frames are real screenshots. The numbers in the Cybertron simulation come from its [measurements](https://github.com/rppol/cybertron/blob/main/docs/tuning.md), and `assets/intents.json` is a naive Bayes model trained on the data of [alBERT](https://github.com/rppol/alBERT). The font is Archivo, under the Open Font License.
