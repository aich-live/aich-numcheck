# Contributing

Use Node.js 22 or newer. Run `npm ci && npm test && npm run build`, then `node scripts/compare.mjs`.
Include a regression test for any fix. Keep arithmetic ordering, the deterministic sweep and the
pinned digest intact. Preserve the original notices in ported files.

The release workflow uses npm trusted publishing with provenance. Configure the package for
`ci.yml` before releasing. A release tag must match the package version with a leading `v`.
