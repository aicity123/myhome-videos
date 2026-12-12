import React from 'react';
import {registerRoot, Composition, AbsoluteFill, Sequence, staticFile, useCurrentFrame, interpolate, interpolateColors, spring, Easing, random, Img} from 'remotion';
import {Audio} from '@remotion/media';
import D from './kane.json';

const FPS = 30, W = 1080, H = 1920;
const JP = "'Noto Sans CJK JP', sans-serif";
const THEMES = {
  warm:  {bg: '#FFF6E3', acc: '#F26B3A', sub: '#1F9E8F', pop: '#FFD84A', tints: ['#FFEFD2', '#FDE9C9', '#EEF6DC', '#E3F3F0'], pat: 'dots',   font: "'Noto Sans CJK JP'", tag: 'pill'},
  sun:   {bg: '#FFEDB0', acc: '#D9480F', sub: '#0B7C8C', pop: '#FFD84A', tints: ['#FFE08A', '#FFF1C9', '#DDF3EE', '#FFE3D0'], pat: 'check',  font: "'Yusei Magic'", tag: 'box'},
  berry: {bg: '#FFEFF2', acc: '#E0446E', sub: '#5557D6', pop: '#FFD84A', tints: ['#FFE1E8', '#F1E9FF', '#FFF0D9', '#E3F0FF'], pat: 'plus',   font: "'RocknRoll One'", tag: 'slant'},
  fresh: {bg: '#E6F6FA', acc: '#1A8FD6', sub: '#F08A24', pop: '#FFE066', tints: ['#D9F0F7', '#E8F7EE', '#EEF1FC', '#FFF3D6'], pat: 'stripe', font: "'Zen Maru Gothic'", tag: 'box'},
  leaf:  {bg: '#EFF7E3', acc: '#2F9E55', sub: '#E0603A', pop: '#FFD84A', tints: ['#E2F2D2', '#F6F3D8', '#DDF1EA', '#FBEBDD'], pat: 'grid',   font: "'Rounded Mplus 1c'", tag: 'pill'},
};
THEMES.noir = {bg: '#0E1218', acc: '#E8B84A', sub: '#3CC6A6', pop: '#FFD166', tints: ['#121822', '#141A21', '#10161D', '#151820'], pat: 'grid', font: "'Dela Gothic One'", tag: 'box'};
THEMES.noir2 = {bg: '#101114', acc: '#D9A441', sub: '#5AB0E8', pop: '#F2C94C', tints: ['#14161B', '#121418', '#16181D', '#131519'], pat: 'stripe', font: "'Dela Gothic One'", tag: 'slant'};
const TH = THEMES[D.theme] || THEMES.noir, VAR = D.variant || {};
const JPT = `${TH.font}, 'Noto Sans CJK JP', sans-serif`;
const PAT = (t, c = '#E8B84A') => ({
  dots:   {backgroundImage: `radial-gradient(${c}14 3px, transparent 3px)`, backgroundSize: '44px 44px', backgroundPosition: `${t * 14}px ${t * 10}px`},
  stripe: {backgroundImage: `repeating-linear-gradient(135deg, ${c}0D 0 18px, transparent 18px 54px)`, backgroundPosition: `${t * 18}px 0`},
  grid:   {backgroundImage: `linear-gradient(${c}10 3px, transparent 3px), linear-gradient(90deg, ${c}10 3px, transparent 3px)`, backgroundSize: '64px 64px', backgroundPosition: `${t * 10}px ${t * 10}px`},
  plus:   {backgroundImage: `linear-gradient(${c}16 6px, transparent 6px), linear-gradient(90deg, ${c}16 6px, transparent 6px)`, backgroundSize: '90px 90px, 90px 90px', backgroundPosition: `${t * 12}px ${42 + t * 8}px, ${42 + t * 12}px ${t * 8}px`, WebkitMaskImage: 'radial-gradient(circle 15px at 45px 45px, #000 99%, transparent 100%)', WebkitMaskSize: '90px 90px', WebkitMaskPosition: `${t * 12}px ${t * 8}px`},
  check:  {backgroundImage: `linear-gradient(45deg, ${c}0C 25%, transparent 25% 75%, ${c}0C 75%), linear-gradient(45deg, ${c}0C 25%, transparent 25% 75%, ${c}0C 75%)`, backgroundSize: '80px 80px', backgroundPosition: `${t * 12}px ${t * 12}px, ${40 + t * 12}px ${40 + t * 12}px`},
}[TH.pat]);
const INK = '#06080C', TXT = '#F1ECE2', CARD = '#262E3B', CREAM = TH.bg, PAPER = '#19202B', ORANGE = TH.acc, TEAL = TH.sub, YEL = TH.pop, BROWN = '#4A3323', BLUE = '#5BA8E0', RED = '#E5484D', GREEN = '#7CB342';
const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const ramp = (t, a, b, e) => interpolate(t, [a, b], [0, 1], {...cl, easing: e});
const pop = (t, at, cfg) => spring({frame: (t - at) * FPS, fps: FPS, config: {damping: 11, stiffness: 150, mass: 0.7, ...cfg}});
const ease = Easing.bezier(0.22, 1, 0.36, 1);
const SERIF = "'Noto Serif CJK JP', serif";
const GOLD = {background: 'linear-gradient(180deg, #FFF3C8 0%, #F0C766 38%, #C8902F 70%, #8C5E1A 100%)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', filter: 'drop-shadow(0 0 14px rgba(240,199,102,.45)) drop-shadow(0 6px 10px rgba(0,0,0,.6))'};
const GLOW = (c, r = 18) => `0 0 ${r}px ${c}66, 0 0 ${r * 2.2}px ${c}22`;
const OUT = (c, w) => ({WebkitTextStroke: `${Math.round(w * 0.5)}px ${c}`, paintOrder: 'stroke fill'});

// ── 部品: 主役の絵(絵文字のベクター画像。状態 st を進み具合 p で変えられる。e="fridge" は冷蔵庫の絵)
const FILT = {
  none: () => 'none',
  dark: (p) => `brightness(${1 - 0.78 * p}) saturate(${1 - 0.5 * p})`,
  green: (p) => `hue-rotate(${48 * p}deg) saturate(${1 - 0.15 * p})`,
  ripe: (p) => `sepia(${0.6 * p}) brightness(${1 - 0.28 * p})`,
  pale: (p) => `saturate(${1 - 0.85 * p}) brightness(${1 + 0.08 * p})`,
  hot: (p) => `sepia(${0.4 * p}) hue-rotate(${-25 * p}deg) saturate(${1 + 0.6 * p})`,
};
const Obj = ({e, size = 400, st = 'none', p = 1, wrap = 0, shadow = true}) => e === 'fridge' ? <Fridge w={size * 0.6} open={0} /> : String(e).startsWith('stick:') ? <Stick pose={String(e).slice(6)} size={size} /> : (
  <div style={{position: 'relative', width: size, height: size}}>
    {shadow && <div style={{position: 'absolute', left: '12%', right: '12%', bottom: -size * 0.04, height: size * 0.08, borderRadius: '50%', background: '#000', opacity: 0.1}} />}
    <Img src={staticFile(`emoji/${e}.svg`)} style={{position: 'absolute', width: size, height: size, filter: `${st === 'none' ? '' : (FILT[st] || FILT.none)(p)} saturate(0.8) brightness(0.95) drop-shadow(0 0 ${size * 0.05}px rgba(240,199,102,.25))`}} />
    {wrap > 0 && <div style={{position: 'absolute', inset: -size * 0.04, borderRadius: size * 0.16, background: 'repeating-linear-gradient(115deg, #F4F1EA 0 22px, #E6E0D2 22px 26px)', border: `${Math.max(4, size * 0.02)}px solid #B9B2A3`, opacity: wrap * 0.93, transform: `scale(${0.7 + 0.3 * wrap})`}} />}
  </div>
);
const Weather = ({t, kind, n = 12, on = 1}) => kind === 'snow' ? <Snow t={t} n={n} on={on} /> : kind === 'heat' ? Array.from({length: n}).map((_, i) => {
  const x = 60 + 820 * random('hx' + i), y = 900 - ((t * (160 + 120 * random('hs' + i)) + 900 * random('hy' + i)) % 980);
  return <div key={i} style={{position: 'absolute', left: x + 24 * Math.sin(t * 3 + i), top: y, width: 14, height: 70, borderRadius: 7, background: RED, opacity: 0.5 * on}} />;
}) : kind === 'water' ? Array.from({length: n}).map((_, i) => {
  const x = 60 + 820 * random('wx' + i), y = ((t * (260 + 160 * random('ws' + i)) + 900 * random('wy' + i)) % 980) - 40;
  return <div key={i} style={{position: 'absolute', left: x, top: y, width: 22, height: 34, borderRadius: '50% 50% 50% 50% / 62% 62% 38% 38%', background: BLUE, opacity: 0.75 * on}} />;
}) : null;

const Fridge = ({open = 0, w = 320}) => (
  <svg width={w} height={w * 1.6} viewBox="0 0 320 512" style={{overflow: 'visible'}}>
    <ellipse cx="160" cy="500" rx="150" ry="14" fill="#000" opacity="0.10" />
    <rect x="20" y="10" width="280" height="480" rx="28" fill="#DCEEF7" stroke={INK} strokeWidth="10" />
    <rect x="40" y="30" width="240" height="150" rx="14" fill="#BFE0F0" />
    <rect x="40" y="200" width="240" height="270" rx="14" fill="#BFE0F0" />
    <g style={{transformOrigin: '20px 250px', transform: `perspective(600px) rotateY(${-open * 62}deg)`}}>
      <rect x="20" y="10" width="280" height="176" rx="28" fill="#F4FAFD" stroke={INK} strokeWidth="10" />
      <rect x="20" y="186" width="280" height="304" rx="28" fill="#F4FAFD" stroke={INK} strokeWidth="10" />
      <rect x="250" y="70" width="14" height="70" rx="7" fill={INK} /><rect x="250" y="230" width="14" height="110" rx="7" fill={INK} />
    </g>
  </svg>
);
const Tag = ({children, color = ORANGE, size = 54, style}) => { const c = color === INK || color === TXT ? '#C9D2E0' : color; return (
  <div style={{display: 'inline-block', background: 'linear-gradient(180deg, rgba(22,28,38,.78), rgba(8,11,16,.78))', color: c, fontFamily: JP, fontWeight: 700, fontSize: Math.round(size * 0.62), letterSpacing: '0.06em', padding: '9px 26px 11px', borderRadius: 12, border: `1.5px solid ${c}AA`, boxShadow: `${GLOW(c, 14)}, inset 0 0 14px ${c}22`, textShadow: `0 0 10px ${c}88`, whiteSpace: 'nowrap', ...style, ...(style && style.color === INK ? {color: c} : {})}}>{children}</div>
); };
const Board = ({children, style}) => { const t = useCurrentFrame() / FPS; return (
  <div style={{position: 'absolute', left: 80, top: 300, width: 920, height: 940, transform: `perspective(2000px) rotateX(${3 + 0.6 * Math.sin(t * 0.8)}deg) translateY(${4 * Math.sin(t * 1.1)}px)`, transformOrigin: '50% 100%', ...style}}>
    <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(165deg, rgba(34,42,56,.72) 0%, rgba(14,18,26,.86) 60%, rgba(10,13,19,.92) 100%)', borderRadius: 26, border: '1px solid rgba(240,199,102,.30)', boxShadow: '0 50px 90px rgba(0,0,0,.65), 0 0 50px rgba(240,199,102,.07), inset 0 1px 0 rgba(255,255,255,.08)', overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 2, background: 'linear-gradient(90deg, transparent, rgba(240,199,102,.9), transparent)', boxShadow: '0 0 16px rgba(240,199,102,.8)', opacity: 0.7 + 0.3 * Math.sin(t * 2)}} />
      {children}
    </div>
  </div>
); };
const Snow = ({t, n = 16, on = 1}) => Array.from({length: n}).map((_, i) => {
  const x = 60 + 820 * random('nx' + i), sp = 180 + 160 * random('ns' + i), y = ((t * sp + 900 * random('ny' + i)) % 980) - 40;
  return <div key={i} style={{position: 'absolute', left: x + 20 * Math.sin(t * 2 + i), top: y, fontSize: 44 + 30 * random('nz' + i), opacity: 0.9 * on}}>❄️</div>;
});

// 手描き風の線（描かれていき、描き終わっても少し揺れる）
const Scribble = ({t, at, d, w = 14, color = RED, len = 1600, dur = 0.4}) => {
  const p = ramp(t, at, at + dur, ease), k = Math.floor(t * 10) % 3;
  return p <= 0 ? null : <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} />;   // 2026-12-03：線の揺れ（手描き風のぶれ）は無し
};
// キーワード1語を全画面で（すりガラス＋1文字ずつ）  data.flash {text, cue}
const Flash = ({t, at, text}) => {
  const ft = t - at; if (ft < 0 || ft > 1.6) return null;
  const a = Math.min(ramp(ft, 0, 0.2, ease), 1 - ramp(ft, 1.35, 1.6, ease));
  return (
    <AbsoluteFill style={{backdropFilter: `blur(${22 * a}px)`, WebkitBackdropFilter: `blur(${22 * a}px)`, background: `rgba(255,253,247,${0.62 * a})`}}>
      <div style={{position: 'absolute', left: 50, right: 50, top: 520, height: 420, borderRadius: 60, border: `8px solid rgba(255,255,255,${0.9 * a})`, background: `rgba(255,255,255,${0.35 * a})`, boxShadow: `0 30px 80px rgba(43,33,24,${0.18 * a})`, transform: `translateY(${(1 - ramp(ft, 0, 0.2, ease)) * 160}px)`}} />
      <div style={{position: 'absolute', width: '100%', top: 640, textAlign: 'center', fontFamily: JPT, fontWeight: 900, fontSize: Math.min(200, 940 / text.length), lineHeight: 1, color: ORANGE, ...OUT(INK, 18), opacity: a}}>
        {[...text].map((ch, i) => { const b = pop(ft, 0.12 + i * 0.05, {damping: 9, stiffness: 260}); return <span key={i} style={{display: 'inline-block', opacity: Math.min(1, b * 3), transform: `scale(${0.4 + 0.6 * b})`}}>{ch}</span>; })}
      </div>
    </AbsoluteFill>
  );
};

// ── 場面: つかみ  data {l1, l2, obj, place?, change?, reveal?, look?}  cues [変化, 種明かし, 誘い]
const Hook = ({t, c, data: d}) => {
  const ch = ramp(t, c[0] - 0.3, c[0] + 1.1, ease), cut = pop(t, c[1]), look = pop(t, c[2]), hv = VAR.hook ? 1 : 0, dy = hv ? -390 : 0;
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', top: hv ? 900 : 250, width: '100%', textAlign: 'center', fontFamily: JPT, fontWeight: 900, color: TXT, lineHeight: 1.18}}>
        <div style={{fontSize: Math.min(92, 760 / d.l1.length), transform: `scale(${pop(t, 0.05)})`}}>{d.l1}</div>
        <div style={{fontSize: Math.min(128, 920 / d.l2.length), color: ORANGE, ...OUT(INK, 14), transform: 'rotate(-2deg)', marginTop: 6}}>{[...d.l2].map((ch, i) => { const b = pop(t, 0.2 + i * 0.045, {damping: 7, stiffness: 240}); return <span key={i} style={{display: 'inline-block', opacity: Math.min(1, b * 3), transform: `translateY(${(1 - b) * -220}px) scale(${0.6 + 0.4 * b})`}}>{ch}</span>; })}</div>
      </div>
      {d.place && <div style={{position: 'absolute', left: hv ? 560 : 60, top: 640 + dy, transform: `translateX(${interpolate(pop(t, 0.4), [0, 1], [-700, 0])}px)`}}>{d.place === 'fridge' ? <Fridge open={ramp(t, 0.5, 1.2, ease)} w={330} /> : <Obj e={d.place} size={380} />}</div>}
      <div style={{position: 'absolute', left: d.place ? (hv ? 60 : 440) : 290, top: 700 + dy, transform: `rotate(${-6 + 3 * Math.sin(t * 3)}deg) scale(${0.6 + 0.4 * pop(t, 0.6)})`}}><Obj e={d.obj} size={500} st={d.change || 'none'} p={ch} /></div>
      {d.reveal && cut > 0.01 && <div style={{position: 'absolute', width: '100%', top: hv ? 630 : 600, textAlign: 'center', transform: `scale(${cut}) rotate(${hv ? -3 : 3}deg)`}}><Tag color={TEAL} size={Math.min(84, 800 / d.reveal.length)}>{d.reveal}</Tag></div>}
      {d.look && look > 0.01 && <div style={{position: 'absolute', width: '100%', top: hv ? 185 : 1130, textAlign: 'center', transform: `scale(${look})`}}><Tag color={INK} size={Math.min(60, 780 / d.look.length)}>🔍 {d.look}</Tag></div>}
    </AbsoluteFill>
  );
};

// ── 場面: 目盛り(温度・時間・量など)  data {title, intro?, min, max, step, unit, start, good:{from,to,label}, bad:{line,value,label,place?}, obj}  cues [導入, 良い範囲, 悪い側]
const Gauge = ({t, c, data: d}) => {
  const Y = (v) => 820 - ((v - d.min) / (d.max - d.min)) * 720;
  const band = pop(t, c[1]), cold = pop(t, c[2]), mid = (d.good.from + d.good.to) / 2;
  const level = interpolate(t, [0.2, c[1], c[2] - 0.2, c[2] + 0.9], [d.start, mid, mid, d.bad.value], {...cl, easing: Easing.inOut(Easing.cubic)});
  const low = d.bad.value < d.good.from, isBad = low ? level < d.bad.line : level > d.bad.line, ticks = [];
  for (let v = d.min; v <= d.max + 1e-9; v += d.step) ticks.push(v);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', top: 190, width: '100%', textAlign: 'center'}}><Tag size={Math.min(54, 820 / d.title.length)}>{d.title}</Tag></div>
      <Board>
        <svg width="940" height="960" viewBox="0 0 940 960" style={{position: 'absolute'}}>
          <rect x="0" y={Y(d.good.to)} width="940" height={Y(d.good.from) - Y(d.good.to)} fill={GREEN} opacity={0.28 * band} />
          <rect x="0" y={low ? Y(d.bad.line) : 0} width="940" height={low ? 960 - Y(d.bad.line) : Y(d.bad.line)} fill={low ? BLUE : RED} opacity={0.2 * cold} />
          <rect x="420" y="80" width="100" height="770" rx="50" fill="#fff" stroke={INK} strokeWidth="10" />
          <rect x="446" y={Y(level)} width="48" height={850 - Y(level)} rx="24" fill={isBad ? (low ? BLUE : '#B3261E') : RED} />
          <circle cx="470" cy="870" r="70" fill={isBad ? (low ? BLUE : '#B3261E') : RED} stroke={INK} strokeWidth="10" />
          {ticks.map((v) => <g key={v}><line x1="530" y1={Y(v)} x2="566" y2={Y(v)} stroke={INK} strokeWidth="7" /><text x="580" y={Y(v) + 16} fontFamily={JP} fontWeight="900" fontSize="44" fill={TXT}>{v}{d.unit}</text></g>)}
          <line x1="40" y1={Y(d.bad.line)} x2="900" y2={Y(d.bad.line)} stroke={low ? BLUE : RED} strokeWidth="8" strokeDasharray="22 16" opacity={cold} />
        </svg>
        {d.intro && <div style={{position: 'absolute', left: 40, top: 50, transform: `scale(${pop(t, c[0])})`, transformOrigin: 'left top'}}><Tag color={YEL} size={40} style={{color: TXT}}>{d.intro}</Tag></div>}
        <div style={{position: 'absolute', left: 36, top: (Y(d.good.to) + Y(d.good.from)) / 2 - 50, transform: `scale(${band})`, transformOrigin: 'left center'}}><Tag color={GREEN} size={46}>{d.good.label}</Tag></div>
        <div style={{position: 'absolute', left: 690, top: (Y(d.good.to) + Y(d.good.from)) / 2 - 95, opacity: band, transform: `translateY(${8 * Math.sin(t * 4)}px)`}}><Obj e={d.obj} size={190} /></div>
        <div style={{position: 'absolute', left: 36, top: low ? Y(d.bad.line) + 40 : Y(d.bad.line) - 150, transform: `scale(${cold})`, transformOrigin: 'left center'}}><Tag color={low ? BLUE : RED} size={46}>{d.bad.label}</Tag></div>
        {d.bad.place && <div style={{position: 'absolute', left: 700, top: low ? Y(d.bad.line) + 30 : Y(d.bad.line) - 250, opacity: cold, transform: `scale(${0.6 + 0.4 * cold})`}}><Obj e={d.bad.place} size={220} /></div>}
        {cold > 0.3 && <Weather t={t} kind={low ? 'snow' : 'heat'} n={9} on={cold} />}
      </Board>
    </AbsoluteFill>
  );
};

// ── 場面: 断面の拡大  data {title, top, bottom, from, to, weather, agent, stamp, ok, obj, change}  cues [壊れる, 働く, 名前, 無事]
const Cells = ({t, c, data: d}) => {
  const cols = 6, rows = 3, cw = 138, ch = 112;
  const brk = (i) => ramp(t, c[0] + 0.12 * (i % 7) + 0.05 * (i % 3), c[0] + 0.5 + 0.12 * (i % 7));
  const brown = (i) => ramp(t, c[1] + 0.9 + 0.1 * ((i * 5) % 11), c[1] + 2.0 + 0.1 * ((i * 5) % 11));
  const stamp = pop(t, c[2]), fl = pop(t, c[3]), F = d.from || '#FFD84A', T = d.to || '#3B281C';
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', top: 190, width: '100%', textAlign: 'center'}}><Tag size={Math.min(54, 820 / d.title.length)}>{d.title}</Tag></div>
      <Board>
        <div style={{position: 'absolute', left: 0, top: 0, width: 940, height: 110, background: '#EDE6D6', fontFamily: JP, fontWeight: 900, fontSize: 44, color: TXT, textAlign: 'center', lineHeight: '104px', borderBottom: `8px solid ${INK}`}}>▼ {d.top}</div>
        <svg width="940" height="620" viewBox="0 0 940 620" style={{position: 'absolute', top: 110}}>
          <rect width="940" height="420" fill={interpolateColors(0.35, [0, 1], [F, '#ffffff'])} />
          {Array.from({length: cols * rows}).map((_, i) => {
            const cx = 56 + (i % cols) * cw + (Math.floor(i / cols) % 2 ? 34 : 0), cy = 36 + Math.floor(i / cols) * ch, b = brk(i), br = brown(i);
            return (
              <g key={i} transform={`translate(${cx} ${cy})`}>
                <rect width={cw - 22} height={ch - 20} rx="30" fill={interpolateColors(br, [0, 1], [F, T])} stroke={interpolateColors(br, [0, 1], [interpolateColors(0.35, [0, 1], [F, '#000000']), interpolateColors(0.6, [0, 1], [T, '#000000'])])} strokeWidth="8" strokeDasharray={b > 0.5 ? '26 12' : '0'} />
                <circle cx={(cw - 22) / 2} cy={(ch - 20) / 2} r="13" fill={interpolateColors(0.3, [0, 1], [F, '#000000'])} opacity={1 - br} />
                {b > 0.05 && <path d={`M${20} ${8} L ${46} ${36} L ${34} ${52} L ${66} ${ch - 28}`} fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="130" strokeDashoffset={130 * (1 - b)} />}
                {Array.from({length: 3}).map((__, k) => {
                  const a = ramp(t, c[1] + 0.15 * k + 0.07 * (i % 5), c[1] + 1.4 + 0.15 * k);
                  return a > 0 && a < 1 ? <circle key={k} cx={30 + 26 * k + 10 * Math.sin(t * 6 + i + k)} cy={20 + 50 * a} r="8" fill={ORANGE} /> : null;
                })}
              </g>
            );
          })}
          <rect y="372" width="940" height="248" fill="#FFF7DA" />
          <path d="M0 372 Q 235 350 470 372 T 940 372" fill="none" stroke={INK} strokeWidth="8" />
          {Array.from({length: 26}).map((_, i) => <circle key={i} cx={30 + 36 * i + 10 * random('fx' + i)} cy={430 + 150 * random('fy' + i)} r={5 + 6 * random('fr' + i)} fill="#F0DFA6" />)}
        </svg>
        <div style={{position: 'absolute', left: 0, top: 730, width: 940, height: 230, background: '#FFF7DA'}} />
        <div style={{position: 'absolute', left: 40, top: 640, fontFamily: JP, fontWeight: 900, fontSize: 44, color: '#9A8650'}}>▲ {d.bottom}</div>
        <div style={{position: 'absolute', left: 640, top: 520, transform: `rotate(${7 * Math.sin(t * 2.4)}deg) translateY(${10 * Math.sin(t * 3.1)}px)`}}><Obj e={d.obj} size={220} st={d.change || 'dark'} p={ramp(t, c[1] + 0.9, c[1] + 3.2)} /></div>
        {t > c[0] - 0.4 && t < c[1] + 0.6 && <Weather t={t} kind={d.weather || 'snow'} n={12} on={ramp(t, c[0] - 0.4, c[0]) * (1 - ramp(t, c[1], c[1] + 0.6))} />}
        {d.agent && t > c[1] - 0.1 && <div style={{position: 'absolute', right: 30, top: 130, transform: `scale(${pop(t, c[1])})`, transformOrigin: 'right top'}}><Tag color={ORANGE} size={40}>● {d.agent}</Tag></div>}
        {stamp > 0.01 && <div style={{position: 'absolute', width: '100%', top: 300, textAlign: 'center', transform: `scale(${interpolate(stamp, [0, 1], [2.4, 1])}) rotate(-7deg)`, opacity: Math.min(1, stamp * 2)}}><span style={{fontFamily: JP, fontWeight: 900, fontSize: Math.min(132, 620 / d.stamp.length), color: RED, border: `14px solid ${RED}`, borderRadius: 28, padding: '0 34px 12px', background: 'rgba(255,255,255,.88)'}}>{d.stamp}</span></div>}
        {fl > 0.01 && <div style={{position: 'absolute', width: '100%', top: 770, textAlign: 'center', transform: `scale(${fl * (1 + 0.05 * Math.sin(t * 7))})`}}><Tag color={TEAL} size={Math.min(62, 780 / d.ok.length)}>{d.ok}</Tag></div>}
      </Board>
    </AbsoluteFill>
  );
};

// ── 場面: 出てくるもの・流れ  data {title, particle, obj, meter, others:[e,e], warn, change}  cues [題, 自分から, まわりから]
const Bubbles = ({t, from, to, n, seed, on, label}) => Array.from({length: n}).map((_, i) => {
  const p = ((t * 0.42 + random(seed + i)) % 1), x = interpolate(p, [0, 1], [from[0], to[0]]) + 46 * Math.sin(p * 7 + i), y = interpolate(p, [0, 1], [from[1], to[1]]) + 30 * Math.cos(p * 5 + i * 2);
  return <div key={i} style={{position: 'absolute', left: x, top: y, width: 70, height: 70, borderRadius: 99, background: 'rgba(124,179,66,.30)', border: `6px solid ${GREEN}`, opacity: on * Math.sin(Math.PI * p), fontFamily: JP, fontWeight: 900, fontSize: Math.min(24, 52 / label.length), color: '#3F6B14', textAlign: 'center', lineHeight: '58px'}}>{label}</div>;
});
const Flow = ({t, c, data: d}) => {
  const own = pop(t, c[1]), fr = pop(t, c[2]);
  const ripe = Math.min(1, ramp(t, c[1], c[2]) * 0.35 + ramp(t, c[2], c[2] + 2.6) * 0.65);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', top: 190, width: '100%', textAlign: 'center'}}><Tag color={GREEN} size={Math.min(54, 820 / d.title.length)}>{d.title}</Tag></div>
      <Board>
        <div style={{position: 'absolute', left: 270, top: 290, transform: `scale(${pop(t, 0.1)}) rotate(${3 * Math.sin(t * 2)}deg)`}}><Obj e={d.obj} size={400} st={d.change || 'ripe'} p={ripe} /></div>
        <Bubbles t={t} from={[430, 330]} to={[430, 40]} n={7} seed="a" on={own} label={d.particle} />
        <Bubbles t={t} from={[140, 760]} to={[380, 520]} n={5} seed="b" on={fr} label={d.particle} />
        <Bubbles t={t} from={[720, 760]} to={[520, 520]} n={5} seed="c" on={fr} label={d.particle} />
        <div style={{position: 'absolute', left: 50, top: 700, transform: `scale(${fr})`}}><Obj e={d.others[0]} size={210} /></div>
        <div style={{position: 'absolute', left: 680, top: 700, transform: `scale(${pop(t, c[2] + 0.2)})`}}><Obj e={d.others[1]} size={210} /></div>
        <div style={{position: 'absolute', left: 60, top: 60, width: 820}}>
          <div style={{fontFamily: JP, fontWeight: 900, fontSize: 42, color: TXT, marginBottom: 12}}>{d.meter}</div>
          <div style={{height: 60, borderRadius: 30, border: `8px solid ${INK}`, background: CARD, overflow: 'hidden'}}><div style={{width: `${8 + 92 * ripe}%`, height: '100%', background: `linear-gradient(90deg, ${YEL}, ${ORANGE})`}} /></div>
        </div>
        {fr > 0.01 && <div style={{position: 'absolute', width: '100%', top: 196, textAlign: 'center', transform: `scale(${fr})`}}><Tag color={RED} size={Math.min(48, 760 / d.warn.length)}>{d.warn}</Tag></div>}
      </Board>
    </AbsoluteFill>
  );
};

// ── 場面: 手順3つ  data {title, steps:[[見出し, 補足, 絵, 動き?]]}  動き: wrap(包む) / ripe(熟す) / なし   cues [題, 1, 2, 3]
const Steps = ({t, c, data: d}) => { const mir = VAR.steps ? 1 : 0; return (
  <AbsoluteFill>
    <div style={{position: 'absolute', top: 190, width: '100%', textAlign: 'center', transform: `scale(${pop(t, 0.05)})`}}><Tag color={TEAL} size={Math.min(62, 820 / d.title.length)}>{d.title}</Tag></div>
    {d.steps.map((s, i) => {
      const a = pop(t, c[i + 1]), act = t >= c[i + 1] && (i === d.steps.length - 1 || t < c[i + 2]), pr = ramp(t, c[i + 1] + 0.5, c[i + 1] + 1.4, ease);
      return (
        <div key={i} style={{position: 'absolute', left: 70, top: 330 + i * 310, width: 940, height: 270, background: PAPER, borderRadius: 44, border: `10px solid ${INK}`, boxShadow: `0 ${act ? 18 : 10}px 0 ${INK}`, transform: `translateX(${interpolate(a, [0, 1], [mir ? -1100 : 1100, 0])}px) scale(${act ? 1 : 0.96})`, opacity: a > 0 ? (act ? 1 : 0.72) : 0, overflow: 'hidden'}}>
          <div style={{position: 'absolute', [mir ? 'right' : 'left']: 0, top: 0, width: 170, height: '100%', background: [ORANGE, TEAL, BLUE][i % 3], [mir ? 'borderLeft' : 'borderRight']: `10px solid ${INK}`, fontFamily: JP, fontWeight: 900, fontSize: 140, color: '#fff', textAlign: 'center', lineHeight: '240px', ...OUT(INK, 12)}}><div style={{transform: act ? `translateY(${-10 * Math.abs(Math.sin(t * 4))}px) rotate(${5 * Math.sin(t * 4)}deg)` : 'none'}}>{i + 1}</div></div>
          {(() => { const dn = pop(t, i === d.steps.length - 1 ? c[i + 1] + 2.2 : c[i + 2] - 0.05, {damping: 8, stiffness: 260}); return dn > 0.01 && <div style={{position: 'absolute', left: mir ? 803 : 96, top: 150, width: 104, height: 104, borderRadius: 999, background: GREEN, border: `8px solid ${INK}`, color: '#fff', fontFamily: JP, fontWeight: 900, fontSize: 72, lineHeight: '84px', textAlign: 'center', transform: `scale(${dn}) rotate(${-12 + 12 * dn}deg)`}}>✓</div>; })()}
          <div style={{position: 'absolute', left: mir ? 215 : 206, top: 48, width: 540, fontFamily: JP, fontWeight: 900, color: TXT}}>
            <div style={{fontSize: Math.min(64, 520 / s[0].length), lineHeight: 1.15, whiteSpace: 'nowrap'}}>{s[0]}</div>
            <div style={{fontSize: Math.min(42, 520 / s[1].length), color: '#7A6A58', marginTop: 12, whiteSpace: 'nowrap'}}>{s[1]}</div>
          </div>
          <div style={{position: 'absolute', [mir ? 'left' : 'right']: 24, top: s[2] === 'fridge' ? 26 : 52, transform: act ? `rotate(${6 * Math.sin(t * 3.3)}deg) translateY(${8 * Math.sin(t * 5)}px)` : 'none'}}>
            {s[2] === 'fridge' ? <Fridge w={130} open={1 - pr} /> : <Obj e={s[2]} size={160} st={s[3] === 'ripe' ? 'ripe' : 'none'} p={pr} wrap={s[3] === 'wrap' ? pr : 0} />}
          </div>
        </div>
      );
    })}
  </AbsoluteFill>
); };

// ── 場面: 注意  data {title, label, obj, state?, place, big:[前, 赤字], small}  cues [バツ, 結論]
const Caution = ({t, c, data: d}) => {
  const x = pop(t, c[0]), st = pop(t, c[1]);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', top: 190, width: '100%', textAlign: 'center', transform: `scale(${pop(t, 0.05)})`}}><Tag color={RED} size={62}>⚠ {d.title}</Tag></div>
      <Board>
        <div style={{position: 'absolute', left: 70, top: 170, transform: `rotate(${4 * Math.sin(t * 2.6)}deg)`}}><Obj e={d.obj} size={400} st={d.state || 'none'} /></div>
        <div style={{position: 'absolute', left: 600, top: 90}}>{d.place === 'fridge' ? <Fridge w={290} open={0.6} /> : <Obj e={d.place} size={300} />}</div>
        <div style={{position: 'absolute', left: 60, top: 60, fontFamily: JP, fontWeight: 900, fontSize: 56, color: TXT}}>{d.label}</div>
        {x > 0.01 && <svg width="940" height="620" style={{position: 'absolute', top: 40}}><g transform={`translate(520 300) scale(${x * (1 + 0.04 * Math.sin(t * 6))})`}><line x1="-130" y1="-130" x2="130" y2="130" stroke={RED} strokeWidth="46" strokeLinecap="round" /><line x1="130" y1="-130" x2="-130" y2="130" stroke={RED} strokeWidth="46" strokeLinecap="round" /></g></svg>}
        {st > 0.01 && <div style={{position: 'absolute', width: '100%', top: 690, textAlign: 'center', transform: `scale(${st})`}}>
          <div style={{fontFamily: JP, fontWeight: 900, fontSize: Math.min(84, 800 / (d.big[0] + d.big[1]).length), color: TXT}}>{d.big[0]}<span style={{color: RED}}>{d.big[1]}</span></div>
          <div style={{fontFamily: JP, fontWeight: 900, fontSize: Math.min(46, 800 / d.small.length), color: '#7A6A58', marginTop: 14}}>{d.small}</div>
        </div>}
      </Board>
    </AbsoluteFill>
  );
};

// ── 場面: 2つを比べる  data {title, left:{e, label, note, ok, state?}, right:{…}}  cues [左, 右]
const Compare = ({t, c, data: d}) => (
  <AbsoluteFill>
    <div style={{position: 'absolute', top: 190, width: '100%', textAlign: 'center', transform: `scale(${pop(t, 0.05)})`}}><Tag size={Math.min(58, 820 / d.title.length)}>{d.title}</Tag></div>
    {[d.left, d.right].map((s, i) => {
      const a = pop(t, c[i]), act = t >= c[i] && (i === 1 || t < c[1]);
      return (
        <div key={i} style={{position: 'absolute', left: 70 + i * 480, top: 330, width: 460, height: 900, background: PAPER, borderRadius: 48, border: `10px solid ${INK}`, boxShadow: `0 ${act ? 18 : 10}px 0 ${INK}`, transform: `translateY(${interpolate(a, [0, 1], [900, 0])}px) scale(${act ? 1 : 0.96})`, opacity: a > 0 ? 1 : 0, overflow: 'hidden'}}>
          <div style={{height: 120, background: s.ok ? TEAL : RED, borderBottom: `10px solid ${INK}`, fontFamily: JP, fontWeight: 900, fontSize: Math.min(60, 400 / s.label.length), color: '#fff', textAlign: 'center', lineHeight: '106px'}}>{s.label}</div>
          <div style={{position: 'absolute', left: 80, top: 190, transform: `rotate(${5 * Math.sin(t * 3 + i)}deg) translateY(${8 * Math.sin(t * 4 + i)}px)`}}><Obj e={s.e} size={300} st={s.state || 'none'} /></div>
          <div style={{position: 'absolute', width: '100%', top: 520, textAlign: 'center', fontFamily: JP, fontWeight: 900, fontSize: 190, lineHeight: 1, color: s.ok ? TEAL : RED, transform: `scale(${pop(t, c[i] + 0.5) * (1 + 0.05 * Math.sin(t * 6))})`}}>{s.ok ? '○' : '×'}</div>
          <div style={{position: 'absolute', left: 20, right: 20, top: 740, textAlign: 'center', fontFamily: JP, fontWeight: 900, fontSize: Math.min(48, 410 / s.note.length), color: TXT, opacity: pop(t, c[i] + 0.7)}}>{s.note}</div>
          {s.ok && <svg width="460" height="900" style={{position: 'absolute', left: 0, top: 0}}><Scribble t={t} at={c[i] + 1.2} color={ORANGE} w={12} d="M20 772 C12 698, 432 686, 446 766 C454 844, 60 860, 24 806 C12 772, 110 710, 270 702" /></svg>}
        </div>
      );
    })}
  </AbsoluteFill>
);

// 比較の配置2（上下に並べる）
const CompareRows = ({t, c, data: d}) => (
  <AbsoluteFill>
    <div style={{position: 'absolute', top: 190, width: '100%', textAlign: 'center', transform: `scale(${pop(t, 0.05)})`}}><Tag size={Math.min(58, 820 / d.title.length)}>{d.title}</Tag></div>
    {[d.left, d.right].map((s, i) => {
      const a = pop(t, c[i]), act = t >= c[i] && (i === 1 || t < c[1]);
      return (
        <div key={i} style={{position: 'absolute', left: 70, top: 330 + i * 465, width: 940, height: 435, background: PAPER, borderRadius: 48, border: `10px solid ${INK}`, boxShadow: `0 ${act ? 18 : 10}px 0 ${INK}`, transform: `translateX(${interpolate(a, [0, 1], [i ? 1100 : -1100, 0])}px) scale(${act ? 1 : 0.96})`, opacity: a > 0 ? (act ? 1 : 0.8) : 0, overflow: 'hidden'}}>
          <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: 300, background: s.ok ? TEAL : RED, borderRight: `10px solid ${INK}`}} />
          <div style={{position: 'absolute', left: 0, top: 22, width: 300, textAlign: 'center', fontFamily: JP, fontWeight: 900, fontSize: Math.min(52, 270 / s.label.length), color: '#fff', whiteSpace: 'nowrap'}}>{s.label}</div>
          <div style={{position: 'absolute', left: 35, top: 130, transform: `rotate(${5 * Math.sin(t * 3 + i)}deg) translateY(${8 * Math.sin(t * 4 + i)}px)`}}><Obj e={s.e} size={230} st={s.state || 'none'} /></div>
          <div style={{position: 'absolute', left: 330, top: 60, width: 250, textAlign: 'center', fontFamily: JP, fontWeight: 900, fontSize: 230, lineHeight: 1, color: s.ok ? TEAL : RED, transform: `scale(${pop(t, c[i] + 0.5) * (1 + 0.05 * Math.sin(t * 6))})`}}>{s.ok ? '○' : '×'}</div>
          <div style={{position: 'absolute', left: 560, right: 20, top: 175, textAlign: 'center', whiteSpace: 'nowrap', fontFamily: JP, fontWeight: 900, fontSize: Math.min(58, 350 / s.note.length), lineHeight: 1.25, color: TXT, opacity: pop(t, c[i] + 0.7)}}>{s.note}</div>
          {s.ok && <svg width="940" height="435" style={{position: 'absolute', left: 0, top: 0}}><Scribble t={t} at={c[i] + 1.2} color={ORANGE} w={12} len={900} d="M580 268 C660 254, 780 276, 905 260" /></svg>}
        </div>
      );
    })}
  </AbsoluteFill>
);

// ── 場面: 締め  data {l1, l2, l3, save, sub, obj}  cues [保存, フォロー]
const End = ({t, c, data: d}) => {
  const sv = pop(t, c[0]), fo = pop(t, c[1]), cm = d.comment, cb = pop(t, c[1] + 0.7), ty = cm ? Math.floor(ramp(t, c[1] + 1.1, c[1] + 1.1 + cm.length * 0.09) * cm.length) : 0;
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', top: cm ? 230 : 300, width: '100%', textAlign: 'center', fontFamily: JPT, fontWeight: 900, color: TXT, transform: `scale(${pop(t, 0.05)})`}}>
        <div style={{fontSize: 70}}>{d.l1}</div>
        <div style={{fontSize: Math.min(150, 900 / d.l2.length), color: ORANGE, ...OUT(INK, 16), lineHeight: 1.1}}>{d.l2}</div>
        <div style={{fontSize: 70}}>{d.l3}</div>
      </div>
      <div style={{position: 'absolute', left: 90, top: cm ? 610 : 800, width: 900, height: 200, background: PAPER, borderRadius: 44, border: `10px solid ${INK}`, boxShadow: `0 16px 0 ${INK}`, transform: `scale(${sv})`}}>
        <svg width="130" height="150" viewBox="0 0 130 150" style={{position: 'absolute', left: 50, top: 22, transform: `translateY(${-8 * Math.abs(Math.sin(t * 4))}px)`}}><path d="M20 10 H110 V140 L65 104 L20 140 Z" fill={interpolateColors(ramp(t, c[0] + 0.3, c[0] + 0.6), [0, 1], ['#fff', YEL])} stroke={INK} strokeWidth="12" strokeLinejoin="round" /></svg>
        <div style={{position: 'absolute', left: 220, top: 26, fontFamily: JP, fontWeight: 900, color: TXT}}><div style={{fontSize: Math.min(68, 640 / d.save.length)}}>{d.save}</div><div style={{fontSize: Math.min(40, 640 / d.sub.length), color: '#7A6A58'}}>{d.sub}</div></div>
      </div>
      <div style={{position: 'absolute', width: '100%', top: cm ? 870 : 1080, textAlign: 'center', transform: `scale(${fo * (1 + 0.04 * Math.sin(t * 8))})`}}><Tag color={TEAL} size={cm ? 64 : 76}>＋ フォロー</Tag></div>
      {!cm && <div style={{position: 'absolute', left: 430, top: 1250, opacity: fo, transform: `rotate(${-8 + 5 * Math.sin(t * 3)}deg)`}}><Obj e={d.obj} size={220} /></div>}
      {cm && <div style={{position: 'absolute', left: 70, top: 1040, width: 940, height: 150, background: CARD, borderRadius: 75, border: `8px solid ${INK}`, boxShadow: `0 12px 0 ${INK}`, transform: `translateY(${(1 - cb) * 400}px)`, opacity: Math.min(1, cb * 2)}}>
        <div style={{position: 'absolute', left: 22, top: 18, width: 98, height: 98, borderRadius: 999, background: YEL, border: `6px solid ${INK}`, overflow: 'hidden'}}><div style={{position: 'absolute', left: 9, top: 8}}><Obj e={d.obj} size={68} shadow={false} /></div></div>
        <div style={{position: 'absolute', left: 150, top: 34, fontFamily: JP, fontWeight: 900, fontSize: Math.min(58, 640 / Math.max(cm.length, 8)), color: ty ? INK : '#B5A894', whiteSpace: 'nowrap'}}>{ty ? cm.slice(0, ty) : 'コメントを追加…'}<span style={{opacity: Math.floor(t * 3) % 2 ? 1 : 0, color: ORANGE}}>｜</span></div>
        <div style={{position: 'absolute', right: 22, top: 22, width: 92, height: 92, borderRadius: 999, background: ty >= cm.length ? ORANGE : '#E7DFD2', border: `6px solid ${INK}`, color: '#fff', fontFamily: JP, fontWeight: 900, fontSize: 56, lineHeight: '78px', textAlign: 'center', transform: `scale(${ty >= cm.length ? 1 + 0.08 * Math.sin(t * 9) : 1})`}}>↑</div>
      </div>}
    </AbsoluteFill>
  );
};



// ════ 棒人間（金のなるき）：e="stick:<ポーズ>" で Obj の代わりに出せる ════
// 棒人間（2026-12-03改：関節の位置で描く。脚はまっすぐ立ち、腕は意味の分かる形だけ）  pose: stand/think/happy/sad/shock/point/explain/money/broke
// 腕・脚は [ひじ(ひざ)x, y, 手(足)x, y]。L＝画面の左側、R＝画面の右側。肩(200,165)・腰(200,250)
const LEG = {L: [184, 318, 172, 384], R: [216, 318, 228, 384]}, LEGN = {L: [192, 318, 186, 384], R: [208, 318, 214, 384]};
const POSE = {
  stand:   {L: [176, 210, 168, 258], R: [224, 210, 232, 258]},
  think:   {L: [176, 210, 168, 258], R: [250, 212, 222, 142], tilt: -5, mark: '?'},
  happy:   {L: [170, 212, 158, 256], R: [230, 212, 242, 256], mouth: 'smile'},
  sad:     {L: [184, 214, 180, 266], R: [216, 214, 220, 266], tilt: 4, legs: 'narrow', mouth: 'down', bow: 10, mark: '…'},
  shock:   {L: [150, 196, 162, 132], R: [250, 196, 238, 132], mouth: 'o', mark: '!'},
  point:   {L: [176, 210, 168, 258], R: [258, 172, 318, 162]},
  explain: {L: [176, 210, 168, 258], R: [252, 205, 300, 178]},
  money:   {L: [176, 210, 168, 258], R: [254, 192, 282, 138], coin: true},
  broke:   {L: [168, 214, 138, 246], R: [232, 214, 262, 246], tilt: 3, mouth: 'down', bow: 8, mark: '…'},
};
const Stick = ({pose = 'stand', size = 400, color}) => {
  const f = useCurrentFrame(), t = f / FPS, P = POSE[pose] || POSE.stand, C = color || '#DDE6F2', sw = 10;
  const bob = 2.5 * Math.sin(t * 1.5), br = 1.5 * Math.sin(t * 1.5 + 1);   // 呼吸のような小さな上下だけ
  const lim = (x0, y0, q, dy = 0) => `M${x0} ${y0} L${q[0]} ${q[1] + dy} L${q[2]} ${q[3] + dy}`;
  const lg = P.legs === 'narrow' ? LEGN : LEG, hy = 92 + (P.bow || 0), wv = pose === 'explain' ? 4 * Math.sin(t * 2) : 0;
  const R = P.R.slice(); R[3] += wv;
  return (
    <svg width={size} height={size} viewBox="0 0 400 400" style={{overflow: 'visible', filter: `drop-shadow(0 0 8px ${C}AA) drop-shadow(0 0 22px ${C}44)`}}>
      <ellipse cx="200" cy="388" rx="80" ry="9" fill={C} opacity=".12" />
      <g stroke={C} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d={lim(200, 250, lg.L)} /><path d={lim(200, 250, lg.R)} />
        <g transform={`translate(0 ${bob}) rotate(${P.tilt || 0} 200 250)`}>
          <path d={`M200 ${hy + 46} L200 250`} />
          <path d={lim(200, 165 + br * 0.3, P.L, br * 0.3)} />
          <path d={lim(200, 165 + br * 0.3, R, br * 0.3)} />
          <g transform={`rotate(${P.bow ? 8 : 0} 200 ${hy + 46})`}>
            <circle cx="200" cy={hy} r="46" fill="#0B0F15" />
            <circle cx="184" cy={hy - 4} r="4" fill={C} strokeWidth="0" /><circle cx="216" cy={hy - 4} r="4" fill={C} strokeWidth="0" />
            {P.mouth === 'down' ? <path d={`M186 ${hy + 24} Q200 ${hy + 16} 214 ${hy + 24}`} strokeWidth="6" /> : P.mouth === 'smile' ? <path d={`M188 ${hy + 16} Q200 ${hy + 23} 212 ${hy + 16}`} strokeWidth="6" /> : P.mouth === 'o' ? <circle cx="200" cy={hy + 20} r="6" strokeWidth="5" /> : <path d={`M189 ${hy + 19} L211 ${hy + 19}`} strokeWidth="6" />}
          </g>
          {P.coin && <g transform={`translate(${R[2] + 4} ${R[3] - 30 + br * 0.3})`}><circle r="26" fill="#E8B84A" stroke="#0B0F15" strokeWidth="5" /><circle r="15" fill="none" stroke="#8C5E1A" strokeWidth="3" /></g>}
        </g>
      </g>
      {P.mark && <text x="268" y={64 + bob} fontFamily={SERIF} fontWeight="700" fontSize="60" fill="#E8C878" opacity="0.85">{P.mark}</text>}
    </svg>
  );
};

// ── 折れ線グラフ：線が左から描かれ、最後の値が数え上がる  data {title, unit, xs:[x軸の札…], series:[{name, values:[…], tone:"gold"|"teal"|"red"|"gray"}], note}  cues [線1, 線2, …, まとめ]
const LineChart = ({t, c, data: d}) => {
  const S = d.series, all = S.flatMap((x) => x.values), mx = Math.max(...all) * 1.12, mn = Math.min(0, ...all);
  const X0 = 130, X1 = 860, Y0 = 760, Y1 = 120, n = d.xs.length;
  const px = (i) => X0 + ((X1 - X0) * i) / Math.max(1, n - 1), py = (v) => Y0 - ((Y0 - Y1) * (v - mn)) / (mx - mn);
  const TONE = {gold: ORANGE, teal: TEAL, red: RED, gray: '#8A93A3'}, nt = pop(t, c[S.length] ?? 99);
  return (
    <AbsoluteFill>
      <Title t={t} color={INK}>{d.title}</Title>
      <Board>
        <svg width="940" height="960" style={{position: 'absolute'}}>
          {[0, 0.25, 0.5, 0.75, 1].map((k, i) => <line key={i} x1={X0} x2={X1} y1={Y0 - (Y0 - Y1) * k} y2={Y0 - (Y0 - Y1) * k} stroke="#ffffff14" strokeWidth="3" />)}
          <line x1={X0} y1={Y0} x2={X1} y2={Y0} stroke="#ffffff55" strokeWidth="5" />
          {d.xs.map((x, i) => <text key={i} x={px(i)} y={Y0 + 56} textAnchor="middle" fontFamily={JP} fontWeight="700" fontSize="34" fill="#ffffffaa">{x}</text>)}
          {S.map((sr, k) => { const g = ramp(t, c[k], c[k] + 1.6, Easing.inOut(Easing.cubic)), col = TONE[sr.tone] || ORANGE;
            const pts = sr.values.map((v, i) => `${px(i)},${py(v)}`).join(' ');
            const last = sr.values.length - 1, li = Math.min(last, Math.floor(g * last + 1e-6)), fr = g * last - li;
            const ex = li < last ? px(li) + (px(li + 1) - px(li)) * fr : px(last), ey = li < last ? py(sr.values[li]) + (py(sr.values[li + 1]) - py(sr.values[li])) * fr : py(sr.values[last]);
            const ev = li < last ? sr.values[li] + (sr.values[li + 1] - sr.values[li]) * fr : sr.values[last];
            return <g key={k} opacity={t >= c[k] - 0.1 ? 1 : 0}>
              <polyline points={pts} fill="none" stroke={col} strokeWidth="12" strokeLinejoin="round" strokeLinecap="round" strokeDasharray="4000" strokeDashoffset={4000 * (1 - g)} style={{filter: `drop-shadow(0 0 10px ${col}88)`}} />
              <circle cx={ex} cy={ey} r="16" fill={col} stroke={INK} strokeWidth="5" />
              <text x={Math.min(ex + 20, 880)} y={ey - 26} textAnchor={ex > 700 ? 'end' : 'start'} fontFamily={JP} fontWeight="900" fontSize="50" fill={col} stroke={INK} strokeWidth="10" paintOrder="stroke">{Number.isInteger(sr.values[last]) ? Math.round(ev).toLocaleString() : ev.toFixed(1)}{d.unit}</text>
              <text x={X0 + 10} y={70 + k * 52} fontFamily={JP} fontWeight="900" fontSize="38" fill={col}>■ {sr.name}</text>
            </g>; })}
        </svg>
        {nt > 0.01 && <div style={{position: 'absolute', width: '100%', top: 850, textAlign: 'center', transform: `scale(${nt})`}}><Tag color={ORANGE} size={fit(52, 820, d.note)} style={{color: INK}}>{d.note}</Tag></div>}
      </Board>
    </AbsoluteFill>
  );
};

// ── 棒人間の会話：2人が話し、吹き出しが出る  data {title, left:{name, pose}, right:{name, pose}, lines:[["L"|"R", 文16字以内, ポーズ(省略可)]]}  cues [セリフ1, セリフ2, …]
const Story = ({t, c, data: d}) => {
  const L = d.lines, cur = L.reduce((a, _, i) => (t >= c[i] - 0.1 ? i : a), -1);
  const poseOf = (side) => { for (let i = cur; i >= 0; i--) if (L[i][0] === side && L[i][2]) return L[i][2]; return (side === 'L' ? d.left : d.right).pose || 'stand'; };
  return (
    <AbsoluteFill>
      <Title t={t} color={INK}>{d.title}</Title>
      <Board>
        <div style={{position: 'absolute', left: 30, top: 470}}><Stick pose={poseOf('L')} size={420} /></div>
        <div style={{position: 'absolute', left: 490, top: 470}}><Stick pose={poseOf('R')} size={420} color={ORANGE} /></div>
        <div style={{position: 'absolute', left: 120, top: 880, fontFamily: JP, fontWeight: 900, fontSize: 36, color: '#ffffffaa'}}>{d.left.name}</div>
        <div style={{position: 'absolute', left: 600, top: 880, fontFamily: JP, fontWeight: 900, fontSize: 36, color: ORANGE}}>{d.right.name}</div>
        {L.map((ln, i) => { const a = pop(t, c[i]), on = i >= cur - 1 && i <= cur; if (!on || a < 0.01) return null; const top = i === cur ? 230 : 70, left = ln[0] === 'L';
          return <div key={i} style={{position: 'absolute', [left ? 'left' : 'right']: 40, top, maxWidth: 700, background: left ? 'rgba(30,38,50,.9)' : 'rgba(40,32,14,.9)', color: left ? TXT : '#F5D27A', fontFamily: JP, fontWeight: 700, fontSize: fit(40, 600, ln[1]), padding: '18px 30px 22px', borderRadius: 16, boxShadow: left ? 'none' : GLOW('#F0C766', 12), border: `1px solid ${left ? 'rgba(255,255,255,.2)' : '#F0C766'}`, transform: `scale(${a})`, transformOrigin: left ? 'left bottom' : 'right bottom', opacity: i === cur ? 1 : 0.45, whiteSpace: 'nowrap'}}>{ln[1]}
            <div style={{position: 'absolute', [left ? 'left' : 'right']: 70, bottom: -26, width: 0, height: 0, borderLeft: '18px solid transparent', borderRight: '18px solid transparent', borderTop: `28px solid ${left ? 'rgba(30,38,50,.9)' : 'rgba(40,32,14,.9)'}`}} /></div>; })}
      </Board>
    </AbsoluteFill>
  );
};

// ════ 追加の場面（2026-12-02）：動きの種類を増やす ════
const Title = ({t, children, color = ORANGE}) => <div style={{position: 'absolute', top: 190, width: '100%', textAlign: 'center', transform: `scale(${pop(t, 0.05)})`}}><Tag color={color} size={Math.min(56, 820 / String(children).length)}>{children}</Tag></div>;
const fit = (n, k, txt) => Math.min(n, k / Math.max(1, String(txt || '').length));

// ── 虫めがね：主役の上をレンズが動き、3か所を拡大して中身を見せる  data {title, obj, state?, points:[[名前, 絵]]×2〜3, result}  cues [1か所目, 2か所目, (3か所目), 結論]
const Zoom = ({t, c, data: d}) => {
  const P = d.points || [], spots = [[250, 330], [640, 300], [450, 640]].slice(0, P.length), last = c[P.length] ?? 99;
  let lx = 470, ly = 1100;
  P.forEach((_, i) => { const k = pop(t, c[i] - 0.15, {damping: 14, stiffness: 120}); lx = interpolate(k, [0, 1], [lx, spots[i][0]]); ly = interpolate(k, [0, 1], [ly, spots[i][1]]); });
  const cur = P.reduce((a, _, i) => (t >= c[i] - 0.15 ? i : a), -1), res = pop(t, last), R = 150;
  return (
    <AbsoluteFill>
      <Title t={t} color={TEAL}>{d.title}</Title>
      <Board>
        <div style={{position: 'absolute', left: 190, top: 150, transform: `rotate(${3 * Math.sin(t * 1.6)}deg)`}}><Obj e={d.obj} size={560} st={d.state || 'none'} /></div>
        {P.map((p, i) => { const a = pop(t, c[i] + 0.35); return i < cur && <div key={i} style={{position: 'absolute', left: spots[i][0] - 40, top: spots[i][1] - 40, width: 80, height: 80, borderRadius: 99, background: YEL, border: `7px solid ${INK}`, fontFamily: JP, fontWeight: 900, fontSize: 44, lineHeight: '64px', textAlign: 'center', color: TXT, transform: `scale(${a})`}}>{i + 1}</div>; })}
        {t > c[0] - 0.4 && t < last + 0.2 && <div style={{position: 'absolute', left: lx - R, top: ly - R, width: R * 2, height: R * 2, opacity: 1 - ramp(t, last - 0.1, last + 0.2)}}>
          <div style={{position: 'absolute', inset: 0, borderRadius: 999, background: 'radial-gradient(circle at 35% 30%, #2E3848, #1A212C)', border: `16px solid ${INK}`, boxShadow: '0 16px 30px rgba(0,0,0,.18)', overflow: 'hidden'}}>
            {cur >= 0 && <div style={{position: 'absolute', left: R - 105 - 16, top: R - 105 - 16, transform: `scale(${pop(t, c[cur] + 0.1)}) rotate(${6 * Math.sin(t * 4)}deg)`}}><Obj e={P[cur][1]} size={210} shadow={false} /></div>}
          </div>
          <div style={{position: 'absolute', left: R * 2 - 30, top: R * 2 - 30, width: 46, height: 150, borderRadius: 23, background: BROWN, border: `8px solid ${INK}`, transform: 'rotate(-45deg)', transformOrigin: 'top center'}} />
        </div>}
        {cur >= 0 && t < last && <div style={{position: 'absolute', width: '100%', top: 830, textAlign: 'center', transform: `scale(${pop(t, c[cur] + 0.25)})`}}><Tag color={ORANGE} size={fit(56, 760, P[cur][0])}>{cur + 1}. {P[cur][0]}</Tag></div>}
        {res > 0.01 && <div style={{position: 'absolute', width: '100%', top: 820, textAlign: 'center', transform: `scale(${res * (1 + 0.04 * Math.sin(t * 6))})`}}><Tag color={TEAL} size={fit(62, 800, d.result)}>{d.result}</Tag></div>}
      </Board>
    </AbsoluteFill>
  );
};

// ── 循環：3〜4個の段階が輪になって回る。最後に1か所を断ち切れる  data {title, center, nodes:[[名前, 絵]]×3〜4, cut?:{at: 何番目の矢印(0始まり), label}}  cues [段階1, 段階2, 段階3, (段階4), (断つ)]
const Cycle = ({t, c, data: d}) => {
  const N = d.nodes.length, CX = 470, CY = 470, R = 300, ang = (i) => -Math.PI / 2 + (2 * Math.PI * i) / N;
  const pos = (i) => [CX + R * Math.cos(ang(i)), CY + R * Math.sin(ang(i))], allIn = c[N - 1] ?? 0, cutT = d.cut ? c[N] : null;
  const loopP = t > allIn + 0.6 ? ((t - allIn - 0.6) * 0.45) % 1 : -1, cutOn = d.cut ? pop(t, cutT) : 0;
  const arc = (i) => { const a0 = ang(i) + 0.42, a1 = ang(i + 1) - 0.42, r = R; return `M ${CX + r * Math.cos(a0)} ${CY + r * Math.sin(a0)} A ${r} ${r} 0 0 1 ${CX + r * Math.cos(a1)} ${CY + r * Math.sin(a1)}`; };
  const dotA = ang(0) + loopP * 2 * Math.PI, stopped = d.cut && cutOn > 0.5;
  return (
    <AbsoluteFill>
      <Title t={t} color={GREEN}>{d.title}</Title>
      <Board>
        <svg width="940" height="960" style={{position: 'absolute'}}>
          {d.nodes.map((_, i) => { const p = ramp(t, c[(i + 1) % N === 0 ? N - 1 : i + 1] - 0.3, c[(i + 1) % N === 0 ? N - 1 : i + 1] + 0.3); const isCut = d.cut && d.cut.at === i;
            return <path key={i} d={arc(i)} fill="none" stroke={isCut && cutOn > 0.5 ? '#444C58' : '#F0C766'} strokeWidth="4" style={{filter: 'drop-shadow(0 0 6px #F0C766)'}} strokeLinecap="round" strokeDasharray="700" strokeDashoffset={700 * (1 - p)} markerEnd="" />; })}
          {loopP >= 0 && !stopped && <circle cx={CX + R * Math.cos(dotA)} cy={CY + R * Math.sin(dotA)} r="22" fill={ORANGE} stroke={INK} strokeWidth="6" />}
        </svg>
        {d.nodes.map((n, i) => { const [x, y] = pos(i), a = pop(t, c[i]); const glow = loopP >= 0 && !stopped && Math.abs(((loopP * N) % N) - i) < 0.35;
          return <div key={i} style={{position: 'absolute', left: x - 110, top: y - 110, width: 220, transform: `scale(${a * (glow ? 1.08 : 1)})`, textAlign: 'center'}}>
            <div style={{width: 220, height: 220, borderRadius: 999, background: 'radial-gradient(circle at 40% 35%, rgba(46,56,72,.95), rgba(10,13,19,.95))', border: `2px solid ${glow ? '#F0C766' : 'rgba(240,199,102,.35)'}`, boxShadow: glow ? GLOW('#F0C766', 26) : '0 20px 40px rgba(0,0,0,.5)', position: 'relative'}}><div style={{position: 'absolute', left: 30, top: 26}}><Obj e={n[1]} size={150} shadow={false} /></div></div>
            <div style={{marginTop: -18, display: 'inline-block', background: 'rgba(8,11,16,.85)', color: '#F5D27A', fontFamily: JP, fontWeight: 700, fontSize: fit(32, 280, n[0]), padding: '6px 18px 8px', borderRadius: 10, border: '1px solid rgba(240,199,102,.5)', whiteSpace: 'nowrap'}}>{n[0]}</div>
          </div>; })}
        <div style={{position: 'absolute', left: CX - 150, top: CY - 60, width: 300, textAlign: 'center', fontFamily: SERIF, fontWeight: 900, fontSize: fit(48, 300, d.center), color: '#C9D2E0', lineHeight: 1.3, transform: `rotate(${stopped ? 0 : t * 0}deg) scale(${pop(t, c[0] + 0.3)})`}}>{stopped ? '' : '🔁'}<br />{d.center}</div>
        {d.cut && cutOn > 0.01 && (() => { const a = (ang(d.cut.at) + ang(d.cut.at + 1)) / 2, x = CX + R * Math.cos(a), y = CY + R * Math.sin(a); return <>
          <div style={{position: 'absolute', left: x - 70, top: y - 70, width: 140, height: 140, fontSize: 120, lineHeight: '140px', textAlign: 'center', color: RED, fontFamily: JP, fontWeight: 900, transform: `scale(${interpolate(cutOn, [0, 1], [2.5, 1])}) rotate(${-10 + 10 * cutOn}deg)`, ...OUT('#fff', 10)}}>✕</div>
          <div style={{position: 'absolute', width: '100%', top: 820, textAlign: 'center', transform: `scale(${cutOn})`}}><Tag color={RED} size={fit(56, 800, d.cut.label)}>{d.cut.label}</Tag></div></>; })()}
      </Board>
    </AbsoluteFill>
  );
};

// ── 数字くらべ：横棒が伸び、数字が数え上がる  data {title, intro?(最初から出ている前提の一行。例「手取り25万円 × 1割 ＝ 月2万5千円」), unit, items:[[名前, 数値, 絵, ok(true/false)]]×2〜4, note}  cues [項目1, 項目2, …, まとめ]
const Bars = ({t, c, data: d}) => {
  const I = d.items, mx = Math.max(...I.map((x) => x[1])), IN = d.intro ? 150 : 0, H0 = Math.min(230, (720 - IN) / I.length) - 30, T0 = IN + (760 - IN - I.length * (H0 + 30)) / 2, nt = pop(t, c[I.length] ?? 99);
  return (
    <AbsoluteFill>
      <Title t={t} color={BLUE}>{d.title}</Title>
      <Board>
        {d.intro && <div style={{position: 'absolute', left: 40, right: 40, top: 46, textAlign: 'center', fontFamily: SERIF, fontWeight: 900, fontSize: fit(64, 840, d.intro), letterSpacing: '0.04em', ...GOLD, opacity: ramp(t, 0.15, 0.7, ease)}}>{d.intro}<div style={{margin: '14px auto 0', width: 380, height: 1, background: 'linear-gradient(90deg, transparent, #F0C766, transparent)'}} /></div>}
        {I.map((it, i) => { const g = ramp(t, c[i], c[i] + 1.1, Easing.out(Easing.cubic)), a = pop(t, c[i] - 0.1), w = 420 * (it[1] / mx) * g, col = it[3] === false ? RED : it[3] ? TEAL : ORANGE;
          const v = it[1] * g, shown = Number.isInteger(it[1]) ? Math.round(v) : v.toFixed(1);
          return <div key={i} style={{position: 'absolute', left: 30, top: T0 + i * (H0 + 30), width: 880, height: H0, opacity: 0.38 + 0.62 * Math.min(1, Math.max(0, a) * 2)}}>
            <div style={{position: 'absolute', left: 170, top: 58, width: 440, height: H0 - 80, border: '1px dashed rgba(240,199,102,.35)', borderRadius: 4, background: 'rgba(240,199,102,.03)'}} />
            <div style={{position: 'absolute', left: 0, top: (H0 - 150) / 2}}><Obj e={it[2]} size={150} /></div>
            <div style={{position: 'absolute', left: 170, top: -10, fontFamily: JP, fontWeight: 700, fontSize: fit(34, 640, it[0]), color: '#C9D2E0', whiteSpace: 'nowrap'}}>{it[0]}</div>
            <div style={{position: 'absolute', left: 170, top: 58, width: Math.max(20, w), height: H0 - 80, background: `linear-gradient(180deg, ${col} 0%, ${col}AA 55%, ${col}55 100%)`, boxShadow: `${GLOW(col, 16)}`, borderRadius: 4}} />
            <div style={{position: 'absolute', left: 170, top: 46, width: Math.max(20, w), height: 12, background: `${col}`, opacity: 0.55, transform: 'skewX(-45deg)', transformOrigin: 'bottom left', filter: 'brightness(1.4)'}} />
            <div style={{position: 'absolute', left: 170 + Math.max(20, w), top: 46, width: 12, height: H0 - 80, background: col, opacity: 0.35, transform: 'skewY(-45deg)', transformOrigin: 'top left', filter: 'brightness(.6)'}} />
            <div style={{position: 'absolute', left: 190 + Math.max(20, w), top: 46 + (H0 - 160) / 2, fontFamily: SERIF, fontWeight: 900, fontSize: 70, color: col, textShadow: GLOW(col, 12), opacity: g > 0.01 ? 1 : 0}}>{shown}<span style={{fontSize: 34}}>{d.unit}</span></div>
          </div>; })}
        {nt > 0.01 && <div style={{position: 'absolute', width: '100%', top: 830, textAlign: 'center', transform: `scale(${nt})`}}><Tag color={INK} size={fit(56, 800, d.note)}>{d.note}</Tag></div>}
      </Board>
    </AbsoluteFill>
  );
};

// ── 時間の流れ：縦の線を主役がすべり降り、時刻ごとに札が出る  data {title, walker(絵), items:[[時刻, 説明, 絵]]×3〜4}  cues [項目1, 項目2, …]
const Timeline = ({t, c, data: d}) => {
  const I = d.items, Y = (i) => 60 + i * (I.length > 1 ? 680 / (I.length - 1) : 0);
  let wy = 0; I.forEach((_, i) => { wy = interpolate(pop(t, c[i] - 0.2, {damping: 15, stiffness: 110}), [0, 1], [wy, Y(i)]); });
  const prog = Math.max(0, ...I.map((_, i) => (t >= c[i] ? Y(i) : 0)));
  return (
    <AbsoluteFill>
      <Title t={t} color={TEAL}>{d.title}</Title>
      <Board>
        <div style={{position: 'absolute', left: 150, top: 80, width: 20, height: 780, borderRadius: 10, background: `${INK}22`}} />
        <div style={{position: 'absolute', left: 150, top: 80, width: 20, height: Math.max(0, wy), borderRadius: 10, background: ORANGE}} />
        {I.map((it, i) => { const a = pop(t, c[i]); return <React.Fragment key={i}>
          <div style={{position: 'absolute', left: 124, top: 80 + Y(i) - 36, width: 72, height: 72, borderRadius: 99, background: t >= c[i] ? ORANGE : '#fff', border: `8px solid ${INK}`}} />
          <div style={{position: 'absolute', left: 230, top: 80 + Y(i) - 80, width: 670, height: 160, background: 'linear-gradient(165deg, rgba(34,42,56,.85), rgba(10,13,19,.92))', borderRadius: 18, border: '1px solid rgba(240,199,102,.35)', boxShadow: '0 20px 40px rgba(0,0,0,.5)', transform: `translateX(${(1 - a) * 900}px)`, opacity: a > 0 ? 1 : 0}}>
            <div style={{position: 'absolute', left: 24, top: 14, fontFamily: JP, fontWeight: 900, fontSize: fit(52, 440, it[0]), color: ORANGE, whiteSpace: 'nowrap'}}>{it[0]}</div>
            <div style={{position: 'absolute', left: 24, top: 86, fontFamily: JP, fontWeight: 900, fontSize: fit(38, 470, it[1]), color: TXT, whiteSpace: 'nowrap'}}>{it[1]}</div>
            <div style={{position: 'absolute', right: 18, top: 14}}><Obj e={it[2]} size={130} shadow={false} /></div>
          </div></React.Fragment>; })}
        <div style={{position: 'absolute', left: 60, top: 80 + wy - 110, transform: `rotate(${8 * Math.sin(t * 6)}deg)`}}><Obj e={d.walker} size={150} /></div>
      </Board>
    </AbsoluteFill>
  );
};

// ── ホント？ウソ？：札が回って答えが出る  data {title, claim, answer(true/false), truth, obj}  cues [問い, 答え, 本当は]
const Myth = ({t, c, data: d}) => {
  const q = pop(t, c[0]), fl = ramp(t, c[1] - 0.05, c[1] + 0.45, Easing.inOut(Easing.cubic)), tr = pop(t, c[2]);
  const front = fl < 0.5, cd = Math.max(0, Math.ceil((c[1] - t) / ((c[1] - c[0]) / 3)));
  return (
    <AbsoluteFill>
      <Title t={t} color={INK}>{d.title || 'ホント？ウソ？'}</Title>
      <div style={{position: 'absolute', left: 120, top: 330, width: 840, height: 760, perspective: 1600, transform: `scale(${q})`}}>
        <div style={{position: 'absolute', inset: 0, transform: `rotateY(${fl * 180}deg)`, transformStyle: 'preserve-3d'}}>
          <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(165deg, rgba(34,42,56,.78), rgba(10,13,19,.9))', borderRadius: 28, border: '1px solid rgba(240,199,102,.35)', boxShadow: '0 40px 80px rgba(0,0,0,.6), 0 0 40px rgba(240,199,102,.08)', backfaceVisibility: 'hidden', display: front ? 'block' : 'none'}}>
            <div style={{position: 'absolute', left: 250, top: 60, transform: `rotate(${5 * Math.sin(t * 3)}deg)`}}><Obj e={d.obj} size={320} /></div>
            <div style={{position: 'absolute', left: 40, right: 40, top: 420, textAlign: 'center', fontFamily: JP, fontWeight: 900, fontSize: fit(54, 1300, d.claim), lineHeight: 1.4, color: TXT, fontFamily: SERIF}}>「{d.claim}」</div>
            {t < c[1] && t > c[0] + 0.3 && cd > 0 && <div style={{position: 'absolute', right: 30, top: 30, width: 110, height: 110, borderRadius: 99, background: 'rgba(8,11,16,.8)', border: '2px solid #F0C766', boxShadow: GLOW('#F0C766'), color: '#F0C766', fontFamily: SERIF, fontWeight: 900, fontSize: 64, lineHeight: '102px', textAlign: 'center', transform: `scale(${1 + 0.15 * (1 - (((c[1] - t) / ((c[1] - c[0]) / 3)) % 1))})`}}>{Math.min(3, cd)}</div>}
          </div>
          <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(165deg, rgba(34,42,56,.85), rgba(8,10,15,.95))', borderRadius: 28, border: `2px solid ${d.answer ? TEAL : RED}`, boxShadow: `${GLOW(d.answer ? TEAL : RED, 30)}, 0 40px 80px rgba(0,0,0,.6)`, transform: 'rotateY(180deg)', backfaceVisibility: 'hidden', display: front ? 'none' : 'block', textAlign: 'center'}}>
            <div style={{fontFamily: SERIF, fontWeight: 900, fontSize: 300, lineHeight: 1.15, color: d.answer ? TEAL : RED, textShadow: GLOW(d.answer ? TEAL : RED, 26), marginTop: 70}}>{d.answer ? '○' : '×'}</div>
            <div style={{fontFamily: SERIF, fontWeight: 900, fontSize: 90, letterSpacing: '0.2em', color: TXT, marginTop: 10}}>{d.answer ? 'ホント' : 'ウソ'}</div>
          </div>
        </div>
      </div>
      {tr > 0.01 && <div style={{position: 'absolute', width: '100%', top: 1130, textAlign: 'center', transform: `translateY(${(1 - tr) * 120}px)`, opacity: Math.min(1, tr * 2)}}><Tag color={YEL} size={fit(52, 880, d.truth)} style={{color: TXT}}>{d.truth}</Tag></div>}
    </AbsoluteFill>
  );
};

// ── ビフォー・アフター：仕切り線がすべって、変化を見せる  data {title, before:{e, label, note?(式など), state?}, after:{e, label, note?, state?}, result}  cues [前, 仕切りが動く, 結論]
const Split = ({t, c, data: d}) => {   // 2026-12-03改：暗い色の板・金の仕切り線。各側に note（式など）を出せる
  const b = pop(t, c[0], {damping: 16}), sw = ramp(t, c[1], c[1] + 1.3, Easing.inOut(Easing.cubic)), X = 920 * (1 - sw), rs = pop(t, c[2], {damping: 16});
  const Side = ({s, bg, col}) => <div style={{position: 'absolute', inset: 0, background: bg}}>
    <div style={{position: 'absolute', left: 250, top: 150}}><Obj e={s.e} size={420} st={s.state || 'none'} /></div>
    {s.note && <div style={{position: 'absolute', left: 40, right: 40, top: 640, textAlign: 'center', fontFamily: SERIF, fontWeight: 900, fontSize: fit(60, 820, s.note), letterSpacing: '0.04em', color: col, textShadow: GLOW(col, 12)}}>{s.note}</div>}
  </div>;
  return (
    <AbsoluteFill>
      <Title t={t}>{d.title}</Title>
      <Board style={{opacity: Math.min(1, b * 1.5)}}>
        <Side s={d.before} bg="radial-gradient(ellipse at 50% 35%, #2A1719 0%, #120E11 70%)" col="#E9A0A0" />
        <div style={{position: 'absolute', inset: 0, clipPath: `inset(0 0 0 ${X}px)`}}><Side s={d.after} bg="radial-gradient(ellipse at 50% 35%, #12302C 0%, #0B1214 70%)" col="#F0C766" /></div>
        <div style={{position: 'absolute', left: 30, top: 34, opacity: 1 - ramp(t, c[1] + 0.9, c[1] + 1.3)}}><Tag color={'#E9A0A0'} size={fit(60, 900, d.before.label)}>{d.before.label}</Tag></div>
        <div style={{position: 'absolute', right: 30, top: 34, opacity: ramp(t, c[1] + 0.6, c[1] + 1.1)}}><Tag color={ORANGE} size={fit(60, 900, d.after.label)}>{d.after.label}</Tag></div>
        {sw > 0 && sw < 1 && <div style={{position: 'absolute', left: X - 1, top: 0, width: 3, height: 960, background: '#F0C766', boxShadow: '0 0 18px #F0C766, 0 0 40px rgba(240,199,102,.5)'}}><div style={{position: 'absolute', left: -15, top: 465, width: 30, height: 30, transform: 'rotate(45deg)', border: '2px solid #F0C766', background: '#0B0F15', boxShadow: '0 0 14px #F0C766'}} /></div>}
        {rs > 0.01 && <div style={{position: 'absolute', width: '100%', top: 830, textAlign: 'center', opacity: Math.min(1, rs), transform: `translateY(${(1 - rs) * 16}px)`}}><Tag color={TEAL} size={fit(64, 900, d.result)}>{d.result}</Tag></div>}
      </Board>
    </AbsoluteFill>
  );
};

// ── チェックリスト：板の上でペンがチェックを入れていく  data {title, items:[[文, 絵]]×3〜4, stamp}  cues [項目1, 項目2, 項目3, (項目4), はんこ]
const Checklist = ({t, c, data: d}) => {
  const I = d.items, st = pop(t, c[I.length] ?? 99), RH = Math.min(170, 640 / I.length);
  const cur = I.reduce((a, _, i) => (t >= c[i] - 0.25 ? i : a), -1), py = cur >= 0 ? 190 + cur * RH : 900;
  const penY = interpolate(pop(t, (c[Math.max(0, cur)] ?? 0) - 0.25, {damping: 14}), [0, 1], [cur > 0 ? 190 + (cur - 1) * RH : 900, py]);
  return (
    <AbsoluteFill>
      <Title t={t} color={TEAL}>{d.title}</Title>
      <div style={{position: 'absolute', left: 110, top: 300, width: 860, height: 960, background: 'linear-gradient(165deg, rgba(34,42,56,.78), rgba(10,13,19,.9))', borderRadius: 28, border: '1px solid rgba(240,199,102,.35)', boxShadow: '0 40px 80px rgba(0,0,0,.6), 0 0 40px rgba(240,199,102,.08)', transform: `perspective(1800px) rotateX(3deg) scale(${0.96 + 0.04 * ramp(t, 0, 0.5, ease)})`}}>
        
        <svg width="860" height="960" style={{position: 'absolute'}}>
          {I.map((it, i) => <g key={i}><rect x="90" y={150 + i * RH} width="80" height="80" rx="10" fill="rgba(8,11,16,.6)" stroke="#F0C766" strokeWidth="3" />{(() => { const k = ramp(t, c[i] + 0.05, c[i] + 0.45, ease); return <path d={`M108 ${192 + i * RH} L126 ${210 + i * RH} L156 ${172 + i * RH}`} fill="none" stroke="#F0C766" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="90" strokeDashoffset={90 * (1 - k)} opacity={k > 0 ? 1 : 0} style={{filter: 'drop-shadow(0 0 6px rgba(240,199,102,.7))'}} />; })()}</g>)}
        </svg>
        {I.map((it, i) => <div key={i} style={{position: 'absolute', left: 200, top: 150 + i * RH + 2, width: 470, fontFamily: JP, fontWeight: 900, fontSize: fit(48, 470, it[0]), color: TXT, whiteSpace: 'nowrap', opacity: t >= c[i] - 0.25 ? 1 : 0.28}}>{it[0]}</div>)}
        {I.map((it, i) => <div key={i} style={{position: 'absolute', left: 680, top: 140 + i * RH, opacity: 0.3 + 0.7 * ramp(t, c[i] - 0.25, c[i] + 0.25, ease)}}><Obj e={it[1]} size={100} shadow={false} /></div>)}
        {/* 2026-12-03 土屋さん指定：金のペンと、チェックの揺れは無し（安っぽいため） */}
        {st > 0.01 && <div style={{position: 'absolute', width: '100%', top: 700, textAlign: 'center', opacity: Math.min(1, st * 1.5), transform: `translateY(${(1 - Math.min(1, st)) * 14}px)`}}><span style={{fontFamily: SERIF, fontWeight: 900, fontSize: fit(84, 520, d.stamp), color: '#F0C766', border: '3px solid #F0C766', borderRadius: 14, padding: '6px 34px 14px', background: 'rgba(8,11,16,.75)', boxShadow: GLOW('#F0C766', 22), textShadow: GLOW('#F0C766', 10)}}>{d.stamp}</span></div>}
      </div>
    </AbsoluteFill>
  );
};

// ── つかみの配置2：主役が大きく、まわりを？が回る
const Hook2 = ({t, c, data: d}) => {
  const ch = ramp(t, c[0] - 0.3, c[0] + 1.1, ease), cut = pop(t, c[1]), look = pop(t, c[2]);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 260, top: 290, transform: `scale(${pop(t, 0.1, {damping: 9})}) rotate(${-4 + 3 * Math.sin(t * 2.5)}deg)`}}><Obj e={d.obj} size={560} st={d.change || 'none'} p={ch} /></div>
      {Array.from({length: 5}).map((_, i) => { const a = t * 1.3 + (i * 2 * Math.PI) / 5; return <div key={i} style={{position: 'absolute', left: 540 + 430 * Math.cos(a) - 50, top: 600 + 280 * Math.sin(a) - 60, fontFamily: JP, fontWeight: 900, fontSize: 120, color: [ORANGE, TEAL, YEL, ORANGE, TEAL][i], ...OUT(INK, 10), opacity: 1 - cut, transform: `scale(${pop(t, 0.3 + i * 0.1)})`}}>?</div>; })}
      <div style={{position: 'absolute', left: 50, right: 50, top: 920, background: PAPER, borderRadius: 44, border: `10px solid ${INK}`, boxShadow: `0 14px 0 ${INK}`, padding: '24px 20px 30px', textAlign: 'center', fontFamily: JPT, fontWeight: 900, color: TXT, transform: `translateY(${(1 - pop(t, 0.05)) * 400}px)`}}>
        <div style={{fontSize: Math.min(66, 820 / d.l1.length), lineHeight: 1.15}}>{d.l1}</div>
        <div style={{fontSize: Math.min(100, 900 / d.l2.length), lineHeight: 1.15, color: ORANGE, ...OUT(INK, 12)}}>{d.l2}</div>
      </div>
      {d.reveal && cut > 0.01 && <div style={{position: 'absolute', width: '100%', top: 330, textAlign: 'center', transform: `scale(${cut}) rotate(-4deg)`}}><Tag color={TEAL} size={Math.min(84, 800 / d.reveal.length)}>{d.reveal}</Tag></div>}
      {d.look && look > 0.01 && <div style={{position: 'absolute', width: '100%', top: 190, textAlign: 'center', transform: `scale(${look})`}}><Tag color={INK} size={Math.min(60, 780 / d.look.length)}>🔍 {d.look}</Tag></div>}
    </AbsoluteFill>
  );
};


// ════ 金のなるき：高級感の場面（つかみ・締め） ════
const Ring = ({t, r = 260, c = '#F0C766'}) => (
  <svg width={r * 2 + 80} height={r * 0.7 + 80} viewBox={`${-r - 40} ${-r * 0.35 - 40} ${r * 2 + 80} ${r * 0.7 + 80}`} style={{overflow: 'visible', filter: `drop-shadow(0 0 10px ${c})`}}>
    <ellipse cx="0" cy="0" rx={r} ry={r * 0.3} fill="none" stroke={c} strokeWidth="3" opacity=".8" />
    <ellipse cx="0" cy="0" rx={r * 0.82} ry={r * 0.24} fill="none" stroke={c} strokeWidth="2" strokeDasharray="6 18" strokeDashoffset={-t * 60} opacity=".55" />
    <ellipse cx="0" cy="0" rx={r * 1.12} ry={r * 0.34} fill="none" stroke="#7FD8C8" strokeWidth="1.5" strokeDasharray="2 26" strokeDashoffset={t * 40} opacity=".5" />
  </svg>
);
// つかみ（2026-12-03改）：最初のフレームから「悩み」と「答えの予告」が見えている（0秒目で止まって見える空白を作らない）
//  data {who(こんな人へ の札), l1(視聴者の悩み), l2(答えの予告・金), obj, reveal?, look?}  cues [変化, 種明かし, 誘い]
const HookLux = ({t, c, data: d}) => {
  const cut = pop(t, c[1], {damping: 16}), look = pop(t, c[2], {damping: 16}), sh = (t * 0.45) % 1.6;
  const l1 = String(d.l1), l2 = String(d.l2);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', top: 236, width: '100%', textAlign: 'center'}}><Tag color={'#C9D2E0'} size={52}>{d.who || 'こんな人へ'}</Tag></div>
      <div style={{position: 'absolute', top: 350, left: 60, right: 60, textAlign: 'center', fontFamily: SERIF, fontWeight: 900, fontSize: Math.min(88, 1700 / l1.length), lineHeight: 1.32, letterSpacing: '0.04em', color: '#EEF1F6', textShadow: '0 0 24px rgba(200,215,235,.25), 0 6px 14px rgba(0,0,0,.7)', whiteSpace: 'pre-wrap'}}>{l1}</div>
      <div style={{position: 'absolute', left: 540 - 260, top: 890}}><Ring t={t} r={220} /></div>
      <div style={{position: 'absolute', left: 540 - 170, top: 640 + 5 * Math.sin(t * 1.4)}}><Obj e={d.obj} size={340} /></div>
      <div style={{position: 'absolute', top: 1150, width: '100%', textAlign: 'center'}}>
        <div style={{display: 'inline-block', position: 'relative', fontFamily: SERIF, fontWeight: 900, fontSize: Math.min(96, 900 / l2.length), letterSpacing: '0.06em', ...GOLD}}>{l2}</div>
        <div style={{margin: '10px auto 0', width: 460, height: 1, background: `linear-gradient(90deg, transparent ${sh * 70 - 20}%, #F0C766 ${sh * 70}%, transparent ${sh * 70 + 20}%)`, boxShadow: '0 0 12px #F0C766'}} />
      </div>
      {d.reveal && cut > 0.01 && <div style={{position: 'absolute', width: '100%', top: 610, textAlign: 'center', opacity: Math.min(1, cut), transform: `translateY(${(1 - cut) * 16}px)`}}><Tag color={TEAL} size={62}>{d.reveal}</Tag></div>}
      {d.look && look > 0.01 && <div style={{position: 'absolute', width: '100%', top: 160, textAlign: 'center', opacity: Math.min(1, look)}}><Tag color={INK} size={46}>{d.look}</Tag></div>}
    </AbsoluteFill>
  );
};
const EndLux = ({t, c, data: d}) => {
  const sv = ramp(t, c[0], c[0] + 0.5, ease), fo = ramp(t, c[1], c[1] + 0.5, ease), a0 = ramp(t, 0, 0.6, ease);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', top: 300, width: '100%', textAlign: 'center', opacity: a0}}>
        <div style={{fontFamily: SERIF, fontWeight: 900, fontSize: 46, letterSpacing: '0.2em', color: '#C9D2E0'}}>{d.sub}</div>
        <div style={{fontFamily: SERIF, fontWeight: 900, fontSize: 96, letterSpacing: '0.12em', marginTop: 14, ...GOLD}}>金のなるき</div>
        <div style={{margin: '20px auto 0', width: 420, height: 1, background: 'linear-gradient(90deg, transparent, #F0C766, transparent)', boxShadow: '0 0 12px #F0C766'}} />
      </div>
      <div style={{position: 'absolute', left: 540 - 300, top: 838, opacity: a0}}><Ring t={t} r={260} /></div>
      <div style={{position: 'absolute', left: 540 - 170, top: 640 + 6 * Math.sin(t * 1.6), opacity: a0}}><Obj e={d.obj} size={340} /></div>
      <div style={{position: 'absolute', left: 140, right: 140, top: 1090, display: 'flex', justifyContent: 'space-between'}}>
        <div style={{opacity: sv, transform: `translateY(${(1 - sv) * 20}px)`}}><Tag color={ORANGE} size={64}>保存して見返す</Tag></div>
        <div style={{opacity: fo, transform: `translateY(${(1 - fo) * 20}px)`}}><Tag color={TEAL} size={64}>＋ フォロー</Tag></div>
      </div>
    </AbsoluteFill>
  );
};

const VIS = {hook: HookLux, zoom: Zoom, line: LineChart, story: Story, cycle: Cycle, bars: Bars, timeline: Timeline, myth: Myth, split: Split, checklist: Checklist, gauge: Gauge, cells: Cells, flow: Flow, steps: Steps, caution: Caution, compare: VAR.compare ? CompareRows : Compare, end: EndLux};
const bgOf = (type, idx) => (type === 'hook' || type === 'end') ? CREAM : type === 'caution' ? '#FFE4DE' : TH.tints[(idx - 1) % TH.tints.length];
// 場面の入り方とカメラの動きを、動画ごと・場面ごとに変える
const SEED = [...(D.tag || 'x')].reduce((a, ch) => a + ch.charCodeAt(0), 0) + (VAR.thumb || 0) * 7;
const TRANS = ['rise', 'iris', 'slide', 'zoom', 'wipe', 'flip'], CAMS = ['push', 'pull', 'driftL', 'driftR', 'push'];
const transOf = (idx) => TRANS[(SEED + idx * 5) % TRANS.length], camOf = (idx) => CAMS[(SEED * 3 + idx * 2) % CAMS.length];

const Stage = ({t, seed = 0}) => (
  <AbsoluteFill style={{overflow: 'hidden'}}>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 30%, #1B2433 0%, #0C1017 55%, #06080C 100%)'}} />
    <div style={{position: 'absolute', left: -600, right: -600, top: 1180, height: 1400, transformOrigin: '50% 0%', transform: 'perspective(700px) rotateX(68deg)',
      backgroundImage: 'linear-gradient(rgba(240,199,102,.22) 2px, transparent 2px), linear-gradient(90deg, rgba(240,199,102,.16) 2px, transparent 2px)', backgroundSize: '90px 90px', backgroundPosition: `0 ${t * 40}px`,
      WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, #000 25%, #000 60%, transparent 100%)'}} />
    <div style={{position: 'absolute', left: 0, right: 0, top: 1176, height: 3, background: 'linear-gradient(90deg, transparent, rgba(240,199,102,.75), transparent)', boxShadow: '0 0 30px 6px rgba(240,199,102,.25)'}} />
    {Array.from({length: 26}).map((_, i) => { const x = 1080 * random('dx' + i + seed), sp = 18 + 40 * random('ds' + i), y = 1900 - ((t * sp + 1900 * random('dy' + i + seed)) % 1900), r = 2 + 3 * random('dr' + i);
      return <div key={i} style={{position: 'absolute', left: x + 14 * Math.sin(t * 0.7 + i), top: y, width: r, height: r, borderRadius: 9, background: i % 4 ? '#F0C766' : '#7FD8C8', opacity: 0.25 + 0.35 * random('do' + i), boxShadow: `0 0 ${r * 4}px ${i % 4 ? '#F0C766' : '#7FD8C8'}`}} />; })}
  </AbsoluteFill>
);
// 2026-12-04：TikTokの画面（上の検索バー・右のボタン・縦長スマホで左右が切れる）に重ならないよう、
// 背景以外の中身を 0.82 倍にして x110〜880・y270〜1350 に収める（背景の舞台は全面のまま）
const SAFE = {position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transformOrigin: '0 0', transform: `translate(${110 - 70 * 0.82}px, ${270 - 104 * 0.82}px) scale(0.82)`};
const Scene = ({s, idx}) => {
  const f = useCurrentFrame(), t = f / FPS, V = VIS[s.type] || Steps;
  const inn = idx ? ramp(t, 0, 0.28, ease) : 1, tr = transOf(idx), cam = camOf(idx), k = Math.min(1, t / s.dur);
  const box = tr === 'rise' ? {transform: `translateY(${(1 - inn) * 120}px)`, opacity: Math.min(1, inn * 1.6)}
    : tr === 'iris' ? {clipPath: `circle(${inn * 130}% at 50% 45%)`}
    : tr === 'slide' ? {transform: `translateX(${(1 - inn) * (idx % 2 ? -1 : 1) * 1080}px)`}
    : tr === 'zoom' ? {transform: `scale(${1.35 - 0.35 * inn})`, opacity: Math.min(1, inn * 1.4)}
    : tr === 'wipe' ? {clipPath: `inset(0 ${(1 - inn) * 100}% 0 0)`}
    : {transform: `perspective(1800px) rotateY(${(1 - inn) * 75}deg)`, transformOrigin: 'left center', opacity: Math.min(1, inn * 2)};
  const camT = cam === 'push' ? `scale(${1 + 0.04 * k})` : cam === 'pull' ? `scale(${1.05 - 0.05 * k})` : cam === 'driftL' ? `scale(1.03) translateX(${12 - 24 * k}px)` : `scale(1.03) translateX(${-12 + 24 * k}px)`;
  return (
    <AbsoluteFill style={{background: '#06080C', ...box}}>
      <Stage t={t} seed={idx} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, rgba(255,255,255,0.04) 0%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.55) 100%)'}} />
      <div style={SAFE}>
        <div style={{position: 'absolute', inset: 0, transformOrigin: '50% 45%', transform: camT}}><V t={t} c={s.cues} data={s.data} /></div>
        {s.data.flash && <Flash t={t} at={s.cues[s.data.flash.cue]} text={s.data.flash.text} />}
      </div>
    </AbsoluteFill>
  );
};
const Caption = () => {
  // 2026-12-04：文と文のすき間で字幕が消えて点滅しないよう、次の字幕まで（すき間1.5秒以内）表示を続け、続けて出るときはフェードしない
  const t = useCurrentFrame() / FPS, C = D.caps;
  const end = (i) => (i + 1 < C.length && C[i + 1][0] - (C[i][0] + C[i][1]) < 1.5 ? C[i + 1][0] : C[i][0] + C[i][1]);
  const i = C.findIndex((c, k) => t >= c[0] && t < end(k));
  if (i < 0) return null;
  const cap = C[i], cont = i > 0 && end(i - 1) >= cap[0] - 0.01;
  const a = cont ? 1 : ramp(t, cap[0], cap[0] + 0.18, ease);
  return (
    <div style={{position: 'absolute', left: 110, right: 200, top: 1288, textAlign: 'center', opacity: a, transform: `translateY(${(1 - a) * 10}px)`}}>
      <span style={{display: 'inline-block', background: 'linear-gradient(180deg, rgba(10,13,19,.72), rgba(6,8,12,.72))', borderRadius: 12, border: '1px solid rgba(240,199,102,.28)', padding: '12px 30px 16px', fontFamily: JP, fontWeight: 700, fontSize: 40, lineHeight: 1.45, letterSpacing: '0.03em', color: TXT, whiteSpace: 'pre-wrap', boxShadow: '0 10px 30px rgba(0,0,0,.5)'}}>
        {cap[2].map((p, i) => <span key={i} style={p[1] ? {color: '#F5D27A', textShadow: '0 0 12px rgba(240,199,102,.7)'} : {}}>{p[0]}</span>)}
      </span>
    </div>
  );
};
const Chrome = () => {
  const t = useCurrentFrame() / FPS;
  return (
    <>
      <div style={{position: 'absolute', left: 110, top: 272, display: 'flex', alignItems: 'center', gap: 14, transform: 'scale(0.85)', transformOrigin: '0 0'}}>
        <div style={{width: 10, height: 10, borderRadius: 9, background: '#F0C766', boxShadow: '0 0 12px #F0C766'}} />
        <div style={{fontFamily: SERIF, fontWeight: 900, fontSize: 32, letterSpacing: '0.2em', ...GOLD}}>{D.series}</div>
        <div style={{width: 120, height: 1, background: 'linear-gradient(90deg, rgba(240,199,102,.7), transparent)'}} />
      </div>
      <div style={{position: 'absolute', left: 118, right: 208, top: 1252, height: 3, borderRadius: 2, background: 'rgba(255,255,255,.08)'}}><div style={{width: `${(100 * t) / D.total}%`, height: '100%', borderRadius: 2, background: '#F0C766', boxShadow: '0 0 10px #F0C766'}} /></div>
      {/* 2026-12-03 土屋さん指定：画面下の注釈（出典・計算条件）は出さない。投稿文に書く */}
    </>
  );
};
const Zukai = () => (
  <AbsoluteFill style={{background: CREAM}}>
    {D.scenes.map((s, i) => <Sequence key={i} from={Math.round(s.start * FPS)} durationInFrames={Math.round(s.dur * FPS) + 10}><Scene s={s} idx={i} /></Sequence>)}
    <Chrome /><Caption />
    <Audio src={staticFile('kane_narr.wav')} />
  </AbsoluteFill>
);
const Thumb = () => {   // 2026-12-03改：つかみの最初のフレームと同じ見た目（TikTokは最初のフレームが表紙になるため、表紙と本編がつながる）
  const d = D.thumb, h = (D.scenes[0] || {}).data || {};
  return (
    <AbsoluteFill style={{background: '#06080C'}}>
      <Stage t={0} seed={0} />
      <div style={SAFE}><HookLux t={0} c={[99, 99, 99]} data={{...h, who: d.who || h.who, l1: d.l1 || h.l1, l2: d.l2 || h.l2, obj: d.obj || h.obj}} /></div>
      <Chrome0 />
    </AbsoluteFill>
  );
};
const Chrome0 = () => (
  <div style={{position: 'absolute', left: 110, top: 272, display: 'flex', alignItems: 'center', gap: 14, transform: 'scale(0.85)', transformOrigin: '0 0'}}>
    <div style={{width: 10, height: 10, borderRadius: 9, background: '#F0C766', boxShadow: '0 0 12px #F0C766'}} />
    <div style={{fontFamily: SERIF, fontWeight: 900, fontSize: 32, letterSpacing: '0.2em', ...GOLD}}>{D.series}</div>
    <div style={{width: 120, height: 1, background: 'linear-gradient(90deg, rgba(240,199,102,.7), transparent)'}} />
  </div>
);
registerRoot(() => (
  <>
    <Composition id="Zukai" component={Zukai} durationInFrames={Math.ceil(D.total * FPS)} fps={FPS} width={W} height={H} />
    <Composition id="Poses" component={() => <AbsoluteFill style={{background: '#06080C', flexDirection: 'row', flexWrap: 'wrap', padding: 40}}>{Object.keys(POSE).map((k) => <div key={k} style={{width: 330, height: 420, position: 'relative'}}><Stick pose={k} size={300} /><div style={{position: 'absolute', bottom: 10, width: 300, textAlign: 'center', color: '#fff', fontSize: 34, fontFamily: JP}}>{k}</div></div>)}</AbsoluteFill>} durationInFrames={1} fps={FPS} width={W} height={H} />
    <Composition id="Thumb" component={Thumb} durationInFrames={1} fps={FPS} width={W} height={H} />
  </>
));
