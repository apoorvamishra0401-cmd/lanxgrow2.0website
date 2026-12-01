# P0 SEO and measurement review

## Website redirects

The Vercel preview passed 14 HTTP checks. The new one-hop 301s consolidate FAQ, Smart AI, Get Started and Early Access. The checks preserved career stage, interest and UTM parameters, passed the existing sign-in handoff, and confirmed the sitemap and seven-day guide.

Google still selected the unslashed Interview Prep URL on 1 December 2026. Production returned the intended 301 and the destination served the matching canonical. Search Console still showed an older crawl for the source URL.

## App indexing

Google indexed the live authentication page. The separate app preview adds a robots noindex directive in the shared HTML shell using commit 9b02bff3b2847f4e93cb5a50c79fdc5de4701c2b. Preview HTTP checks confirmed the directive on the account entry, auth, dashboard, report, dashboard reports and admin paths. The robots file permits crawlers to see the directive. Authenticated route and API access controls need their own verification.

App preview https://lanxgrow-cq5rz742q-apoorvamishra0401-cmds-projects.vercel.app

## Measurement

The production GA4 custom dimensions are registered. The 1–28 November report showed zero rows for the traffic-classification and environment query. Realtime returned zero events at the time of the read. Tag signatures were absent in the checked public HTML and JavaScript. The consent policy and dispatcher passed a local capture test for consent, production routing, QA and dev isolation, duplicate suppression and blocking client purchase events.

Next, wire the approved consent and event transport on an isolated QA deployment. Exercise guide CTA, warm-up start and completion, app handoff and enabled account events. Verify event counts, property routing, source attribution and denial in GA4 before production changes. Keep payment emission behind the verified server-side purchase path.

Both deployment changes are preview-only.
