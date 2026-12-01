import { createDispatcher } from "./dispatcher.mjs";

const id = "G-SGNX29K4Y5";
const preview = /^lanxgrow2-0website-[a-z0-9]{9}-apoorvamishra0401-cmds-projects\.vercel\.app$/;
const stage = { stage: "acquisition", surface: "website" };
const practice = { stage: "assessment", surface: "interview" };

if (preview.test(location.hostname) && new URLSearchParams(location.search).get("analytics_qa") === "1") {
  const key = "lanxgrow-qa-analytics-consent";
  const disable = "ga-disable-" + id;
  let consent = sessionStorage.getItem(key) === "granted" ? "granted" : "denied";
  let configured = false;
  let sequence = 0;
  const guideReceipt = "lanxgrow-qa-guide-cta";

  const panel = document.createElement("section");
  panel.setAttribute("aria-label", "Analytics QA controls");
  const status = document.createElement("p");
  const button = document.createElement("button");
  button.type = "button";
  panel.append(status, button);
  document.querySelector("main").before(panel);

  const dispatch = createDispatcher({
    getState: () => ({ consent, environment: "qa", classification: "internal" }),
    send(event) {
      if (event.destination !== id || !configured) throw new Error("QA analytics is unavailable");
      gtag("event", event.name, {
        ...event.params,
        send_to: id,
        page_location: location.origin + (event.name === "cta_click" && event.params.event_context === "website"
          ? "/resources/"
          : location.pathname),
        page_referrer: "",
        campaign_source: "lanxgrow_internal_qa",
        campaign_medium: "qa",
        campaign_name: "p0_funnel",
        transport_type: "beacon",
      });
    },
  });
  const record = (name, context, action) => dispatch(name, context, action);
  function gtag() {
    window.dataLayer.push(arguments);
  }
  function refresh() {
    window[disable] = consent !== "granted";
    status.textContent = consent === "granted" ? "QA analytics enabled" : "QA analytics disabled";
    button.textContent = consent === "granted" ? "Disable QA analytics" : "Enable QA analytics";
    if (consent !== "granted") return;
    if (!configured) {
      window.dataLayer = window.dataLayer || [];
      gtag("consent", "default", {
        analytics_storage: "granted",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
      gtag("js", new Date());
      gtag("config", id, {
        send_page_view: false,
        page_location: location.origin + location.pathname,
        page_referrer: "",
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        cookie_domain: location.hostname,
      });
      const script = document.createElement("script");
      script.async = true;
      script.referrerPolicy = "no-referrer";
      script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
      document.head.append(script);
      configured = true;
    }
    void record("page_view", stage, "page");
  }
  button.addEventListener("click", () => {
    consent = consent === "granted" ? "denied" : "granted";
    sessionStorage.setItem(key, consent);
    refresh();
  });
  document.querySelector('#seven-day-plan')?.closest("section")?.querySelector('a[href="/get-started/"]')?.addEventListener("click", event => {
    const link = event.currentTarget;
    const target = new URL(link.href);
    target.searchParams.set("analytics_qa", "1");
    link.href = target.href;
    if (consent === "granted") sessionStorage.setItem(guideReceipt, "pending");
  });
  window.addEventListener("lanxgrow:warm-up", ({ detail }) => {
    void record(detail.event, practice, "warmup_" + detail.attempt);
  });
  document.querySelector('footer a[href="https://app.lanxgrow.com/auth"]')?.addEventListener("click", () => {
    void record("cta_click", { stage: "onboarding", surface: "account" }, "handoff_" + ++sequence);
  });
  refresh();
  if (location.pathname === "/get-started/" && sessionStorage.getItem(guideReceipt) === "pending") {
    sessionStorage.removeItem(guideReceipt);
    void record("cta_click", stage, "guide");
  }
}
