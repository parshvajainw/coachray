"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { loadMonitorSpecs, evaluateMonitor } = require("../../dist/engine/monitors");

const repoRoot = path.resolve(__dirname, "..", "..");
const catalogDir = path.join(repoRoot, "catalog", "monitors");
const fixtureDir = path.join(repoRoot, "tests", "monitors");

function fixtureEvents(id) {
  const file = path.join(fixtureDir, `${id}.jsonl`);
  return fs
    .readFileSync(file, "utf8")
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

function specById(specs, id) {
  const spec = specs.find((s) => s.id === id);
  assert.ok(spec, `missing spec ${id}`);
  return spec;
}

test("monitor YAML includes required fields", () => {
  const specs = loadMonitorSpecs(catalogDir);
  const ids = ["model-roi", "repeat-prompt", "secret-leak", "waste-loop", "context-bloat"];
  for (const id of ids) {
    const spec = specById(specs, id);
    assert.ok(spec.trigger.length > 0, `${id} trigger`);
    assert.ok(spec.thresholds && typeof spec.thresholds === "object", `${id} thresholds`);
    assert.ok(spec.example_jsonl.length > 0, `${id} example_jsonl`);
    assert.ok(
      ["block", "ask", "nudge", "draft"].includes(spec.expected_action),
      `${id} expected_action`
    );
    JSON.parse(spec.example_jsonl);
  }
});

test("model-roi nudges on heavy model tiny nit", () => {
  const spec = specById(loadMonitorSpecs(catalogDir), "model-roi");
  const [event] = fixtureEvents("model-roi");
  const finding = evaluateMonitor(spec, event, []);
  assert.equal(finding?.action, spec.expected_action);
});

test("repeat-prompt drafts after three hashes", () => {
  const spec = specById(loadMonitorSpecs(catalogDir), "repeat-prompt");
  const events = fixtureEvents("repeat-prompt");
  const event = events[events.length - 1];
  const history = events.slice(0, -1);
  const finding = evaluateMonitor(spec, event, history);
  assert.equal(finding?.action, spec.expected_action);
});

test("secret-leak blocks secret-looking hits", () => {
  const spec = specById(loadMonitorSpecs(catalogDir), "secret-leak");
  const [event] = fixtureEvents("secret-leak");
  const finding = evaluateMonitor(spec, event, []);
  assert.equal(finding?.action, spec.expected_action);
});

test("waste-loop nudges on repeated tool+target", () => {
  const spec = specById(loadMonitorSpecs(catalogDir), "waste-loop");
  const events = fixtureEvents("waste-loop");
  const event = events[events.length - 1];
  const history = events.slice(0, -1);
  const finding = evaluateMonitor(spec, event, history);
  assert.equal(finding?.action, spec.expected_action);
});

test("context-bloat nudges over 80 percent", () => {
  const spec = specById(loadMonitorSpecs(catalogDir), "context-bloat");
  const [event] = fixtureEvents("context-bloat");
  const finding = evaluateMonitor(spec, event, []);
  assert.equal(finding?.action, spec.expected_action);
});
