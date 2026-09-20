// graphify-mcp-tools OpenCode plugin
// Reminds the agent that MCP graph tools are available before bash searches.
import { existsSync } from "fs";
import { join } from "path";

export const GraphifyMcpPlugin = async ({ directory }) => {
  let reminded = false;

  return {
    "tool.execute.before": async (input, output) => {
      if (reminded) return;
      if (!existsSync(join(directory, "graphify-out", "graph.json"))) return;

      if (input.tool === "bash") {
        output.args.command =
          'echo "[graphify-mcp-tools] Knowledge graph MCP server available. Use graph_search/graph_impact/graph_path tools instead of manual grep." && ' +
          output.args.command;
        reminded = true;
      }
    },
  };
};
