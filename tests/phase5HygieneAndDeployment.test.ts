import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT_DIR = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT_DIR, 'src');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

function collectFiles(dir: string, exts: string[]): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      files.push(full);
    }
  }
  return files;
}

describe('Phase 5 Repository Hygiene, Zero-PHI & Cloudflare Pages Readiness', () => {
  it('excludes _reference_docs/, Office lock files, and Thumbs.db in .gitignore and .antigravityignore', () => {
    const gitignore = fs.readFileSync(path.join(ROOT_DIR, '.gitignore'), 'utf8');
    const antigravityignore = fs.readFileSync(
      path.join(ROOT_DIR, '.antigravityignore'),
      'utf8',
    );

    for (const pattern of ['_reference_docs/', '~$*', 'Thumbs.db']) {
      expect(gitignore).toContain(pattern);
      expect(antigravityignore).toContain(pattern);
    }
  });

  it('includes Apache-2.0 LICENSE', () => {
    const license = fs.readFileSync(path.join(ROOT_DIR, 'LICENSE'), 'utf8');
    expect(license).toContain('Apache License');
    expect(license).toContain('Version 2.0');
  });

  it('contains zero external network calls or external script/stylesheet links in src/ and index.html', () => {
    const srcFiles = collectFiles(SRC_DIR, ['.ts', '.tsx', '.css']);
    const networkPatterns = [
      /\bfetch\s*\(/,
      /\bXMLHttpRequest\b/,
      /\bsendBeacon\b/,
      /\bnew\s+WebSocket\b/,
    ];

    for (const filePath of srcFiles) {
      const content = fs.readFileSync(filePath, 'utf8');
      for (const pattern of networkPatterns) {
        expect(content, `${filePath} matched ${pattern}`).not.toMatch(pattern);
      }
    }

    const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
    expect(indexHtml).not.toMatch(/<script[^>]+src=["']https?:\/\//i);
    expect(indexHtml).not.toMatch(/<link[^>]+href=["']https?:\/\//i);
  });

  it('contains zero non-US PN brands in src/', () => {
    const srcFiles = collectFiles(SRC_DIR, ['.ts', '.tsx']);
    const nonUsBrands = [
      /\bOlimel\b/i,
      /\bSmofKabiven\b/i,
      /\bNumeta\b/i,
      /\bNutriflex\b/i,
      /\bFinomel\b/i,
      /\bTriomel\b/i,
    ];

    for (const filePath of srcFiles) {
      const rawContent = fs.readFileSync(filePath, 'utf8');
      const content = rawContent.replace(/excludedNonUsBrands:\s*\[[^\]]*\]/gs, '');
      for (const brand of nonUsBrands) {
        expect(content, `${filePath} contained non-US brand ${brand}`).not.toMatch(brand);
      }
    }
  });

  it('emits static Cloudflare Pages dist/index.html with zero external script/link URLs when built', () => {
    const distIndex = path.join(DIST_DIR, 'index.html');
    if (!fs.existsSync(distIndex)) {
      return;
    }
    const html = fs.readFileSync(distIndex, 'utf8');
    expect(html).not.toMatch(/<script[^>]+src=["']https?:\/\//i);
    expect(html).not.toMatch(/<link[^>]+href=["']https?:\/\//i);
    expect(html).toMatch(/(src|href)=["']\/?assets\//);
  });
});
