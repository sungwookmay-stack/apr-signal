# APR SIGNAL · public edition
The public dashboard is a static, separately packaged build for the existing GitHub Pages URL.
The existing private site is independent: personal notes, broker-derived observations, private
audit snapshots, and private endpoints are never read by this build. No brokerage or data-provider
keys are needed. The public UI reads relative URLs and lists dates by source, not live quotes.

Run `node public-site/build.mjs . _site` from a checkout. Review the explicit data and source
allowlists before changing them. Seeds are dated public observations or source-linked calendars,
not exports of private live storage. Trends are recalculated only from the current public source
windows; the private historical archive is not copied here. The Pages workflow only packages source
already available to the repo and does not call new collectors or change their schedules.

The initial public migration preserves source-linked Brand501, consumer review aggregates,
retailer observations, demand calendar, and the public-source Trends signal history. New public
market and Trends points rebuild from the upstream repo; manual public observations remain dated.
The memo editor uses browser-only storage and has no server access.
