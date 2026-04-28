/* global React, ReactDOM, DesignCanvas, DCSection, DCArtboard, IOSFrame */
const { useState, useEffect, useRef } = React;

/* ============================================================
   Sketchy primitives — hand-drawn vibe
   ============================================================ */

const ink = '#1a1a1a';
const inkSoft = '#3a3a3a';
const paper = '#faf7f0';
const accent = '#e84a3e';     // angry red
const accent2 = '#f6c945';    // highlight yellow
const muted = '#d9d4c7';

// rough-edge box: SVG with hand-drawn rectangle
function SketchBox({ w = 200, h = 80, fill = 'transparent', stroke = ink, strokeWidth = 2.5, dashed = false, children, style }) {
  // generate slightly wobbly path
  const r = (n) => n + (Math.random() * 1.5 - 0.75);
  const seed = `${w},${h},${stroke},${dashed}`;
  // deterministic-ish wobble using hash
  function hash(s) { let x = 0; for (let i = 0; i < s.length; i++) x = ((x << 5) - x + s.charCodeAt(i)) | 0; return x; }
  const h1 = hash(seed);
  const wobble = (n, salt) => n + ((Math.sin(h1 * 0.001 + salt) * 1.6));
  const x1 = wobble(2, 1), y1 = wobble(2, 2);
  const x2 = wobble(w - 2, 3), y2 = wobble(2, 4);
  const x3 = wobble(w - 2, 5), y3 = wobble(h - 2, 6);
  const x4 = wobble(2, 7), y4 = wobble(h - 2, 8);
  const path = `M ${x1} ${y1} L ${x2} ${y2} L ${x3} ${y3} L ${x4} ${y4} Z`;
  return (
    <div style={{ position: 'relative', width: w, height: h, ...style }}>
      <svg width={w} height={h} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <path d={path} fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={dashed ? '6 4' : 'none'} />
      </svg>
      <div style={{ position: 'relative', width: '100%', height: '100%' }}>{children}</div>
    </div>
  );
}

function Scribble({ w = 60, h = 12, color = ink, style }) {
  // rough scribble line
  const pts = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * w;
    const y = h / 2 + Math.sin(i * 1.7 + w) * (h / 3);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return (
    <svg width={w} height={h} style={style}>
      <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function ScribbleFill({ w, h, color = ink, density = 6, style }) {
  // diagonal scribble fill
  const lines = [];
  const step = density;
  for (let i = -h; i < w; i += step) {
    lines.push(<line key={i} x1={i} y1={h} x2={i + h} y2={0} stroke={color} strokeWidth="1" opacity="0.35" />);
  }
  return <svg width={w} height={h} style={{ position: 'absolute', inset: 0, pointerEvents: 'none', ...style }}>{lines}</svg>;
}

function ArrowTo({ from, to, color = ink, label }) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.sqrt(dx*dx + dy*dy);
  const nx = dx / len, ny = dy / len;
  const cx = (from[0] + to[0]) / 2 + (-ny * 30);
  const cy = (from[1] + to[1]) / 2 + (nx * 30);
  return (
    <g>
      <path d={`M ${from[0]} ${from[1]} Q ${cx} ${cy} ${to[0]} ${to[1]}`} fill="none" stroke={color} strokeWidth="2" strokeDasharray="5 4" />
      <polygon points={`${to[0]},${to[1]} ${to[0]-nx*10-ny*5},${to[1]-ny*10+nx*5} ${to[0]-nx*10+ny*5},${to[1]-ny*10-nx*5}`} fill={color} />
      {label && (
        <text x={cx} y={cy - 6} fontFamily="Caveat" fontSize="18" fill={color} textAnchor="middle">{label}</text>
      )}
    </g>
  );
}

// hand-drawn circle for avatar / placeholder
function SketchCircle({ size = 100, fill = 'transparent', stroke = ink, strokeWidth = 2.5, style, children }) {
  const r = size / 2 - strokeWidth;
  // wobble path
  const cx = size / 2, cy = size / 2;
  const points = [];
  for (let a = 0; a < 360; a += 15) {
    const rad = (a * Math.PI) / 180;
    const wob = r + (Math.sin(a * 0.3) * 1.3);
    points.push([cx + Math.cos(rad) * wob, cy + Math.sin(rad) * wob]);
  }
  const d = points.map((p, i) => (i === 0 ? `M ${p[0]} ${p[1]}` : `L ${p[0]} ${p[1]}`)).join(' ') + ' Z';
  return (
    <div style={{ position: 'relative', width: size, height: size, ...style }}>
      <svg width={size} height={size} style={{ position: 'absolute', inset: 0 }}>
        <path d={d} fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
      </svg>
      <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{children}</div>
    </div>
  );
}

function HandText({ children, size = 18, color = ink, weight = 400, italic = false, style, font = 'Kalam' }) {
  return (
    <span style={{
      fontFamily: `'${font}', cursive`,
      fontSize: size,
      color,
      fontWeight: weight,
      fontStyle: italic ? 'italic' : 'normal',
      lineHeight: 1.15,
      ...style
    }}>{children}</span>
  );
}

// little annotation callout used on canvas
function Annotation({ children, color = '#b6532b' }) {
  return (
    <div style={{
      fontFamily: "'Caveat', cursive",
      fontSize: 22,
      color,
      lineHeight: 1.1,
      maxWidth: 240
    }}>{children}</div>
  );
}

/* ============================================================
   Phone screen wrappers
   ============================================================ */

function PhoneWrap({ children, label }) {
  // 375x812 phone-ish viewport rendered at scale within an artboard
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start', padding: '24px 0', background: '#f4f1ea' }}>
      <div style={{ position: 'relative', width: 320, height: 660, background: paper, border: `2.5px solid ${ink}`, borderRadius: 36, overflow: 'hidden', boxShadow: '6px 8px 0 rgba(0,0,0,0.08)' }}>
        {/* notch */}
        <div style={{ position: 'absolute', top: 8, left: '50%', transform: 'translateX(-50%)', width: 90, height: 18, background: ink, borderRadius: 12, zIndex: 5 }} />
        <div style={{ width: '100%', height: '100%', position: 'relative' }}>{children}</div>
      </div>
      {label && (
        <div style={{ marginTop: 14, fontFamily: "'Caveat', cursive", fontSize: 26, color: inkSoft }}>{label}</div>
      )}
    </div>
  );
}

/* ============================================================
   SCREEN 1: HOME / START
   ============================================================ */

function HomeScreen() {
  return (
    <div style={{ width: '100%', height: '100%', padding: '50px 24px 28px', display: 'flex', flexDirection: 'column' }}>
      {/* status bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'Kalam', fontSize: 11, color: inkSoft, marginBottom: 20 }}>
        <span>9:41</span>
        <span>•••</span>
      </div>

      {/* logo / title */}
      <div style={{ textAlign: 'center', marginTop: 12 }}>
        <HandText size={14} color={inkSoft} italic>a stress-relief game</HandText>
        <div style={{ height: 6 }} />
        <HandText size={42} weight={700} font="Architects Daughter">BEAT</HandText>
        <div style={{ marginTop: -4 }}>
          <HandText size={56} weight={700} color={accent} font="Caveat">Ranjodh</HandText>
        </div>
        <div style={{ marginTop: -6 }}>
          <Scribble w={140} h={10} color={accent} style={{ display: 'block', margin: '0 auto' }} />
        </div>
      </div>

      {/* avatar preview */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
        <SketchCircle size={170} fill={muted}>
          <div style={{ textAlign: 'center' }}>
            <HandText size={14} color={inkSoft}>[ avatar ]</HandText>
            <div />
            <HandText size={12} color={inkSoft} italic>Ranjodh</HandText>
          </div>
        </SketchCircle>
        {/* angry sparks */}
        <div style={{ position: 'absolute', top: 10, right: 30 }}>
          <HandText size={28} color={accent2}>✦</HandText>
        </div>
        <div style={{ position: 'absolute', bottom: 30, left: 24 }}>
          <HandText size={20} color={accent}>✦</HandText>
        </div>
      </div>

      {/* CTA */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 8 }}>
        <SketchBox w={272} h={52} fill={ink}>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <HandText size={22} weight={700} color={paper} font="Architects Daughter">START &nbsp; ▶</HandText>
          </div>
        </SketchBox>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 6px' }}>
          <HandText size={14} color={inkSoft}>○ How to play</HandText>
          <HandText size={14} color={inkSoft}>○ Settings</HandText>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   SCREEN 2: HATE QUIZ
   ============================================================ */

function QuizScreen() {
  const opts = ['No', 'Meh', 'Kinda', 'Very much', 'Sooo much'];
  const selected = 3;
  return (
    <div style={{ width: '100%', height: '100%', padding: '50px 22px 24px', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'Kalam', fontSize: 11, color: inkSoft, marginBottom: 16 }}>
        <span>‹ back</span>
        <span>1 of 1</span>
      </div>

      {/* progress dots */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginBottom: 24 }}>
        <div style={{ width: 20, height: 6, background: ink, borderRadius: 3 }} />
        <div style={{ width: 20, height: 6, background: muted, borderRadius: 3 }} />
      </div>

      {/* question */}
      <div style={{ textAlign: 'center', marginBottom: 18 }}>
        <HandText size={14} color={inkSoft} italic>quick question...</HandText>
      </div>
      <div style={{ textAlign: 'center', padding: '0 8px', marginBottom: 28 }}>
        <HandText size={26} weight={700} font="Architects Daughter">How much do you hate</HandText>
        <div style={{ marginTop: 4 }}>
          <HandText size={32} weight={700} color={accent} font="Caveat">Ranjodh?</HandText>
        </div>
      </div>

      {/* options */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {opts.map((o, i) => {
          const isSel = i === selected;
          return (
            <SketchBox key={o} w={276} h={44} fill={isSel ? ink : 'transparent'} strokeWidth={isSel ? 3 : 2}>
              <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', padding: '0 18px', gap: 12 }}>
                <SketchCircle size={20} fill={isSel ? accent2 : 'transparent'} strokeWidth={2}>
                  {isSel && <HandText size={14} color={ink} weight={700}>✓</HandText>}
                </SketchCircle>
                <HandText size={18} color={isSel ? paper : ink} weight={isSel ? 700 : 400}>{o}</HandText>
                {/* fury meter */}
                <div style={{ marginLeft: 'auto', display: 'flex', gap: 3 }}>
                  {Array.from({ length: 5 }).map((_, k) => (
                    <div key={k} style={{
                      width: 6, height: 14,
                      background: k <= i ? (isSel ? accent2 : accent) : 'transparent',
                      border: `1.5px solid ${isSel ? paper : inkSoft}`,
                      borderRadius: 1
                    }} />
                  ))}
                </div>
              </div>
            </SketchBox>
          );
        })}
      </div>

      <div style={{ flex: 1 }} />

      {/* continue */}
      <SketchBox w={276} h={48} fill={accent}>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <HandText size={20} weight={700} color={paper} font="Architects Daughter">UNLEASH FURY →</HandText>
        </div>
      </SketchBox>
    </div>
  );
}

/* ============================================================
   SCREEN 3: GAMEPLAY (main beat-em-up)
   layout B: 2x2 grid of large buttons -- BUT we have 11 moves,
   so structure as 2x2 main attacks + scrollable / paged extras.
   Actually simpler: 3x4 grid of attack tiles (12 cells, 11 moves + 1 SPECIAL highlight)
   but user picked option 1 / B: 2x2 grid of LARGE buttons.
   Resolution: primary 2x2 of headline moves, secondary row of smaller "throwables/specials".
   ============================================================ */

function GameScreen() {
  const main = [
    { label: 'PUNCH', dmg: 8, key: 'A' },
    { label: 'KICK', dmg: 12, key: 'S' },
    { label: 'SLAP', dmg: 5, key: 'D' },
    { label: 'UPPERCUT', dmg: 18, key: 'F' },
  ];
  const extras = ['Pinch', 'R-Kick', 'Headbutt', 'K-Chop', 'Pie', 'Tomato'];
  return (
    <div style={{ width: '100%', height: '100%', padding: '46px 16px 20px', display: 'flex', flexDirection: 'column', background: paper, position: 'relative' }}>
      {/* HUD top */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <div>
          <HandText size={11} color={inkSoft}>TARGET</HandText>
          <div><HandText size={18} weight={700} color={accent} font="Caveat">Ranjodh</HandText></div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <HandText size={11} color={inkSoft}>COMBO</HandText>
          <div><HandText size={20} weight={700} font="Architects Daughter">×7</HandText></div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <HandText size={11} color={inkSoft}>SCORE</HandText>
          <div><HandText size={18} weight={700} font="Architects Daughter">1,240</HandText></div>
        </div>
      </div>

      {/* health bar */}
      <div style={{ marginBottom: 6 }}>
        <SketchBox w={288} h={18} fill="transparent">
          <div style={{ position: 'absolute', inset: 3, display: 'flex' }}>
            <div style={{ width: '62%', background: accent, height: '100%' }} />
            <div style={{ width: '38%', background: 'transparent' }} />
          </div>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <HandText size={11} weight={700} color={ink}>HP  62 / 100</HandText>
          </div>
        </SketchBox>
      </div>

      {/* arena */}
      <div style={{ flex: 1, position: 'relative', marginTop: 8, marginBottom: 10, border: `2px dashed ${muted}`, borderRadius: 8, overflow: 'hidden' }}>
        {/* damage numbers */}
        <div style={{ position: 'absolute', top: 26, right: 30 }}>
          <HandText size={26} color={accent} weight={700} font="Architects Daughter">-12!</HandText>
        </div>
        <div style={{ position: 'absolute', top: 70, left: 28 }}>
          <HandText size={18} color={accent2} weight={700} font="Architects Daughter">+5 combo</HandText>
        </div>
        {/* avatar */}
        <div style={{ position: 'absolute', bottom: 14, left: '50%', transform: 'translateX(-50%)' }}>
          <SketchCircle size={130} fill={muted}>
            <div style={{ textAlign: 'center' }}>
              <HandText size={13} color={inkSoft}>[ Ranjodh ]</HandText>
              <div />
              <HandText size={11} color={inkSoft} italic>avatar</HandText>
            </div>
          </SketchCircle>
          {/* bruise marks */}
          <div style={{ position: 'absolute', top: 28, right: -2 }}>
            <HandText size={20} color="#7a3a8a">✱</HandText>
          </div>
          <div style={{ position: 'absolute', bottom: 30, left: 6 }}>
            <HandText size={16} color="#3a4a8a">✱</HandText>
          </div>
        </div>
        {/* SFX cue */}
        <div style={{ position: 'absolute', top: 14, left: 18 }}>
          <SketchBox w={70} h={28} fill={accent2}>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <HandText size={16} weight={700} font="Architects Daughter">POW!</HandText>
            </div>
          </SketchBox>
        </div>
      </div>

      {/* extras row (small chips, scrollable feel) */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 8, overflow: 'hidden' }}>
        {extras.map((e) => (
          <SketchBox key={e} w={48} h={28} fill="transparent" strokeWidth={1.8}>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <HandText size={11} color={inkSoft}>{e}</HandText>
            </div>
          </SketchBox>
        ))}
      </div>

      {/* 2x2 main attack grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        {main.map((m) => (
          <SketchBox key={m.label} w={140} h={70} fill="transparent" strokeWidth={2.5}>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
              <HandText size={20} weight={700} font="Architects Daughter">{m.label}</HandText>
              <HandText size={11} color={inkSoft}>tap • {m.dmg} dmg</HandText>
            </div>
          </SketchBox>
        ))}
      </div>
    </div>
  );
}

/* ============================================================
   SCREEN 4: RESULT / VICTORY
   ============================================================ */

function ResultScreen() {
  return (
    <div style={{ width: '100%', height: '100%', padding: '50px 24px 24px', display: 'flex', flexDirection: 'column' }}>
      <div style={{ textAlign: 'center', marginTop: 4 }}>
        <HandText size={16} color={inkSoft} italic>round complete</HandText>
        <div style={{ marginTop: 4 }}>
          <HandText size={44} weight={700} color={accent} font="Architects Daughter">VICTORY!</HandText>
        </div>
        <Scribble w={160} h={10} color={accent} style={{ display: 'block', margin: '6px auto 0' }} />
      </div>

      {/* defeated avatar */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
        <div style={{ transform: 'rotate(-12deg)' }}>
          <SketchCircle size={150} fill={muted}>
            <div style={{ textAlign: 'center' }}>
              <HandText size={22}>✗ ✗</HandText>
              <div />
              <HandText size={12} color={inkSoft}>Ranjodh</HandText>
            </div>
          </SketchCircle>
        </div>
        <div style={{ position: 'absolute', top: 10, right: 30 }}>
          <HandText size={28} color={accent2} font="Caveat">k.o.</HandText>
        </div>
      </div>

      {/* stats */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 18 }}>
        {[
          ['Total damage', '184'],
          ['Best combo', '×12'],
          ['Time', '0:48'],
          ['Stress relieved', '∞'],
        ].map(([k, v]) => (
          <div key={k} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: `1.5px dashed ${muted}`, paddingBottom: 4 }}>
            <HandText size={14} color={inkSoft}>{k}</HandText>
            <HandText size={16} weight={700} font="Architects Daughter">{v}</HandText>
          </div>
        ))}
      </div>

      {/* CTAs */}
      <div style={{ display: 'flex', gap: 8 }}>
        <SketchBox w={132} h={46} fill="transparent">
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <HandText size={16} weight={700}>← Home</HandText>
          </div>
        </SketchBox>
        <SketchBox w={132} h={46} fill={ink}>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <HandText size={16} weight={700} color={paper} font="Architects Daughter">AGAIN ↻</HandText>
          </div>
        </SketchBox>
      </div>
    </div>
  );
}

/* ============================================================
   Variants for the GAME screen (since it's the meat)
   ============================================================ */

function GameVariantThumbs() {
  // variant: thumb-zone semi-circle of attack buttons
  const moves = ['Punch', 'Kick', 'Slap', 'Pinch', 'Upper', 'R-Kick', 'Pie'];
  return (
    <div style={{ width: '100%', height: '100%', padding: '46px 16px 20px', display: 'flex', flexDirection: 'column', background: paper }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <HandText size={12} color={inkSoft}>HP 62/100</HandText>
        <HandText size={12} color={inkSoft}>×7 combo</HandText>
        <HandText size={12} color={inkSoft}>1,240</HandText>
      </div>
      <div style={{ marginBottom: 8 }}>
        <SketchBox w={288} h={10} fill="transparent">
          <div style={{ position: 'absolute', inset: 2, display: 'flex' }}>
            <div style={{ width: '62%', background: accent, height: '100%' }} />
          </div>
        </SketchBox>
      </div>

      {/* arena */}
      <div style={{ flex: 1, position: 'relative', border: `2px dashed ${muted}`, borderRadius: 8 }}>
        <div style={{ position: 'absolute', bottom: 18, left: '50%', transform: 'translateX(-50%)' }}>
          <SketchCircle size={140} fill={muted}>
            <HandText size={12} color={inkSoft}>Ranjodh</HandText>
          </SketchCircle>
        </div>
        <div style={{ position: 'absolute', top: 30, right: 26 }}>
          <HandText size={24} color={accent} weight={700} font="Architects Daughter">-18!</HandText>
        </div>
      </div>

      {/* radial fan of attacks at bottom */}
      <div style={{ position: 'relative', height: 150, marginTop: 6 }}>
        {moves.map((m, i) => {
          const total = moves.length;
          const angle = -180 + (i / (total - 1)) * 180; // semi-circle from -180 to 0
          const rad = (angle * Math.PI) / 180;
          const radius = 110;
          const cx = 144;
          const cy = 140;
          const x = cx + Math.cos(rad) * radius - 28;
          const y = cy + Math.sin(rad) * radius - 18;
          return (
            <div key={m} style={{ position: 'absolute', left: x, top: y }}>
              <SketchCircle size={56} fill={i === 4 ? accent : 'transparent'}>
                <HandText size={11} weight={700} color={i === 4 ? paper : ink}>{m}</HandText>
              </SketchCircle>
            </div>
          );
        })}
        {/* center thumb hint */}
        <div style={{ position: 'absolute', left: 116, top: 110 }}>
          <HandText size={12} color={inkSoft} italic>thumb zone</HandText>
        </div>
      </div>
    </div>
  );
}

function GameVariantTapAvatar() {
  // variant: tap-anywhere-on-avatar, attack switcher at bottom
  return (
    <div style={{ width: '100%', height: '100%', padding: '46px 16px 20px', display: 'flex', flexDirection: 'column', background: paper }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <HandText size={12} color={inkSoft}>HP 62/100</HandText>
        <HandText size={12} color={inkSoft}>×7</HandText>
        <HandText size={12} color={inkSoft}>1,240</HandText>
      </div>
      <div style={{ marginBottom: 8 }}>
        <SketchBox w={288} h={10}>
          <div style={{ position: 'absolute', inset: 2, display: 'flex' }}>
            <div style={{ width: '62%', background: accent, height: '100%' }} />
          </div>
        </SketchBox>
      </div>

      {/* big tappable arena */}
      <div style={{ flex: 1, position: 'relative', border: `2px dashed ${muted}`, borderRadius: 8 }}>
        <div style={{ position: 'absolute', top: 14, left: '50%', transform: 'translateX(-50%)' }}>
          <HandText size={13} color={inkSoft} italic>tap anywhere on him →</HandText>
        </div>
        <div style={{ position: 'absolute', top: '45%', left: '50%', transform: 'translate(-50%,-40%)' }}>
          <SketchCircle size={180} fill={muted}>
            <HandText size={14} color={inkSoft}>Ranjodh</HandText>
          </SketchCircle>
        </div>
        {/* tap hotspots */}
        <div style={{ position: 'absolute', top: 90, right: 60 }}>
          <SketchCircle size={32} fill={accent2}>
            <HandText size={16} weight={700}>!</HandText>
          </SketchCircle>
        </div>
        <div style={{ position: 'absolute', bottom: 110, left: 40 }}>
          <HandText size={20} color={accent} weight={700} font="Architects Daughter">POW</HandText>
        </div>
      </div>

      {/* bottom: current attack chip + swap */}
      <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center' }}>
        <SketchBox w={130} h={46} fill={ink}>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <HandText size={16} weight={700} color={paper} font="Architects Daughter">UPPERCUT</HandText>
          </div>
        </SketchBox>
        <SketchBox w={140} h={46} fill="transparent">
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <HandText size={14}>‹ swap attack ›</HandText>
          </div>
        </SketchBox>
      </div>
    </div>
  );
}

/* ============================================================
   Flow diagram artboard
   ============================================================ */

function FlowDiagram() {
  return (
    <div style={{ width: '100%', height: '100%', padding: 30, position: 'relative', background: '#f4f1ea' }}>
      <div style={{ marginBottom: 18 }}>
        <HandText size={26} weight={700} font="Architects Daughter">user flow</HandText>
        <div><HandText size={14} color={inkSoft} italic>linear, single-session, ~1 minute</HandText></div>
      </div>

      <svg width="100%" height="320" style={{ position: 'absolute', top: 80, left: 0, right: 0 }}>
        <ArrowTo from={[140, 60]} to={[300, 60]} label="START" />
        <ArrowTo from={[440, 60]} to={[600, 60]} label="answer" />
        <ArrowTo from={[740, 60]} to={[820, 200]} label="FIGHT" />
        <ArrowTo from={[700, 280]} to={[540, 280]} label="K.O." />
        <ArrowTo from={[400, 280]} to={[200, 280]} label="again ↻" />
      </svg>

      {/* node 1 */}
      <div style={{ position: 'absolute', top: 130, left: 50 }}>
        <SketchBox w={180} h={90} fill={paper}>
          <div style={{ position: 'absolute', inset: 0, padding: 12, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
            <HandText size={20} weight={700} font="Architects Daughter">HOME</HandText>
            <HandText size={12} color={inkSoft}>title + start</HandText>
          </div>
        </SketchBox>
      </div>
      {/* node 2 */}
      <div style={{ position: 'absolute', top: 130, left: 350 }}>
        <SketchBox w={180} h={90} fill={paper}>
          <div style={{ position: 'absolute', inset: 0, padding: 12, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
            <HandText size={20} weight={700} font="Architects Daughter">QUIZ</HandText>
            <HandText size={12} color={inkSoft}>"how much?"</HandText>
          </div>
        </SketchBox>
      </div>
      {/* node 3 */}
      <div style={{ position: 'absolute', top: 130, left: 650 }}>
        <SketchBox w={180} h={90} fill={accent}>
          <div style={{ position: 'absolute', inset: 0, padding: 12, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
            <HandText size={20} weight={700} color={paper} font="Architects Daughter">FIGHT</HandText>
            <HandText size={12} color={paper}>tap to attack</HandText>
          </div>
        </SketchBox>
      </div>
      {/* node 4 */}
      <div style={{ position: 'absolute', top: 350, left: 350 }}>
        <SketchBox w={180} h={90} fill={paper}>
          <div style={{ position: 'absolute', inset: 0, padding: 12, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
            <HandText size={20} weight={700} font="Architects Daughter">VICTORY</HandText>
            <HandText size={12} color={inkSoft}>stats + replay</HandText>
          </div>
        </SketchBox>
      </div>

      {/* note */}
      <div style={{ position: 'absolute', bottom: 30, left: 50, maxWidth: 360 }}>
        <Annotation>
          modifier: hate-quiz answer scales damage multiplier &amp; HP.
          "Sooo much" = 2× damage, lower enemy HP. cathartic by default.
        </Annotation>
      </div>
    </div>
  );
}

/* ============================================================
   Notes / system thinking artboard
   ============================================================ */

function SystemNotes() {
  return (
    <div style={{ width: '100%', height: '100%', padding: 30, background: '#f4f1ea' }}>
      <HandText size={26} weight={700} font="Architects Daughter">design notes</HandText>
      <div><HandText size={14} color={inkSoft} italic>read me first</HandText></div>

      <div style={{ marginTop: 22, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div>
          <HandText size={18} weight={700}>● Tone</HandText>
          <div style={{ paddingLeft: 16, marginTop: 4 }}>
            <HandText size={15} color={inkSoft}>cathartic stress-relief, not gory. comic-book "POW!" energy.</HandText>
          </div>
        </div>
        <div>
          <HandText size={18} weight={700}>● Typography (lo-fi)</HandText>
          <div style={{ paddingLeft: 16, marginTop: 4 }}>
            <HandText size={15} color={inkSoft}>Architects Daughter for headers • Kalam for body • Caveat for accents. all hand-drawn vibe.</HandText>
          </div>
        </div>
        <div>
          <HandText size={18} weight={700}>● Color (lo-fi)</HandText>
          <div style={{ paddingLeft: 16, marginTop: 4, display: 'flex', gap: 10, alignItems: 'center' }}>
            <div style={{ width: 22, height: 22, background: paper, border: `2px solid ${ink}` }} />
            <div style={{ width: 22, height: 22, background: ink }} />
            <div style={{ width: 22, height: 22, background: accent }} />
            <div style={{ width: 22, height: 22, background: accent2 }} />
            <HandText size={14} color={inkSoft} italic>paper / ink / fury / spark</HandText>
          </div>
        </div>
        <div>
          <HandText size={18} weight={700}>● Controls (mobile-first)</HandText>
          <div style={{ paddingLeft: 16, marginTop: 4 }}>
            <HandText size={15} color={inkSoft}>2×2 grid of LARGE primary attacks (thumb-friendly). secondary moves as small chips above. desktop: A/S/D/F bound to the 2×2.</HandText>
          </div>
        </div>
        <div>
          <HandText size={18} weight={700}>● 11 moves vs 4 slots</HandText>
          <div style={{ paddingLeft: 16, marginTop: 4 }}>
            <HandText size={15} color={inkSoft}>4 headline (Punch, Kick, Slap, Uppercut) live in 2×2. The other 7 (Pinch, R-Kick, Headbutt, K-Chop, Special, Pie, Tomato) live as a chip strip above the grid.</HandText>
          </div>
        </div>
        <div>
          <HandText size={18} weight={700}>● Feedback FX</HandText>
          <div style={{ paddingLeft: 16, marginTop: 4 }}>
            <HandText size={15} color={inkSoft}>floating damage numbers • health bar drain • bruise marks accumulate on avatar • SFX cue chips ("POW!", "WHACK!", "SLAP!").</HandText>
          </div>
        </div>
        <div>
          <HandText size={18} weight={700}>● Next</HandText>
          <div style={{ paddingLeft: 16, marginTop: 4 }}>
            <HandText size={15} color={inkSoft}>once these wireframes feel right → upload Ranjodh's photo → hi-fi pass with real avatar + animated reactions + working buttons.</HandText>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   Tweaks
   ============================================================ */

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "showAnnotations": true,
  "showVariants": true,
  "showFlow": true,
  "showNotes": true
}/*EDITMODE-END*/;

function App() {
  const TP = window.TweaksPanel;
  const useTweaks = window.useTweaks;
  const TweakToggle = window.TweakToggle;
  const TweakSection = window.TweakSection;

  const [tweaks, setTweak] = (useTweaks ? useTweaks(TWEAK_DEFAULTS) : [TWEAK_DEFAULTS, () => {}]);

  return (
    <DesignCanvas title="Beat Ranjodh — Wireframes" subtitle="low-fi pass • mobile-first" initialZoom={0.6}>
      {tweaks.showNotes && (
        <DCSection id="intro" title="0 — Notes">
          <DCArtboard id="notes" label="design notes" width={760} height={620}>
            <SystemNotes />
          </DCArtboard>
        </DCSection>
      )}

      {tweaks.showFlow && (
        <DCSection id="flow" title="1 — User flow">
          <DCArtboard id="flow-diagram" label="full flow" width={1000} height={520}>
            <FlowDiagram />
          </DCArtboard>
        </DCSection>
      )}

      <DCSection id="screens" title="2 — Screens">
        <DCArtboard id="home" label="01 Home" width={420} height={760}>
          <PhoneWrap><HomeScreen /></PhoneWrap>
        </DCArtboard>
        <DCArtboard id="quiz" label="02 Hate Quiz" width={420} height={760}>
          <PhoneWrap><QuizScreen /></PhoneWrap>
        </DCArtboard>
        <DCArtboard id="game" label="03 Fight (2×2 grid)" width={420} height={760}>
          <PhoneWrap><GameScreen /></PhoneWrap>
        </DCArtboard>
        <DCArtboard id="result" label="04 Victory" width={420} height={760}>
          <PhoneWrap><ResultScreen /></PhoneWrap>
        </DCArtboard>
      </DCSection>

      {tweaks.showVariants && (
        <DCSection id="variants" title="3 — Fight screen — alternate ideas">
          <DCArtboard id="game-fan" label="Variant A — radial thumb fan" width={420} height={760}>
            <PhoneWrap><GameVariantThumbs /></PhoneWrap>
          </DCArtboard>
          <DCArtboard id="game-tap" label="Variant B — tap-the-avatar" width={420} height={760}>
            <PhoneWrap><GameVariantTapAvatar /></PhoneWrap>
          </DCArtboard>
        </DCSection>
      )}

      {TP && (
        <TP defaultOpen={false}>
          <TweakSection label="Show / hide artboards">
            <TweakToggle label="Design notes" value={tweaks.showNotes} onChange={(v) => setTweak('showNotes', v)} />
            <TweakToggle label="User flow" value={tweaks.showFlow} onChange={(v) => setTweak('showFlow', v)} />
            <TweakToggle label="Fight variants" value={tweaks.showVariants} onChange={(v) => setTweak('showVariants', v)} />
          </TweakSection>
        </TP>
      )}
    </DesignCanvas>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
