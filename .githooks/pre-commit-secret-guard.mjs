#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

function maskSecret(val) {
  const s = String(val || '').trim();
  if (s.length <= 5) return '***';
  return `${s.slice(0, 4)}*** (len ${s.length})`;
}

const BLOCKED_FILENAME_PATTERNS = [
  { reason: 'Environment file (.env)', re: /(?:^|\/)\.env(?:\..+)?$/i, allow: /(?:^|\/)\.env\.example$/i },
  { reason: 'Playwright/Browser auth state dump', re: /(?:^|\/)(?:auth(?:_[^/]+)?\.json|[^/]*storage_state[^/]*\.json)$/i },
  { reason: 'Captured API/session dump', re: /(?:^|\/)(?:captured_apis|detailed_apis)\.json$/i },
  { reason: 'Private key or certificate file', re: /\.(?:pem|key|p12|pfx|jks|kdbx)$/i },
  { reason: 'Service account / credentials JSON', re: /(?:^|\/)[^/]*(?:service[-_]?account|credentials)[^/]*\.json$/i }
];

const SECRET_CONTENT_PATTERNS = [
  { type: 'Google / Firebase API Key', re: /AIza[0-9A-Za-z_-]{35}/g },
  { type: 'Google OAuth Client Secret', re: /GOCSPX-[0-9A-Za-z_-]{20,}/g },
  { type: 'Google OAuth Access Token', re: /ya29\.[0-9A-Za-z_-]{20,}/g },
  { type: 'Google Apps Script Live Web App URL', re: /https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,}\/exec/g },
  { type: 'Private Key Block (PEM)', re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/g },
  { type: 'AWS Access Key ID', re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g },
  { type: 'GitHub Token', re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}\b|\bgithub_pat_[A-Za-z0-9_]{30,}\b/g },
  { type: 'API Secret Token (OpenAI/Anthropic/Stripe/Slack)', re: /\b(?:sk-proj-|sk-ant-|sk_live_|rk_live_|xox[baprs]-)[A-Za-z0-9_-]{16,}\b/g },
  { type: 'TzavMan MCP Token', re: /\btzm_mcp_[A-Za-z0-9_-]{12,}\b/g },
  { type: 'Microsoft Entra / Oracle APEX / Host Auth Cookie', re: /\b(?:ESTSAUTHPERSISTENT|ESTSAUTH|ORA_WWV_APP_\d+|__Host-(?:at|rt)-[0-9a-f-]{16,})\b/g },
  { type: 'Hardcoded Cookie Header', re: /['"]Cookie['"]\s*:\s*['"]([^'"\n]{16,})['"]/gi, group: 1 },
  { type: 'Hardcoded Bearer Authorization Header', re: /Authorization["']?\s*[:=]\s*["']?Bearer\s+([A-Za-z0-9._~+/=-]{20,})/gi, group: 1 },
  { type: 'Database URI with Embedded Credentials', re: /\b(?:mongodb(?:\+srv)?|postgres(?:ql)?|mysql|mariadb|redis|rediss|mssql):\/\/[^:\s"'`]+:[^@\s"'`]+@[^\s"'`<>]+/gi },
  { type: 'Hardcoded Default Dev Vault Hash', re: /DEV_VAULT_EXPECTED_HASH\s*=\s*['"]([0-9a-f]{64})['"]/gi, group: 1 }
];

const SKIP_BINARY_EXTS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.pdf', '.xlsx',
  '.zip', '.woff', '.woff2', '.ttf', '.mp4', '.mp3', '.pyc', '.svg'
]);

export function checkBlockedFilename(relPath) {
  const norm = String(relPath || '').replace(/\\/g, '/');
  for (const rule of BLOCKED_FILENAME_PATTERNS) {
    if (rule.re.test(norm) && !(rule.allow && rule.allow.test(norm))) {
      return rule.reason;
    }
  }
  return null;
}

export function scanStagedContent(relPath, content) {
  const norm = String(relPath || '').replace(/\\/g, '/');
  if (norm === '.githooks/pre-commit-secret-guard.mjs' || norm.endsWith('/package-lock.json') || norm === 'package-lock.json') {
    return [];
  }
  const ext = path.extname(norm).toLowerCase();
  if (SKIP_BINARY_EXTS.has(ext)) return [];
  if (!content || content.includes('\u0000')) return [];

  const findings = [];
  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.includes('secret-guard:ignore')) continue;
    for (const pat of SECRET_CONTENT_PATTERNS) {
      pat.re.lastIndex = 0;
      let m;
      while ((m = pat.re.exec(line)) !== null) {
        const val = pat.group ? m[pat.group] : m[0];
        if (!val) continue;
        if (val.includes('REDACTED_') || val.includes('...')) continue;
        findings.push({
          file: norm,
          line: i + 1,
          type: pat.type,
          masked: maskSecret(val)
        });
      }
    }
  }
  return findings;
}

export function scanStagedGitIndex(repoRoot) {
  const raw = execFileSync(
    'git',
    ['diff', '--cached', '--name-status', '--diff-filter=ACMR', '-z'],
    { cwd: repoRoot, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 }
  );
  const tokens = raw.split('\0').filter(Boolean);
  const files = [];
  for (let i = 0; i < tokens.length; i++) {
    const status = tokens[i];
    if (status.startsWith('R') || status.startsWith('C')) {
      // Rename/Copy produces oldPath then newPath
      const newPath = tokens[i + 2];
      if (newPath) files.push(newPath);
      i += 2;
    } else {
      const filePath = tokens[i + 1];
      if (filePath) files.push(filePath);
      i += 1;
    }
  }

  const violations = [];
  for (const rel of files) {
    const blockedReason = checkBlockedFilename(rel);
    if (blockedReason) {
      violations.push({
        file: rel.replace(/\\/g, '/'),
        line: 0,
        type: `Blocked sensitive filename: ${blockedReason}`,
        masked: '[FILE BLOCKED]'
      });
      continue;
    }
    let stagedBlob = '';
    try {
      stagedBlob = execFileSync('git', ['show', `:${rel}`], {
        cwd: repoRoot,
        encoding: 'utf8',
        maxBuffer: 20 * 1024 * 1024
      });
    } catch {
      continue;
    }
    violations.push(...scanStagedContent(rel, stagedBlob));
  }
  return violations;
}

function main() {
  const repoRoot = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  const violations = scanStagedGitIndex(repoRoot);
  if (violations.length > 0) {
    console.error('\n[PRE-COMMIT SECRET GUARD] Commit BLOCKED! Potential secrets detected in staged files:\n');
    for (const v of violations) {
      const loc = v.line > 0 ? `${v.file}:${v.line}` : v.file;
      console.error(`  - ${loc}  |  ${v.type}  |  ${v.masked}`);
    }
    console.error('\nRemove the secret (move it to a gitignored .env.*.local file or env var) and re-stage before committing.');
    console.error('To allow a verified synthetic test placeholder line, append: // secret-guard:ignore\n');
    process.exit(1);
  }
  process.exit(0);
}

const isDirectRun =
  process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isDirectRun) {
  main();
}
