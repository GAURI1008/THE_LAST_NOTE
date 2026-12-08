import assert from "node:assert/strict";
import test from "node:test";

import { EFFECTS, SETTINGS } from "../js/config.js";
import { ENDINGS, FINAL } from "../js/data/endings.js";
import HOSPITAL from "../js/data/hospital.js";
import LIBRARY from "../js/data/library.js";
import { MEMORIES } from "../js/data/memories.js";
import SHIP from "../js/data/ship.js";
import TRAIN from "../js/data/train.js";
import { resolveStorySegments, resolveStoryText } from "../js/text.js";

function makeMemories(spentIds = []) {
  const spent = new Set(spentIds);
  return MEMORIES.map(memory => ({
    ...memory,
    spent: spent.has(memory.id)
  }));
}

function collectStrings(value, out = []) {
  if (typeof value === "string") {
    out.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, out);
  } else if (value && typeof value === "object") {
    for (const entry of Object.values(value)) collectStrings(entry, out);
  }
  return out;
}

test("EFFECTS.storyForgets flag is enabled in config", () => {
  assert.equal(EFFECTS.storyForgets, true);
});

test("resolveStoryText resolves devface, mum, and name tokens in both unspent and spent states", () => {
  const cases = [
    { cardId: "devface", token: "{{devface:Dev|someone}}", shown: "Dev", fallback: "someone" },
    { cardId: "mum", token: "{{mum:Mum|a voice}}", shown: "Mum", fallback: "a voice" },
    { cardId: "name", token: "{{name:Aria|you}}", shown: "Aria", fallback: "you" }
  ];

  for (const { cardId, token, shown, fallback } of cases) {
    assert.equal(resolveStoryText(token, makeMemories([])), shown);
    assert.equal(resolveStoryText(token, makeMemories([cardId])), fallback);
  }

  const combined = "{{name:Aria|you}} heard {{mum:Mum|a voice}} calling for {{devface:Dev|someone}}.";
  assert.equal(
    resolveStoryText(combined, makeMemories([])),
    "Aria heard Mum calling for Dev."
  );
  assert.equal(
    resolveStoryText(combined, makeMemories(["devface"])),
    "Aria heard Mum calling for someone."
  );
  assert.equal(
    resolveStoryText(combined, makeMemories(["name", "mum", "devface"])),
    "you heard a voice calling for someone."
  );
});

test("every token present in js/data/ resolves cleanly in both unspent and spent states", () => {
  const allDataStrings = [
    ...collectStrings(ENDINGS),
    ...collectStrings(FINAL),
    ...collectStrings(SHIP),
    ...collectStrings(HOSPITAL),
    ...collectStrings(LIBRARY),
    ...collectStrings(TRAIN)
  ];

  const tokenRegex = /\{\{([a-zA-Z0-9_-]+):([^|{}]*)\|([^{}]*)\}\}/g;
  const foundTokens = [];
  for (const str of allDataStrings) {
    for (const match of str.matchAll(tokenRegex)) {
      foundTokens.push({
        raw: match[0],
        cardId: match[1],
        shown: match[2],
        fallback: match[3]
      });
    }
  }

  assert.ok(foundTokens.length >= 2, "expected story-forgets tokens in js/data/");

  for (const token of foundTokens) {
    assert.equal(
      resolveStoryText(token.raw, makeMemories([])),
      token.shown,
      `unspent ${token.raw} should resolve to ${token.shown}`
    );
    assert.equal(
      resolveStoryText(token.raw, makeMemories([token.cardId])),
      token.fallback,
      `spent ${token.raw} should resolve to ${token.fallback}`
    );
  }

  // Verify full Keep Yourself ending and Ship gate 1 spend line in both states.
  assert.equal(
    resolveStoryText(ENDINGS.keep.text, makeMemories([])),
    "The pain arrives all at once. Dev. The cold. The jacket. It hurts, and it is yours. You wake up with your hand in someone else's."
  );
  assert.equal(
    resolveStoryText(ENDINGS.keep.text, makeMemories(["devface"])),
    "The pain arrives all at once. Someone. The cold. The jacket. It hurts, and it is yours. You wake up with your hand in someone else's."
  );

  assert.equal(
    resolveStoryText(SHIP.gates[0].spend.lines.devface, makeMemories([])),
    "Remember where Dev hid the key"
  );
  assert.equal(
    resolveStoryText(SHIP.gates[0].spend.lines.devface, makeMemories(["devface"])),
    "Remember where someone hid the key"
  );
});

test("resolveStorySegments marks forgotten spans and preserves [[clue]] markup", () => {
  const sample = "Ask {{devface:Dev|someone}} about [[4-1-7]].";
  const unspentSegments = resolveStorySegments(sample, makeMemories([]));
  assert.deepEqual(unspentSegments, [
    { text: "Ask ", forgotten: false },
    { text: "Dev", forgotten: false, cardId: "devface" },
    { text: " about [[4-1-7]].", forgotten: false }
  ]);

  const spentSegments = resolveStorySegments(sample, makeMemories(["devface"]));
  assert.deepEqual(spentSegments, [
    { text: "Ask ", forgotten: false },
    { text: "someone", forgotten: true, cardId: "devface" },
    { text: " about [[4-1-7]].", forgotten: false }
  ]);
  assert.equal(resolveStoryText(sample, makeMemories(["devface"])), "Ask someone about [[4-1-7]].");
});

test("all clue patterns, clue labels, and [[clue]] fail.text markup in js/data/ are unchanged", () => {
  const expectedClues = {
    "ship-1": { pattern: "4-?1-?7", label: "Enter 4-1-7 on the lock", highlight: "[[4-1-7]]" },
    "ship-2": { pattern: "port", label: "Take the port stairs", highlight: "[[PORT]]" },
    "ship-3": { pattern: "mara", label: "Call out to Mara", highlight: "[[MARA]]" },
    "hospital-1": { pattern: "ella", label: "Say, 'Please, Ella.'", highlight: "[[ELLA]]" },
    "hospital-2": { pattern: "0-?9-?2-?2", label: "Enter 0-9-2-2", highlight: "[[0-9-2-2]]" },
    "hospital-3": { pattern: "home", label: "Answer, 'I'm coming home.'", highlight: "[[HOME]]" },
    "library-1": { pattern: "ember", label: "Ask for the ember shelf", highlight: "[[EMBER]]" },
    "library-2": { pattern: "lullaby", label: "Whisper 'lullaby' to the lock", highlight: "[[LULLABY]]" },
    "library-3": { pattern: "left ?3|3 ?left", label: "Go to the left side, third shelf", highlight: "[[Left3]]" },
    "train-1": { pattern: "seat ?12|12", label: "Say, 'Seat 12.'", highlight: "[[12]]" },
    "train-2": { pattern: "lina", label: "Say, 'Thank you, Lina.'", highlight: "[[LINA]]" },
    "train-3": { pattern: "hold", label: "Hold on", highlight: "[[HOLD]]" }
  };

  let checkedCount = 0;
  for (const setting of SETTINGS) {
    for (const gate of setting.gates) {
      const expected = expectedClues[gate.id];
      assert.ok(expected, `unexpected gate id: ${gate.id}`);
      assert.equal(gate.clue.pattern, expected.pattern, `${gate.id} clue.pattern changed`);
      assert.equal(gate.clue.label, expected.label, `${gate.id} clue.label changed`);
      assert.ok(
        gate.fail.text.includes(expected.highlight),
        `${gate.id} fail.text missing ${expected.highlight}`
      );
      assert.equal(
        gate.fail.text.includes("{{"),
        false,
        `${gate.id} fail.text must not contain story-forgets tokens`
      );
      assert.equal(
        gate.clue.label.includes("{{"),
        false,
        `${gate.id} clue.label must not contain story-forgets tokens`
      );
      checkedCount += 1;
    }
  }

  assert.equal(checkedCount, Object.keys(expectedClues).length);
});
