/// <reference types="node" />
// Shared helpers for source-row guards (first-run-setup-flow): read shipped
// source under frontend/src and strip its comments with the TypeScript
// scanner, so a call shape a comment names is never counted as a call site
// (.claude/rules/testing.md, guard quality v1.0.33). The scanner reads string
// and template literals as tokens, so a `//` inside a URL is not a comment.

import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import ts from 'typescript'

/** frontend/src/, absolute. import.meta.dirname, not a file URL: under jsdom the URL global is jsdom's. */
export const SRC_DIR = resolve(import.meta.dirname, '..')

/** Every non-test `.ts`/`.tsx` file under frontend/src, as paths relative to it (posix separators). */
export function shippedSourceFiles(): string[] {
  const out: string[] = []
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const abs = join(dir, entry.name)
      if (entry.isDirectory()) {
        if (entry.name === 'test' || entry.name === 'node_modules') continue
        walk(abs)
        continue
      }
      if (!/\.(ts|tsx)$/.test(entry.name)) continue
      if (/\.test\.(ts|tsx)$/.test(entry.name) || entry.name.endsWith('.d.ts')) continue
      out.push(relative(SRC_DIR, abs).split('\\').join('/'))
    }
  }
  walk(SRC_DIR)
  return out.sort()
}

export function readSource(rel: string): string {
  return readFileSync(join(SRC_DIR, rel), 'utf8')
}

/** The source with every comment replaced by whitespace (newlines kept, so line numbers hold). */
export function stripComments(src: string, jsx = true): string {
  const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, jsx ? ts.LanguageVariant.JSX : ts.LanguageVariant.Standard, src)
  let out = ''
  let kind = scanner.scan()
  while (kind !== ts.SyntaxKind.EndOfFileToken) {
    const text = scanner.getTokenText()
    if (kind === ts.SyntaxKind.SingleLineCommentTrivia || kind === ts.SyntaxKind.MultiLineCommentTrivia) {
      out += text.replace(/[^\n]/g, ' ')
    } else {
      out += text
    }
    kind = scanner.scan()
  }
  return out
}

/** Comment-stripped source of every shipped file, keyed by its path relative to frontend/src. */
export function strippedShippedSources(): Map<string, string> {
  const map = new Map<string, string>()
  for (const rel of shippedSourceFiles()) map.set(rel, stripComments(readSource(rel), rel.endsWith('.tsx')))
  return map
}

/** Paths (relative to frontend/src) whose stripped source matches `re`. */
export function filesMatching(sources: Map<string, string>, re: RegExp): string[] {
  const hits: string[] = []
  for (const [rel, src] of sources) {
    re.lastIndex = 0
    if (re.test(src)) hits.push(rel)
  }
  return hits.sort()
}
