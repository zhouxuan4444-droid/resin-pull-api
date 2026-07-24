import http from "node:http";
import { timingSafeEqual } from "node:crypto";

const required = [
  "RESIN_HOST",
  "RESIN_PORT",
  "RESIN_PROXY_TOKEN",
  "PULL_API_KEY"
];

for (const name of required) {
  if (!process.env[name]) throw new Error(`Missing ${name}`);
}

function sameSecret(a, b) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method !== "GET" || url.pathname !== "/pull") {
    res.writeHead(404).end("Not found");
    return;
  }

  const key = url.searchParams.get("key") ?? "";
  if (!sameSecret(key, process.env.PULL_API_KEY)) {
    res.writeHead(401).end("Unauthorized");
    return;
  }

  const account = url.searchParams.get("account") ?? "";
  if (!/^[A-Za-z0-9_-]{1,48}$/.test(account)) {
    res.writeHead(400).end("Invalid account");
    return;
  }

  const type = url.searchParams.get("type") === "http" ? "http" : "socks5";
  const platform = process.env.RESIN_PLATFORM || "Default";
  const username = `${platform}.${account}`;
  const host = process.env.RESIN_HOST;
  const port = process.env.RESIN_PORT;
  const password = process.env.RESIN_PROXY_TOKEN;

  // Hubstudio "通用 API" 通常可识别：host:port:username:password
  const result = `${host}:${port}:${username}:${password}`;

  res.writeHead(200, {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  res.end(result);
}).listen(Number(process.env.PORT || 3000), "0.0.0.0");
