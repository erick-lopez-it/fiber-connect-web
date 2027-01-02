import assert from "node:assert/strict";
import { test } from "node:test";
import { subscribeVisibilityRefresh } from "../../shared/utils/visibility-refresh";

function installFakeDocument() {
  const listeners = new Set<() => void>();
  const fake = {
    visibilityState: "hidden" as DocumentVisibilityState,
    addEventListener(type: string, listener: () => void) {
      if (type === "visibilitychange") listeners.add(listener);
    },
    removeEventListener(type: string, listener: () => void) {
      if (type === "visibilitychange") listeners.delete(listener);
    },
    dispatchVisibilityChange() {
      for (const listener of listeners) listener();
    },
    listenerCount() {
      return listeners.size;
    },
  };
  const globalScope = globalThis as unknown as { document?: unknown };
  const original = globalScope.document;
  globalScope.document = fake;
  return {
    fake,
    restore() {
      if (original === undefined) {
        delete globalScope.document;
      } else {
        globalScope.document = original;
      }
    },
  };
}

test("visibility-refresh comparte un único listener entre suscriptores", () => {
  const { fake, restore } = installFakeDocument();
  try {
    let firstCalls = 0;
    let secondCalls = 0;
    const unsubscribeFirst = subscribeVisibilityRefresh(() => {
      firstCalls++;
    });
    const unsubscribeSecond = subscribeVisibilityRefresh(() => {
      secondCalls++;
    });

    assert.equal(fake.listenerCount(), 1);

    fake.dispatchVisibilityChange();
    assert.equal(firstCalls, 0);
    assert.equal(secondCalls, 0);

    fake.visibilityState = "visible";
    fake.dispatchVisibilityChange();
    assert.equal(firstCalls, 1);
    assert.equal(secondCalls, 1);

    unsubscribeFirst();
    assert.equal(fake.listenerCount(), 1);
    fake.dispatchVisibilityChange();
    assert.equal(firstCalls, 1);
    assert.equal(secondCalls, 2);

    unsubscribeSecond();
    assert.equal(fake.listenerCount(), 0);
  } finally {
    restore();
  }
});

test("visibility-refresh es no-op sin document", () => {
  const globalScope = globalThis as unknown as { document?: unknown };
  const original = globalScope.document;
  delete globalScope.document;
  try {
    const unsubscribe = subscribeVisibilityRefresh(() => {});
    assert.doesNotThrow(() => unsubscribe());
  } finally {
    if (original !== undefined) globalScope.document = original;
  }
});
