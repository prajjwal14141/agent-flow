
const ALLOWED_NODE_TYPES = new Set([
  "input",
  "aiNode",
  "output",
]);

const MAX_NODES = 50;
const MAX_EDGES = 100;
const MAX_PROMPT_LENGTH = 10000;

function validateWorkflow(nodes, edges) {
  const errors = [];

  // 1. Validate basic structure
  if (!Array.isArray(nodes) || nodes.length === 0) {
    return {
      valid: false,
      errors: ["Workflow must contain at least one node."],
    };
  }

  if (!Array.isArray(edges)) {
    return {
      valid: false,
      errors: ["Edges must be an array."],
    };
  }

  if (nodes.length > MAX_NODES) {
    errors.push(`Maximum ${MAX_NODES} nodes allowed.`);
  }

  if (edges.length > MAX_EDGES) {
    errors.push(`Maximum ${MAX_EDGES} edges allowed.`);
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  // 2. Validate node IDs and types
  const nodeMap = new Map();

  for (const node of nodes) {
    if (!node || typeof node !== "object") {
      errors.push("Invalid node object.");
      continue;
    }

    if (
      typeof node.id !== "string" ||
      node.id.trim().length === 0
    ) {
      errors.push("Every node must have a valid ID.");
      continue;
    }

    if (nodeMap.has(node.id)) {
      errors.push(`Duplicate node ID: ${node.id}`);
      continue;
    }

    if (!ALLOWED_NODE_TYPES.has(node.type)) {
      errors.push(
        `Unsupported node type: ${node.type}`
      );
      continue;
    }

    if (node.type === "aiNode") {
      const prompt = node.data?.prompt;

      if (
        typeof prompt !== "string" ||
        prompt.trim().length === 0
      ) {
        errors.push(
          `AI node ${node.id} must have a prompt.`
        );
      } else if (prompt.length > MAX_PROMPT_LENGTH) {
        errors.push(
          `Prompt in node ${node.id} exceeds the maximum length.`
        );
      }
    }

    nodeMap.set(node.id, node);
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  // 3. Find input and output nodes
  const inputNodes = nodes.filter(
    (node) => node.type === "input"
  );

  const outputNodes = nodes.filter(
    (node) => node.type === "output"
  );

  if (inputNodes.length !== 1) {
    errors.push("Workflow must contain exactly one input node.");
  }

  if (outputNodes.length !== 1) {
    errors.push("Workflow must contain exactly one output node.");
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const inputNode = inputNodes[0];
  const outputNode = outputNodes[0];

  // 4. Build adjacency structures
  const adjacency = new Map();
  const reverseAdjacency = new Map();
  const edgeSet = new Set();

  for (const node of nodes) {
    adjacency.set(node.id, []);
    reverseAdjacency.set(node.id, []);
  }

  for (const edge of edges) {
    if (
      !edge ||
      typeof edge.source !== "string" ||
      typeof edge.target !== "string"
    ) {
      errors.push("Invalid edge definition.");
      continue;
    }

    const { source, target } = edge;

    if (!nodeMap.has(source)) {
      errors.push(`Edge references missing source: ${source}`);
      continue;
    }

    if (!nodeMap.has(target)) {
      errors.push(`Edge references missing target: ${target}`);
      continue;
    }

    if (source === target) {
      errors.push(`Self-loop detected at node: ${source}`);
      continue;
    }

    const edgeKey = `${source}->${target}`;

    if (edgeSet.has(edgeKey)) {
      errors.push(`Duplicate edge: ${edgeKey}`);
      continue;
    }

    edgeSet.add(edgeKey);

    adjacency.get(source).push(target);
    reverseAdjacency.get(target).push(source);
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  // 5. Check input/output direction
  if (reverseAdjacency.get(inputNode.id).length > 0) {
    errors.push("Input node cannot have incoming edges.");
  }

  if (adjacency.get(outputNode.id).length > 0) {
    errors.push("Output node cannot have outgoing edges.");
  }

  if (reverseAdjacency.get(outputNode.id).length === 0) {
    errors.push("Output node must have at least one incoming edge.");
  }

  // 6. Detect cycles using Kahn's algorithm
  const inDegree = new Map();

  for (const node of nodes) {
    inDegree.set(
      node.id,
      reverseAdjacency.get(node.id).length
    );
  }

  const queue = [];

  for (const node of nodes) {
    if (inDegree.get(node.id) === 0) {
      queue.push(node.id);
    }
  }

  let processedCount = 0;
  let head = 0;

  while (head < queue.length) {
    const current = queue[head++];
    processedCount++;

    for (const neighbor of adjacency.get(current)) {
      inDegree.set(
        neighbor,
        inDegree.get(neighbor) - 1
      );

      if (inDegree.get(neighbor) === 0) {
        queue.push(neighbor);
      }
    }
  }

  if (processedCount !== nodes.length) {
    errors.push("Cycle detected. Workflows must be acyclic.");
  }

  // 7. Check reachability from input
  function traverse(start, graph) {
    const visited = new Set([start]);
    const stack = [start];

    while (stack.length > 0) {
      const current = stack.pop();

      for (const neighbor of graph.get(current)) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          stack.push(neighbor);
        }
      }
    }

    return visited;
  }

  const reachableFromInput = traverse(
    inputNode.id,
    adjacency
  );

  for (const node of nodes) {
    if (!reachableFromInput.has(node.id)) {
      errors.push(
        `Node ${node.id} is not reachable from the input node.`
      );
    }
  }

  // 8. Check whether every node leads to output
  const canReachOutput = traverse(
    outputNode.id,
    reverseAdjacency
  );

  for (const node of nodes) {
    if (!canReachOutput.has(node.id)) {
      errors.push(
        `Node ${node.id} does not lead to the output node.`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

module.exports = { validateWorkflow };
