# LanXgrow SEO and GEO tracker

Updated 1 December 2026. The three-step repair release is complete. This tracker follows the original seven-phase roadmap.

| Workstream | Completed evidence | Next open item |
| --- | --- | --- |
| 1. Technical foundation | Live legacy Home and Interview Prep redirects. Website preview passed 14 HTTP checks for additional canonical redirects and funnel query preservation. App preview serves noindex and redirects signed-out dashboard and report visitors to auth in Chromium. | Review and approve the website and app previews for production. Check Google-selected Interview Prep canonical after recrawl. Treat admin and authenticated data isolation as separate checks. |
| 2. Measurement infrastructure | Production custom dimensions and key event setup reviewed. Isolated website QA preview captures consent and routes funnel events to QA. | Verify QA reporting rows and attribution. Verify approved test signup and onboarding on an isolated app backend, then validate production tagging and exclusion before publishing. |
| 3. Website-wide SEO | Homepage definition, HR sample answer, public price at ₹411 with 18% GST included and the Resources guide are live. | Review page intent, metadata, internal links and offer availability over the full website. |
| 4. Keyword intelligence | Resources guide and HR example are live. | Validate keyword opportunities and map topics to target pages using settled Search Console data. |
| 5. GEO foundation | Homepage product definition, existing llms.txt and public pricing verified. | Align facts and structured data. Measure citations and identifiable AI referrals. |
| 6. QA and performance | Targeted website and app preview checks completed. | Full mobile accessibility and performance checks, then account and enabled product flows with QA identities. |
| 7. Post-launch growth | Public Resources baseline recorded. | Compare settled search data and warm-up conversion after measurement is verified. |

## P0 release gates

- [x] Verify clean website redirects in preview, including stage, interest and UTM preservation.
- [x] Verify app noindex in preview and check signed-out /dashboard, /report and /dashboard/reports in Chromium.
- [ ] Obtain live release approval for the website and app previews.
- [ ] Confirm Google selects /interview-prep/ as canonical. The latest checked Google result still selected /interview-prep.
- [x] Verify QA network delivery. Google returned HTTP 204 for the guide CTA, warm-up start, warm-up completion and the app-entry CTA, all addressed to the QA measurement ID. The browser reached the app sign-in page.
- [x] Verify the QA tag stays off by default and disables on revocation.
- [ ] Confirm QA GA4 reporting and source attribution for the website-to-app journey. Browser capture also observed unclassified automatic page_view, click and scroll events. Review automatic collection in the QA stream before treating page-view and interaction totals as clean.
- [ ] Verify signed-in signup and onboarding with approved synthetic credentials in a QA backend. No account, purchase or production test event was created in this pass.
- [ ] Verify production collection and internal traffic exclusion in test mode before enabling the filter.

QA preview https://lanxgrow2-0website-k8o9n69z0-apoorvamishra0401-cmds-projects.vercel.app/resources/?analytics_qa=1.

The QA build only loads the Google tag after opt-in on the preview. It uses the internal QA property, keeps warm-up answer text out of events and sends no client purchase event. Production domains were checked and still resolve to their existing deployments.
