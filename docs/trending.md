# Trending and technical terms

The static app includes a bilingual opening edition in [src/trending.json](../src/trending.json). Use `#trending`, `#trending/architecture` or a story ID such as `#trending/nemotron-decision-readout`. The app keeps the bundled stories available when a refresh fails. The Updates page is reserved for changes to catalog content.

## Daily editions

[The Worker](../wrangler.trending.jsonc) runs at 15:00 UTC and retries at 16:00 UTC when the first check failed. A successful scan records the day even if nothing qualifies. There is one immutable result per UTC date. The read-only `GET /api/trending` returns the latest check timestamp and up to 30 nonempty editions, newest first.

- Discovery looks at Hugging Face text and multimodal checkpoints and daily papers published in the past week. It excludes inaccessible models, adapters and common repackagings. A new repository can predate or follow the announcement. Cards label the date of the source.
- Initial thresholds are 100 model likes, 20 paper votes or 150 Hacker News points for a qualifying primary link. Signals for the same canonical URL can combine. Two-day discussions on Hacker News, X and r/LocalLLaMA can boost candidates. Ranking discounts older items. People stories require confirmation from a dated publisher announcement.
- Workers AI receives a shortlist, prior headlines and source excerpts. It can return an empty list. The editor checks identifiers, evidence substrings, source hosts, output sizes, markup and bilingual fields. It accepts up to five briefs. Only the collector supplies links, dates, categories and counts. The evidence check cannot guarantee factual accuracy. Follow the primary source and report inaccurate stories.
- Curated stories can include other primary and discussion links, including LinkedIn and Reddit. There is no LinkedIn crawler. The optional Reddit integration contributes transient ranking signals only.
- The subscription link opens Bamboo AI account preferences. An independent OpenAtlas Trending opt-in controls the daily email. Only the account service handles addresses, verification, consent and delivery. It reads newly published editions, skips quiet days and never mails the bundled archive. Launch subscription support on Bamboo AI before promoting this link.

## Bamboo AI technical terms

`GET /api/terms` joins the public bilingual glossary export with the anonymous catalog of released topics. Only the selected term fields are cached, for ten minutes. A learner opens the original topic in the current language and Bamboo AI enforces lesson access. No learner cookies pass through OpenAtlas. A missing export or a failed discovery request leaves the ordinary model text and architecture links usable.

For a portable preview, set `OPENATLAS_TERMS_FILE` to a trusted public export containing a cards array before `npm run build`. The default build contains no embedded definitions. Keep exports outside the repository.

## Operations

1. Build the static app with `npm ci` and `npm test` on Node 24. Deploy the generated `dist/` to Pages as usual. This step does not install the Worker.
2. Verify Bamboo AI publishes its glossary asset and anonymous discovery response. Check both returned slugs and the target lessons for KDA and DSA.
3. In the account that owns the zone, provision Workers AI and a SQLite Durable Object. Inspect the two exact routes, cron schedule and binding names using `npx wrangler deploy --dry-run -c wrangler.trending.jsonc`. Adapt the zone, origins and account preferences link for other hosts. Workers AI and storage can incur usage charges.
4. An authorized operator deploys with `npx wrangler deploy -c wrangler.trending.jsonc`. To enable approved social clients, use `npx wrangler secret put NAME -c wrangler.trending.jsonc` for `X_BEARER_TOKEN`, or all three of `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET` and `REDDIT_USER_AGENT`. Leave credentials unset to skip that client. Never put secrets in the static bundle.
5. Check both GET endpoints for JSON after deployment. Monitor scheduled events for failed checks and missing providers. Verify a quiet date, then a nonempty edition and a single test-audience delivery in staging before enabling live mail. To stop automated publication, remove the cron triggers and redeploy. To stop serving an erroneous feed, disable the corresponding route and pause delivery at the account service while investigating.
