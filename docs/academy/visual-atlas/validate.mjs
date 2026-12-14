// Run from the repository root: node docs/academy/visual-atlas/validate.mjs
// Uses the existing frontend Playwright dependency and a pinned Mermaid CDN build.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const directory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(directory, '../../..');
const require = createRequire(path.join(root, 'frontend/package.json'));
const { chromium } = require('@playwright/test');
const manifest = JSON.parse(fs.readFileSync(path.join(directory, 'coverage.json'), 'utf8'));
const files = fs.readdirSync(directory).filter(name => name.endsWith('.md'));
const laboratory = path.resolve(directory, '../labs');
const labFiles = fs.readdirSync(laboratory).filter(name => name.endsWith('.md'));
const sources = [...files.map(file => ({ file, group: 'atlas', base: directory })), ...labFiles.map(file => ({ file, group: 'lab', base: laboratory }))];
const diagrams = [];
const broken = [];
let links = 0;
let pendingReportLinks = 0;
for (const { file, group, base } of sources) {
  const text = fs.readFileSync(path.join(base, file), 'utf8');
  for (const [index, match] of [...text.matchAll(/```mermaid\n([\s\S]*?)```/g)].entries()) {
    const prefix = text.slice(0, match.index);
    const title = [...prefix.matchAll(/^#{1,6} (.+)$/gm)].at(-1)?.[1] || file;
    const status = [...prefix.matchAll(/^\*\*Status:\*\* (.+)$/gm)].at(-1)?.[1] || 'See chapter';
    diagrams.push({ file, group, index: index + 1, title, status, code: match[1] });
  }
  for (const match of text.matchAll(/\]\(([^)]+)\)/g)) {
    if (/^[a-z]+:\/\//i.test(match[1])) continue;
    links += 1;
    const destination = path.resolve(base, decodeURIComponent(match[1].split('#')[0]));
    if (!fs.existsSync(destination)) {
      if (match[1] === '../TEST_REPORT.md') pendingReportLinks += 1;
      else broken.push({ file, link: match[1] });
    }
  }
}
const badAnchors = manifest.topics.filter(topic => {
  const text = fs.readFileSync(path.join(directory, topic.file), 'utf8');
  return ![...text.matchAll(/^## (.+)$/gm)].some(match => match[1].toLowerCase().replace(/[^\w\- ]/g, '').replaceAll(' ', '-') === topic.anchor);
});
const browser = await chromium.launch({ headless: true });
let rendered;
try {
  const page = await browser.newPage();
  await page.goto('about:blank');
  await page.addScriptTag({ url: 'https://cdn.jsdelivr.net/npm/mermaid@11.12.2/dist/mermaid.min.js' });
  rendered = await page.evaluate(async items => {
    mermaid.initialize({ startOnLoad: false, securityLevel: 'strict' });
    const results = [];
    for (const item of items) {
      try {
        await mermaid.parse(item.code);
        const { svg } = await mermaid.render(`atlas${results.length}`, item.code);
        results.push({ file: item.file, group: item.group, index: item.index, title: item.title, status: item.status, svg, ok: svg.includes('<svg') });
      } catch (error) {
        results.push({ file: item.file, group: item.group, index: item.index, ok: false, error: String(error) });
      }
    }
    return results;
  }, diagrams);
} finally {
  await browser.close();
}
const svgDirectory = path.join(directory, 'diagrams');
fs.mkdirSync(svgDirectory, { recursive: true });
const svgManifest = [];
for (const item of rendered) {
  if (!item.ok) continue;
  const svgPath = `diagrams/${item.group === 'lab' ? 'lab-' : ''}${item.file.replace(/\.md$/, '')}-${String(item.index).padStart(2, '0')}.svg`;
  const escapedTitle = item.title.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
  const labeledSvg = item.svg.replace('<svg ', `<svg aria-label="${escapedTitle}" focusable="false" `);
  fs.writeFileSync(path.join(directory, svgPath), labeledSvg);
  svgManifest.push({ file: item.file, group: item.group, diagram_index: item.index, title: item.title, status: item.status, svg_path: svgPath });
  delete item.svg;
}
fs.writeFileSync(path.join(directory, 'diagrams.json'), JSON.stringify({ version: 1, palette: manifest.palette, counts: { atlas: svgManifest.filter(item => item.group === 'atlas').length, lab: svgManifest.filter(item => item.group === 'lab').length, total: svgManifest.length }, diagrams: svgManifest }, null, 2) + '\n');
const result = {
  checked_at: new Date().toISOString(),
  command: 'node docs/academy/visual-atlas/validate.mjs',
  markdown_files: files.length,
  lab_markdown_files: labFiles.length,
  diagrams: diagrams.filter(item => item.group === 'atlas').length,
  lab_diagrams: diagrams.filter(item => item.group === 'lab').length,
  total_diagrams: diagrams.length,
  topics: manifest.topics.length,
  mermaid_version: '11.12.2',
  mermaid_check: 'Parse and SVG render in headless Chromium; network needed for pinned CDN script',
  successful_diagrams: rendered.filter(item => item.ok).length,
  local_svg_files: svgManifest.length,
  local_links: links,
  broken_local_links: broken,
  pending_shared_report_links: pendingReportLinks,
  bad_coverage_anchors: badAnchors,
  diagram_results: rendered,
  limitations: ['Rendering validates syntax, not architectural truth.', 'No Docker, PostGIS service or cluster execution is implied by conceptual diagrams.'],
};
fs.writeFileSync(path.join(directory, 'validation.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ ...result, diagram_results: undefined }, null, 2));
if (broken.length || badAnchors.length || rendered.some(item => !item.ok)) process.exitCode = 1;
