// Original vector sprites for "Wira Kebun". viewBox 0 0 120 120, facing: plants right, pests left.
const EYES = (x1, x2, y, look = 2, r = 7) => `
<g><ellipse cx="${x1}" cy="${y}" rx="${r}" ry="${r + 1}" fill="#fff" stroke="#2a1a12" stroke-width="2"/>
<ellipse cx="${x2}" cy="${y}" rx="${r}" ry="${r + 1}" fill="#fff" stroke="#2a1a12" stroke-width="2"/>
<circle cx="${x1 + look}" cy="${y + 1}" r="${r * .5}" fill="#2a1a12"/><circle cx="${x2 + look}" cy="${y + 1}" r="${r * .5}" fill="#2a1a12"/>
<circle cx="${x1 + look + 1.5}" cy="${y - 1.5}" r="${r * .18}" fill="#fff"/><circle cx="${x2 + look + 1.5}" cy="${y - 1.5}" r="${r * .18}" fill="#fff"/></g>`;
const SVG = b => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">${b}</svg>`;
const LEAF = (d, a = "#8be05a", b = "#2e8b3a") => `<path d="${d}" fill="url(#lf)" stroke="#1f5e2a" stroke-width="2.5" stroke-linejoin="round"/>`;
const LEAFDEF = `<linearGradient id="lf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9be46a"/><stop offset="1" stop-color="#2f8a3b"/></linearGradient>`;

const SPRITES = {
  cili: SVG(`<defs>${LEAFDEF}
<linearGradient id="r" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#ff7a52"/><stop offset=".55" stop-color="#e3241f"/><stop offset="1" stop-color="#9e0f17"/></linearGradient></defs>
${LEAF("M40 104 C22 98 14 84 18 72 C30 76 40 88 44 102Z")}${LEAF("M62 104 C78 100 88 88 86 76 C74 78 64 90 60 102Z")}
<path d="M50 106 C48 96 50 88 54 82" stroke="#2f7a33" stroke-width="6" fill="none" stroke-linecap="round"/>
<path d="M38 82 C22 74 22 50 36 38 C50 26 74 30 88 42 C98 51 106 62 114 76 C102 74 92 70 84 70 C72 80 54 88 38 82Z" fill="url(#r)" stroke="#5e0a10" stroke-width="3" stroke-linejoin="round"/>
<path d="M36 50 C40 40 50 34 62 34" stroke="#ffd2c2" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>
<path d="M30 46 C20 38 22 26 32 22 C36 30 42 34 48 34 C42 42 36 44 30 46Z" fill="url(#lf)" stroke="#1f5e2a" stroke-width="2.5" stroke-linejoin="round"/>
${EYES(48, 64, 54, 3, 7)}
<path d="M50 70 Q58 76 66 69" stroke="#4a0a0e" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M42 45 L54 48 M60 48 L72 44" stroke="#4a0a0e" stroke-width="3" stroke-linecap="round"/>`),

  durian: SVG(`<defs>${LEAFDEF}
<radialGradient id="d" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#e8f08a"/><stop offset=".55" stop-color="#a8c43c"/><stop offset="1" stop-color="#5f7e1e"/></radialGradient></defs>
<g fill="#7d9a26" stroke="#3e5212" stroke-width="2.5" stroke-linejoin="round">
${Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), cx = 60, cy = 64, r1 = 38, r2 = 52;
    const p = (r, da) => `${(cx + r * Math.cos(a + da)).toFixed(1)} ${(cy + r * Math.sin(a + da)).toFixed(1)}`;
    return `<path d="M${p(r1, -.2)} L${p(r2, 0)} L${p(r1, .2)}Z"/>`; }).join("")}</g>
<ellipse cx="60" cy="64" rx="42" ry="41" fill="url(#d)" stroke="#3e5212" stroke-width="3"/>
<g fill="#cfe06a" opacity=".7">${[[44, 44], [62, 38], [78, 48], [40, 64], [84, 68], [52, 86], [72, 86]].map(([x, y]) => `<path d="M${x - 4} ${y + 3} L${x} ${y - 5} L${x + 4} ${y + 3}Z"/>`).join("")}</g>
<path d="M60 24 C58 16 62 10 68 8" stroke="#5a3d1c" stroke-width="5" fill="none" stroke-linecap="round"/>
${EYES(50, 70, 60, 3, 8)}
<path d="M42 50 L56 54 M64 54 L78 50" stroke="#2c3a0c" stroke-width="3.5" stroke-linecap="round"/>
<path d="M52 76 Q60 72 68 76" stroke="#2c3a0c" stroke-width="3.5" fill="none" stroke-linecap="round"/>`),

  serai: SVG(`<defs>${LEAFDEF}
<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9f27a"/><stop offset=".6" stop-color="#5fb84a"/><stop offset="1" stop-color="#2d7a3a"/></linearGradient>
<linearGradient id="sb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3eccc"/><stop offset="1" stop-color="#cdb98a"/></linearGradient></defs>
<g stroke="#245e2c" stroke-width="2.5" stroke-linejoin="round" fill="url(#s)">
<path d="M48 74 C40 50 26 30 10 18 C30 26 46 44 56 70Z"/><path d="M70 74 C80 50 96 32 112 22 C92 32 78 48 64 70Z"/>
<path d="M54 72 C50 44 44 22 40 4 C54 22 62 44 62 70Z"/><path d="M64 72 C68 46 78 22 88 6 C80 28 74 48 70 72Z"/></g>
<path d="M42 70 C42 64 78 64 78 70 C80 86 74 102 60 110 C46 102 40 86 42 70Z" fill="url(#sb)" stroke="#7a6436" stroke-width="3"/>
<path d="M52 72 C50 86 54 98 58 106 M68 72 C70 86 66 98 62 106" stroke="#b39c66" stroke-width="2" fill="none"/>
<path d="M44 72 C44 68 76 68 76 72" fill="none" stroke="#8a74b8" stroke-width="3" opacity=".7"/>
${EYES(53, 67, 82, 2, 5.5)}
<path d="M55 93 Q60 97 65 93" stroke="#5a4520" stroke-width="3" fill="none" stroke-linecap="round"/>
<g fill="none" stroke="#b8f0d8" stroke-width="3" stroke-linecap="round" opacity=".9"><path d="M92 48 c6 -4 10 2 6 6 c-4 4 -10 0 -6 -4"/><path d="M100 70 c5 -3 8 2 5 5"/></g>`),

  kelapa: SVG(`<defs>${LEAFDEF}
<radialGradient id="k" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#b8e070"/><stop offset=".6" stop-color="#5f9e34"/><stop offset="1" stop-color="#2f5e1c"/></radialGradient></defs>
${LEAF("M60 46 C44 30 20 30 6 40 C26 38 42 42 56 52Z")}${LEAF("M62 46 C78 28 102 28 116 38 C96 36 80 42 66 52Z")}
${LEAF("M58 44 C54 24 40 10 26 6 C40 16 50 30 54 48Z")}${LEAF("M64 44 C70 24 84 12 98 8 C84 18 74 32 68 48Z")}
<ellipse cx="60" cy="76" rx="38" ry="34" fill="url(#k)" stroke="#23461a" stroke-width="3"/>
<path d="M36 64 C40 52 52 46 62 46" stroke="#e5f7b8" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>
<ellipse cx="60" cy="44" rx="10" ry="5" fill="#7a5a2a" stroke="#3e2c10" stroke-width="2"/>
${EYES(50, 70, 74, 3, 7.5)}
<path d="M50 92 Q60 98 70 92" stroke="#1d3512" stroke-width="3.5" fill="none" stroke-linecap="round"/>
<circle cx="40" cy="86" r="4" fill="#f59a9a" opacity=".6"/><circle cx="80" cy="86" r="4" fill="#f59a9a" opacity=".6"/>`),

  siput: SVG(`<defs><radialGradient id="sh" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffd39a"/><stop offset=".6" stop-color="#e0893a"/><stop offset="1" stop-color="#9a4e1c"/></radialGradient>
<linearGradient id="bd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c7d3a8"/><stop offset="1" stop-color="#7f9466"/></linearGradient></defs>
<path d="M14 98 C10 84 22 72 34 70 L100 72 C112 74 116 92 108 100 C80 106 40 106 14 98Z" fill="url(#bd)" stroke="#4a5a34" stroke-width="3"/>
<path d="M30 70 C28 56 30 46 26 36 M40 70 C42 58 44 48 44 38" stroke="#7f9466" stroke-width="5" fill="none" stroke-linecap="round"/>
<circle cx="26" cy="34" r="7" fill="#fff" stroke="#2a1a12" stroke-width="2"/><circle cx="44" cy="36" r="7" fill="#fff" stroke="#2a1a12" stroke-width="2"/>
<circle cx="24" cy="35" r="3.5" fill="#2a1a12"/><circle cx="42" cy="37" r="3.5" fill="#2a1a12"/>
<path d="M18 88 Q26 92 34 88" stroke="#3a4826" stroke-width="3" fill="none" stroke-linecap="round"/>
<circle cx="76" cy="62" r="34" fill="url(#sh)" stroke="#6a3410" stroke-width="3"/>
<path d="M76 62 m0 -4 a4 4 0 1 1 -4 4 a9 9 0 1 1 9 9 a15 15 0 1 1 -15 -15 a22 22 0 1 1 22 22" fill="none" stroke="#7a3c12" stroke-width="3.5" stroke-linecap="round"/>
<path d="M56 44 C62 36 72 32 82 32" stroke="#fff1d6" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>`),

  belalang: SVG(`<defs><linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8f06a"/><stop offset="1" stop-color="#4f9a2a"/></linearGradient></defs>
<path d="M60 74 L86 40 L104 92" fill="none" stroke="#3f7a22" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>
<path d="M40 82 L32 102 M54 84 L52 104" stroke="#3f7a22" stroke-width="5" stroke-linecap="round"/>
<path d="M58 58 C80 52 102 62 110 72 C102 84 80 86 58 82Z" fill="url(#gb)" stroke="#2c5e18" stroke-width="3" stroke-linejoin="round"/>
<path d="M66 64 L104 70" stroke="#e8ffb8" stroke-width="3" opacity=".6" stroke-linecap="round"/>
<path d="M62 54 C78 38 102 40 114 52 C96 50 80 54 64 64Z" fill="#9fd65a" stroke="#2c5e18" stroke-width="2.5" opacity=".9"/>
<ellipse cx="38" cy="66" rx="24" ry="20" fill="url(#gb)" stroke="#2c5e18" stroke-width="3"/>
<path d="M30 48 C24 30 14 22 6 20 M40 48 C40 30 34 18 28 12" stroke="#2c5e18" stroke-width="3" fill="none" stroke-linecap="round"/>
<ellipse cx="32" cy="62" rx="9" ry="10" fill="#fff" stroke="#2a1a12" stroke-width="2"/><circle cx="29" cy="63" r="5" fill="#2a1a12"/><circle cx="27" cy="60" r="1.6" fill="#fff"/>
<path d="M22 52 L38 56" stroke="#1d3d0e" stroke-width="3" stroke-linecap="round"/>
<path d="M18 76 Q26 80 32 76" stroke="#1d3d0e" stroke-width="3" fill="none" stroke-linecap="round"/>`),

  kumbang: SVG(`<defs><radialGradient id="kb" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#8a7ad6"/><stop offset=".55" stop-color="#3b2f86"/><stop offset="1" stop-color="#1a1440"/></radialGradient></defs>
<g stroke="#120e2a" stroke-width="5" stroke-linecap="round"><path d="M44 92 L34 106 M62 96 L60 110 M80 92 L90 106"/></g>
<ellipse cx="68" cy="70" rx="40" ry="30" fill="url(#kb)" stroke="#120e2a" stroke-width="3"/>
<path d="M68 42 L68 98" stroke="#120e2a" stroke-width="2.5"/>
<path d="M46 50 C56 42 70 40 82 44" stroke="#c9c0ff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".6"/>
<ellipse cx="32" cy="72" rx="18" ry="16" fill="#2a2160" stroke="#120e2a" stroke-width="3"/>
<path d="M22 64 C14 54 10 40 16 26 C20 38 26 48 34 58Z" fill="#3b2f86" stroke="#120e2a" stroke-width="3" stroke-linejoin="round"/>
<ellipse cx="28" cy="72" rx="6" ry="7" fill="#ffe36a" stroke="#120e2a" stroke-width="2"/><circle cx="26" cy="73" r="3" fill="#120e2a"/>
<path d="M20 64 L34 66" stroke="#ffe36a" stroke-width="3" stroke-linecap="round"/>`),

  tikus: SVG(`<defs><radialGradient id="tk" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#c9c4cc"/><stop offset=".6" stop-color="#8a8290"/><stop offset="1" stop-color="#55505c"/></radialGradient></defs>
<path d="M98 84 C112 84 118 70 112 58 C110 70 104 76 94 78" fill="none" stroke="#e7a3a8" stroke-width="5" stroke-linecap="round"/>
<ellipse cx="70" cy="78" rx="34" ry="24" fill="url(#tk)" stroke="#3a3540" stroke-width="3"/>
<g stroke="#3a3540" stroke-width="4" stroke-linecap="round"><path d="M54 98 L50 106 M84 98 L88 106"/></g>
<path d="M44 60 C30 60 16 70 10 80 C20 86 36 88 48 84Z" fill="url(#tk)" stroke="#3a3540" stroke-width="3" stroke-linejoin="round"/>
<circle cx="48" cy="50" r="13" fill="#9a929e" stroke="#3a3540" stroke-width="3"/><circle cx="48" cy="50" r="7" fill="#f2b0b6"/>
<circle cx="10" cy="80" r="4.5" fill="#e0707c" stroke="#3a3540" stroke-width="2"/>
<ellipse cx="30" cy="68" rx="6" ry="7" fill="#fff" stroke="#2a1a12" stroke-width="2"/><circle cx="28" cy="69" r="3.4" fill="#2a1a12"/><circle cx="27" cy="67" r="1.2" fill="#fff"/>
<path d="M22 60 L36 62" stroke="#2a2530" stroke-width="3" stroke-linecap="round"/>
<g stroke="#3a3540" stroke-width="1.5"><path d="M14 78 L0 72 M14 82 L0 84"/></g>
<path d="M18 86 L22 92 L26 86" fill="#fff" stroke="#3a3540" stroke-width="1.5"/>`),

  tenaga: SVG(`<defs><radialGradient id="e" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fffbd0"/><stop offset=".5" stop-color="#ffd23a"/><stop offset="1" stop-color="#e08a10"/></radialGradient>${LEAFDEF}</defs>
<circle cx="60" cy="64" r="44" fill="url(#e)" stroke="#a45c06" stroke-width="5"/>
${LEAF("M60 62 C48 46 52 28 66 20 C74 36 72 52 60 62Z")}
<path d="M60 62 L62 44" stroke="#1f5e2a" stroke-width="3" stroke-linecap="round"/>
<path d="M32 58 C34 44 44 34 56 30" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/>`),
};
if (typeof module !== "undefined") module.exports = SPRITES;
