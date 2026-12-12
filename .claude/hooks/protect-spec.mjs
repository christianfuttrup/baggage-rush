let input = "";
process.stdin.on("data", (c) => (input += c));
process.stdin.on("end", () => {
  const path = (JSON.parse(input).tool_input?.file_path ?? "").replace(/\\/g, "/");
  if (/(^|\/)tests\//.test(path) || /(^|\/)SPEC\.md$/.test(path)) {
    console.error("Blocked: SPEC.md and tests/ are owned by the lead. Explain the problem instead.");
    process.exit(2);
  }
  process.exit(0);
});
