import { writeFileSync } from "node:fs";
import { createInterface } from "node:readline";

let open = false;
let selected = false;
const scenario = process.argv[2];
const exitMarker = process.argv[3];
if (exitMarker) process.on("exit", () => writeFileSync(exitMarker, "exited"));
const names = ["genexus_kb", "genexus_list_objects", "genexus_query", "genexus_read", "genexus_whoami"];
const rows = [
  { guid: "guid-a", name: "Calculate", module: "Billing", path: "Billing/Calculate", type: "Procedure" },
  { guid: "guid-b", name: "Calculate", module: "Sales", path: "Sales/Calculate", type: "Procedure" },
];
const respond = (id, result) => console.log(JSON.stringify({ jsonrpc: "2.0", id, result }));
const tool = (id, data, isError = false) =>
  respond(id, { content: [{ type: "text", text: JSON.stringify(data) }], isError });
const input = createInterface({ input: process.stdin });
input.on("line", (line) => {
  const { id, method, params } = JSON.parse(line);
  if (id === undefined) return;
  if (method === "initialize") {
    return respond(id, {
      protocolVersion: "2025-06-18", capabilities: { tools: {} },
      serverInfo: { name: "Genexus18MCP fixture", version: "4.8.0" },
    });
  }
  if (method === "tools/list") {
    const advertised = scenario === "missing" ? names.slice(0, 3) : names;
    return respond(id, { tools: advertised.map((name) => ({ name, inputSchema: { type: "object" } })) });
  }
  const { name, arguments: args } = params;
  if (name === "genexus_kb" && args.action === "open") {
    open = args.alias === "gx-studio" && args.major === "18" && args.persist === false;
    return tool(id, open ? { status: "ok", result: { opened: "gx-studio" } } : { status: "error" });
  }
  if (name === "genexus_kb" && args.action === "select") {
    selected = open && args.alias === "gx-studio";
    return tool(id, selected ? { selectedKb: "gx-studio" } : { status: "error" });
  }
  if (!selected || args.kb !== "gx-studio") {
    return tool(id, { status: "error", error: { code: "KB_CONTEXT_REQUIRED" } }, true);
  }
  if (name === "genexus_kb") return tool(id, { environment: "Development" });
  if (name === "genexus_whoami") return tool(id, { geneXus: { version: "18 U16" } });
  if (scenario === "offline") process.exit(0);
  if (scenario === "invalid") return tool(id, { unexpected: true });
  if (scenario === "backend-error") {
    return tool(id, { status: "error", error: { code: "IndexNotReady", message: "/private/KB" } }, true);
  }
  if (name === "genexus_read") {
    if (args.part !== "Source" || args.guid !== "guid-b") {
      return tool(id, { status: "error", error: { code: "ObjectNotFound" } }, true);
    }
    if (scenario === "paged-source") {
      if (args.limit === 0) return tool(id, { _meta: { truncated: { reason: "response_exceeded_cap" } } });
      if (args.limit > 50) return tool(id, { isTruncated: true, truncatedByGateway: true, source: "cut" });
      if (args.offset === 1) return tool(id, { source: "Print Sales" });
      return tool(id, {
        source: "// first line\r\n\n\n// ... [CONTENT TRUNCATED. USE PAGINATION (offset/limit) TO READ FURTHER] ... //\n",
        truncated: true, suggestedNextOffset: 1,
      });
    }
    const send = () => tool(id, { source: "UHJpbnQgU2FsZXM=", isBase64: true });
    if (scenario === "slow") return setTimeout(send, 500);
    return send();
  }
  if (args.typeFilter === "Module") {
    return tool(id, { results: [{ name: "Sales", type: "Module", path: "Sales" }], hasMore: false });
  }
  if (name === "genexus_query" && args.limit > 1) {
    return tool(id, { isTruncated: true, hasMore: true, nextCursor: "cursor-for-unreturned-row", results: [rows[0]] });
  }
  const matches = args.pathPrefix ? rows.filter((row) => args.pathPrefix === row.module) : rows;
  const from = name === "genexus_query" ? (args.cursor ? 1 : 0) : args.offset;
  const hasMore = from + args.limit < matches.length;
  return tool(id, { status: "ok", result: {
    results: matches.slice(from, from + args.limit), hasMore,
    ...(hasMore && (name === "genexus_query" ? { nextCursor: "next-page" } : { nextOffset: from + args.limit })),
  } });
});
