import fs from 'node:fs';
import path from 'node:path';

const hexMap = {
  // purple / violet family -> sapphire + crimson
  '#7f00ff': '#3d6fe8', '#4b0082': '#2249a8', '#b388ff': '#8fb0ff',
  '#d0b3ff': '#b9ceff', '#a855f7': '#6c93f5', '#6366f1': '#5b8def',
  '#c084fc': '#7ea2f7', '#818cf8': '#6c8ce8', '#9c27b0': '#2249a8',
  '#8b5cf6': '#6c93f5', '#7c3aed': '#3d6fe8', '#9a67ea': '#8fb0ff',
  '#6a0dad': '#2249a8', '#4f46e5': '#5b8def', '#3f51b5': '#3d6fe8',
  '#0033a0': '#2249a8', '#011b78': '#15234a', '#60a5fa': '#8fb0ff',
  '#93c5fd': '#b9ceff', '#0094ff': '#3d6fe8', '#06b6d4': '#5b8def',
  '#00bcd4': '#5b8def', '#34d399': '#5b8def', '#2ecc71': '#5b8def',
  // deep navy / charcoal surfaces
  '#070825': '#080a12', '#030318': '#04050a', '#12133a': '#11141d',
  '#2a1f55': '#252b3a', '#4b2f8a': '#37405a', '#1e1c7c': '#15234a',
  '#0a0b30': '#0b1020', '#020429': '#05070e', '#150559': '#101b3a',
  '#2c1a5a': '#1c2340', '#0a0a1a': '#080a12', '#06111e': '#070b12',
  '#0b0b18': '#080a12', '#2b3870': '#1e2b48', '#101010': '#0c0e16',
  // text / light surfaces
  '#f0f0ff': '#f2f5fb', '#e6e6ff': '#e9edf5', '#b8beea': '#a9b4cc',
  '#d0d0ff': '#e2ebfb', '#fdfdfd': '#f2f5fb', '#f8fafc': '#f4f7fc',
  '#e3e8f0': '#dce5f2', '#94a3b8': '#8b96ac', '#64748b': '#5a667c',
  '#c0c0c0': '#8b93a7', '#8d8d8d': '#5a6274', '#ccc': '#c7cedb',
  '#333': '#1b2130',
  // reds -> one clean crimson
  '#b92031': '#e5484d', '#e63946': '#e5484d', '#e11d48': '#e5484d',
  '#ff4e50': '#e5484d', '#ff6b6b': '#f0666b', '#ef4444': '#e5484d',
  '#ff9800': '#e5484d',
};

const rgbMap = {
  '75,0,130': '34,73,168', '127,0,255': '61,111,232',
  '179,136,255': '143,176,255', '230,230,255': '233,237,245',
  '63,81,181': '61,111,232', '185,32,49': '229,72,77',
  '99,102,241': '91,141,239', '7,8,37': '8,10,18',
  '240,240,255': '242,245,251', '6,182,212': '91,141,239',
  '0,148,255': '61,111,232', '208,179,255': '185,206,255',
  '3,3,24': '4,5,10', '184,190,234': '169,180,204',
  '253,253,253': '242,245,251', '30,28,124': '21,35,74',
  '148,163,184': '139,150,172', '156,39,176': '34,73,168',
  '226,232,240': '220,229,242', '10,11,48': '11,16,32',
  '20,10,40': '16,20,38', '139,92,246': '108,147,245',
  '180,180,180': '139,147,167', '20,22,84': '17,20,29',
  '10,10,26': '8,10,18', '224,242,254': '185,206,255',
  '73,0,128': '34,73,168', '44,26,90': '28,35,64',
  '18,19,58': '17,20,29', '11,11,36': '8,10,18',
  '100,100,255': '91,141,239', '106,13,173': '143,176,255',
  '46,204,113': '91,141,239', '0,75,255': '34,73,168',
  '206,212,245': '185,206,255', '70,0,150': '34,73,168',
  '0,0,44': '4,5,10', '30,30,60': '8,10,18',
  '255,78,80': '240,102,107', '35,36,74': '28,35,64',
  '2,4,41': '4,5,10', '239,68,68': '229,72,77',
};

const unitColors = {
  '#025c99': '#2f6fdb', '#65aecf': '#5b9cf0', '#faa41a': '#d94857',
  '#0e8f7e': '#3f7fb5', '#008d49': '#a63b48', '#60256a': '#4a5f9e',
  '#e87722': '#e05a45', '#74308c': '#2f5aa6',
};

const exts = new Set(['.css', '.scss', '.js', '.jsx', '.ts', '.tsx', '.json']);
const files = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (exts.has(path.extname(entry.name))) files.push(full);
  }
};
walk('src');

let changed = 0;
for (const file of files) {
  const before = fs.readFileSync(file, 'utf8');
  let after = before.replace(/#([0-9a-f]{3,8})\b/gi, (match, digits) => {
    const key = `#${digits.toLowerCase()}`;
    return hexMap[key] || (file.endsWith('units.json') ? unitColors[key] : null) || match;
  });
  after = after.replace(/(rgba?)\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/gi, (match, fn, r, g, b) => {
    const replacement = rgbMap[`${r},${g},${b}`];
    return replacement ? `${fn}(${replacement}` : match;
  });
  if (after !== before) {
    fs.writeFileSync(file, after);
    changed += 1;
    console.log(path.basename(file));
  }
}
console.log(`Updated ${changed} files.`);
