# Contributing to OpenAtlas

Small, sourced corrections are welcome. Open an [issue](https://github.com/Bamboo-AI-Team/oss-llm/issues/new) or send a pull request. Include the exact checkpoint, the old and new values, the date you checked them, and a direct link to the evidence. Write UI copy in Simplified Chinese. English and Chinese are both welcome in discussion.

## Add or update a checkpoint

Edit [src/data.json](src/data.json). Use a nearby record of the same model type as a starting point. Keep stable IDs so bookmarks and links continue to work.

| Fields | Meaning and evidence |
| --- | --- |
| `id`, `name`, `org`, `country`, `date` | Unique route slug, exact model variant, publisher, country code and public release date in YYYY-MM-DD. Check the release announcement and weight history. |
| `hf`, `sources`, `license` | Original repository slug, labeled HTTPS links and license for this checkpoint. Include the model card, config, license and technical report when available. |
| `total`, `active`, `context`, `precision` | Parameter counts in billions and context in tokens. Record separate prefill and decode behavior in the notes when it differs. State weight and activation formats separately. |
| `layers`, `hidden`, `heads`, `kv`, `experts`, `topk`, `shared` | Cross-check the published configuration. Distinguish routed and shared experts. Document any discrepancy with a paper. |
| `arch`, `highlight`, `mechanism`, `inference`, `training` | Reference existing mechanism IDs. Explain what changes for caching, kernels, communication or training. Identify assumptions behind estimates. |
| `downloads`, `likes`, `popDate`, `popSource` | Original Hugging Face repository's rolling 30-day downloads, likes, actual observation date and evidence. Retain earlier dates if collection fails. Mark rounded values explicitly. |
| `bench` | Record the named task, score and direct source. Keep variants, tools, reasoning settings and benchmark versions distinct. |

Use `null` for unknown numeric values. Keep a measured zero. Do not fill gaps with figures from a related checkpoint. Confirm that missing fields render correctly.

### Leaderboard and history

1. Check `aa.version`, `aa.date`, the [methodology](https://artificialanalysis.ai/methodology/intelligence-benchmarking) and each run's mode before updating `aa.models`. A version change requires a coherent replacement of the comparison set. Compare only matching task versions. Keep task cost, time and token prices separate.
2. Update `highlights` to reference real model IDs. Use `history` only for model releases, researched architecture details, benchmarks and data corrections. Mark these entries `"kind": "content"` and include a date and primary sources. Keep software changes in GitHub releases. Preserve older entries and update `updated` only after review.
3. Check totals and charts against the source records. Include any remaining gaps in your pull request.

## Verify layer order and map placement

The optional `stack` field describes the actual backbone. Cite the configuration in `source` and the controlling keys in `field`. Each digit of `order` selects a zero-based entry in `kinds`. Each entry contains a display name and a mechanism ID or an empty string. The UI numbers layers starting at 1. When known, `ffn` encodes dense (D) and mixture-of-experts (M) feed-forward paths separately. Distinguish layers, sublayers and modules with `unit`. Exclude draft heads. Never reconstruct an interleave from totals alone. Label any schematic or mirrored evidence explicitly.

For a new country, add a localized name in [common.js](src/common.js) and a longitude and latitude in [plots.js](src/plots.js). Check country clusters for overlap. Run `node scripts/land.mjs` only to regenerate the geographic background. Run `node scripts/illustrate.mjs` after catalog changes. The [timeline](src/evolution.js) and [matrix](src/relations.js) compute their selections directly from the catalog.

## Add a walkthrough

Add an `arch` record with three labeled steps, a paper link, LaTeX math and notes on prefill, decode, cache and tradeoffs. Escape backslashes in JSON. Implement the three visual states in [diagrams.js](src/diagrams.js), add math labels in [math.js](src/math.js) as needed, and connect at least one model. State which values are illustrative. Check labels at phone width and in dark mode.

## Bilingual data and model walkthroughs

- Keep the Chinese source records in `src/data.json` and match new Chinese strings exactly in `src/en.json`. Translate the meaning and preserve caveats, units, URLs and all numeric values. Run `npm test` to check both languages.
- Store verified submodule dimensions under `stack.config` using the original field names and link the checkpoint in `stack.source`. Keep input arrays zero-based if the original configuration uses that convention. The interface displays one-based layer numbers.
- Use `src/backbone.js` for model-specific operations. Keep illustrative expert choices distinct from observed data. Compare both memory columns after changing inference precision.
- The standalone file embeds escaped `script#atlas-data` and `script#atlas-en` elements. Build from the updated source and sync the same output to all distribution channels.

## Check your change

```sh
npm ci
npm test
npm run dev
```

- Open the affected model, check its sources, compare it with another model and exercise the memory or budget control.
- Verify the mobile carousel, playback, pinch zoom and formula rendering. Open `dist/index.html` offline as a final check.
- If you change the README artwork, run `node scripts/illustrate.mjs` and inspect the generated SVGs.
- Commit the source and relevant tests. Keep generated `dist` files, credentials, browser state and account identifiers out of the repository.

The bundler writes compact, escaped JSON into `script#atlas-data`. Change the source JSON and rebuild to preserve that escaping.
