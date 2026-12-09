import { normalizePath, type Vault } from "obsidian";

/** Creates every missing level of a folder path, e.g. "a/b/c" creates a, a/b and a/b/c. */
export async function ensureFolderPath(vault: Vault, path: string): Promise<void> {
  const normalized = normalizePath(path);
  if (!normalized) return;
  let current = "";
  for (const segment of normalized.split("/")) {
    current = current ? `${current}/${segment}` : segment;
    if (!(await vault.adapter.exists(current))) {
      await vault.createFolder(current);
    }
  }
}
