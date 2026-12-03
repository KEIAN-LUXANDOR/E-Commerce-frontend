import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const children = [];
let stopping = false;

function stop(exitCode) {
  if (stopping) return;
  stopping = true;
  process.exitCode = exitCode;

  for (const child of children) {
    if (child.exitCode === null) child.kill();
  }
}

function start(name, args) {
  const child = spawn(process.execPath, args, { cwd: root, stdio: "inherit" });
  children.push(child);
  child.on("error", (error) => {
    console.error(`[dev] Could not start ${name}:`, error);
    stop(1);
  });
  child.on("exit", (code, signal) => {
    if (stopping) return;
    if (signal) console.error(`[dev] ${name} exited with signal ${signal}.`);
    stop(code ?? 1);
  });
}

process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));

start("local API", [resolve(root, "scripts", "dev-api.mjs")]);
start("Next.js", [resolve(root, "node_modules", "next", "dist", "bin", "next"), "dev"]);
