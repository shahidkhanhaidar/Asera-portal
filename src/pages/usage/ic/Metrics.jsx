import React, { useEffect, useState } from 'react';
import Button from '@mui/material/Button';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import ListSubheader from '@mui/material/ListSubheader';
import Checkbox from '@mui/material/Checkbox';
import ListItemText from '@mui/material/ListItemText';
import Tooltip from '@mui/material/Tooltip';
import Snackbar from '@mui/material/Snackbar';
import FilterListIcon from '@mui/icons-material/FilterListOutlined';
import InfoIcon from '@mui/icons-material/InfoOutlined';
import WarningIcon from '@mui/icons-material/WarningAmberOutlined';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlineOutlined';
import TableChartIcon from '@mui/icons-material/TableChartOutlined';
import { Card, SectionLabel, SectionHead, DataTable, Td, TrendChart } from './shared';
import { downloadSheet } from '../../../lib/download';
import { icApi } from '../../../lib/api';
import { POS, POS_T, NEG, NEG_T, SKIP, MISS, SEGMENTS, STUDY, PRESETS, REV_GROUPS } from '../../../data/icDesign';

const money = (v) => (v >= 1e6 ? `$${(v / 1e6).toFixed(2)}M` : v >= 1e3 ? `$${(v / 1e3).toFixed(0)}K` : `$${v}`);
const defaults = (o) => ({ tenants: o.tenants.map((t) => t.id), date: 'Last 6 Months', segment: 'All Segments', study: STUDY });
const NO_PRIOR = 'No prior-period data';
// delta text such as "↑ +22.7% vs prior 6 months"; unit is '%' for a relative change or ' pts' for a difference in rates
const delta = (v, unit, prior) => (v == null || !prior ? NO_PRIOR : `${v >= 0 ? '↑ +' : '↓ '}${v}${unit} vs ${prior}`);
const selectSx = { height: 32, '& .MuiSelect-select': { fontSize: 14, py: '4px !important' } };

function Kpi({ label, value, sub, delta: deltaText, tone = 'pos', info }) {
  const color = tone === 'pos' ? POS : NEG;
  return (
    <div className="flex flex-col rounded-xl bg-white px-3.5 py-3 shadow-[0_0_0_1px_#e0e0e0]" style={{ borderLeft: `3px solid ${color}` }}>
      <div className="mb-2 flex min-h-[28px] items-start gap-1.5 text-[10px] uppercase tracking-[.06em] text-[#555]">
        <span>{label}</span>
        {info && <Tooltip arrow placement="bottom" title={<span style={{ whiteSpace: 'pre-line', fontSize: 11.5, lineHeight: 1.5 }}>{info}</span>}><InfoIcon sx={{ fontSize: 14, color: '#6b6b6b', cursor: 'help' }} /></Tooltip>}
      </div>
      <div className="mb-0.5 whitespace-nowrap text-xl font-medium tabular-nums">{value}</div>
      <div className="mb-2 flex-1 text-[11px] leading-snug text-[#555]">{sub}</div>
      <div className="text-[11px] leading-snug" style={{ color: tone === 'pos' ? POS_T : NEG_T }}>{deltaText}</div>
    </div>
  );
}

function T5Card({ title, subtitle, rows, tone, codeLabel = 'CPT Code', secondary = 'System Missed' }) {
  const chip = { neg: ['rgba(235,87,87,.14)', NEG_T], pos: ['rgba(40,170,110,.14)', POS_T], acc: ['#ececec', '#333'] }[tone];
  return (
    <Card pad="p-0" className="overflow-x-auto">
      <div className="px-4 pb-2 pt-3.5">
        <div className="mb-0.5 text-[10.5px] uppercase tracking-[.1em] text-[#6b6b6b]">{subtitle}</div>
        <div className="text-sm font-medium">{title}</div>
      </div>
      <div className="px-2.5 pb-2">
        <DataTable min={400} cols={[[codeLabel], ['Description'], ['Encounters', true], [secondary, true]]}>
          {rows.map((r, i) => (
            <tr key={r.code + i}>
              <Td><span className="whitespace-nowrap rounded-md px-2 py-0.5 text-[11px]" style={{ background: chip[0], color: chip[1] }}>#{i + 1} {r.code}</span></Td>
              <Td className="text-[#333]">{r.label}</Td>
              <Td right>{r.count.toLocaleString()}</Td>
              <Td right className="text-[#555]">{r.rate.toFixed(1)}%</Td>
            </tr>
          ))}
        </DataTable>
      </div>
    </Card>
  );
}

const t5Cpt = (t) => [
  ['Top 5 System Missed Procedures', 'Billed but not supported by documentation', t.missed, 'neg', 'CPT Code', 'System Missed'],
  ['Top 5 Rejected Procedures', 'Predicted by system but not billed', t.rejected, 'neg', 'CPT Code', 'Rejection Rate'],
  ['Top 5 Accepted Procedures', 'Most frequently accepted IC procedure suggestions', t.accepted, 'pos', 'CPT Code', 'Acceptance Rate'],
];
const t5Icd = (t) => [
  ['Top 5 Trimester Mismatch Issues', 'ICD codes inconsistent with documented trimester', t.trimester, 'acc', 'Mismatch Rate'],
  ['Top 5 O-code Not Supported', 'Suggested O-codes not supported for the encounter', t.ocode, 'acc', 'Not Supported Rate'],
  ['Top 5 Gestational Age Conflicts', 'ICD codes conflicting with documented gestational age', t.gestational, 'acc', 'Conflict Rate'],
  ['Top 5 Validated ICD Codes', 'ICD codes confirmed correct and accepted without modification', t.validated, 'pos', 'Validation Rate'],
  ['Top 5 Fetus Count Mismatch ICD Codes', 'ICD codes inconsistent with the documented fetus count', t.fetus, 'acc', 'Mismatch Rate'],
];

function ValidationCards({ items }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-3">
      {items.map((m) => (
        <div key={m.title} className="flex flex-col gap-1.5 rounded-xl bg-white p-4 shadow-[0_0_0_1px_#e0e0e0]" style={{ borderLeft: `3px solid ${m.status === 'good' ? POS : NEG}` }}>
          <div className="text-[13px] font-medium">{m.title}</div>
          <div className="flex-1 text-xs text-[#555]">{m.description}</div>
          <div className="mt-2 text-[28px] font-medium tabular-nums" style={{ color: m.status === 'good' ? POS_T : NEG_T }}>{m.value}<span className="ml-0.5 text-[13px] text-[#6b6b6b]">%</span></div>
        </div>
      ))}
    </div>
  );
}

export default function Metrics() {
  const [options, setOptions] = useState(null);
  const [draft, setDraft] = useState(null);
  const [applied, setApplied] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bench, setBench] = useState([]);
  const [revG, setRevG] = useState(null);
  const [toast, setToast] = useState('');
  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }));

  useEffect(() => {
    icApi.options().then((o) => { const d = defaults(o); setOptions(o); setDraft(d); setApplied(d); })
      .catch((e) => { setError(e.message); setLoading(false); });
  }, []);
  // Every Apply (or Reset) asks the server to recalculate the whole screen.
  useEffect(() => {
    if (!applied) return undefined;
    let stale = false;
    setLoading(true); setError('');
    icApi.metrics(applied)
      .then((d) => { if (!stale) { setData(d); setBench(d.benchmarks.map((b) => b.tenant)); } })
      .catch((e) => { if (!stale) setError(e.message); })
      .finally(() => { if (!stale) setLoading(false); });
    return () => { stale = true; };
  }, [applied]);

  if (!options || !data) {
    return (
      <div className="py-16 text-center text-[13px]" style={{ color: error ? '#c0392b' : '#6b6b6b' }}>
        {error || 'Loading metrics…'}
        {error && <span onClick={() => window.location.reload()} className="ml-2 cursor-pointer text-[#111] underline">Try again</span>}
      </div>
    );
  }

  const { kpis: k, period } = data;
  const prior = period.priorLabel;
  const n = k.tenantsSubscribed;
  const benchRows = data.benchmarks;
  const benchShown = benchRows.filter((b) => bench.includes(b.tenant));
  const alerts = data.alerts;
  const top5 = [...benchRows].sort((a, b) => b.rejection - a.rejection).slice(0, 5);
  const f1 = (v) => `$${v.toFixed(1)}M`;
  const groups = data.revenueBreakdown.map((g, gi) => ({ title: g.title, total: g.total, colors: REV_GROUPS[gi].colors, rows: g.rows.map((r) => [r.label, r.value]) }));
  const maxT = Math.max(1, ...groups.map((g) => g.total));
  const studyAll = draft.study.length === STUDY.length;
  const tenantAll = draft.tenants.length === options.tenants.length;

  const onMulti = (key, all, ALL) => (e) => {
    const v = e.target.value;
    set(key, v.includes('__all') ? (all ? [] : ALL) : v);
  };
  const reset = () => { const d = defaults(options); setDraft(d); setApplied(d); setToast('Filters reset'); };
  const apply = () => { setApplied(draft); setToast(`Filters applied · ${draft.date}`); };
  const exportXls = () => {
    downloadSheet([
      ['Section', 'Tenant', 'Acceptance Rate (%)', 'Rejection Rate (%)', 'Precision (%)', 'Recall (%)'],
      ...benchRows.map((t) => ['Tenant Benchmarks', t.tenant, t.acceptance, t.rejection, t.precision, t.recall]),
      [], ['Section', 'CPT Code', 'Description', 'Encounters', 'Rejection Rate (%)', 'System Missed'],
      ...data.highVariance.map((r) => ['High-Variance Codes', r.code, r.description, r.encounters, r.rejectionRate, r.systemMissed]),
    ], 'admin-dashboard-export', 'xls');
    setToast('XLS exported');
  };

  const { cpt, icd } = data.variance;
  const svf = [
    { label: 'CPT Codes', meta: `${cpt.suggested.toLocaleString()} suggested`, tot: Math.max(1, cpt.suggested + cpt.systemMissed), segs: [['Accepted', cpt.accepted, POS, POS_T], ['Skipped', cpt.skipped, SKIP, '#1c1c1c'], ['Rejected', cpt.rejected, NEG, NEG_T], ['System Missed', cpt.systemMissed, MISS, '#333']] },
    { label: 'ICD-10 Codes', meta: `${icd.validated.toLocaleString()} validated`, tot: Math.max(1, icd.validated), segs: [['Valid', icd.valid, POS, POS_T], ['Validation Errors', icd.errors, NEG, NEG_T]] },
  ];
  const maxErr = Math.max(1, ...icd.breakdown.map((e) => e.count));
  const ag = groups.find((g) => g.title === revG);

  return (
    <div className="flex flex-col gap-7">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5 border-b border-[#e0e0e0] pb-3.5">
        <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[.1em] text-[#6b6b6b]"><FilterListIcon sx={{ fontSize: 15 }} />Filters</div>
        <div className="h-4 w-px bg-[#d6d6d6]" />
        <Select multiple displayEmpty value={draft.tenants} onChange={onMulti('tenants', tenantAll, options.tenants.map((t) => t.id))} sx={{ ...selectSx, width: 210 }}
          renderValue={(v) => (v.length === options.tenants.length ? 'All tenants' : v.length ? `${v.length} tenants` : 'No tenants')}>
          <MenuItem value="__all" sx={{ fontWeight: 500 }}><Checkbox size="small" checked={tenantAll} indeterminate={!tenantAll && draft.tenants.length > 0} />All tenants</MenuItem>
          {options.tenants.map((t) => <MenuItem key={t.id} value={t.id}><Checkbox size="small" checked={draft.tenants.includes(t.id)} /><ListItemText primary={t.name} /></MenuItem>)}
        </Select>
        <Select value={draft.date} onChange={(e) => set('date', e.target.value)} sx={{ ...selectSx, width: 160 }}>
          {PRESETS.map((p) => <MenuItem key={p} value={p}>{p}</MenuItem>)}
        </Select>
        <Select value={draft.segment} onChange={(e) => set('segment', e.target.value)} sx={{ ...selectSx, width: 160 }}>
          {['All Segments', ...SEGMENTS].map((p) => <MenuItem key={p} value={p}>{p}</MenuItem>)}
        </Select>
        <Select multiple displayEmpty value={draft.study} onChange={onMulti('study', studyAll, STUDY)} sx={{ ...selectSx, width: 210 }}
          renderValue={(v) => (v.length === STUDY.length ? "Women's Health · All" : v.length ? `Women's Health · ${v.length} of 6` : 'No study types')}
          MenuProps={{ slotProps: { paper: { style: { width: 300 } } } }}>
          <ListSubheader sx={{ lineHeight: 1.3, py: 1, borderBottom: '1px solid #ececec' }}>
            <div className="text-[13px] font-medium text-ink">Study Types</div>
            <div className="text-[11px] font-normal text-[#6b6b6b]">Women&apos;s Health · {draft.study.length} of 6 selected</div>
          </ListSubheader>
          <MenuItem value="__all" sx={{ fontWeight: 500, fontSize: 14 }}><Checkbox size="small" checked={studyAll} indeterminate={!studyAll && draft.study.length > 0} />All Women&apos;s Health</MenuItem>
          {STUDY.map((s) => <MenuItem key={s} value={s}><Checkbox size="small" checked={draft.study.includes(s)} /><ListItemText primary={s} /></MenuItem>)}
        </Select>
        <div className="ml-auto flex items-center gap-1.5">
          <Button variant="text" color="inherit" size="small" onClick={reset} sx={{ color: '#555' }}>Reset</Button>
          <Button variant="contained" size="small" onClick={apply}>Apply</Button>
          <div className="mx-1 h-5 w-px bg-[#d6d6d6]" />
          <Button variant="outlined" color="inherit" size="small" startIcon={<TableChartIcon sx={{ fontSize: 16 }} />} onClick={exportXls}>Export as XLS</Button>
        </div>
      </div>

      {loading && <div className="-mb-4 text-xs text-[#6b6b6b]">Updating metrics…</div>}
      {/* KPIs */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2.5" style={{ opacity: loading ? 0.55 : 1 }}>
        <div className="flex flex-col rounded-xl bg-white px-3.5 py-3 shadow-[0_0_0_1px_#e0e0e0]" style={{ borderLeft: `3px solid ${POS}` }}>
          <div className="mb-2 min-h-[28px] text-[10px] uppercase tracking-[.06em] text-[#555]">Tenants Subscribed to IC</div>
          <div className="mb-1 flex items-baseline gap-1"><span className="text-xl font-medium tabular-nums">{n}</span><span className="text-[11px] text-[#6b6b6b]">/100</span></div>
          <div className="mb-2 text-[11px] leading-snug text-[#555]">Active IC subscriber organizations</div>
          <div className="mb-3.5 grid grid-cols-2 gap-2">
            <div className="rounded-md px-2.5 py-2" style={{ background: 'rgba(40,170,110,.14)' }}><div className="text-[13px] font-medium" style={{ color: POS_T }}>{k.paid}</div><div className="text-[10px] uppercase tracking-[.08em]" style={{ color: POS_T }}>Paid</div></div>
            <div className="rounded-md bg-[#ececec] px-2 py-1"><div className="text-[13px] font-medium">{k.pilot}</div><div className="text-[10px] uppercase tracking-[.08em] text-[#555]">Pilot</div></div>
          </div>
          <div className="mt-auto text-[11px]" style={{ color: POS_T }}>{k.tenantsDelta == null || !prior ? NO_PRIOR : `${k.tenantsDelta >= 0 ? '↑ +' : '↓ '}${k.tenantsDelta} vs ${prior}`}</div>
        </div>
        <Kpi label="TOTAL Revenue Captured" value={money(k.revenueCaptured)} sub={`Across ${n} active tenants`} delta={delta(k.revenueDeltaPct, '%', prior)} info={'• Accepted CPT codes: (count × cost/CPT)\n• Accepted ICD codes: (Count x Total Claim Cost)'} />
        <Kpi label="TOTAL Denials Reduction" value={money(k.denialsReduction)} sub="Across CPT and ICD reviews" delta={delta(k.denialsDeltaPct, '%', prior)} info={REV_GROUPS[1].info} />
        <Kpi label="Avg Acceptance Rate" value={`${k.acceptanceRate}%`} sub="IC suggestions for CPT & ICD accepted as-is" delta={delta(k.acceptanceDelta, ' pts', prior)} />
        <Kpi tone="neg" label="Avg Rejection Rate" value={`${k.rejectionRate}%`} sub="IC suggestions for CPT & ICD rejected by users" delta={delta(k.rejectionDelta, ' pts', prior)} />
        <Kpi label="Avg CPT Precision / Recall" value={`${k.precision}% / ${k.recall}%`} sub="Model precision and recall" delta={k.precisionDelta == null || !prior ? NO_PRIOR : `${delta(k.precisionDelta, ' pts', prior)} / ${delta(k.recallDelta, ' pts', prior)}`} />
      </div>

      <SectionLabel>Revenue &amp; Performance</SectionLabel>

      {/* Subscriber performance overview */}
      <Card>
        <div className="mb-3.5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-0.5 text-[10.5px] uppercase tracking-[.1em] text-[#6b6b6b]">Subscriber Performance Overview</div>
            <div className="text-sm font-medium">Coding Quality Benchmarks Across Subscriber Organizations</div>
            <div className="mt-0.5 text-xs text-[#555]">Compare tenant-level outcomes and act when a quality threshold is crossed.</div>
          </div>
          <Select multiple displayEmpty value={bench} onChange={(e) => setBench(e.target.value)} sx={{ ...selectSx, width: 170 }}
            renderValue={(v) => (v.length === benchRows.length ? 'All tenants' : `${v.length} tenants`)}>
            {benchRows.map((b) => <MenuItem key={b.tenant} value={b.tenant}><Checkbox size="small" checked={bench.includes(b.tenant)} /><ListItemText primary={b.tenant} /></MenuItem>)}
          </Select>
        </div>
        {alerts.length > 0 && (
          <div className="mb-4 flex gap-2.5 rounded-lg px-3 py-2.5" style={{ background: 'rgba(235,87,87,.1)', boxShadow: 'inset 0 0 0 1px rgba(235,87,87,.35)' }}>
            <WarningIcon sx={{ fontSize: 16, color: NEG_T }} />
            <div className="text-xs" style={{ color: NEG_T }}>
              <div className="font-medium">Precision below 50% · Model routing review</div>
              <div className="mt-0.5">{alerts.map((t) => `${t.tenant} (${t.precision}%)`).join(', ')} should be evaluated for an alternate model version.</div>
            </div>
          </div>
        )}
        <div className="mb-2.5 flex flex-wrap gap-4">
          {[['Acceptance', '#0a0a0a'], ['Rejection', NEG], ['Precision', POS], ['Recall', '#6b6b6b']].map(([l, c]) => <span key={l} className="flex items-center gap-1.5 text-xs text-[#555]"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: c }} />{l}</span>)}
        </div>
        <div className="flex max-h-[400px] flex-col overflow-y-auto">
          {benchShown.map((b) => (
            <div key={b.tenant} className="grid grid-cols-[minmax(140px,170px)_minmax(0,1fr)] gap-3 rounded-md border-b border-[#ececec] p-3" style={{ background: b.precision < 30 ? 'rgba(235,87,87,.1)' : b.precision < 50 ? 'rgba(235,87,87,.05)' : 'transparent' }}>
              <div>
                <div className="text-xs font-medium">{b.tenant}</div>
                {b.precision < 30 && <div className="mt-1 flex items-center gap-1 text-[11px]" style={{ color: NEG_T }}><ErrorOutlineIcon sx={{ fontSize: 13 }} />Attention required</div>}
              </div>
              <div className="grid grid-cols-2 gap-x-8 gap-y-2">
                {[['Acceptance', b.acceptance, '#0a0a0a'], ['Rejection', b.rejection, NEG], ['Precision', b.precision, b.precision < 50 ? NEG : POS], ['Recall', b.recall, '#6b6b6b']].map(([l, v, c]) => (
                  <div key={l} className="grid grid-cols-[70px_minmax(0,1fr)_44px] items-center gap-2">
                    <span className="text-[11px] text-[#555]">{l}</span>
                    <span className="h-1.5 overflow-hidden rounded-md bg-[#ececec]"><span className="block h-full rounded-md" style={{ width: `${v}%`, background: c }} /></span>
                    <span className="text-right text-[11px] tabular-nums">{v}%</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
          {benchShown.length === 0 && <div className="p-10 text-center text-xs text-[#6b6b6b]">No tenants selected</div>}
        </div>
      </Card>

      {/* Top 5 rejection */}
      <div>
        <SectionHead title="Top 5 Tenants by Rejection Rate" sub="Prioritize coaching and workflow review for organizations with the highest rejected suggestion rate" />
        <Card className="flex flex-col gap-3">
          {top5.map((t, i) => (
            <div key={t.tenant} className="grid grid-cols-[20px_minmax(0,1fr)_140px] items-center gap-3">
              <span className="text-xs tabular-nums text-[#6b6b6b]">{i + 1}</span>
              <div>
                <div className="mb-1 flex justify-between text-xs"><span className="font-medium">{t.tenant}</span><span className="tabular-nums" style={{ color: i === 0 ? NEG_T : '#333' }}>{t.rejection}%</span></div>
                <div className="h-1.5 overflow-hidden rounded-md bg-[#ececec]"><div className="h-full rounded-md" style={{ width: `${Math.min(t.rejection * 4, 100)}%`, background: i === 0 ? NEG : `rgba(235,87,87,${[0, 0.52, 0.4, 0.3, 0.22][i]})` }} /></div>
              </div>
              {t.rejection > 20 && <div className="flex items-center gap-1 text-[11px]" style={{ color: NEG_T }}><ErrorOutlineIcon sx={{ fontSize: 13 }} />Attention required</div>}
            </div>
          ))}
          {top5.length === 0 && <div className="py-6 text-center text-xs text-[#6b6b6b]">No tenants selected</div>}
        </Card>
      </div>

      {/* Revenue trend + breakdown */}
      <div className="flex flex-col gap-7">
        <Card kicker={`Revenue Trend · ${period.label}`} title="Revenue Captured & Denials Reduction ($M)">
          <div className="mt-2.5">
            <TrendChart data={data.revenueTrend} fmtTick={f1} fmtVal={f1}
              series={[{ key: 'cap', name: 'Revenue Captured', color: POS }, { key: 'den', name: 'Denials Reduction', color: '#7a5cd6' }]} />
          </div>
        </Card>
        <Card kicker="Revenue Impact Breakdown" title="Revenue Impact by Category" sub="Compare captured revenue and denials reduction. Hover over a bar to view category values." className="relative">
          <div className="mt-5 flex flex-col gap-5">
            {groups.map((g) => (
              <div key={g.title}>
                <div className="mb-1.5 flex justify-between text-xs"><span className="font-medium">{g.title}</span><span className="font-medium tabular-nums">{money(Math.round(g.total))}</span></div>
                <div className="h-[26px] rounded-md bg-[#ececec]" onMouseEnter={() => setRevG(g.title)} onMouseLeave={() => setRevG(null)}>
                  <div className="flex h-full gap-0.5" style={{ width: `${(g.total / maxT) * 100}%` }}>
                    {g.rows.map((r, i) => <span key={r[0]} className="h-full rounded" style={{ width: `calc(${g.total ? (r[1] / g.total) * 100 : 0}% - 2px)`, background: g.colors[i], opacity: revG && revG !== g.title ? 0.45 : 1 }} />)}
                  </div>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
                  {g.rows.map((r, i) => <span key={r[0]} className="flex items-center gap-1.5 text-[11px] text-[#555]"><span className="h-[9px] w-[9px] rounded-sm" style={{ background: g.colors[i] }} />{r[0]}</span>)}
                </div>
              </div>
            ))}
          </div>
          {ag && (
            <div className="pointer-events-none absolute right-5 top-14 z-10 min-w-[240px] rounded-lg bg-ink px-3.5 py-2.5 text-white shadow-lg">
              <div className="mb-1 text-xs font-semibold">{ag.title}</div>
              {ag.rows.map((r, i) => <div key={r[0]} className="flex items-center gap-2 py-0.5 text-xs"><span className="h-[9px] w-[9px] rounded-sm" style={{ background: ag.colors[i] }} /><span className="flex-1 text-[#ccc]">{r[0]}</span><span className="tabular-nums">{money(Math.round(r[1]))}</span></div>)}
            </div>
          )}
        </Card>
      </div>

      <SectionLabel>Coding Variance — System vs. Final Codes</SectionLabel>

      <Card kicker={`CPT Trend · ${period.label}`} title="CPT Code Outcomes — Accepted, Skipped, Rejected & System Missed (%)">
        <div className="mt-2.5">
          <TrendChart data={data.cptTrend} fmtTick={(v) => `${Math.round(v)}%`} fmtVal={(v) => `${v}%`}
            series={[{ key: 'a', name: 'Accepted', color: POS }, { key: 's', name: 'Skipped', color: SKIP }, { key: 'r', name: 'Rejected', color: NEG }, { key: 'm', name: 'System Missed', color: MISS }]} />
        </div>
      </Card>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,400px),1fr))] gap-3">
        <Card kicker="Per-Encounter Variance" title="System-Recommended vs. Final User-Selected Codes">
          <div className="mt-4 flex flex-col gap-[22px]">
            {svf.map((r) => (
              <div key={r.label}>
                <div className="mb-1.5 flex justify-between text-xs"><span className="font-medium">{r.label}</span><span className="tabular-nums text-[#6b6b6b]">{r.meta}</span></div>
                <div className="flex h-[22px] gap-0.5 overflow-hidden rounded-md">
                  {r.segs.map(([name, c, color]) => <span key={name} className="flex items-center justify-center overflow-hidden whitespace-nowrap text-[10px] font-semibold text-white" style={{ width: `${(c / r.tot) * 100}%`, background: color }}>{((c / r.tot) * 100).toFixed(1)}%</span>)}
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                  {r.segs.map(([name, c, , text]) => <span key={name} className="text-xs"><span className="font-semibold tabular-nums" style={{ color: text }}>{c.toLocaleString()}</span> <span className="text-[#6b6b6b]">{name}</span></span>)}
                </div>
              </div>
            ))}
          </div>
        </Card>
        <Card kicker="ICD-10 Validation Info" title="ICD-10 Code Validation Errors">
          <div className="mb-4 mt-3.5 grid grid-cols-2 gap-2.5">
            <div className="rounded-md bg-[#ececec] p-3"><div className="text-xl font-medium tabular-nums">{icd.validated.toLocaleString()}</div><div className="text-[11px] text-[#555]">Codes Validated</div></div>
            <div className="rounded-md p-3" style={{ background: 'rgba(235,87,87,.12)' }}><div className="text-xl font-medium tabular-nums" style={{ color: NEG_T }}>{icd.errors.toLocaleString()}</div><div className="text-[11px] text-[#555]">Validation Errors · <span style={{ color: NEG_T }}>{icd.errorRate}% error rate</span></div></div>
          </div>
          <div className="mb-2 text-[10.5px] uppercase tracking-[.1em] text-[#6b6b6b]">Error Breakdown</div>
          <div className="flex flex-col gap-2.5">
            {icd.breakdown.map((e) => (
              <div key={e.type}>
                <div className="mb-1 flex justify-between text-xs"><span className="text-[#333]">{e.type}</span><span className="tabular-nums">{e.count} <span className="text-[#6b6b6b]">({e.pct}%)</span></span></div>
                <div className="h-1 overflow-hidden rounded bg-[#ececec]"><div className="h-full" style={{ width: `${(e.count / maxErr) * 100}%`, background: NEG }} /></div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div>
        <SectionHead title="High-Variance & Frequently Rejected CPT Codes" sub="Codes where IC suggestions are most frequently rejected or skipped — sorted by rejection rate" />
        <Card pad="px-3 py-2">
          <DataTable cols={[['CPT Code'], ['Description'], ['Encounters', true], ['Rejection Rate', true], ['System Missed', true]]}>
            {data.highVariance.map((r) => (
              <tr key={r.code}><Td><span className="rounded-md bg-[#ececec] px-2 py-0.5">{r.code}</span></Td><Td>{r.description}</Td><Td right className="text-[#333]">{r.encounters}</Td><Td right><span style={{ color: NEG_T }}>{r.rejectionRate}%</span></Td><Td right className="text-[#333]">{r.systemMissed}</Td></tr>
            ))}
          </DataTable>
        </Card>
      </div>

      <SectionLabel>Code Validation Quality Metrics</SectionLabel>
      <div><SectionHead title="CPT Code Validation Quality" sub="Share of encounters by CPT validation outcome" /><ValidationCards items={data.cptValidation} /></div>
      <div><SectionHead title="ICD Code Validation Quality" sub="Share of encounters by ICD-10 validation outcome" /><ValidationCards items={data.icdValidation} /></div>

      <SectionLabel>Top CPT Code Issues by Category</SectionLabel>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] gap-3">
        {t5Cpt(data.top).map(([title, subtitle, rows, tone, codeLabel, secondary]) => <T5Card key={title} {...{ title, subtitle, rows, tone, codeLabel, secondary }} />)}
      </div>

      <SectionLabel>Top ICD Code Issues by Category</SectionLabel>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] gap-3">
        {t5Icd(data.top).map(([title, subtitle, rows, tone, secondary]) => <T5Card key={title} {...{ title, subtitle, rows, tone, secondary }} codeLabel="ICD-10 Code" />)}
      </div>

      <Snackbar open={!!toast} autoHideDuration={2200} onClose={() => setToast('')} message={toast} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} />
    </div>
  );
}
