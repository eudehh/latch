//! Health + metrics endpoint for orchestration (k8s probes, dashboards).
//! Read-only, exposes counters and latencies only — no keys, no config.

import { createServer, type Server } from "node:http";

import type { Watchtower } from "../../application/watchtower.js";

export function startHttpServer(watchtower: Watchtower, port: number, host = "127.0.0.1"): Promise<Server> {
  const server = createServer((req, res) => {
    if (req.method === "GET" && req.url === "/healthz") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: true, checkpoint: watchtower.checkpoint?.slot ?? null }));
      return;
    }
    if (req.method === "GET" && req.url === "/metrics") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify(watchtower.metrics.snapshot()));
      return;
    }
    res.writeHead(404).end();
  });
  return new Promise((resolve) => server.listen(port, host, () => resolve(server)));
}
