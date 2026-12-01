# LanXgrow SEO and GEO tracker

Updated 1 December 2026. The three-step repair release is complete. This tracker follows the original seven-phase roadmap.

| Workstream | Completed evidence | Next open item |
| --- | --- | --- |
| 1. Technical foundation | Live legacy Home and Interview Prep redirects. Website preview passed 14 HTTP checks for additional canonical redirects and funnel query preservation. App preview serves noindex and redirects signed-out dashboard and report visitors to auth in Chromium. | Website redirects and app noindex released on 1 December. Check Google-selected Interview Prep canonical after recrawl. Treat admin and authenticated data isolation as separate checks. |
| 2. Measurement infrastructure | Production custom dimensions and key event setup reviewed. Isolated website QA preview captures consent and routes funnel events to QA. | Verify QA reporting rows and attribution. Verify signup, onboarding, profile save and relogin in the live app using one approved throwaway identity, then validate production tagging and exclusion before publishing. |
| 3. Website-wide SEO | Homepage definition, HR sample answer, public price at ₹411 with 18% GST included and the Resources guide are live. | P1 audited the public URLs and prepared updates on eight pages. P1 deployed to www.lanxgrow.com. Monitor Google recrawl and measure search and funnel impact after analytics verification. |
| 4. Keyword intelligence | Resources guide and HR example are live. | Validate keyword opportunities and map topics to target pages using settled Search Console data. |
| 5. GEO foundation | Homepage product definition, existing llms.txt and public pricing verified. | Align facts and structured data. Measure citations and identifiable AI referrals. |
| 6. QA and performance | Targeted website and app preview checks completed. | Full mobile accessibility and performance checks, then account and enabled product flows with QA identities. |
| 7. Post-launch growth | Public Resources baseline recorded. | Compare settled search data and warm-up conversion after measurement is verified. |

## P0 release gates

- [x] Verify clean website redirects in preview, including stage, interest and UTM preservation.
- [x] Verify app noindex in preview and check signed-out /dashboard, /report and /dashboard/reports in Chromium.
- [x] Publish the website redirect and app noindex fixes after approval. Verified live redirects, query preservation, ₹411 pricing, Resources guide, and signed-out app access behavior.
- [ ] Confirm Google selects /interview-prep/ as canonical. The latest checked Google result still selected /interview-prep.
- [x] Verify QA network delivery. Google returned HTTP 204 for the guide CTA, warm-up start, warm-up completion and the app-entry CTA, all addressed to the QA measurement ID. The browser reached the app sign-in page.
- [x] Verify the QA tag stays off by default and disables on revocation.
- [ ] Confirm QA GA4 reporting and source attribution for the website-to-app journey. Browser capture also observed unclassified automatic page_view, click and scroll events. Review automatic collection in the QA stream before treating page-view and interaction totals as clean.
- [ ] Verify live signup, onboarding, profile save and relogin in the cloud browser using one disposable `qa_test_` identity. Cloud Browser sign-out succeeded and the Create your account screen loaded with Email selected. The existing profile had no QA prefix and was not edited. Manual verification of one disposable `qa_test_` email is pending. No account or profile write has been made.
- [ ] Verify production collection and internal traffic exclusion in test mode before enabling the filter.

QA preview https://lanxgrow2-0website-k8o9n69z0-apoorvamishra0401-cmds-projects.vercel.app/resources/?analytics_qa=1.

The QA build only loads the Google tag after opt-in on the preview. It uses the internal QA property, keeps warm-up answer text out of events and sends no client purchase event. This analytics preview remains separate from production. The website and app P0 SEO releases were deployed independently.

## Production release record

- Website active deployment dpl_6axL1y6u1hkgfc1PSQHNb3rcxCCL, previous deployment dpl_BrkSHADKcrxDV1j1zoXtxsWuwBaL. Live FAQ, Smart AI, Get Started and Early Access return 301. Stage, interest and UTM values were preserved. Interview Prep, Resources and Pricing checks passed.
- App active deployment dpl_6Vhd9Jx4UvwY5ZKH5z3sDfqztip6, previous deployment dpl_5esd8FgSyjsa2jEYF3Pimz1Q8f5j. Built with Production environment from approved commit 9b02bff3b2847f4e93cb5a50c79fdc5de4701c2b. Live Chromium checks passed for the app entry, auth and signed-out dashboard, report and dashboard reports. Search removal awaits Google recrawl.
- Search Console still selects the unslashed Interview Prep URL and records its last crawl before the redirect release.
- Google accepted all four manual funnel events at the QA collector. The linked reporting connector serves the production GA4 property only. Its realtime check showed zero events and did not establish QA reporting or cross-host source attribution.

## P1 website-wide SEO

- [x] Review the site's audited URLs and compare public page titles, H1, descriptions, canonical URLs and offer messaging. The crawl read 22 URLs including parameter variants.
- [x] Update eight pages in preview. Homepage, Pricing and FAQ distinguish the free warm-up from the planned passes and show ₹411 inclusive of GST. How It Works and Get Started explain the warm-up and sample report. Smart AI explains the guided demo. Interview Prep adds a career-switch example and a link to the live-style seven-day Resources guide. Resources metadata reflects both the questions and guide.
- [x] Verify 17 HTML destinations for distinct titles, one H1, description, canonical and intended robots policy. Verify the mobile Interview Prep → Resources guide → completed warm-up path in Chromium. Match all 47 preview source-file hashes with the intended set.
- [x] Publish the approved P1 deployment and verify the eight live pages, legacy redirects, GST-inclusive pricing and warm-up completion.
- [ ] Continue keyword validation, broader resource examples and GEO evidence per the original roadmap.

Preview https://lanxgrow2-0website-h7rme2hnh-apoorvamishra0401-cmds-projects.vercel.app. Production baseline dpl_6axL1y6u1hkgfc1PSQHNb3rcxCCL.

## P1 production release · 1 December 2026

- The verified build dpl_FpqzhoVubHYfTPoBF4MLnYyEbSBM now serves www.lanxgrow.com. Immediate rollback target is dpl_6axL1y6u1hkgfc1PSQHNb3rcxCCL. Deployment comparison found precisely eight changed HTML files out of 47 and no removals.
- All eight updated live pages returned HTTP 200, matched the verified preview byte-for-byte, had one H1 each and declared their expected canonical. A follow-up production check verified all 17 HTML destinations returned HTTP 200 and matched the verified preview byte-for-byte. The /interview-prep, /faq and /home URLs still redirect with HTTP 301 and preserve the query string. The verified Pricing HTML shows ₹411 inclusive of 18% GST. The live warm-up reached its completion screen and exposed the sample report link.
- The current app deployment dpl_CvfdJEUqPhZyhP4cRN7GAGkfTMJQ was read-only checked. /auth, /report and /dashboard each served robots noindex, follow. This release did not change the app deployment.
- Search Console lists the live sitemap with zero reported errors and warnings. Google’s Interview Prep canonical remains open pending recrawl. Signed-in QA and GA4 verification remain open.

## P0 follow-up · 1 December 2026

- **Canonical.** Live HTTP, canonical HTML and sitemap checks agree on https://www.lanxgrow.com/interview-prep/. Apex and HTTP variants reach the same URL. The latest URL Inspection still lists the unslashed Google canonical and shows a 30 November crawl. Google previously accepted the indexing request. Keep the current URL signals in place while waiting for Google to recrawl.
- **GA4 QA.** The QA stream in property 566072540 matches the configured measurement ID. Its Internal Traffic filter was in Testing, and Enhanced Measurement was on for page views, scrolls and outbound clicks. A fresh consented QA browser run received HTTP 204 for the guide CTA, warm-up start, warm-up completion and app-entry CTA. Today's processed Events report had no rows when inspected. A later browser session returned Missing permissions for the QA property, so report counts and attribution remain open. Production Realtime had no events in the checked 30-minute window, and the checked production HTML did not contain GA/GTM tag signatures. No analytics filter or stream setting was changed.
- **Signup and onboarding.** A Supabase QA branch creation attempt returned INVALID_ARGUMENT. A follow-up branch list showed only the existing default branch. The Vercel app has no custom QA environment and shares the backend URL configuration between Production and Preview. The onboarding path creates a Supabase account and saves a profile. Latest instruction authorizes an isolated live browser test using one disposable `qa_test_` account. No additional Supabase project is authorized.

## Live signup and Search Console follow-up · 1 December 2026

- **Cloud browser signup.** The live login and Sign up link rendered. Clicking Sign up navigated to Learner Home. A second dedicated tab reached the same destination. The deployed route uses the server-verified session and saved profile before allowing access to the signup form, so this is consistent with the cloud browser already having a learner session. The account identity was not inspected. No profile was opened or edited. The first attempts could not complete sign-out. No credentials were entered, no test record was created, and no rollback or cleanup was needed. Signup, onboarding, profile persistence and relogin are pending.
- **Search Console.** The homepage is submitted and indexed, and Google selected https://www.lanxgrow.com/ as canonical. For Interview Prep, the 1 December inspection still shows the unslashed Google-selected URL and the slashed site-declared URL. Google reports its last crawl as 30 November at 22:09 IST. Keep the recrawl gate open.

- **Live Interview Prep audits.** SEO Audit returned HTTP 200 and confirmed that the page is indexable and declares the slashed canonical. It found no high or medium findings and flagged missing dimensions on two of four images. WPVibe Lighthouse returned 100/100 for mobile SEO. The Google-selected canonical still differs in Search Console.

- **Signup recovery.** Cloud Browser sign-out succeeded and the Create your account screen loaded with Email selected. The existing profile had no QA prefix and was not edited. Manual verification of one disposable `qa_test_` email is pending. No account or profile write has been made.

- **Returned browser session.** Learner Home and Edit Profile opened. The available profile fields did not show a QA tag, so no profile was edited or saved. Test-account onboarding and relogin remain unverified. GA4 QA Realtime returned Missing permissions again. Search Console still reports Google canonical https://www.lanxgrow.com/interview-prep and declared canonical https://www.lanxgrow.com/interview-prep/.

## Regression and failed-attempt record · 1 December 2026

- **Live website and app: 20/20 HTTP checks passed.** These covered redirects, preserved query parameters, pricing, the Resources guide, sign-in handoff, sitemap, expected 404 and app robots metadata. The live signed-out report also redirected to login in Chromium.
- **P1 preview: mobile browser smoke passed.** The role-switch sample linked to the seven-day guide and the four-question warm-up completed. The P0 and P1 website builds each matched 47 source-file digests. QA matched 50.
- **Failed QA attempt and recovery.** The first browser run reached Vercel sign-in instead of the protected QA page, so it failed before testing the product. Replaced the failing access step with the deployment-root share URL, authenticated the preview before navigation, and reran from a clean browser context. The updated smoke verifies HTTP 204 for each of the four expected named QA events, checks the QA destination, confirms app sign-in handoff, and checks opt-out. All assertions passed. A separate automatic page_view lacked the manual event context. GA4 report counts and source attribution still require report verification.
- **Rollback readiness.** Previous website deployment dpl_BrkSHADKcrxDV1j1zoXtxsWuwBaL and previous app deployment dpl_5esd8FgSyjsa2jEYF3Pimz1Q8f5j were both Ready in their respective projects. Current production aliases still point to the P0 releases. No product rollback was needed in this pass.
- **Failure handling.** Keep failing checks and evidence. For a preview regression, correct or revert the affected change before promotion and rerun the related tests. For a confirmed regression from a live release, restore the last verified deployment and check the live affected routes before preparing a corrected release. For an access or reporting blocker, record the blocker separately from the product test result.
