const fs = require("fs");
const path = require("path");
const src = path.join(__dirname, "..", "native", "vault-core.node");
const dest = path.join(__dirname, "..", "dist", "vault-core.node");
if (!fs.existsSync(src)) {
  console.error("[build] native/vault-core.node is missing. Run `npm run build:native` first.");
  process.exit(1);
}
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.copyFileSync(src, dest);
console.log("[build] vault-core.node → dist/vault-core.node");
