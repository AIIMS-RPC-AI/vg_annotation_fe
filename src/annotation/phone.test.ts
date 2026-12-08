import assert from "node:assert/strict";
import { test } from "node:test";

import { TOOLS } from "./model.ts";
import { layoutMode, PHONE_TOOLS, phoneTool } from "./phone.ts";

test("layoutMode switches at 480 px", () => {
  assert.equal(layoutMode(0), "phone");
  assert.equal(layoutMode(375), "phone");
  assert.equal(layoutMode(479), "phone");
  assert.equal(layoutMode(480), "narrow");
  assert.equal(layoutMode(1200), "narrow");
});

test("the phone tool list is every drawing tool plus the stamp entry, once", () => {
  assert.deepEqual(
    [...PHONE_TOOLS].filter((x) => x !== "stamp").sort(),
    [...TOOLS].sort(),
  );
  assert.equal(PHONE_TOOLS.filter((x) => x === "stamp").length, 1);
});

test("phoneTool turns pan into the idle select state and keeps the rest", () => {
  assert.equal(phoneTool("select"), "select");
  assert.equal(phoneTool("pan"), "select");
  assert.equal(phoneTool("callout"), "callout");
});
