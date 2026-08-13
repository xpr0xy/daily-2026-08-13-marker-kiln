const notes = document.querySelector('#notes');
const fpsInput = document.querySelector('#fps');
const offsetInput = document.querySelector('#offset');
const markerList = document.querySelector('#markers');
const empty = document.querySelector('#empty');
const error = document.querySelector('#error');
const status = document.querySelector('#status');
const exportButton = document.querySelector('#export');
const fixture = `00:00 Cold open
01:24 Why tiny tools win
04:18 The automation trap
08:42 A better release loop
12:05 Closing notes`;
let compiled = null;

const escapeXml = (value) => value.replace(/[<>&"']/g, char => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[char]));

function parseTimestamp(value) {
  const parts = value.split(':').map(Number);
  if (parts.some(Number.isNaN) || parts.length < 2 || parts.length > 3 || parts.some(n => n < 0)) return null;
  if (parts.length === 2 && parts[1] >= 60) return null;
  if (parts.length === 3 && (parts[1] >= 60 || parts[2] >= 60)) return null;
  return parts.length === 2 ? parts[0] * 60 + parts[1] : parts[0] * 3600 + parts[1] * 60 + parts[2];
}

function parseNotes(value) {
  const rows = value.split('\n').map(row => row.trim()).filter(Boolean);
  if (!rows.length) return { markers: [], errors: [] };
  const markers = [];
  const errors = [];
  rows.forEach((row, index) => {
    const match = row.match(/^(\d{1,2}:\d{2}(?::\d{2})?)\s+(.+)$/);
    if (!match) { errors.push(`line ${index + 1}: use MM:SS followed by a title`); return; }
    const seconds = parseTimestamp(match[1]);
    if (seconds === null) { errors.push(`line ${index + 1}: invalid timestamp`); return; }
    if (markers.length && seconds <= markers.at(-1).seconds) { errors.push(`line ${index + 1}: timestamp must come after the previous marker`); return; }
    markers.push({ timestamp: match[1], seconds, title: match[2] });
  });
  return { markers, errors };
}

function parseOffset(value, fps) {
  const match = value.match(/^(\d{2}):(\d{2}):(\d{2}):(\d{2})$/);
  if (!match) return null;
  const [, h, m, s, f] = match.map(Number);
  if (m > 59 || s > 59 || f >= fps) return null;
  return ((h * 3600 + m * 60 + s) * fps) + f;
}

function makeXml(markers, fps, offsetFrames) {
  const endFrames = Math.max(markers.at(-1).seconds * fps + fps, fps);
  const chapterXml = markers.map(marker => `                <chapter-marker start="${marker.seconds * fps}/${fps}s" value="${escapeXml(marker.title)}"/>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE fcpxml>
<fcpxml version="1.11">
  <resources>
    <format id="r1" name="FFVideoFormatRateUndefined" frameDuration="1/${fps}s"/>
  </resources>
  <library>
    <event name="Marker Kiln Import">
      <project name="Marker Kiln Chapters">
        <sequence format="r1" duration="${endFrames}/${fps}s" tcStart="${offsetFrames}/${fps}s" tcFormat="NDF">
          <spine>
            <gap name="Chapter Markers" offset="0s" start="0s" duration="${endFrames}/${fps}s">
${chapterXml}
            </gap>
          </spine>
        </sequence>
      </project>
    </event>
  </library>
</fcpxml>`;
}

function formatSpan(seconds) {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')} span`;
}

function compile() {
  const fps = Number(fpsInput.value);
  const result = parseNotes(notes.value);
  const offsetFrames = parseOffset(offsetInput.value, fps);
  if (offsetFrames === null) result.errors.push(`timeline offset must be HH:MM:SS:FF below ${fps} fps`);
  error.hidden = result.errors.length === 0;
  markerList.hidden = result.errors.length > 0 || result.markers.length === 0;
  empty.hidden = result.errors.length > 0 || result.markers.length > 0;
  exportButton.disabled = result.errors.length > 0 || result.markers.length === 0;
  markerList.replaceChildren();
  if (result.errors.length) {
    error.textContent = result.errors[0];
    status.textContent = 'needs repair';
    compiled = null;
  } else if (!result.markers.length) {
    status.textContent = 'empty';
    compiled = null;
  } else {
    result.markers.forEach(marker => {
      const item = document.createElement('li');
      item.innerHTML = `<time>${marker.timestamp}</time><span>${escapeXml(marker.title)}</span><span class="frame">${marker.seconds * fps}f</span>`;
      markerList.append(item);
    });
    compiled = makeXml(result.markers, fps, offsetFrames);
    status.textContent = 'valid fcpxml';
  }
  document.querySelector('#count').textContent = `${result.markers.length} marker${result.markers.length === 1 ? '' : 's'}`;
  document.querySelector('#duration').textContent = formatSpan(result.markers.at(-1)?.seconds ?? 0);
}

function exportXml() {
  if (!compiled) return;
  const blob = new Blob([compiled], { type: 'application/xml' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'marker-kiln-chapters.fcpxml';
  link.click();
  URL.revokeObjectURL(link.href);
  status.textContent = `exported ${blob.size} bytes`;
}

[notes, fpsInput, offsetInput].forEach(control => control.addEventListener('input', compile));
document.querySelector('#load-fixture').addEventListener('click', () => { notes.value = fixture; compile(); notes.focus(); });
exportButton.addEventListener('click', exportXml);
compile();
