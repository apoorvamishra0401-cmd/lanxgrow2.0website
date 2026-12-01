import { buildEvent } from "./policy-core.mjs";

// Review-only transport adapter. No network transport or global tag is installed.
// Supply a consent-aware, destination-isolated sender and trusted state at integration.
export function createDispatcher({ getState, send, maxReceipts = 2048 }) {
  if (typeof getState !== "function" || typeof send !== "function" ||
      !Number.isSafeInteger(maxReceipts) || maxReceipts < 1) throw new TypeError("Invalid adapter options");
  const receipts = new Map();
  return async function dispatch(name, context, actionId) {
    const event = buildEvent(getState(), name, context);
    if (!event) return "blocked";
    // Opaque action ID stays local; never transmitted.
    if (typeof actionId !== "string" || !/^[a-zA-Z0-9_-]{1,80}$/.test(actionId)) return "invalid-id";
    const key = JSON.stringify([event.destination, name, actionId]);
    if (receipts.has(key)) return "duplicate";
    // Fail closed rather than silently evicting deduplication receipts.
    if (receipts.size >= maxReceipts) return "capacity";
    receipts.set(key, "pending");
    try {
      const current = buildEvent(getState(), name, context);
      if (!current || JSON.stringify(current) !== JSON.stringify(event)) {
        receipts.delete(key);
        return "blocked";
      }
      // Sender must reject on failure; an ambiguous failure retains the receipt
      // to avoid accidentally sending the same event twice.
      await send(event);
      receipts.set(key, "sent");
      return "sent";
    } catch {
      receipts.set(key, "uncertain");
      return "uncertain";
    }
  };
}

