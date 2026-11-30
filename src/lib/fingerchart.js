// Small SVG/HTML fingering diagrams, shared by the browser and the static build.
import { fingering } from './instruments.js';
import { midiName } from './music.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const LABEL = { T: 'thumb', L1: 'left 1', L2: 'left 2', L3: 'left 3', R1: 'right 1', R2: 'right 2', R3: 'right 3', R4: 'right 4' };

function holesSVG(f) {
  const ids = f.holes;
  const left = ids.filter((h) => h === 'T' || h.startsWith('L'));
  const right = ids.filter((h) => h.startsWith('R'));
  const rows = [...left, null, ...right];
  const h = rows.length * 16 + 8;
  let y = 10, out = '';
  for (const id of rows) {
    if (id === null) { out += `<line x1="6" x2="30" y1="${y - 4}" y2="${y - 4}" stroke="currentColor" stroke-width="1" opacity=".5"/>`; y += 6; continue; }
    const closed = f.closed.includes(id), half = f.half.includes(id);
    const cx = id === 'T' ? 10 : 18;
    const fill = closed ? 'currentColor' : 'none';
    out += `<circle cx="${cx}" cy="${y}" r="5.5" fill="${fill}" stroke="currentColor" stroke-width="1.5"><title>${LABEL[id] || id}${closed ? ' down' : half ? ' half' : ' open'}</title></circle>`;
    if (half && !closed) out += `<path d="M${cx} ${y - 5.5} A5.5 5.5 0 0 1 ${cx} ${y + 5.5} Z" fill="currentColor"/>`;
    y += 16;
  }
  return `<svg viewBox="0 0 36 ${h}" width="36" height="${h}" aria-hidden="true" class="fsvg">${out}</svg>`;
}
function valvesSVG(v) {
  let out = '';
  for (let k = 1; k <= 3; k++) {
    const down = v.includes(String(k));
    out += `<circle cx="${k * 16 - 4}" cy="12" r="6" fill="${down ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.5"/><text x="${k * 16 - 4}" y="30" font-size="9" text-anchor="middle" fill="currentColor">${k}</text>`;
  }
  return `<svg viewBox="0 0 52 34" width="52" height="34" aria-hidden="true" class="fsvg">${out}</svg>`;
}
function keySVG(midi) {
  const white = [0, 2, 4, 5, 7, 9, 11];
  const pc = midi % 12;
  let out = '';
  white.forEach((w, k) => { out += `<rect x="${k * 8}" y="0" width="8" height="30" fill="${w === pc ? 'var(--accent)' : '#fff'}" stroke="#333" stroke-width=".8"/>`; });
  [[1, 0], [3, 1], [6, 3], [8, 4], [10, 5]].forEach(([b, k]) => { out += `<rect x="${k * 8 + 5.5}" y="0" width="5" height="18" fill="${b === pc ? 'var(--accent)' : '#222'}"/>`; });
  return `<svg viewBox="0 0 56 30" width="56" height="30" aria-hidden="true" class="fsvg">${out}</svg>`;
}

// One cell: note name + diagram + short text
export function fingerCell(inst, writtenMidi, noteLabel, FING) {
  const f = fingering(inst, writtenMidi, FING);
  let pic = '', txt = '';
  if (!f) txt = 'see a full chart';
  else if (f.type === 'holes') {
    pic = holesSVG(f);
    txt = [f.octave ? (inst.fing === 'clarinet' ? '+ register key' : '+ octave key') : '', ...f.extra].filter(Boolean).join('; ');
  } else if (f.type === 'valves') {
    pic = valvesSVG(f.valves === '0' ? '' : f.valves);
    txt = f.valves === '0' ? 'open' : f.valves.split('').join('-');
    if (f.horn && f.double && f.double !== f.valves) txt += ` (double horn: ${f.double})`;
  } else if (f.type === 'slide') { pic = `<span class="pos">${esc(f.position)}</span>`; txt = `position ${f.position}`; }
  else if (f.type === 'string') { pic = `<span class="pos">${esc(f.string)}</span>`; txt = `${f.string} string, ${f.finger === 'open' ? 'open' : 'finger ' + f.finger}`; }
  else if (f.type === 'fret') { pic = `<span class="pos">${f.fret}</span>`; txt = `${f.string} string, ${f.fret === 0 ? 'open' : 'fret ' + f.fret}`; }
  else if (f.type === 'key') { pic = keySVG(f.midi); txt = midiName(f.midi); }
  return `<figure class="fcell" data-midi="${writtenMidi}"><figcaption>${esc(noteLabel)}</figcaption>${pic}<span class="ftxt">${esc(txt)}</span></figure>`;
}

// Chart for all distinct written notes in a part (sorted low to high)
export function fingerChart(inst, tokens, FING, nameOf) {
  const seen = new Map();
  for (const t of tokens) if (t.t === 'note' && !seen.has(t.midi)) seen.set(t.midi, t);
  return [...seen.values()].sort((a, b) => a.midi - b.midi).map((t) => fingerCell(inst, t.midi, nameOf(t), FING)).join('');
}
