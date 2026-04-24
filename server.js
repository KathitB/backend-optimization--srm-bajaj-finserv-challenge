const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// 🔹 Replace with your details
const USER_ID = "admin";
const EMAIL = "admin@gmail.com";
const ROLL = "Welcome@123";

app.post("/bfhl", (req, res) => {
  const input = req.body.data;

  let invalid = [];
  let duplicates = [];
  let seenEdges = new Set();
  let duplicateSet = new Set();

  let graph = {};
  let childSet = new Set();

  // 🔹 Validate + build graph
  input.forEach((item) => {
    if (typeof item !== "string") {
      invalid.push(item);
      return;
    }

    const trimmed = item.trim();

    // Validate format
    if (!/^[A-Z]->[A-Z]$/.test(trimmed) || trimmed[0] === trimmed[3]) {
      invalid.push(item);
      return;
    }

    // Duplicate check
    if (seenEdges.has(trimmed)) {
      duplicateSet.add(trimmed);
      return;
    }
    seenEdges.add(trimmed);

    const [parent, child] = trimmed.split("->");

    // Multi-parent check
    if (childSet.has(child)) return;

    childSet.add(child);

    if (!graph[parent]) graph[parent] = [];
    graph[parent].push(child);
  });

  duplicates = [...duplicateSet];

  // 🔹 Find all nodes
  let nodes = new Set();
  Object.keys(graph).forEach((p) => {
    nodes.add(p);
    graph[p].forEach((c) => nodes.add(c));
  });

  // 🔹 Find roots
  let roots = [...nodes].filter((n) => !childSet.has(n));

  let visited = new Set();
  let hierarchies = [];
  let totalTrees = 0;
  let totalCycles = 0;
  let maxDepth = 0;
  let largestRoot = "";

  function dfs(node, path) {
    if (path.has(node)) return "cycle";

    path.add(node);

    let children = graph[node] || [];
    let obj = {};
    let depth = 1;

    for (let child of children) {
      let result = dfs(child, new Set(path));

      if (result === "cycle") return "cycle";

      obj[child] = result.tree;
      depth = Math.max(depth, 1 + result.depth);
    }

    return { tree: obj, depth };
  }

  // 🔹 Process each root
  function processComponent(start) {
    let stack = [start];
    let component = new Set();

    while (stack.length) {
      let node = stack.pop();
      if (component.has(node)) continue;

      component.add(node);

      (graph[node] || []).forEach((n) => stack.push(n));
    }

    let root = [...component].find((n) => !childSet.has(n));
    if (!root) root = [...component].sort()[0];

    let result = dfs(root, new Set());

    if (result === "cycle") {
      totalCycles++;
      return {
        root,
        tree: {},
        has_cycle: true,
      };
    } else {
      totalTrees++;
      if (
        result.depth > maxDepth ||
        (result.depth === maxDepth && root < largestRoot)
      ) {
        maxDepth = result.depth;
        largestRoot = root;
      }

      return {
        root,
        tree: { [root]: result.tree },
        depth: result.depth,
      };
    }
  }

  // 🔹 Visit all components
  nodes.forEach((n) => {
    if (!visited.has(n)) {
      let componentNodes = [];
      let stack = [n];

      while (stack.length) {
        let curr = stack.pop();
        if (visited.has(curr)) continue;

        visited.add(curr);
        componentNodes.push(curr);

        (graph[curr] || []).forEach((c) => stack.push(c));
        Object.keys(graph).forEach((p) => {
          if ((graph[p] || []).includes(curr)) stack.push(p);
        });
      }

      hierarchies.push(processComponent(n));
    }
  });

  res.json({
    user_id: USER_ID,
    email_id: EMAIL,
    college_roll_number: ROLL,
    hierarchies,
    invalid_entries: invalid,
    duplicate_edges: duplicates,
    summary: {
      total_trees: totalTrees,
      total_cycles: totalCycles,
      largest_tree_root: largestRoot,
    },
  });
});

app.listen(3000, () => console.log("Server running on port 3000"));
