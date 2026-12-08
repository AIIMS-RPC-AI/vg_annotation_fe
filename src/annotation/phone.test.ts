import assert from "node:assert/strict";
import { test } from "node:test";

import { TOOLS } from "./model.ts";
import { layoutMode, PHONE_TOOLS, phoneTool } from "./phone.ts";

test("layoutMode switches at 480 and 720 px", () => {
  assert.equal(layoutMode(0), "phone");
  assert.equal(layoutMode(375), "phone");
  assert.equal(layoutMode(479), "phone");
  assert.equal(layoutMode(480), "narrow");
  assert.equal(layoutMode(719), "narrow");
  assert.equal(layoutMode(720), "wide");
});

test("the phone tool list is every drawing tool plus the stamp entry, once", () => {
  assert.deepEqual(
    [...PHONE_TOOLS].filter((x) => x !== "stamp").sort(),
    [...TOOLS].sort(),
  );
  assert.equal(PHONE_TOOLS.filter((x) => x === "stamp").length, 1);
});

test("phoneTool replaces select and pan only", () => {
  assert.equal(phoneTool("select"), "freeform");
  assert.equal(phoneTool("pan"), "freeform");
  assert.equal(phoneTool("callout"), "callout");
});
