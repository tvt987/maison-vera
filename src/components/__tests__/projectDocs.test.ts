import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { PROJECT_DOCS } from '../ProjectDocsDrawer';
import { extractSectionAnchors, renderMarkdownDocument } from '../markdownRenderer';

const REPO_ROOT = path.resolve(__dirname, '../../..');
const FORBIDDEN_EMOJI_OR_DINGBAT = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
const FORBIDDEN_RAW_HTML = /<\s*(script|iframe|object|embed|style|img|svg|form)\b|\bon[a-z]+\s*=|javascript:/i;

describe('Maison Vera 4-File Documentation Dossier & Pure-React Docs Reader', () => {
  it('loads all 4 standalone markdown docs non-empty and matches files on disk', () => {
    expect(PROJECT_DOCS).toHaveLength(4);
    expect(PROJECT_DOCS.map((d) => d.filename)).toEqual([
      'docs/01-project-overview.md',
      'docs/02-user-guide.md',
      'docs/03-tech-architecture.md',
      'docs/04-engineering-skills.md',
    ]);

    for (const doc of PROJECT_DOCS) {
      expect(doc.content.trim().length).toBeGreaterThan(2000);
      const diskPath = path.join(REPO_ROOT, doc.filename);
      expect(fs.existsSync(diskPath)).toBe(true);
      const diskContent = fs.readFileSync(diskPath, 'utf8');
      expect(diskContent).toBe(doc.content);
    }
  });

  it('verifies required factual Maison Vera sections across all 4 docs', () => {
    const [overview, userGuide, techArch, skills] = PROJECT_DOCS.map((d) => d.content);

    // 01 Project Overview
    expect(overview).toContain('MAISON VERA');
    expect(overview).toContain('Maître Lunetier');
    expect(overview).toContain('Grade-5 Titanium');
    expect(overview).toContain('4.0 mm');
    expect(overview).toContain('ANSI Z80.1');

    // 02 User Guide
    expect(userGuide).toContain('Maître Lunetier');
    expect(userGuide).toContain('PD Fitting');
    expect(userGuide).toContain('385 nm');
    expect(userGuide).toContain('UV Photochromic');
    expect(userGuide).toContain('-99.4%');
    expect(userGuide).toContain('Fit & Rx CAD');
    expect(userGuide).toContain('Reserve Vault');
    expect(userGuide).toContain('409');

    // 03 Tech Architecture
    expect(techArch).toContain('React 19.0.0');
    expect(techArch).toContain('Three.js 0.173.0');
    expect(techArch).toContain('.NET 10.0');
    expect(techArch).toContain('0 PointLights');
    expect(techArch).toContain('SwiftShader');
    expect(techArch).toContain('tvt:pause-bg-webgl');
    expect(techArch).toContain('Content-Security-Policy');
    expect(techArch).toContain('OpticalLensSpectralGLSL');

    // 04 Engineering Skills
    expect(skills).toContain('Solution Architect');
    expect(skills).toContain('Clean Architecture');
    expect(skills).toContain('golden_vectors.json');
    expect(skills).toContain('DisposableRegistry');
    expect(skills).toContain('Playwright');
  });

  it('contains zero UI emojis, zero dingbats, and zero raw HTML injection tags in docs and reader', () => {
    for (const doc of PROJECT_DOCS) {
      expect(FORBIDDEN_EMOJI_OR_DINGBAT.test(doc.content)).toBe(false);
      expect(FORBIDDEN_RAW_HTML.test(doc.content)).toBe(false);
    }

    const forbiddenSinks = [
      ['dangerously', 'SetInnerHTML'].join(''),
      ['inner', 'HTML'].join(''),
      ['ev', 'al('].join(''),
    ];

    for (const relPath of ['src/components/ProjectDocsDrawer.tsx', 'src/components/markdownRenderer.tsx']) {
      const source = fs.readFileSync(path.join(REPO_ROOT, relPath), 'utf8');
      expect(FORBIDDEN_EMOJI_OR_DINGBAT.test(source)).toBe(false);
      for (const sink of forbiddenSinks) {
        expect(source.includes(sink)).toBe(false);
      }
    }
  });

  it('extracts section anchors and renders pure React JSX blocks for all 4 markdown docs', () => {
    for (const doc of PROJECT_DOCS) {
      const anchors = extractSectionAnchors(doc.content);
      expect(anchors.length).toBeGreaterThanOrEqual(3);
      for (const anchor of anchors) {
        expect(anchor.id.startsWith('doc-sec-')).toBe(true);
        expect(anchor.title.length).toBeGreaterThan(4);
      }

      const blocks = renderMarkdownDocument(doc.content, doc.id);
      expect(blocks.length).toBeGreaterThan(10);
    }
  });
});
