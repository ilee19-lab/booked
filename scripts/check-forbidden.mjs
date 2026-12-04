#!/usr/bin/env node
/**
 * Static security check (spec 01 §12, SECURITY.md, CLAUDE.md hard rules).
 *
 * Fails when app code:
 *   1. calls getSession( in server code. Server code must identify users with
 *      supabase.auth.getUser(), which re-checks the token with Supabase Auth.
 *      A file counts as client code only if it starts with the "use client" directive.
 *   2. mentions SUPABASE_SERVICE_ROLE_KEY outside an approved module. No module is
 *      approved yet: the catalog import module (after D10) and the I-7 deletion module
 *      need owner approval first, and are then added to ALLOWED_SERVICE_ROLE_PATHS.
 *
 * Usage: node scripts/check-forbidden.mjs   (exit code 1 when a violation is found)
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

/** Folders and root files that hold application code. */
export const SCAN_ROOTS = [
  "src",
  "middleware.ts",
  "proxy.ts",
  "next.config.ts",
];

/** Paths (relative, forward slashes) allowed to reference the service-role key. Empty in P0. */
export const ALLOWED_SERVICE_ROLE_PATHS = [];

const CODE_FILE = /\.(c|m)?(j|t)sx?$/;
const SKIP_DIRS = new Set(["node_modules", ".next"]);

/** True when the file begins with a "use client" directive (comments and blank lines allowed before it). */
export function isClientFile(content) {
  const withoutComments = content
    .replace(/^﻿/, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "")
    .trimStart();
  return /^["']use client["']/.test(withoutComments);
}

/**
 * Returns a list of violations for the given files.
 * @param {{ path: string, content: string }[]} files  path uses forward slashes
 * @returns {{ path: string, line: number, rule: string }[]}
 */
export function findViolations(files) {
  const violations = [];
  for (const { path, content } of files) {
    const client = isClientFile(content);
    const serviceRoleAllowed = ALLOWED_SERVICE_ROLE_PATHS.some(
      (allowed) => path === allowed || path.startsWith(`${allowed}/`),
    );
    content.split(/\r?\n/).forEach((text, index) => {
      if (!client && /\bgetSession\s*\(/.test(text)) {
        violations.push({
          path,
          line: index + 1,
          rule: "getSession() in server code: use supabase.auth.getUser()",
        });
      }
      if (!serviceRoleAllowed && text.includes("SUPABASE_SERVICE_ROLE_KEY")) {
        violations.push({
          path,
          line: index + 1,
          rule: "service-role key outside an approved module",
        });
      }
    });
  }
  return violations;
}

function collectFiles(rootDir) {
  const files = [];
  const walk = (absolute) => {
    let stats;
    try {
      stats = statSync(absolute);
    } catch {
      return; // optional root (for example proxy.ts) does not exist yet
    }
    if (stats.isDirectory()) {
      for (const entry of readdirSync(absolute)) {
        if (!SKIP_DIRS.has(entry)) walk(join(absolute, entry));
      }
    } else if (CODE_FILE.test(absolute)) {
      files.push({
        path: relative(rootDir, absolute).split(sep).join("/"),
        content: readFileSync(absolute, "utf8"),
      });
    }
  };
  for (const root of SCAN_ROOTS) walk(join(rootDir, root));
  return files;
}

const isMain =
  process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const projectRoot = fileURLToPath(new URL("..", import.meta.url));
  const files = collectFiles(projectRoot);
  const violations = findViolations(files);
  if (violations.length > 0) {
    console.error("Forbidden patterns found:");
    for (const v of violations)
      console.error(`  ${v.path}:${v.line}  ${v.rule}`);
    process.exit(1);
  }
  console.log(`check:forbidden passed (${files.length} files scanned).`);
}
