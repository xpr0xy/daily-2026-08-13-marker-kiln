import test from 'node:test';
import assert from 'node:assert/strict';
import { validateFcpxml } from '../scripts/validate-fcpxml.mjs';
const valid = `<?xml version="1.0" encoding="UTF-8"?>\n<fcpxml version="1.11"><resources><format id="r1" name="FFVideoFormatRateUndefined" frameDuration="1/30s"/></resources><library><event><project name="Marker Kiln Chapters"><sequence><spine><gap><chapter-marker start="0/30s" value="Intro"/><chapter-marker start="300/30s" value="End"/></gap></spine></sequence></project></event></library></fcpxml>`;
test('accepts marker kiln FCPXML', () => assert.deepEqual(validateFcpxml(valid), { valid: true, errors: [], markerCount: 2 }));
test('rejects XML without markers', () => assert.equal(validateFcpxml(valid.replace(/<chapter-marker[^>]+\/>/g, '')).valid, false));
test('rejects descending markers', () => assert.equal(validateFcpxml(valid.replace('300/30s', '0/30s')).valid, false));
