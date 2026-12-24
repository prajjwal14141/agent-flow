
const { test } = require("node:test");
const assert = require("node:assert/strict");

const { validateWorkflow } = require("./graph-validator");

function createNode(id, type) {
  return {
    id,
    type,
    data: type === "aiNode" ? { prompt: "Summarize the input" } : {},
  };
}

const nodes = [
  createNode("input", "input"),
  createNode("ai1", "aiNode"),
  createNode("output", "output"),
];

const edges = [
  { source: "input", target: "ai1" },
  { source: "ai1", target: "output" },
];

test("accepts a valid linear workflow", () => {
  assert.equal(validateWorkflow(nodes, edges).valid, true);
});

test("rejects duplicate node IDs", () => {
  const invalid = [...nodes, createNode("ai1", "aiNode")];

  assert.equal(validateWorkflow(invalid, edges).valid, false);
});

test("rejects unsupported node types", () => {
  const invalid = [
    createNode("input", "input"),
    createNode("unknown", "database"),
    createNode("output", "output"),
  ];

  assert.equal(
    validateWorkflow(invalid, [
      { source: "input", target: "unknown" },
      { source: "unknown", target: "output" },
    ]).valid,
    false
  );
});

test("rejects cyclic workflows", () => {
  const cyclicEdges = [
    ...edges,
    { source: "ai1", target: "input" },
  ];

  assert.equal(
    validateWorkflow(nodes, cyclicEdges).valid,
    false
  );
});

test("rejects disconnected nodes", () => {
  const invalid = [
    ...nodes,
    createNode("ai2", "aiNode"),
  ];

  assert.equal(
    validateWorkflow(invalid, edges).valid,
    false
  );
});

test("rejects edges referencing missing nodes", () => {
  const invalidEdges = [
    ...edges,
    { source: "missing", target: "output" },
  ];

  assert.equal(
    validateWorkflow(nodes, invalidEdges).valid,
    false
  );
});

test("rejects AI nodes without prompts", () => {
  const invalid = [
    nodes[0],
    { id: "ai1", type: "aiNode", data: { prompt: "" } },
    nodes[2],
  ];

  assert.equal(
    validateWorkflow(invalid, edges).valid,
    false
  );
});
