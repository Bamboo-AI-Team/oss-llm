[![OpenAtlas by Zhuyue AI. Explore open-weight language models for inference and training.](docs/openatlas.svg)](https://oss-llm.zhuyue.io/)

<p align="center">
  <strong><a href="https://oss-llm.zhuyue.io/">Explore OpenAtlas ↗</a></strong> &nbsp; · &nbsp;
  <a href="https://github.com/Bamboo-AI-Team/oss-llm/releases/latest/download/OpenAtlas.html">Download offline</a> &nbsp; · &nbsp;
  <a href="README.zh-CN.md">简体中文</a> &nbsp; · &nbsp;
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

# OpenAtlas

**Which open-weight model fits your workload?** OpenAtlas brings model cards, architecture diagrams and task costs into one bilingual reference for inference and training engineers. Pick up to four checkpoints, compare their memory requirements, then follow the evidence back to the weights, config and paper.

The **25 December 2026** release includes **35 model cards**, **18 architecture walkthroughs** and **21 evaluations** from Artificial Analysis Intelligence Index v5.1.1. [See what changed →](https://oss-llm.zhuyue.io/#log)

## Explore in English or Chinese

OpenAtlas follows the first supported browser language and defaults to English. Switch with **中文 / EN** in the header. Your preference stays in this browser, including when you open the self-contained release offline. The home posters advance every three seconds. Pause them to read, or swipe to move between highlights.

1. Open [DeepSeek V4.1 Flash](https://oss-llm.zhuyue.io/#model/deepseek-v41-flash). Choose a layer and launch **Explore from this layer**. Jump to CSA2 to find the sources of shared KV, or Engram for conditional memory.
2. In [Kimi K3.1 Pro](https://oss-llm.zhuyue.io/#model/kimi-k31-pro), choose layer 93 and compare its retrieval path with KDA. The MoE grid highlights 16 of 896 routed experts. Positions illustrate the count. They do not represent a recorded token.
3. Compare inference weights against BF16 full training with AdamW in the same view. Change 4, 8 or 16-bit inference precision and per-GPU capacity. Estimates are ideal sharding floors before cache, activations and communication.

## Follow the open model community

[Trending](https://oss-llm.zhuyue.io/#trending) groups important releases, algorithms, architectures, people and tools. Each bilingual story explains why it matters and links to the original sources. Use Bamboo AI account preferences to opt into the news-day digest. [Deployment and editorial criteria](docs/trending.md)

Filter models by company using the publisher marks and names. Select a highlighted term such as KDA or DSA to read its Bamboo AI glossary entry and open the related lesson. The BF16 and AdamW combination in the calculator is a shared budgeting assumption. See the Kimi cards for the optimizer evidence.

## Watch the catalog grow

[![World map of open-weight models grouped by country. Each circle represents a checkpoint. Area shows total parameters and color shows the current Intelligence Index.](docs/evolution.svg)](https://oss-llm.zhuyue.io/#evolution/map)

[Play the release timeline](https://oss-llm.zhuyue.io/#evolution/map) or scrub to a specific date. The map covers the checkpoints in this catalog. Colors use a single evaluation snapshot across the entire replay. Gray means no matching score.

| View | What to look for |
| --- | --- |
| [Parameter bubbles](https://oss-llm.zhuyue.io/#evolution/size) | Toggle total and per-token active parameters. The area of each circle scales linearly with the selected count. |
| [Specification bars](https://oss-llm.zhuyue.io/#evolution/bars) | Compare context windows, total weights, active weights and layer counts. Submodules are labeled separately when the counting conventions differ. |
| [Architecture matrix](https://oss-llm.zhuyue.io/#evolution/links) | Select KDA and DSA together. Pick any matching row to find neighbors by Jaccard overlap of their architecture tags. |
| [Layer inspector](https://oss-llm.zhuyue.io/#model/kimi-k31-pro) | Select layers 91, 92 and 93 or use the arrow keys. See why the last two layers are both Gated DSA. Open a mechanism tag to play its diagram. |

## Start with an engineering question

| Question | Try this |
| --- | --- |
| Can I fit the weights on my GPUs? | Open [Kimi K3.1 Pro](https://oss-llm.zhuyue.io/#model/kimi-k31-pro), change precision and GPU capacity, then check how many parameters are active per token. |
| What happens as the prefix grows? | Compare [Kimi Delta Attention](https://oss-llm.zhuyue.io/#arch/kda) and [DeepSeek Sparse Attention](https://oss-llm.zhuyue.io/#arch/dsa). Move the context slider and inspect the retained state. |
| Which model should I benchmark first? | Filter the [catalog](https://oss-llm.zhuyue.io/#home) by country or architecture, then [compare](https://oss-llm.zhuyue.io/#compare) licenses, routing, inference and training notes side by side. |
| Is a hosted model worth the extra cost? | Open the [leaderboard](https://oss-llm.zhuyue.io/#rank). Compare individual tasks and adjust the budget to see the strongest recorded runs within it. |

## Follow one token through sparse attention

[![Three stages of DeepSeek Sparse Attention. An indexer scores twelve positions. The four highest scores select the keys and values used by attention.](docs/dsa.svg)](https://oss-llm.zhuyue.io/#arch/dsa)

The indexer scores the prefix. The main attention operation then reads a shortlist of keys and values. In this toy example it reads four of twelve positions. **That does not imply a threefold speedup.** The indexer, top-k selection and memory access still cost time. [Play the diagram](https://oss-llm.zhuyue.io/#arch/dsa) to explore the difference between prefill and decode.

On a phone, swipe the featured models or tap a diagram to play, pause, pinch to zoom and pan. Math is typeset with bundled KaTeX. The app works offline, including fonts and diagrams. External references require a connection. Favorites, comparisons and theme preferences stay in the browser.

## Run locally

With **Node.js 22+**, build a single HTML file using only Node's standard library.

```sh
git clone https://github.com/Bamboo-AI-Team/oss-llm.git
cd oss-llm
node scripts/build.mjs
```

Open `dist/index.html` directly, or start a local development server.

```sh
npm ci
npm test
npm run dev
```

Tests exercise every model and architecture, sorting, filtering, the comparison tray, KaTeX, budget and memory calculators, and touch gestures. Run `node scripts/illustrate.mjs` to regenerate the README illustrations from the same drawing functions used in the app.

## Query the catalog

[The JSON catalog](src/data.json) is readable without running the UI. For example, list the checkpoints that use DSA, ordered by release date.

```js
// Run with node --input-type=module in the repository root.
import { readFileSync } from 'node:fs'
const atlas = JSON.parse(readFileSync('src/data.json', 'utf8'))
console.table(atlas.models
  .filter(m => m.arch.includes('dsa'))
  .sort((a, b) => b.date.localeCompare(a.date))
  .map(m => ({
    model: m.name, released: m.date, totalB: m.total,
    activeB: m.active, contextTokens: m.context, license: m.license
  })))
```

### Reading the numbers

- **Memory.** Total parameters drive weight storage. Active parameters describe the computation path. Budget separately for KV cache, activations, workspace, sharding and optimizer state before sizing a cluster.
- **Popularity.** Downloads cover a rolling 30-day window. Likes are a snapshot. Each card records the original [Hugging Face](https://huggingface.co/models) repository and its own observation date.
- **Scores.** The [Artificial Analysis leaderboard](https://artificialanalysis.ai/leaderboards/models) is compared within one [index version](https://artificialanalysis.ai/methodology/intelligence-benchmarking). Check reasoning mode, task version and API cost per task. Publisher benchmarks remain on individual cards. Missing values are unknown.
- **Licensing.** Check the original license for the exact checkpoint before serving it or training derivatives. Access to weights alone tells you little about redistribution rights.

## Find your way around the source

| Area | Files |
| --- | --- |
| Records, evidence and change history | [data.json](src/data.json) · [contribution guide](CONTRIBUTING.md) |
| Layout and interactions | [template](src/index.html) · [styles](src/styles.css) · [views](src/views.js) · [navigation](src/navigation.js) |
| Interactive illustrations | [SVG primitives](src/diagrams.js) · [math](src/math.js) · [carousel](src/carousel.js) · [viewer](src/viewer.js) |
| Build and validation | [bundler](scripts/build.mjs) · [UI tests](test/atlas.test.mjs) · [CI](.github/workflows/check.yml) · [live check](scripts/verify.mjs) |

### Deploy your own copy

Any static host can serve `dist/`. On Cloudflare Pages, connect your fork, select the production branch, use `node scripts/build.mjs` and set the output directory to `dist`. Choose a unique project name in [wrangler.jsonc](wrangler.jsonc). All routes use hash fragments, so deep links work on static hosts. `npm run verify` checks the Zhuyue deployment against the local build. Change the URL in [the verifier](scripts/verify.mjs) for your own deployment.

## Contribute

[Suggest a correction](https://github.com/Bamboo-AI-Team/oss-llm/issues/new) with the checkpoint, disputed field and primary source. To add a model or mechanism, follow the [data and diagram guide](CONTRIBUTING.md). Contributions in English and Chinese are welcome.

Published by [Zhuyue AI](https://zhuyue.io/) · [MIT license](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)
