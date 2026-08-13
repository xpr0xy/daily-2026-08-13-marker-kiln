import { readFile } from 'node:fs/promises';
export function validateFcpxml(xml) {
  const errors = [];
  if (!xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')) errors.push('missing XML declaration');
  if (!/<fcpxml version="1\.11">/.test(xml)) errors.push('missing FCPXML 1.11 root');
  if (!/<format id="r1" name="FFVideoFormatRateUndefined" frameDuration="1\/(24|25|30)s"\/>/.test(xml)) errors.push('unsupported frame duration');
  const markers = [...xml.matchAll(/<chapter-marker start="(\d+)\/(24|25|30)s" value="([^"]+)"\/\>/g)];
  if (!markers.length) errors.push('no chapter markers');
  if (markers.some((m, i) => i && Number(m[1]) <= Number(markers[i-1][1]))) errors.push('marker starts do not increase');
  if (!/<project name="Marker Kiln Chapters">/.test(xml)) errors.push('missing project');
  return { valid: errors.length === 0, errors, markerCount: markers.length };
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const path = process.argv[2];
  if (!path) { console.error('usage: npm run validate -- file.fcpxml'); process.exit(2); }
  const result = validateFcpxml(await readFile(path, 'utf8'));
  console.log(JSON.stringify(result));
  process.exit(result.valid ? 0 : 1);
}
