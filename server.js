const { validateWorkflow, } = require("./src/engine/graph-validator");

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { ChatGroq } = require("@langchain/groq");
const { StateGraph, END, START } = require("@langchain/langgraph");
const multer = require('multer');
const fs = require('fs');
const pdf = require('pdf-parse-fork');
const mammoth = require('mammoth');
const upload = multer({ dest: 'uploads/' });

const app = express();
app.use(express.json({ limit: '500mb' }));
app.use(express.urlencoded({ limit: '500mb', extended: true }));

app.use(cors({
  origin: ["https://agent-flow-mu.vercel.app", "http://localhost:3003"],
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
  optionsSuccessStatus: 204
}));

// --- 1. SETUP THE BRAIN ---
const model = new ChatGroq({
  apiKey: process.env.GROQ_API_KEY,
  model: "openai/gpt-oss-20b",
});

// --- 2. DEFINE THE COMPILER ---
app.post("/run-dynamic-agent", async (req, res) => {
  try {
    const { nodes, edges, initialInput } = req.body || {};

    const validation = validateWorkflow(nodes, edges);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: "Invalid workflow.",
        details: validation.errors,
      });
    }

    if (
      typeof initialInput !== "string" ||
      initialInput.length > 100000
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid initial input.",
      });
    }
    console.log("--------------------------------");
    console.log(`Received Workflow with ${nodes.length} nodes`);

    if (!edges || edges.length === 0) {
      throw new Error("No connections found! Please draw lines between your nodes.");
    }

    const inputNode = nodes.find((n) => n.type === "input");
    if (!inputNode) {
      throw new Error("Input node is missing from the canvas.");
    }

    const outputNode = nodes.find((n) => n.type === "output");
    if (!outputNode) {
      throw new Error("Final Output node is missing from the canvas.");
    }

    const isOutputConnected = edges.some((e) => e.target === outputNode.id);
    if (!isOutputConnected) {
      throw new Error("Your Final Output node is not connected to anything!");
    }

    const getParentIds = (targetId) =>
      edges.filter((e) => e.target === targetId).map((e) => e.source);

    const getNodeLabel = (node) => {
      if (node.type === "input") return node.data?.label || "Source Data";
      if (node.type === "aiNode") return node.data?.prompt?.trim() || node.id;
      return node.id;
    };

    const workflow = new StateGraph({
      channels: {
        outputs: {
          value: (currentState, newUpdate) => ({
            ...currentState,
            ...newUpdate,
          }),
          default: () => ({}),
        },
      },
    });

    nodes.forEach((node) => {
      const nodeId = node.id;
      const nodeType = node.type;

      if (nodeType === "input") {
        workflow.addNode(nodeId, async () => {
          console.log(`▶️ START (${nodeId}): Injecting User Input`);
          return {
            outputs: {
              [nodeId]: initialInput || "",
            },
          };
        });
      } else if (nodeType === "aiNode") {
        const userPrompt = node.data?.prompt || "";

        workflow.addNode(nodeId, async (state) => {
          console.log(` Executing Node ${nodeId}...`);
          const parentIds = getParentIds(nodeId);

          const branchInput = parentIds
            .map((parentId) => {
              if (!Object.hasOwn(state.outputs ?? {}, parentId)) {
                throw new Error(
                  `Missing output from parent node: ${parentId}`
                );
              }

              return state.outputs[parentId];
            })
            .join("\n\n---\n\n");

          const msg = `
            SYSTEM INSTRUCTION: ${userPrompt}

            INPUT DATA TO PROCESS:
            "${branchInput}"
          `;

          const result = await model.invoke(msg);

          return {
            outputs: {
              [nodeId]: result.content,
            },
          };
        });
      } else {
        workflow.addNode(nodeId, async (state) => {
          const parentIds = getParentIds(nodeId);
          const nodeMap = new Map(nodes.map((n) => [n.id, n]));

          const sections = parentIds.map((parentId) => {
            if (!Object.hasOwn(state.outputs ?? {}, parentId)) {
              throw new Error(
                `Missing output from parent node: ${parentId}`
              );
            }

            const output = state.outputs[parentId];
            const parentNode = nodeMap.get(parentId);
            const label = parentNode ? getNodeLabel(parentNode) : parentId;

            return `### ${label}\n${output}`;
          });

          return {
            outputs: {
              [nodeId]: sections.join("\n\n====================\n\n"),
            },
          };
        });
      }
    });


    // Group incoming edges by their destination node.
    const incomingEdges = new Map();

    for (const edge of edges) {
      if (!incomingEdges.has(edge.target)) {
        incomingEdges.set(edge.target, []);
      }

      incomingEdges.get(edge.target).push(edge.source);
    }

    // Build synchronization-aware graph edges.
    for (const [target, parents] of incomingEdges) {
      if (parents.length === 1) {
        // Normal single-parent dependency.
        workflow.addEdge(parents[0], target);
      } else {
        // Fan-in: wait for ALL parent nodes.
        workflow.addEdge(parents, target);
      }
    }


    workflow.addEdge(START, inputNode.id);
    workflow.addEdge(outputNode.id, END);

    const compiledGraph = workflow.compile();
    const finalState = await compiledGraph.invoke({ outputs: {} });

    console.log("✅ Workflow Finished!");
    res.json({
      success: true,
      finalOutput: finalState.outputs?.[outputNode.id] || "",
    });
  } catch (error) {
    console.error(" Error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: "No file uploaded" });
    }

    const filePath = req.file.path;
    const fileExtension = req.file.originalname.split('.').pop().toLowerCase();
    let extractedText = "";

    // 1. Handle PDF
    if (fileExtension === 'pdf') {
      const dataBuffer = fs.readFileSync(filePath);

      // The fork works perfectly as a normal function
      const data = await pdf(dataBuffer);
      extractedText = data.text;
    }
    // 2. Handle DOCX
    else if (fileExtension === 'docx') {
      const result = await mammoth.extractRawText({ path: filePath });
      extractedText = result.value;
    }
    // 3. Handle TXT
    else if (fileExtension === 'txt') {
      extractedText = fs.readFileSync(filePath, 'utf8');
    }

    //CLEANUP: Delete the file from /uploads after parsing
    fs.unlinkSync(filePath);

    res.json({ success: true, text: extractedText });
  } catch (error) {
    console.error("Parsing Error:", error);
    res.status(500).json({ success: false, error: "Failed to parse file" });
  }
});
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`✅ Server is running on http://localhost:${PORT}`);
});