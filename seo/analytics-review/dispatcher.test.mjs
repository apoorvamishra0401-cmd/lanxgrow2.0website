import assert from "node:assert/strict";
import { test } from "node:test";
import { createDispatcher } from "./dispatcher.mjs";

const context = { stage: "assessment", surface: "interview" };
const external = { consent: "granted", environment: "production", classification: "external" };

test("missing or denied consent prevents transport invocation", async () => {
  let state = { ...external, consent: undefined };
  const send = () => assert.fail("Transport invoked without consent");
  const dispatch = createDispatcher({ getState: () => state, send });
  assert.equal(await dispatch("quick_interview_completed", context, "attempt-1"), "blocked");
  state = { ...state, consent: "denied" };
  assert.equal(await dispatch("quick_interview_completed", context, "attempt-1"), "blocked");
});

test("routes external production, internal production, and QA correctly", async () => {
  for (const [state, destination] of [
    [external, "G-NFML2FJK50"],
    [{ ...external, classification: "internal" }, "G-SGNX29K4Y5"],
    [{ ...external, environment: "qa" }, "G-SGNX29K4Y5"]
  ]) {
    const sent = [];
    const dispatch = createDispatcher({ getState: () => state, send: event => sent.push(event) });
    assert.equal(await dispatch("quick_interview_completed", context, "attempt-1"), "sent");
    assert.deepEqual(sent, [{
      destination,
      name: "quick_interview_completed",
      params: {
        traffic_classification: state.classification,
        environment: state.environment,
        funnel_stage: "assessment",
        event_context: "interview"
      }
    }]);
  }
});

test("sends only the allowlisted fields and blocks client purchase", async () => {
  const sent = [];
  const dispatch = createDispatcher({ getState: () => external, send: event => sent.push(event) });
  const extraContext = { ...context, email: "example@example.invalid", transcript: "test fixture" };
  assert.equal(await dispatch("quick_interview_completed", extraContext, "private-attempt-id"), "sent");
  assert.deepEqual(Object.keys(sent[0]).sort(), ["destination", "name", "params"]);
  assert.deepEqual(Object.keys(sent[0].params).sort(),
    ["environment", "event_context", "funnel_stage", "traffic_classification"]);
  assert.equal(await dispatch("purchase", { stage: "checkout", surface: "checkout" }, "order-1"), "blocked");
  assert.equal(sent.length, 1);
});

test("suppresses concurrent and subsequent repeats of the same action", async () => {
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  let calls = 0;
  const dispatch = createDispatcher({ getState: () => external, send: () => { calls++; return pending; } });
  const first = dispatch("page_view", { stage: "acquisition", surface: "website" }, "navigation-1");
  assert.equal(await dispatch("page_view", { stage: "acquisition", surface: "website" }, "navigation-1"), "duplicate");
  release();
  assert.equal(await first, "sent");
  assert.equal(await dispatch("page_view", { stage: "acquisition", surface: "website" }, "navigation-1"), "duplicate");
  assert.equal(calls, 1);
});

test("rechecks consent before sending and retains ambiguous send receipts", async () => {
  let reads = 0;
  const revoked = createDispatcher({
    getState: () => reads++ === 0 ? external : { ...external, consent: "denied" },
    send: () => assert.fail("Transport invoked after consent changed")
  });
  assert.equal(await revoked("quick_interview_completed", context, "attempt-1"), "blocked");
  let calls = 0;
  const failed = createDispatcher({
    getState: () => external,
    send: () => { calls++; throw new Error("Response lost"); }
  });
  assert.equal(await failed("quick_interview_completed", context, "attempt-1"), "uncertain");
  assert.equal(await failed("quick_interview_completed", context, "attempt-1"), "duplicate");
  assert.equal(calls, 1);
});
