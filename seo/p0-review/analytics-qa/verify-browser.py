import os
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from playwright.sync_api import sync_playwright, expect

share = os.environ["QA_SHARE"]
parts = urlsplit(share)
origin = f"{parts.scheme}://{parts.netloc}"
qa_id = "G-SGNX29K4Y5"
collector = []

def inspect_response(response):
    parts = urlsplit(response.url)
    if not parts.netloc.endswith("google-analytics.com") or not parts.path.endswith("/collect"):
        return
    query = parse_qs(parts.query)
    for line in (response.request.post_data or "").splitlines() or [""]:
        params = {**query, **parse_qs(line)}
        if "tid" in params and "en" in params:
            collector.append((params["tid"][0], params["en"][0], params.get("ep.event_context", [""])[0], response.status))

def queued(page):
    return page.evaluate("window.dataLayer.filter(x=>x[0]==='event').map(x=>[x[1],x[2].send_to])")

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=str(Path(os.environ.get("QA_CHROMIUM", "chromium")).resolve()),
        proxy={"server":os.environ["HTTPS_PROXY"]}, args=["--no-sandbox", "--disable-gpu"])
    api = p.request.new_context(proxy={"server":os.environ["HTTPS_PROXY"]},timeout=25000)
    result = api.get(share)
    assert result.ok and urlsplit(result.url).netloc == parts.netloc, ("preview access", result.status, urlsplit(result.url).netloc)
    context = browser.new_context(storage_state=api.storage_state())
    context.on("response", inspect_response)
    page = context.new_page()
    page.goto(origin+"/resources/?analytics_qa=1", wait_until="domcontentloaded", timeout=25000)
    expect(page.get_by_text("QA analytics disabled",exact=True)).to_be_visible(timeout=16000)
    assert page.locator('script[src*="googletagmanager.com"]').count() == 0
    print("PASS default denial and no tag request", flush=True)
    with page.expect_response(lambda r: "googletagmanager.com/gtag/js" in r.url, timeout=14000) as tag:
        page.get_by_role("button",name="Enable QA analytics").click(timeout=8000)
    print("Google tag HTTP", tag.value.status, flush=True)
    assert ["page_view",qa_id] in queued(page)
    page.locator("section[aria-labelledby=seven-day-plan]").get_by_role("link",name="Try the free 60-second warm-up").click(timeout=10000)
    page.wait_for_url("**/get-started/?analytics_qa=1",timeout=20000)
    expect(page.get_by_text("QA analytics enabled",exact=True)).to_be_visible()
    page.locator("#start button").click(timeout=10000)
    for i in range(4):
        page.locator("#response").fill(f"QA practice text {i}")
        page.locator("#next").click()
    expect(page.locator("#review")).to_be_visible()
    events = queued(page)
    assert events.count(["cta_click",qa_id]) == 1
    assert events.count(["quick_interview_started",qa_id]) == 1
    assert events.count(["quick_interview_completed",qa_id]) == 1
    print("PASS guide CTA, consent persistence, warm-up start and completion queued once to QA", flush=True)
    print("Google collector responses before app handoff", collector, flush=True)
    with context.expect_page(timeout=18000) as popup:
        page.locator('footer a[href="https://app.lanxgrow.com/auth"]').click(modifiers=["Control"],timeout=10000)
    app = popup.value
    app.wait_for_url("https://app.lanxgrow.com/auth",wait_until="commit",timeout=22000)
    assert ["cta_click",qa_id] in queued(page)
    print("PASS handoff reached app sign-in and queued CTA", flush=True)
    expected = {
        (qa_id, "cta_click", "website", 204),
        (qa_id, "quick_interview_started", "interview", 204),
        (qa_id, "quick_interview_completed", "interview", 204),
        (qa_id, "cta_click", "account", 204),
    }
    if not expected.issubset(collector):
        page.wait_for_event("response", predicate=lambda _: expected.issubset(collector), timeout=25000)
    assert expected.issubset(collector), expected.difference(collector)
    page.get_by_role("button",name="Disable QA analytics").click(timeout=10000)
    assert page.evaluate("window['ga-disable-G-SGNX29K4Y5']") is True
    print("PASS revocation disables the QA tag", flush=True)
    print("Google collector responses", collector, flush=True)
    assert all(id == qa_id for id,_,_,_ in collector)
    browser.close()
