
import * as React from 'react';
import { Card } from '../common/Card';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { Select } from '../common/Select';

interface FCUModel {
  name: string;
  w: number;
  h: number;
  d: number;
  cap: number;
  retailPriceUSD: number; // Assumed Selling Price (45% markup on cost)
}

const MODELS: FCUModel[] = [
  { name: "FC02A", w: 573, h: 242, d: 72, cap: 350, retailPriceUSD: 326.25 },
  { name: "FC03A", w: 773, h: 242, d: 72, cap: 500, retailPriceUSD: 384.25 },
  { name: "FC04A", w: 573, h: 448, d: 72, cap: 700, retailPriceUSD: 587.25 },
  { name: "FC04AL", w: 1058, h: 242, d: 72, cap: 650, retailPriceUSD: 594.5 },
  { name: "FC05AL", w: 1258, h: 242, d: 72, cap: 800, retailPriceUSD: 645.25 },
  { name: "FC06AL", w: 1485, h: 242, d: 72, cap: 1000, retailPriceUSD: 703.25 },
];

const BASE_DEPTH = 72;
const MAINTENANCE_CLEARANCE = 20;

interface TileVariant {
  model: FCUModel;
  w: number;
  h: number;
  rotated: boolean;
  cap: number;
}

interface RowPattern {
  rowH: number;
  items: TileVariant[];
  usedW: number;
  cap: number;
  area: number;
  mods: number;
  totalPrice: number;
}

interface StackResult {
  rows: RowPattern[];
  cap: number;
  v: number;
  mods: number;
  usedH: number;
  wasteA: number;
  score: number;
  totalPrice: number;
}

export const FCUConfiguratorView: React.FC = () => {
  // New optimized defaults for immediate success
  const [inW, setInW] = React.useState(1200);
  const [inH, setInH] = React.useState(550);
  const [inD, setInD] = React.useState(72);
  const [inQ, setInQ] = React.useState(1200);
  const [inVmax, setInVmax] = React.useState(2.5);
  const [inAllow, setInAllow] = React.useState(10);
  const [inRot, setInRot] = React.useState('yes');
  const [inMaxMods, setInMaxMods] = React.useState(8);

  const [results, setResults] = React.useState<StackResult[]>([]);
  const [selectedIdx, setSelectedIdx] = React.useState(-1);
  const [status, setStatus] = React.useState({ text: 'Ready', type: 'muted', detail: '' });

  const calculate = React.useCallback(() => {
    const W = inW;
    const H_raw = inH;
    const H = H_raw - MAINTENANCE_CLEARANCE;
    const D = inD;
    const Q = inQ;
    const vmax = inVmax <= 0 ? 99 : inVmax;
    const allow = inAllow;
    const rotAllowed = inRot === 'yes';
    const maxModsLimit = Math.max(1, Math.floor(inMaxMods));

    if (D < BASE_DEPTH) {
      setResults([]);
      setSelectedIdx(-1);
      setStatus({ text: 'Depth too small', type: 'bad', detail: `Required: ${BASE_DEPTH}mm.` });
      return;
    }

    let foundAnyCapFit = false;
    let foundAnyPhysicalFit = false;

    const tiles: TileVariant[] = [];
    for (const m of MODELS) {
      tiles.push({ model: m, w: m.w, h: m.h, rotated: false, cap: m.cap });
      if (rotAllowed && m.w !== m.h) {
        tiles.push({ model: m, w: m.h, h: m.w, rotated: true, cap: m.cap });
      }
    }

    const byH = new Map<number, TileVariant[]>();
    for (const t of tiles) {
      if (!byH.has(t.h)) byH.set(t.h, []);
      byH.get(t.h)!.push(t);
    }

    const rowPatterns: RowPattern[] = [];
    const MAX_PER_ROW = Math.min(8, maxModsLimit);

    for (const [rowH, tileList] of byH.entries()) {
      const bestForHeight: RowPattern[] = [];
      function dfs(startIdx: number, items: TileVariant[]) {
        const totalW = items.length === 0 ? 0 : items.reduce((s, it) => s + it.w, 0) + allow * (items.length - 1);
        if (totalW > W) return;
        if (items.length > 0) {
          foundAnyPhysicalFit = true;
          const cap = items.reduce((s, it) => s + it.cap, 0);
          const area = items.reduce((s, it) => s + (it.w * it.h) / 1e6, 0);
          const totalPrice = items.reduce((s, it) => s + it.model.retailPriceUSD, 0);
          bestForHeight.push({ rowH, items: [...items], usedW: totalW, cap, area, mods: items.length, totalPrice });
        }
        if (items.length >= MAX_PER_ROW) return;
        for (let i = 0; i < tileList.length; i++) {
          items.push(tileList[i]);
          dfs(i, items);
          items.pop();
        }
      }
      dfs(0, []);
      bestForHeight.sort((a, b) => (b.cap / b.usedW) - (a.cap / a.usedW));
      rowPatterns.push(...bestForHeight.slice(0, 50));
    }

    if (rowPatterns.length === 0) {
      setResults([]);
      setSelectedIdx(-1);
      setStatus({ text: 'No physical fit', type: 'bad', detail: 'The opening is too small for these models.' });
      return;
    }

    const MAX_ROWS = 3;
    const finalResults: StackResult[] = [];
    function stackDfs(idxStart: number, rows: RowPattern[]) {
      const totalH = rows.length === 0 ? 0 : rows.reduce((s, r) => s + r.rowH, 0) + allow * (rows.length - 1);
      if (totalH > H) return;
      const mods = rows.reduce((s, r) => s + r.mods, 0);
      if (mods > maxModsLimit) return;
      if (rows.length > 0) {
        const area = rows.reduce((s, r) => s + r.area, 0);
        const cap = rows.reduce((s, r) => s + r.cap, 0);
        const totalPrice = rows.reduce((s, it) => s + it.totalPrice, 0);
        const v = (Q / 3600) / Math.max(0.0001, area);
        if (cap >= Q) foundAnyCapFit = true;
        if (cap >= Q && v <= vmax) {
          const score = (mods * 1000) + (v * 100) + ((H - totalH) * 0.5);
          finalResults.push({ rows: [...rows], cap, v, mods, usedH: totalH, wasteA: 0, score, totalPrice });
        }
      }
      if (rows.length >= MAX_ROWS || finalResults.length > 1000) return;
      for (let i = 0; i < rowPatterns.length; i++) {
        rows.push(rowPatterns[i]);
        stackDfs(i, rows);
        rows.pop();
      }
    }
    stackDfs(0, []);
    finalResults.sort((a, b) => a.score - b.score);

    const unique: StackResult[] = [];
    const seen = new Set<string>();
    for (const r of finalResults) {
      const map = new Map<string, number>();
      for (const row of r.rows) {
        for (const it of row.items) map.set(it.model.name, (map.get(it.model.name) || 0) + 1);
      }
      const key = [...map.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => `${v}x${k}`).join('+') + `|${Math.round(r.v * 100)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      unique.push(r);
      if (unique.length >= 5) break;
    }

    setResults(unique);
    if (unique.length > 0) {
      setSelectedIdx(0);
      setStatus({ text: 'Success', type: 'good', detail: '' });
    } else {
      setSelectedIdx(-1);
      if (!foundAnyCapFit) {
        setStatus({ text: 'Insufficient capacity', type: 'warn', detail: 'The space is too small for target CMH. Increase opening or decrease target.' });
      } else {
        setStatus({ text: 'Velocity exceeded', type: 'warn', detail: 'Required flow exceeds Max Vel limit. Increase limit or opening size.' });
      }
    }
  }, [inW, inH, inD, inQ, inVmax, inAllow, inRot, inMaxMods]);

  const handleReset = () => {
    setInW(1200);
    setInH(550);
    setInD(72);
    setInQ(1200);
    setInVmax(2.5);
    setInAllow(10);
    setInRot('yes');
    setInMaxMods(8);
    setResults([]);
    setSelectedIdx(-1);
    setStatus({ text: 'Ready', type: 'muted', detail: '' });
  };

  // Handle Preset Selection
  const loadPreset = (w: number, h: number, q: number) => {
    setInW(w);
    setInH(h);
    setInQ(q);
    // State updates will trigger the useEffect to recalculate
  };

  React.useEffect(() => { calculate(); }, [calculate]);

  const best = selectedIdx >= 0 ? results[selectedIdx] : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-4 space-y-6">
        <Card title="FCU Opening & CMH Inputs">
          {/* Preset Buttons */}
          <div className="mb-4">
            <div className="flex justify-between items-center mb-2">
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider">Quick Presets</label>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => loadPreset(800, 300, 500)}
                className="flex-1 px-3 py-1.5 text-xs font-medium border border-gray-200 rounded-md hover:bg-gray-50 transition-colors"
              >
                Small FCU
              </button>
              <button 
                onClick={() => loadPreset(1300, 550, 1500)}
                className="flex-1 px-3 py-1.5 text-xs font-medium border border-gray-200 rounded-md hover:bg-gray-50 transition-colors"
              >
                Medium FCU
              </button>
              <button 
                onClick={() => loadPreset(2000, 850, 4000)}
                className="flex-1 px-3 py-1.5 text-xs font-medium border border-gray-200 rounded-md hover:bg-gray-50 transition-colors"
              >
                Large FCU
              </button>
            </div>
          </div>

          <div className="space-y-4 pt-2 border-t border-gray-100">
            <div className="grid grid-cols-2 gap-4">
              <Input label="Opening W (mm)" type="number" value={inW} onChange={e => setInW(Number(e.target.value))} />
              <Input label="Opening H (mm)" type="number" value={inH} onChange={e => setInH(Number(e.target.value))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input label="Available D (mm)" type="number" value={inD} onChange={e => setInD(Number(e.target.value))} />
              <Input label="Req. Airflow (CMH)" type="number" value={inQ} onChange={e => setInQ(Number(e.target.value))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input label="Max Vel (m/s)" type="number" step="0.1" value={inVmax} onChange={e => setInVmax(Number(e.target.value))} helperText="Target 2.5." />
              <Input label="Gap (mm)" type="number" value={inAllow} onChange={e => setInAllow(Number(e.target.value))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Select label="Rotate" options={[{ value: 'yes', label: 'Allowed' }, { value: 'no', label: 'Fixed' }]} value={inRot} onChange={e => setInRot(e.target.value)} />
              <Input label="Max Mods" type="number" value={inMaxMods} onChange={e => setInMaxMods(Number(e.target.value))} />
            </div>
            <div className="grid grid-cols-2 gap-3 mt-2">
              <Button className="w-full" onClick={calculate} variant="primary">Recalculate</Button>
              <Button variant="secondary" className="w-full" onClick={handleReset}>Clear All</Button>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-6">
              <div className="p-3 border rounded-lg bg-gray-50 col-span-2">
                <p className="text-xs text-gray-500 uppercase font-semibold">Status: {status.text}</p>
                <p className={`text-sm font-bold ${status.type === 'good' ? 'text-green-600' : 'text-orange-500'}`}>{status.detail || 'Configuration Active'}</p>
              </div>
              <div className="p-3 border rounded-lg bg-gray-50">
                <p className="text-xs text-gray-500 uppercase font-semibold">Total Modules</p>
                <p className="text-sm font-bold text-blue-600">{best ? best.mods : '—'}</p>
              </div>
              <div className="p-3 border rounded-lg bg-gray-50">
                <p className="text-xs text-gray-500 uppercase font-semibold">Est. DP Price</p>
                <p className="text-sm font-bold text-green-600">{best ? `$${Math.round(best.totalPrice).toLocaleString()}` : '—'}</p>
              </div>
            </div>
          </div>
        </Card>

        <Card title="FCU Model Library">
          <div className="overflow-x-auto pt-2">
            <table className="min-w-full text-xs">
              <thead className="bg-gray-50">
                <tr><th className="py-2 px-3 text-left">Model</th><th className="py-2 px-3 text-left">Size (mm)</th><th className="py-2 px-3 text-right">Max Flow (CMH)</th></tr>
              </thead>
              <tbody className="divide-y">
                {MODELS.map(m => (
                  <tr key={m.name}><td className="py-2 px-3 font-medium">{m.name}</td><td className="py-2 px-3 text-gray-600">{m.w}x{m.h}</td><td className="py-2 px-3 text-right text-gray-600 font-semibold">{m.cap} CMH</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <div className="lg:col-span-8 space-y-6">
        <Card title="Configuration Options">
          <div className="overflow-x-auto pt-2">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr><th className="py-3 px-4 text-left font-semibold">Composition</th><th className="py-3 px-4 text-right font-semibold">CMH</th><th className="py-3 px-4 text-right font-semibold">Vel (m/s)</th><th className="py-3 px-4 text-right font-semibold">Est. DP Price</th></tr>
              </thead>
              <tbody className="divide-y">
                {results.length > 0 ? (
                  results.map((r, idx) => (
                    <tr key={idx} className={`cursor-pointer transition-colors ${selectedIdx === idx ? 'bg-blue-50 ring-1 ring-inset ring-blue-500' : 'hover:bg-gray-50'}`} onClick={() => setSelectedIdx(idx)}>
                      <td className="py-3 px-4 font-medium text-blue-700">{r.rows.map(row => {
                          const map = new Map();
                          row.items.forEach(it => map.set(it.model.name, (map.get(it.model.name) || 0) + 1));
                          return [...map.entries()].map(([k,v]) => `${v}x${k}`).join('+');
                      }).join(' + ')}</td>
                      <td className="py-3 px-4 text-right font-medium">{Math.round(r.cap)}</td>
                      <td className="py-3 px-4 text-right font-semibold text-gray-400">{r.v.toFixed(2)}</td>
                      <td className="py-3 px-4 text-right text-green-700 font-bold">${Math.round(r.totalPrice).toLocaleString()}</td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={4} className="py-8 text-center text-gray-400 italic">No layout matches. {status.detail}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="Fitment Visualizer">
          <div className="bg-white border rounded-lg p-6 mt-2 flex justify-center">
            <FCULayoutSVG result={best} openingW={inW} openingH={inH} allow={inAllow} />
          </div>
        </Card>
      </div>
    </div>
  );
};

const FCULayoutSVG: React.FC<{ result: StackResult | null; openingW: number; openingH: number; allow: number }> = ({ result, openingW, openingH, allow }) => {
  const pad = 40;
  const vw = 800, vh = 500;
  const drawW = vw - pad * 2;
  const drawH = vh - pad * 2;
  const sx = drawW / openingW;
  const sy = drawH / openingH;
  const s = Math.min(sx, sy);
  const ox = pad + (drawW - openingW * s) / 2;
  const oy = pad + (drawH - openingH * s) / 2;
  const clearanceH = MAINTENANCE_CLEARANCE * s;
  const cy = oy + openingH * s - clearanceH;

  return (
    <svg viewBox={`0 0 ${vw} ${vh}`} className="w-full h-auto max-h-[450px]" preserveAspectRatio="xMidYMid meet">
      <rect x={ox} y={oy} width={openingW * s} height={openingH * s} fill="#fff" stroke="#1e293b" strokeWidth="2" />
      <rect x={ox} y={cy} width={openingW * s} height={clearanceH} fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3" />
      {result ? (
        (() => {
          const totalStackH = result.rows.reduce((sum, r) => sum + r.rowH, 0) + allow * (result.rows.length - 1);
          let yCursor = (openingH - MAINTENANCE_CLEARANCE - totalStackH) / 2;
          
          return result.rows.map((row, rIdx) => {
            let xCursor = (openingW - row.usedW) / 2;
            const currentY = yCursor; // Capture row Y
            
            const elementNodes = row.items.map((it, iIdx) => {
              const x = ox + xCursor * s;
              const y = oy + currentY * s;
              const w = it.w * s;
              const h = it.h * s;
              const node = (
                <g key={`fcu-row-${rIdx}-it-${iIdx}`}>
                  <rect x={x} y={y} width={w} height={h} fill="#f0f9ff" stroke="#0284c7" strokeWidth="1.5" rx="3" ry="3" />
                  <text x={x + w / 2} y={y + h / 2} textAnchor="middle" fontSize="9" fontWeight="600" fill="#075985" pointerEvents="none">{it.model.name}</text>
                </g>
              );
              xCursor += it.w + allow;
              return node;
            });
            
            yCursor += row.rowH + allow; // Update row Y for next row
            return <g key={`row-${rIdx}`}>{elementNodes}</g>;
          });
        })()
      ) : (
        <text x={vw / 2} y={vh / 2} textAnchor="middle" fontSize="16" fill="#e2e8f0">Input Data to Visualize</text>
      )}
    </svg>
  );
};
