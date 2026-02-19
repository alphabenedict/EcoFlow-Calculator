
import * as React from 'react';
import { Card } from '../common/Card';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { Select } from '../common/Select';

interface AHUModel {
  name: string;
  w: number;
  h: number;
  d: number;
  cap: number;
  retailPriceUSD: number; // Assumed Selling Price (45% markup on cost)
}

const MODELS: AHUModel[] = [
  { name: "AU1600G", w: 680, h: 290, d: 210, cap: 1600, retailPriceUSD: 638 },
  { name: "AU2000G", w: 680, h: 360, d: 210, cap: 2000, retailPriceUSD: 696 },
  { name: "AU3000G", w: 680, h: 540, d: 210, cap: 3000, retailPriceUSD: 899 },
  { name: "AU3400G", w: 680, h: 610, d: 210, cap: 3400, retailPriceUSD: 957 },
  { name: "AU3800G", w: 680, h: 680, d: 210, cap: 3800, retailPriceUSD: 1015 },
  { name: "AU2800G", w: 610, h: 595, d: 210, cap: 2800, retailPriceUSD: 942.5 },
];

const BOTTOM_CLEARANCE = 50;
const BASE_DEPTH = 210;

interface TileVariant {
  model: AHUModel;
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

export const AHUConfiguratorView: React.FC = () => {
  const [inW, setInW] = React.useState(2600);
  const [inH, setInH] = React.useState(2600);
  const [inD, setInD] = React.useState(210);
  const [inQ, setInQ] = React.useState(50000);
  const [inVmax, setInVmax] = React.useState(2.5);
  const [inAllow, setInAllow] = React.useState(10);
  const [inRot, setInRot] = React.useState('fixed');
  const [inMaxMods, setInMaxMods] = React.useState(20);

  const [results, setResults] = React.useState<StackResult[]>([]);
  const [selectedIdx, setSelectedIdx] = React.useState(-1);
  const [status, setStatus] = React.useState({ text: 'Ready', type: 'muted', detail: '' });

  const calculate = React.useCallback(() => {
    const W = inW;
    const H_raw = inH;
    const H = H_raw - BOTTOM_CLEARANCE;
    const D = inD;
    const Q = inQ;
    const vmax = inVmax <= 0 ? 99 : inVmax; 
    const allow = inAllow;
    const rotAllowed = inRot === 'yes';
    const maxModsLimit = Math.max(1, Math.floor(inMaxMods));

    if (D < BASE_DEPTH) {
      setResults([]);
      setSelectedIdx(-1);
      setStatus({ text: 'Incompatible Depth', type: 'bad', detail: `Depth must be at least ${BASE_DEPTH}mm.` });
      return;
    }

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
    const MAX_PER_ROW = Math.min(10, maxModsLimit);

    for (const [rowH, tileList] of byH.entries()) {
      const bestForHeight: RowPattern[] = [];
      function dfs(startIdx: number, items: TileVariant[]) {
        const totalW = items.length === 0 ? 0 : items.reduce((s, it) => s + it.w, 0) + allow * (items.length - 1);
        if (totalW > W) return;
        if (items.length > 0) {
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
      // Sort by area density to find layouts that can handle more flow
      bestForHeight.sort((a, b) => b.area - a.area);
      rowPatterns.push(...bestForHeight.slice(0, 100));
    }

    if (rowPatterns.length === 0) {
      setResults([]);
      setSelectedIdx(-1);
      setStatus({ text: 'Size Mismatch', type: 'bad', detail: 'No modules fit within this opening width.' });
      return;
    }

    const MAX_ROWS = 6; // Increased to allow 16+ modules (4x4, 5x5, etc)
    const finalResults: StackResult[] = [];
    let physicalFitFound = false;

    function stackDfs(idxStart: number, rows: RowPattern[]) {
      const totalH = rows.length === 0 ? 0 : rows.reduce((s, r) => s + r.rowH, 0) + allow * (rows.length - 1);
      if (totalH > H) return;
      const mods = rows.reduce((s, r) => s + r.mods, 0);
      if (mods > maxModsLimit) return;
      
      if (rows.length > 0) {
        physicalFitFound = true;
        const area = rows.reduce((s, r) => s + r.area, 0);
        const cap = rows.reduce((s, r) => s + r.cap, 0);
        const totalPrice = rows.reduce((s, r) => s + r.totalPrice, 0);
        
        // Critical: Calculate velocity based on ACTUAL PHYSICAL AREA, not nominal capacity
        const v = (Q / 3600) / Math.max(0.0001, area);
        
        if (v <= vmax) {
          // Score prioritizes matching target velocity and minimizing empty space
          const score = (mods * 100) + (Math.abs(v - (vmax * 0.9)) * 500) + ((H - totalH) * 0.1);
          finalResults.push({ rows: [...rows], cap, v, mods, usedH: totalH, wasteA: 0, score, totalPrice });
        }
      }
      
      if (rows.length >= MAX_ROWS || finalResults.length > 3000) return;
      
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
      setStatus({ text: 'Success', type: 'good', detail: `Found ${unique.length} valid configurations.` });
    } else {
      setSelectedIdx(-1);
      if (!physicalFitFound) {
        setStatus({ text: 'No Fit', type: 'bad', detail: 'The modules are physically too large for this height.' });
      } else {
        setStatus({ text: 'High Velocity', type: 'warn', detail: 'Opening is too small. Resulting velocity exceeds limit.' });
      }
    }
  }, [inW, inH, inD, inQ, inVmax, inAllow, inRot, inMaxMods]);

  const loadPreset = (w: number, h: number, q: number, vmax: number) => {
    setInW(w);
    setInH(h);
    setInQ(q);
    setInVmax(vmax);
  };

  const handleReset = () => {
    setInW(2195);
    setInH(1280);
    setInD(210);
    setInQ(18130);
    setInVmax(2.5);
    setInAllow(15);
    setInRot('yes');
    setInMaxMods(16);
    setResults([]);
    setSelectedIdx(-1);
    setStatus({ text: 'Ready', type: 'muted', detail: '' });
  };

  React.useEffect(() => { calculate(); }, [calculate]);

  const best = selectedIdx >= 0 ? results[selectedIdx] : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-4 space-y-6">
        <Card title="AHU Opening & CMH Inputs">
          <div className="mb-4">
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Quick Presets</label>
            <div className="flex gap-2">
              <button onClick={() => loadPreset(1500, 1500, 15000, 2.5)} className="flex-1 px-3 py-1.5 text-xs font-medium border border-gray-200 rounded-md hover:bg-gray-50 transition-colors">Small AHU</button>
              <button onClick={() => loadPreset(2195, 1280, 18130, 2.5)} className="flex-1 px-3 py-1.5 text-xs font-medium border border-gray-200 rounded-md hover:bg-gray-50 transition-colors">Medium AHU</button>
              <button onClick={() => loadPreset(2600, 2600, 50576, 2.46)} className="flex-1 px-3 py-1.5 text-xs font-medium border border-gray-200 rounded-md bg-blue-50 border-blue-200 hover:bg-blue-100 transition-colors">Large (Image Spec)</button>
            </div>
          </div>
          
          <div className="space-y-4 pt-2 border-t border-gray-100">
            <div className="grid grid-cols-2 gap-4">
              <Input label="Width (mm)" type="number" value={inW} onChange={e => setInW(Number(e.target.value))} />
              <Input label="Height (mm)" type="number" value={inH} onChange={e => setInH(Number(e.target.value))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input label="Depth (mm)" type="number" value={inD} onChange={e => setInD(Number(e.target.value))} />
              <Input label="Req. Airflow (CMH)" type="number" value={inQ} onChange={e => setInQ(Number(e.target.value))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input label="Max Velocity (m/s)" type="number" step="0.01" value={inVmax} onChange={e => setInVmax(Number(e.target.value))} helperText="Target < 2.5 m/s" />
              <Input label="Allowance (mm)" type="number" value={inAllow} onChange={e => setInAllow(Number(e.target.value))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Select label="Rotation" options={[{ value: 'yes', label: 'Allowed' }, { value: 'no', label: 'Fixed' }]} value={inRot} onChange={e => setInRot(e.target.value)} />
              <Input label="Search Limit" type="number" value={inMaxMods} onChange={e => setInMaxMods(Number(e.target.value))} />
            </div>
            <div className="grid grid-cols-2 gap-3 mt-2">
              <Button className="w-full" onClick={calculate}>Recalculate</Button>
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

        <Card title="AHU Model Library">
          <div className="overflow-x-auto pt-2">
            <table className="min-w-full text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="py-2 px-3 text-left">Model</th>
                  <th className="py-2 px-3 text-left">Size (mm)</th>
                  <th className="py-2 px-3 text-right whitespace-nowrap">Nominal (CMH)</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {MODELS.map(m => (
                  <tr key={m.name}>
                    <td className="py-2 px-3 font-medium">{m.name}</td>
                    <td className="py-2 px-3 text-gray-600">{m.w}x{m.h}</td>
                    <td className="py-2 px-3 text-right text-gray-400 font-semibold">{m.cap}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <div className="lg:col-span-8 space-y-6">
        <Card title="Optimal Configurations (Ranked by Efficiency)">
          <div className="overflow-x-auto pt-2">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="py-3 px-4 text-left font-semibold">Composition</th>
                  <th className="py-3 px-4 text-right font-semibold">Nom. CMH</th>
                  <th className="py-3 px-4 text-right font-semibold whitespace-nowrap">Face Vel (m/s)</th>
                  <th className="py-3 px-4 text-right font-semibold">Est. DP Price</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {results.length > 0 ? (
                  results.map((r, idx) => (
                    <tr
                      key={idx}
                      className={`cursor-pointer transition-colors ${selectedIdx === idx ? 'bg-blue-50 ring-1 ring-inset ring-blue-500' : 'hover:bg-gray-50'}`}
                      onClick={() => setSelectedIdx(idx)}
                    >
                      <td className="py-3 px-4 font-medium text-blue-700">{r.rows.map(row => {
                          const map = new Map();
                          row.items.forEach(it => map.set(it.model.name, (map.get(it.model.name) || 0) + 1));
                          return [...map.entries()].map(([k,v]) => `${v}x${k}`).join('+');
                      }).join(' + ')}</td>
                      <td className="py-3 px-4 text-right font-medium text-gray-400">{Math.round(r.cap)}</td>
                      <td className="py-3 px-4 text-right font-bold text-blue-600">{r.v.toFixed(2)}</td>
                      <td className="py-3 px-4 text-right text-green-700 font-bold">${Math.round(r.totalPrice).toLocaleString()}</td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={4} className="py-8 text-center text-gray-400 italic">No configurations match both physical and velocity constraints. {status.detail}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Layout Preview (Schematic)">
          <div className="bg-white border rounded-lg p-4 mt-2">
            <AHULayoutSVG result={best} openingW={inW} openingH={inH} allow={inAllow} />
          </div>
        </Card>
      </div>
    </div>
  );
};

const AHULayoutSVG: React.FC<{ result: StackResult | null; openingW: number; openingH: number; allow: number }> = ({ result, openingW, openingH, allow }) => {
  const pad = 50;
  const vw = 1000, vh = 600;
  const drawW = vw - pad * 2;
  const drawH = vh - pad * 2;
  const sx = drawW / openingW;
  const sy = drawH / openingH;
  const s = Math.min(sx, sy);
  const ox = pad + (drawW - openingW * s) / 2;
  const oy = pad + (drawH - openingH * s) / 2;
  const clearanceH = BOTTOM_CLEARANCE * s;
  const cy = oy + openingH * s - clearanceH;

  return (
    <svg viewBox={`0 0 ${vw} ${vh}`} className="w-full h-auto max-h-[500px]" preserveAspectRatio="xMidYMid meet">
      <rect x={ox} y={oy} width={openingW * s} height={openingH * s} fill="#fff" stroke="#333" strokeWidth="3" />
      <rect x={ox} y={cy} width={openingW * s} height={clearanceH} fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4" />
      {result ? (
        (() => {
          const usedH = result.rows.reduce((sum, r) => sum + r.rowH, 0) + allow * (result.rows.length - 1);
          let yCursor = (openingH - BOTTOM_CLEARANCE - usedH) / 2;
          
          return result.rows.map((row, rIdx) => {
            const rowW = row.usedW;
            let xCursor = (openingW - rowW) / 2;
            const currentY = yCursor; 
            
            const rowElements = row.items.map((it, iIdx) => {
              const x = ox + xCursor * s;
              const y = oy + currentY * s;
              const w = it.w * s;
              const h = it.h * s;
              const el = (
                <g key={`row-${rIdx}-it-${iIdx}`}>
                  <rect x={x} y={y} width={w} height={h} fill="#eff6ff" stroke="#2563eb" strokeWidth="2" rx="4" ry="4" />
                  <text x={x + w / 2} y={y + h / 2} textAnchor="middle" fontSize="10" fontWeight="bold" fill="#1e40af" pointerEvents="none">{it.model.name}</text>
                </g>
              );
              xCursor += it.w + allow;
              return el;
            });
            
            yCursor += row.rowH + allow; 
            return <g key={`row-${rIdx}`}>{rowElements}</g>;
          });
        })()
      ) : (
        <text x={vw / 2} y={vh / 2} textAnchor="middle" fontSize="18" fill="#cbd5e1">Enter valid data above to calculate layout</text>
      )}
    </svg>
  );
};
