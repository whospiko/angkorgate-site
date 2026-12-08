#!/usr/bin/env node
/**
 * Syncs the current AngkorGate release version across angkorgate-version.json,
 * web/src/lib/angkorgate-version.json, and M-Press markdown documentation.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

const SEMVER_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

function parseArgs(argv) {
  const opts = {
    version: "",
    tag: "",
    releaseType: "full",
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--version") {
      opts.version = argv[++i] ?? "";
    } else if (arg.startsWith("--version=")) {
      opts.version = arg.slice("--version=".length);
    } else if (arg === "--tag") {
      opts.tag = argv[++i] ?? "";
    } else if (arg.startsWith("--tag=")) {
      opts.tag = arg.slice("--tag=".length);
    } else if (arg === "--release-type") {
      opts.releaseType = argv[++i] ?? "full";
    } else if (arg.startsWith("--release-type=")) {
      opts.releaseType = arg.slice("--release-type=".length);
    } else if (!arg.startsWith("-") && !opts.version) {
      opts.version = arg.replace(/^(sdk-v|v)/, "");
    } else if (arg === "-h" || arg === "--help") {
      console.log(
        "Usage: node scripts/sync-version.mjs --version <x.y.z> [--tag <vX.Y.Z|sdk-vX.Y.Z>] [--release-type <full|sdk>]"
      );
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return opts;
}

function replaceVersionLine(filePath, replacers) {
  const fullPath = path.join(ROOT_DIR, filePath);
  let content = fs.readFileSync(fullPath, "utf8");
  for (const { pattern, replacement, label } of replacers) {
    if (!pattern.test(content)) {
      throw new Error(`Pattern for ${label} not found in ${filePath}`);
    }
    content = content.replace(pattern, replacement);
  }
  fs.writeFileSync(fullPath, content, "utf8");
  console.log(`Synced ${filePath}`);
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const cleanVersion = opts.version.replace(/^(sdk-v|v)/, "").trim();
  if (!SEMVER_RE.test(cleanVersion)) {
    throw new Error(`Invalid SemVer version "${opts.version}"`);
  }

  const rootVersionPath = path.join(ROOT_DIR, "angkorgate-version.json");
  const current = JSON.parse(fs.readFileSync(rootVersionPath, "utf8"));

  const isSdkOnly =
    opts.releaseType === "sdk" || opts.tag.startsWith("sdk-v");
  const tag =
    opts.tag || (isSdkOnly ? `sdk-v${cleanVersion}` : `v${cleanVersion}`);
  const dockerTag = isSdkOnly ? current.dockerTag : cleanVersion;

  const nextManifest = {
    version: cleanVersion,
    sdkVersion: cleanVersion,
    dockerTag,
    tag,
    releaseUrl: `https://github.com/whospiko/angkorgate/releases/tag/${tag}`,
    updatedAt: new Date().toISOString().slice(0, 10),
  };

  const formattedJson = JSON.stringify(nextManifest, null, 2) + "\n";
  fs.writeFileSync(rootVersionPath, formattedJson, "utf8");
  fs.writeFileSync(
    path.join(ROOT_DIR, "web/src/lib/angkorgate-version.json"),
    formattedJson,
    "utf8"
  );
  console.log(`Synced JSON manifests -> v${cleanVersion} (dockerTag=${dockerTag})`);

  replaceVersionLine("doc/content/index.md", [
    {
      label: "index release line",
      pattern: /\*\*Current Release:\*\* \[v[^\]]+\]\(https:\/\/github\.com\/whospiko\/angkorgate\/releases\/tag\/[^)]+\)/g,
      replacement: `**Current Release:** [v${cleanVersion}](${nextManifest.releaseUrl})`,
    },
  ]);

  replaceVersionLine("doc/content/guides/sdk-packages.md", [
    {
      label: "sdk release line",
      pattern: /\*\*Current SDK Release:\*\* `v[^`]+`/g,
      replacement: `**Current SDK Release:** \`v${cleanVersion}\``,
    },
    {
      label: "sdk table version cells",
      pattern: /\| (`@angkorgate\/[^`]+`) \| `[^`]+` \|/g,
      replacement: `| $1 | \`${cleanVersion}\` |`,
    },
  ]);

  replaceVersionLine("doc/content/installation/docker-compose.md", [
    {
      label: "docker release tag note",
      pattern: /ghcr\.io\/whospiko\/angkorgate:\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?/g,
      replacement: `ghcr.io/whospiko/angkorgate:${dockerTag}`,
    },
  ]);
}

main();
