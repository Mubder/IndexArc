import { createRequire } from "module";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

export interface VaultCoreAddon {
  version: () => string;
  sealText: (password: string, aad: string, text: string) => string;
  openText: (password: string, aad: string, blob: string) => string;
}

export function vaultCoreCandidates(): string[] {
  const here = path.dirname(fileURLToPath(import.meta.url));
  return [
    path.join(process.cwd(), "native", "vault-core.node"),
    path.join(here, "vault-core.node"),
    path.join(here, "..", "native", "vault-core.node"),
    path.join(here, "..", "..", "native", "vault-core.node"),
  ];
}

/** Load the Node-API build of vault-core. Missing file returns null. */
export function loadVaultCore(): VaultCoreAddon | null {
  const require = createRequire(import.meta.url);
  for (const file of vaultCoreCandidates()) {
    if (!fs.existsSync(file)) continue;
    return require(file) as VaultCoreAddon;
  }
  return null;
}

export function vaultCoreReady(): { version: string; roundTrip: boolean } | null {
  const addon = loadVaultCore();
  if (!addon) return null;
  const blob = addon.sealText("indexarc", "boot", "ok");
  return { version: addon.version(), roundTrip: addon.openText("indexarc", "boot", blob) === "ok" };
}
