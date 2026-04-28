/* global React, ReactDOM, RanjodhAvatar, TweaksPanel, useTweaks, TweakSection, TweakSlider, TweakToggle, TweakRadio */
const { useState, useEffect, useRef, useCallback } = React;

const C = {
  paper: '#FFF8EC',
  paperDeep: '#F4E9CF',
  ink: '#0E0E10',
  fury: '#E63946',
  furyDark: '#B81F2C',
  spark: '#FFD23F',
  bruise: '#7A3A8A',
  cool: '#2A6FB5',
};

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "targetName": "Ranjodh",
  "enemyHP": 220,
  "showSFX": true,
  "shake": true,
  "haptics": true,
  "halftoneBg": true,
  "photoMode": false
}/*EDITMODE-END*/;

const ATTACKS = [
  { id: 'punch',    label: 'Punch',     dmg: 8,  cd: 220, sfx: 'POW!',   color: C.ink,    main: true,  key: 'a', anim: 'fist' },
  { id: 'kick',     label: 'Kick',      dmg: 12, cd: 320, sfx: 'WHACK!', color: C.ink,    main: true,  key: 's', anim: 'foot' },
  { id: 'slap',     label: 'Slap',      dmg: 5,  cd: 160, sfx: 'SLAP!',  color: C.ink,    main: true,  key: 'd', anim: 'palm' },
  { id: 'uppercut', label: 'Uppercut',  dmg: 22, cd: 600, sfx: 'BOOM!',  color: C.fury,   main: true,  key: 'f', anim: 'fistUp' },
  { id: 'pinch',    label: 'Pinch',     dmg: 3,  cd: 120, sfx: 'OW!',    color: C.ink,    main: false, key: '1', anim: 'pinch' },
  { id: 'rkick',    label: 'Roundhouse',dmg: 18, cd: 520, sfx: 'KRAK!',  color: C.ink,    main: false, key: '2', anim: 'foot' },
  { id: 'headbutt', label: 'Headbutt',  dmg: 16, cd: 480, sfx: 'THUD!',  color: C.ink,    main: false, key: '3', anim: 'head' },
  { id: 'kchop',    label: 'K-Chop',    dmg: 10, cd: 280, sfx: 'HIYA!',  color: C.ink,    main: false, key: '4', anim: 'chop' },
  { id: 'special',  label: 'Combo',     dmg: 35, cd: 1400,sfx: 'KABOOM!',color: C.fury,   main: false, key: '5', anim: 'fist' },
  { id: 'pie',      label: 'Pie',       dmg: 6,  cd: 220, sfx: 'SPLAT!', color: C.spark,  main: false, key: '6', anim: 'pie' },
  { id: 'tomato',   label: 'Tomato',    dmg: 7,  cd: 220, sfx: 'SQUISH!',color: C.fury,   main: false, key: '7', anim: 'tomato' },
];

function HalftoneBg({ on }) {
  if (!on) return null;
  return (
    <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 0 }}>
      <defs>
        <pattern id="ht" x="0" y="0" width="10" height="10" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.2" fill="#0e0e10" opacity="0.06" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#ht)" />
    </svg>
  );
}

function ComicBurst({ text, color = C.spark, x, y, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 700); return () => clearTimeout(t); }, [onDone]);
  const pts = [];
  const N = 14;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const r = i % 2 === 0 ? 56 : 36;
    pts.push(`${Math.cos(a) * r},${Math.sin(a) * r}`);
  }
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: 'translate(-50%,-50%)', pointerEvents: 'none', zIndex: 30, animation: 'burstPop 700ms ease-out forwards' }}>
      <svg width="160" height="160" viewBox="-80 -80 160 160" style={{ overflow: 'visible' }}>
        <polygon points={pts.join(' ')} fill={color} stroke={C.ink} strokeWidth="3" strokeLinejoin="round" />
        <text x="0" y="8" textAnchor="middle" fontFamily="Bangers, Impact" fontSize="32" fill={C.ink} stroke="#fff" strokeWidth="1" letterSpacing="1">{text}</text>
      </svg>
    </div>
  );
}

function DamageFloat({ amount, x, y, crit, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 900); return () => clearTimeout(t); }, [onDone]);
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: 'translate(-50%,-50%)', pointerEvents: 'none', zIndex: 35,
      fontFamily: 'Bangers, Impact', fontSize: crit ? 56 : 38, color: crit ? C.fury : C.ink, WebkitTextStroke: '1.5px #fff',
      textShadow: '0 3px 0 rgba(0,0,0,0.25)', animation: 'dmgFloat 900ms ease-out forwards' }}>
      −{amount}{crit && '!'}
    </div>
  );
}

/* === Attack animation: hand/foot/object flying in === */
function AttackAnim({ kind, side, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 320); return () => clearTimeout(t); }, [onDone]);
  // side: 'left' | 'right' | 'top' | 'bottom'
  const fromX = side === 'left' ? -40 : side === 'right' ? 110 : 50;
  const fromY = side === 'top' ? -20 : side === 'bottom' ? 110 : 50;
  const animName = side === 'left' ? 'flyInL' : side === 'right' ? 'flyInR' : side === 'top' ? 'flyInT' : 'flyInB';

  // glyph
  let glyph;
  if (kind === 'fist' || kind === 'fistUp') {
    glyph = (
      <svg width="120" height="120" viewBox="0 0 120 120" style={{ overflow: 'visible' }}>
        {/* clenched fist */}
        <ellipse cx="60" cy="64" rx="38" ry="32" fill="#c08960" stroke="#000" strokeWidth="3"/>
        <path d="M28 60 Q35 48 50 50 Q55 56 50 64 Q40 68 28 60 Z" fill="#c08960" stroke="#000" strokeWidth="2.5"/>
        <line x1="38" y1="58" x2="50" y2="58" stroke="#000" strokeWidth="2"/>
        <line x1="38" y1="68" x2="50" y2="68" stroke="#000" strokeWidth="2"/>
        <line x1="40" y1="78" x2="52" y2="78" stroke="#000" strokeWidth="2"/>
        <path d="M85 50 Q98 50 100 65 Q98 80 85 80 L85 50 Z" fill="#0e0e10" stroke="#000" strokeWidth="2.5"/>
        {/* speed lines */}
        <g stroke="#0e0e10" strokeWidth="3" strokeLinecap="round">
          <line x1="-20" y1="60" x2="10" y2="60" />
          <line x1="-15" y1="46" x2="10" y2="50" />
          <line x1="-15" y1="74" x2="10" y2="70" />
        </g>
      </svg>
    );
  } else if (kind === 'foot') {
    glyph = (
      <svg width="130" height="100" viewBox="0 0 130 100" style={{ overflow: 'visible' }}>
        <ellipse cx="50" cy="55" rx="42" ry="22" fill="#c08960" stroke="#000" strokeWidth="3"/>
        <ellipse cx="22" cy="55" rx="14" ry="18" fill="#c08960" stroke="#000" strokeWidth="2.5"/>
        <path d="M75 38 Q105 38 115 55 Q105 72 75 72 Z" fill="#1a1a1a" stroke="#000" strokeWidth="2.5"/>
        <g stroke="#0e0e10" strokeWidth="3" strokeLinecap="round">
          <line x1="-10" y1="55" x2="10" y2="55" />
          <line x1="-5" y1="40" x2="10" y2="48" />
          <line x1="-5" y1="70" x2="10" y2="62" />
        </g>
      </svg>
    );
  } else if (kind === 'palm') {
    glyph = (
      <svg width="120" height="120" viewBox="0 0 120 120" style={{ overflow: 'visible' }}>
        <path d="M30 40 L30 80 Q30 95 45 95 L75 95 Q92 95 92 78 L92 60 L82 58 L82 50 L72 48 L72 42 L62 40 L62 36 L52 36 Q30 36 30 40 Z" fill="#c08960" stroke="#000" strokeWidth="3" strokeLinejoin="round"/>
        <line x1="48" y1="50" x2="48" y2="80" stroke="#000" strokeWidth="2"/>
        <line x1="62" y1="50" x2="62" y2="80" stroke="#000" strokeWidth="2"/>
        <line x1="74" y1="55" x2="74" y2="78" stroke="#000" strokeWidth="2"/>
      </svg>
    );
  } else if (kind === 'chop') {
    glyph = (
      <svg width="120" height="80" viewBox="0 0 120 80" style={{ overflow: 'visible' }}>
        <path d="M10 40 L80 30 Q100 30 100 45 Q100 55 80 55 L10 50 Z" fill="#c08960" stroke="#000" strokeWidth="3" strokeLinejoin="round"/>
        <g stroke="#0e0e10" strokeWidth="3" strokeLinecap="round">
          <line x1="-15" y1="40" x2="5" y2="40" />
          <line x1="-10" y1="28" x2="5" y2="34" />
          <line x1="-10" y1="52" x2="5" y2="46" />
        </g>
      </svg>
    );
  } else if (kind === 'pie') {
    glyph = (
      <svg width="100" height="100" viewBox="0 0 100 100">
        <ellipse cx="50" cy="55" rx="42" ry="32" fill="#fff8ec" stroke="#000" strokeWidth="3"/>
        <ellipse cx="50" cy="48" rx="36" ry="22" fill="#fff" stroke="#000" strokeWidth="2"/>
        <text x="50" y="55" textAnchor="middle" fontSize="28">🥧</text>
      </svg>
    );
  } else if (kind === 'tomato') {
    glyph = (
      <svg width="80" height="80" viewBox="0 0 80 80">
        <circle cx="40" cy="44" r="28" fill="#E63946" stroke="#000" strokeWidth="3"/>
        <path d="M30 18 L40 26 L50 18 L48 28 L32 28 Z" fill="#5a8a3a" stroke="#000" strokeWidth="2"/>
        <ellipse cx="32" cy="38" rx="6" ry="4" fill="#fff" opacity="0.5"/>
      </svg>
    );
  } else if (kind === 'pinch') {
    glyph = (
      <svg width="80" height="80" viewBox="0 0 80 80">
        <path d="M10 30 Q25 20 40 32 Q35 40 25 38 Z" fill="#c08960" stroke="#000" strokeWidth="2.5"/>
        <path d="M10 50 Q25 60 40 48 Q35 40 25 42 Z" fill="#c08960" stroke="#000" strokeWidth="2.5"/>
      </svg>
    );
  } else if (kind === 'head') {
    glyph = (
      <svg width="100" height="100" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="32" fill="#c08960" stroke="#000" strokeWidth="3"/>
        <path d="M30 32 Q50 22 70 32 Q70 22 50 18 Q30 22 30 32 Z" fill="#1a1410" stroke="#000" strokeWidth="2"/>
        <g stroke="#0e0e10" strokeWidth="2.5" strokeLinecap="round">
          <line x1="14" y1="50" x2="2" y2="50" />
          <line x1="18" y1="38" x2="6" y2="32" />
          <line x1="18" y1="62" x2="6" y2="68" />
        </g>
      </svg>
    );
  } else {
    glyph = null;
  }

  return (
    <div style={{
      position: 'absolute', left: `${fromX}%`, top: `${fromY}%`,
      transform: 'translate(-50%, -50%)', pointerEvents: 'none', zIndex: 28,
      animation: `${animName} 320ms cubic-bezier(0.4,0,0.5,1.5) forwards`,
    }}>
      {glyph}
    </div>
  );
}

function PhoneShell({ children }) {
  return (
    <div style={{ width: '100%', height: '100%', maxWidth: 440, margin: '0 auto', position: 'relative', overflow: 'hidden', background: C.paper, color: C.ink }}>
      {children}
    </div>
  );
}

/* =========== HOME =========== */
function HomeScreen({ onStart, name, photoMode }) {
  return (
    <div style={{ position: 'absolute', inset: 0, padding: '32px 24px 28px', display: 'flex', flexDirection: 'column', zIndex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'JetBrains Mono, monospace', fontSize: 11, opacity: 0.6 }}>
        <span>v1.0 · stress-relief edition</span>
        <span>● online</span>
      </div>
      <div style={{ marginTop: 36, textAlign: 'center' }}>
        <div style={{ fontFamily: 'Bangers, Impact', fontSize: 72, lineHeight: 0.9, letterSpacing: 2, transform: 'rotate(-3deg)' }}>BEAT</div>
        <div style={{ display: 'inline-block', marginTop: 6, padding: '4px 18px', background: C.fury, color: C.paper, transform: 'rotate(2deg)',
          fontFamily: 'Bangers, Impact', fontSize: 56, letterSpacing: 2, border: `4px solid ${C.ink}`, boxShadow: `6px 6px 0 ${C.ink}` }}>
          {name.toUpperCase()}
        </div>
        <div style={{ marginTop: 14, fontFamily: 'Archivo Black, system-ui', fontSize: 13, letterSpacing: 1.5, opacity: 0.7 }}>A CATHARTIC TAP-FIGHTER</div>
      </div>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="320" height="320" viewBox="-160 -160 320 320" style={{ overflow: 'visible', animation: 'spinSlow 28s linear infinite' }}>
            {Array.from({ length: 18 }).map((_, i) => {
              const a = (i / 18) * Math.PI * 2;
              return <line key={i} x1={Math.cos(a)*90} y1={Math.sin(a)*90} x2={Math.cos(a)*145} y2={Math.sin(a)*145} stroke={C.spark} strokeWidth="14" />;
            })}
          </svg>
        </div>
        <div style={{ position: 'relative', zIndex: 2, transform: 'scale(0.92)' }}>
          <RanjodhAvatar damage={0} expression="smug" size={240} photoMode={photoMode} />
        </div>
      </div>
      <button onClick={onStart} style={{
        width: '100%', padding: '20px 0', background: C.ink, color: C.paper, border: 'none',
        fontFamily: 'Bangers, Impact', fontSize: 36, letterSpacing: 3, cursor: 'pointer',
        boxShadow: `6px 6px 0 ${C.fury}`, transition: 'transform 80ms', borderRadius: 0,
      }}>TAP TO BEGIN ▶</button>
      <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', fontFamily: 'JetBrains Mono, monospace', fontSize: 11, opacity: 0.55 }}>
        <span>desktop: A S D F + 1–7</span>
        <span>mobile: tap</span>
      </div>
    </div>
  );
}

/* =========== QUIZ =========== */
function QuizScreen({ onAnswer, name }) {
  const opts = [
    { v: 0, label: 'No',         note: 'why are you even here',   mult: 0.0 },
    { v: 1, label: 'Meh',        note: 'lukewarm vibes',           mult: 0.85 },
    { v: 2, label: 'Kinda',      note: 'a healthy dose',           mult: 1.0 },
    { v: 3, label: 'Very much',  note: 'big yikes energy',         mult: 1.25 },
    { v: 4, label: 'Sooo much',  note: 'unleash everything',       mult: 1.6 },
  ];
  const [sel, setSel] = useState(2);

  return (
    <div style={{ position: 'absolute', inset: 0, padding: '32px 24px 24px', display: 'flex', flexDirection: 'column', zIndex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'JetBrains Mono, monospace', fontSize: 11, opacity: 0.6 }}>
        <span>STEP 1 / 1</span><span>fury calibration</span>
      </div>
      <div style={{ marginTop: 28, textAlign: 'center' }}>
        <div style={{ fontFamily: 'Archivo Black, system-ui', fontSize: 14, letterSpacing: 2, opacity: 0.6 }}>QUICK QUESTION</div>
        <div style={{ marginTop: 12, fontFamily: 'Bangers, Impact', fontSize: 38, lineHeight: 1, letterSpacing: 1 }}>HOW MUCH DO YOU HATE</div>
        <div style={{ display: 'inline-block', marginTop: 8, padding: '2px 14px', background: C.spark, color: C.ink, transform: 'rotate(-2deg)',
          fontFamily: 'Bangers, Impact', fontSize: 44, letterSpacing: 2, border: `3px solid ${C.ink}` }}>{name.toUpperCase()}?</div>
      </div>
      <div style={{ marginTop: 28, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {opts.map(o => {
          const isSel = sel === o.v;
          return (
            <button key={o.v} onClick={() => setSel(o.v)} style={{
              textAlign: 'left', padding: '14px 18px',
              background: isSel ? C.ink : C.paper, color: isSel ? C.paper : C.ink,
              border: `3px solid ${C.ink}`, boxShadow: isSel ? `4px 4px 0 ${C.fury}` : `4px 4px 0 ${C.ink}`,
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 14,
              transform: isSel ? 'translate(-1px,-1px)' : 'none', fontFamily: 'inherit',
            }}>
              <div style={{ width: 22, height: 22, borderRadius: '50%', border: `3px solid ${isSel ? C.paper : C.ink}`,
                background: isSel ? C.spark : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {isSel && <span style={{ color: C.ink, fontWeight: 900, fontSize: 13 }}>✓</span>}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: 'Archivo Black, system-ui', fontSize: 18, letterSpacing: 0.5 }}>{o.label}</div>
                <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, opacity: 0.7, marginTop: 2 }}>{o.note}</div>
              </div>
              <div style={{ display: 'flex', gap: 3 }}>
                {Array.from({ length: 5 }).map((_, k) => (
                  <div key={k} style={{ width: 7, height: 18,
                    background: k <= o.v ? (isSel ? C.spark : C.fury) : 'transparent',
                    border: `2px solid ${isSel ? C.paper : C.ink}` }} />
                ))}
              </div>
            </button>
          );
        })}
      </div>
      <div style={{ flex: 1 }} />
      <button onClick={() => onAnswer(opts[sel])} style={{
        marginTop: 16, width: '100%', padding: '18px 0',
        background: sel === 0 ? C.cool : C.fury, color: C.paper, border: `4px solid ${C.ink}`,
        fontFamily: 'Bangers, Impact', fontSize: 30, letterSpacing: 3, cursor: 'pointer', boxShadow: `6px 6px 0 ${C.ink}`,
      }}>
        {sel === 0 ? 'CONTINUE →' : 'UNLEASH FURY →'}
      </button>
    </div>
  );
}

/* =========== FRIEND SCREEN (when "No") =========== */
function FriendScreen({ onExit, name, photoMode }) {
  const [phraseIdx, setPhraseIdx] = useState(0);
  const phrases = [
    'Awwww...',
    'I love you bro 💛',
    'You are my TRUE friend!',
    'No fight today 🤝',
  ];
  useEffect(() => {
    const t = setInterval(() => setPhraseIdx(i => (i + 1) % phrases.length), 1800);
    return () => clearInterval(t);
  }, []);
  return (
    <div style={{ position: 'absolute', inset: 0, padding: '32px 24px 24px', display: 'flex', flexDirection: 'column', zIndex: 1, background: '#FFF0F3' }}>
      {/* heart bg */}
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
        {Array.from({ length: 14 }).map((_, i) => (
          <div key={i} style={{
            position: 'absolute',
            left: `${(i * 73) % 100}%`,
            top: `${(i * 37) % 100}%`,
            fontSize: 16 + (i % 4) * 8,
            opacity: 0.18,
            color: C.fury,
            animation: `floatHeart ${4 + (i % 3)}s ease-in-out infinite`,
            animationDelay: `${i * 0.3}s`,
          }}>♥</div>
        ))}
      </div>

      <div style={{ position: 'relative', textAlign: 'center', marginTop: 8 }}>
        <div style={{ fontFamily: 'Archivo Black, system-ui', fontSize: 13, letterSpacing: 3, opacity: 0.6 }}>PEACE MODE</div>
        <div style={{ fontFamily: 'Bangers, Impact', fontSize: 56, lineHeight: 1, color: C.fury, transform: 'rotate(-3deg)', marginTop: 8, WebkitTextStroke: `2px ${C.ink}`, letterSpacing: 3 }}>
          BEST BUDS!
        </div>
      </div>

      <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="320" height="320" viewBox="-160 -160 320 320" style={{ overflow: 'visible', animation: 'spinSlow 24s linear infinite' }}>
            {Array.from({ length: 12 }).map((_, i) => {
              const a = (i / 12) * Math.PI * 2;
              return <text key={i} x={Math.cos(a)*120} y={Math.sin(a)*120 + 8} textAnchor="middle" fontSize="22" fill={C.fury}>♥</text>;
            })}
          </svg>
        </div>
        <div style={{ position: 'relative', zIndex: 2, animation: 'gentleBob 2.4s ease-in-out infinite' }}>
          <RanjodhAvatar damage={0} expression="love" size={220} photoMode={photoMode} />
        </div>
        {/* speech bubble */}
        <div style={{
          position: 'absolute', top: 12, right: 8, maxWidth: 200,
          background: C.paper, padding: '12px 16px',
          border: `3px solid ${C.ink}`, boxShadow: `4px 4px 0 ${C.ink}`,
          borderRadius: '20px 20px 4px 20px',
          fontFamily: 'Bangers, Impact', fontSize: 22, lineHeight: 1.1, letterSpacing: 0.5,
          transform: 'rotate(-2deg)',
        }}>
          <span key={phraseIdx} style={{ animation: 'fadeSwap 1.8s ease-in-out' }}>{phrases[phraseIdx]}</span>
        </div>
      </div>

      <div style={{ position: 'relative', textAlign: 'center', marginBottom: 16, padding: 14, background: C.paper, border: `3px solid ${C.ink}`, boxShadow: `4px 4px 0 ${C.ink}` }}>
        <div style={{ fontFamily: 'Archivo, system-ui', fontSize: 15, lineHeight: 1.4 }}>
          {name} says:<br/>
          <span style={{ fontFamily: 'Bangers, Impact', fontSize: 22, letterSpacing: 1 }}>"You are my TRUE friend 💛"</span>
        </div>
      </div>

      <button onClick={onExit} style={{
        position: 'relative', width: '100%', padding: '18px 0',
        background: C.ink, color: C.paper, border: `4px solid ${C.ink}`,
        fontFamily: 'Bangers, Impact', fontSize: 28, letterSpacing: 3, cursor: 'pointer', boxShadow: `5px 5px 0 ${C.fury}`,
      }}>EXIT ✕</button>
    </div>
  );
}

/* =========== FIGHT =========== */
function FightScreen({ onWin, name, multiplier, maxHP, settings, photoMode }) {
  const [hp, setHp] = useState(maxHP);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [hits, setHits] = useState(0);
  const [bursts, setBursts] = useState([]);
  const [floats, setFloats] = useState([]);
  const [anims, setAnims] = useState([]);     // {id, kind, side}
  const [shake, setShake] = useState(0);
  const [cooldowns, setCooldowns] = useState({});
  const [hitFlash, setHitFlash] = useState(0);
  const [startedAt] = useState(() => Date.now());
  const comboTimer = useRef(null);
  const arenaRef = useRef(null);
  const bestComboRef = useRef(0);
  useEffect(() => { if (combo > bestComboRef.current) bestComboRef.current = combo; }, [combo]);

  const damage = Math.min(100, ((maxHP - hp) / maxHP) * 100);

  useEffect(() => {
    if (hp <= 0) {
      const elapsed = Math.round((Date.now() - startedAt) / 1000);
      setTimeout(() => onWin({ score, hits, time: elapsed, bestCombo: bestComboRef.current }), 1100);
    }
  }, [hp]);

  const triggerAttack = useCallback((atk) => {
    if (hp <= 0) return;
    if (cooldowns[atk.id] && cooldowns[atk.id] > Date.now()) return;

    const isCrit = Math.random() < 0.15;
    const baseDmg = Math.round(atk.dmg * multiplier * (0.9 + Math.random() * 0.3));
    const dmg = isCrit ? Math.round(baseDmg * 1.8) : baseDmg;

    setHp(h => Math.max(0, h - dmg));
    setScore(s => s + dmg * (1 + combo * 0.1));
    setCombo(c => c + 1);
    setHits(h => h + 1);
    setCooldowns(cd => ({ ...cd, [atk.id]: Date.now() + atk.cd }));
    if (settings.shake) setShake(Date.now());
    setHitFlash(Date.now());
    if (settings.haptics && navigator.vibrate) navigator.vibrate(isCrit ? [10, 20, 30] : 12);

    // attack animation
    const sides = ['left', 'right', 'top', 'bottom'];
    const side = atk.anim === 'fistUp' ? 'bottom' : atk.anim === 'head' ? 'top' : sides[Math.floor(Math.random() * 2)]; // L or R mostly
    const aid = Math.random().toString(36).slice(2);
    setAnims(a => [...a, { id: aid, kind: atk.anim, side }]);

    const arena = arenaRef.current?.getBoundingClientRect();
    if (arena) {
      const cx = arena.width / 2 + (Math.random() - 0.5) * 80;
      const cy = arena.height * 0.45 + (Math.random() - 0.5) * 60;
      const id = Math.random().toString(36).slice(2);
      setTimeout(() => {
        if (settings.showSFX) {
          setBursts(b => [...b, { id, text: atk.sfx, x: cx, y: cy, color: atk.color === C.fury ? C.fury : C.spark }]);
        }
        setFloats(f => [...f, { id: id + 'd', amount: dmg, x: cx + (Math.random()-0.5)*40, y: cy - 30, crit: isCrit }]);
      }, 180);
    }

    if (comboTimer.current) clearTimeout(comboTimer.current);
    comboTimer.current = setTimeout(() => setCombo(0), 1500);
  }, [hp, multiplier, combo, cooldowns, settings]);

  useEffect(() => {
    const onKey = (e) => {
      const a = ATTACKS.find(at => at.key === e.key.toLowerCase());
      if (a) { e.preventDefault(); triggerAttack(a); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [triggerAttack]);

  const hpPct = Math.max(0, (hp / maxHP) * 100);
  const isShaking = settings.shake && Date.now() - shake < 200;
  const isFlashing = Date.now() - hitFlash < 120;

  const main = ATTACKS.filter(a => a.main);
  const extras = ATTACKS.filter(a => !a.main);

  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', zIndex: 1, padding: '20px 14px 14px' }}>
      <div style={{ marginBottom: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'JetBrains Mono, monospace', fontSize: 10, opacity: 0.7, marginBottom: 4 }}>
          <span>{name.toUpperCase()}</span><span>{hp} / {maxHP} HP</span>
        </div>
        <div style={{ position: 'relative', height: 16, border: `3px solid ${C.ink}`, background: C.paper, boxShadow: `3px 3px 0 ${C.ink}` }}>
          <div style={{ position: 'absolute', inset: 0, width: `${hpPct}%`,
            background: hpPct > 50 ? C.fury : hpPct > 25 ? '#f7a832' : C.furyDark, transition: 'width 200ms ease-out' }} />
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        <div style={{ flex: 1, padding: '6px 10px', border: `3px solid ${C.ink}`, background: C.paper, fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }}>
          <div style={{ opacity: 0.6 }}>SCORE</div>
          <div style={{ fontFamily: 'Archivo Black, system-ui', fontSize: 18 }}>{Math.round(score).toLocaleString()}</div>
        </div>
        <div style={{ flex: 1, padding: '6px 10px', border: `3px solid ${C.ink}`, background: combo > 5 ? C.spark : C.paper, fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }}>
          <div style={{ opacity: 0.6 }}>COMBO</div>
          <div style={{ fontFamily: 'Archivo Black, system-ui', fontSize: 18 }}>×{combo}</div>
        </div>
        <div style={{ flex: 1, padding: '6px 10px', border: `3px solid ${C.ink}`, background: C.paper, fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }}>
          <div style={{ opacity: 0.6 }}>HITS</div>
          <div style={{ fontFamily: 'Archivo Black, system-ui', fontSize: 18 }}>{hits}</div>
        </div>
      </div>

      <div ref={arenaRef} style={{
        flex: 1, position: 'relative',
        border: `3px solid ${C.ink}`, background: isFlashing ? '#fff' : C.paperDeep,
        boxShadow: `4px 4px 0 ${C.ink}`, overflow: 'hidden',
        animation: isShaking ? 'arenaShake 200ms' : 'none',
        transition: 'background 80ms',
      }}>
        <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice">
          {Array.from({ length: 28 }).map((_, i) => {
            const a = (i / 28) * Math.PI * 2;
            return <line key={i} x1={100 + Math.cos(a)*30} y1={100 + Math.sin(a)*30} x2={100 + Math.cos(a)*200} y2={100 + Math.sin(a)*200} stroke={C.ink} strokeWidth="0.6" opacity={hp < maxHP * 0.3 ? 0.18 : 0.08} />;
          })}
        </svg>

        <div style={{
          position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -52%)',
          animation: isShaking ? 'avatarHit 220ms' : 'none',
        }}>
          <RanjodhAvatar damage={damage} size={220} expression={hp <= 0 ? 'ko' : 'hurt'} photoMode={photoMode} />
        </div>

        {hp > 0 && hp < maxHP * 0.2 && (
          <div style={{ position: 'absolute', top: 8, left: '50%', transform: 'translateX(-50%)',
            fontFamily: 'Bangers, Impact', fontSize: 22, color: C.fury, letterSpacing: 2, animation: 'pulse 600ms infinite' }}>
            ALMOST DOWN!
          </div>
        )}

        {/* attack animations */}
        {anims.map(a => (
          <AttackAnim key={a.id} kind={a.kind} side={a.side} onDone={() => setAnims(arr => arr.filter(x => x.id !== a.id))} />
        ))}

        {bursts.map(b => (<ComicBurst key={b.id} text={b.text} color={b.color} x={b.x} y={b.y} onDone={() => setBursts(arr => arr.filter(x => x.id !== b.id))} />))}
        {floats.map(f => (<DamageFloat key={f.id} amount={f.amount} x={f.x} y={f.y} crit={f.crit} onDone={() => setFloats(arr => arr.filter(x => x.id !== f.id))} />))}

        {hp <= 0 && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,210,63,0.7)' }}>
            <div style={{ fontFamily: 'Bangers, Impact', fontSize: 80, color: C.ink, transform: 'rotate(-6deg)', WebkitTextStroke: `3px ${C.fury}`, letterSpacing: 4 }}>K.O.!</div>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: 6, margin: '10px 0 8px', overflowX: 'auto', paddingBottom: 4 }}>
        {extras.map(a => {
          const cdLeft = (cooldowns[a.id] || 0) - Date.now();
          const onCd = cdLeft > 0;
          return (
            <button key={a.id} onClick={() => triggerAttack(a)} disabled={onCd} style={{
              flexShrink: 0, padding: '6px 10px',
              background: onCd ? '#d8d2c1' : (a.color === C.fury ? C.fury : a.color === C.spark ? C.spark : C.paper),
              color: onCd ? '#999' : (a.color === C.fury ? C.paper : C.ink),
              border: `2.5px solid ${C.ink}`, boxShadow: onCd ? 'none' : `2px 2px 0 ${C.ink}`,
              fontFamily: 'Archivo Black, system-ui', fontSize: 11, letterSpacing: 0.5,
              cursor: onCd ? 'default' : 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, minWidth: 64,
            }}>
              <span>{a.label.toUpperCase()}</span>
              <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 9, opacity: 0.7 }}>
                {onCd ? `${(cdLeft/1000).toFixed(1)}s` : `${a.dmg} dmg`}
              </span>
            </button>
          );
        })}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        {main.map(a => {
          const cdLeft = (cooldowns[a.id] || 0) - Date.now();
          const onCd = cdLeft > 0;
          const isUlt = a.id === 'uppercut';
          return (
            <button key={a.id} onPointerDown={() => triggerAttack(a)} disabled={onCd} style={{
              position: 'relative', padding: '14px 0',
              background: onCd ? '#d8d2c1' : (isUlt ? C.fury : C.ink),
              color: onCd ? '#999' : C.paper, border: `3px solid ${C.ink}`,
              boxShadow: onCd ? 'none' : `5px 5px 0 ${isUlt ? C.ink : C.fury}`,
              fontFamily: 'Bangers, Impact', fontSize: 28, letterSpacing: 2,
              cursor: onCd ? 'default' : 'pointer', userSelect: 'none', touchAction: 'manipulation',
            }}>
              <div>{a.label.toUpperCase()}</div>
              <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, letterSpacing: 0, opacity: 0.85, marginTop: 2 }}>
                {onCd ? `${(cdLeft/1000).toFixed(1)}s` : `${a.dmg} dmg · key ${a.key.toUpperCase()}`}
              </div>
              {onCd && (<div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.15)', clipPath: `inset(0 0 ${100 - (cdLeft / a.cd) * 100}% 0)` }} />)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* =========== SORRY / SIT-UPS SCREEN (after KO) =========== */
function SorryScreen({ name, onEnd, photoMode }) {
  // sit-up cycle: 0 = down (touching ear), 1 = up
  const [pose, setPose] = useState(0);
  const [count, setCount] = useState(0);
  const [phraseIdx, setPhraseIdx] = useState(0);
  const phrases = [
    'Sorry sorry!',
    'Forgive me please!',
    'Maaf kar do!',
    'I won\'t do it again!',
    'Galti ho gayi!',
    'Please please please!',
  ];
  useEffect(() => {
    const t = setInterval(() => {
      setPose(p => 1 - p);
      setCount(c => c + 1);
    }, 900);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const t = setInterval(() => setPhraseIdx(i => (i + 1) % phrases.length), 1500);
    return () => clearInterval(t);
  }, []);

  return (
    <div style={{ position: 'absolute', inset: 0, padding: '32px 20px 20px', display: 'flex', flexDirection: 'column', zIndex: 1, background: '#FFFAF0' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontFamily: 'Archivo Black, system-ui', fontSize: 13, letterSpacing: 3, opacity: 0.6 }}>HE BEGS FOR MERCY</div>
        <div style={{ fontFamily: 'Bangers, Impact', fontSize: 56, lineHeight: 1, color: C.fury, transform: 'rotate(-3deg)', marginTop: 6, WebkitTextStroke: `2px ${C.ink}`, letterSpacing: 2 }}>
          MAAFI MANGO!
        </div>
        <div style={{ marginTop: 6, fontFamily: 'Archivo, system-ui', fontSize: 13, opacity: 0.7 }}>
          Sit-ups · holding ears · count: <b>{count}</b>
        </div>
      </div>

      {/* Sit-up scene */}
      <div style={{ flex: 1, position: 'relative', marginTop: 14, marginBottom: 14, border: `3px solid ${C.ink}`, background: C.paperDeep, boxShadow: `4px 4px 0 ${C.ink}`, overflow: 'hidden' }}>
        <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice">
          {Array.from({ length: 24 }).map((_, i) => {
            const a = (i / 24) * Math.PI * 2;
            return <line key={i} x1={100 + Math.cos(a)*30} y1={100 + Math.sin(a)*30} x2={100 + Math.cos(a)*200} y2={100 + Math.sin(a)*200} stroke={C.ink} strokeWidth="0.6" opacity="0.1" />;
          })}
        </svg>

        {/* floor line */}
        <div style={{ position: 'absolute', bottom: 24, left: 12, right: 12, height: 3, background: C.ink, opacity: 0.5 }} />
        <div style={{ position: 'absolute', bottom: 16, left: 12, right: 12, fontFamily: 'JetBrains Mono, monospace', fontSize: 9, opacity: 0.4, textAlign: 'center' }}>· · · floor · · ·</div>

        {/* speech bubble */}
        <div style={{
          position: 'absolute', top: 16, right: 14, maxWidth: 170, zIndex: 5,
          background: C.paper, padding: '10px 14px',
          border: `3px solid ${C.ink}`, boxShadow: `4px 4px 0 ${C.ink}`,
          borderRadius: '20px 20px 4px 20px',
          fontFamily: 'Bangers, Impact', fontSize: 20, lineHeight: 1.1, letterSpacing: 0.5,
          transform: 'rotate(-2deg)',
        }}>
          {phrases[phraseIdx]}
          {/* tail */}
          <div style={{ position: 'absolute', bottom: -14, right: 18, width: 0, height: 0,
            borderLeft: '10px solid transparent', borderRight: '10px solid transparent',
            borderTop: `14px solid ${C.ink}` }} />
          <div style={{ position: 'absolute', bottom: -10, right: 20, width: 0, height: 0,
            borderLeft: '7px solid transparent', borderRight: '7px solid transparent',
            borderTop: `10px solid ${C.paper}` }} />
        </div>

        {/* up/down counter */}
        <div style={{ position: 'absolute', top: 14, left: 14, fontFamily: 'JetBrains Mono, monospace', fontSize: 10, opacity: 0.6, background: C.paper, padding: '4px 8px', border: `2px solid ${C.ink}` }}>
          POSE: {pose === 0 ? 'DOWN ↓' : 'UP ↑'}
        </div>

        {/* The character doing sit-ups */}
        <div style={{
          position: 'absolute', left: '50%', bottom: 28,
          transform: `translateX(-50%)`,
        }}>
          {/* Squatting figure that bobs up/down. Arms stay attached to ears at all times. */}
          <svg width="240" height="280" viewBox="0 0 240 280" style={{ overflow: 'visible' }}>
            {/* shadow */}
            <ellipse cx="120" cy="270" rx="80" ry="6" fill="#000" opacity="0.2" />

            {/* === KNEES (bent, on the ground) === */}
            {/* shoes flat on floor */}
            <ellipse cx="65" cy="262" rx="28" ry="8" fill="#1a1a1a" stroke="#000" strokeWidth="2.5"/>
            <ellipse cx="175" cy="262" rx="28" ry="8" fill="#1a1a1a" stroke="#000" strokeWidth="2.5"/>

            {/* lower legs (going from foot up to bent knee) */}
            <path d="M50 258 Q48 220 78 200 L92 215 Q70 235 80 258 Z" fill="#0e0e10" stroke="#000" strokeWidth="3" strokeLinejoin="round"/>
            <path d="M190 258 Q192 220 162 200 L148 215 Q170 235 160 258 Z" fill="#0e0e10" stroke="#000" strokeWidth="3" strokeLinejoin="round"/>

            {/* upper legs / thighs (knees up to hips) */}
            <path d="M78 200 Q90 175 110 175 L130 175 Q150 175 162 200 L148 215 Q120 200 92 215 Z"
              fill="#0e0e10" stroke="#000" strokeWidth="3" strokeLinejoin="round"/>

            {/* knees highlight */}
            <ellipse cx="80" cy="200" rx="9" ry="6" fill="#222" opacity="0.6"/>
            <ellipse cx="160" cy="200" rx="9" ry="6" fill="#222" opacity="0.6"/>

            {/* === TORSO + HEAD + ARMS — bobs up/down for sit-up motion === */}
            <g style={{
              transform: pose === 1 ? 'translateY(-22px)' : 'translateY(8px)',
              transition: 'transform 600ms cubic-bezier(0.4, 0, 0.4, 1)',
            }}>
              {/* torso (black tee) */}
              <path d="M86 175 Q78 145 86 120 Q120 108 154 120 Q162 145 154 175 Q120 168 86 175 Z"
                fill="#0e0e10" stroke="#000" strokeWidth="3" strokeLinejoin="round"/>

              {/* tee neckline */}
              <path d="M104 122 Q120 132 136 122" fill="none" stroke="#333" strokeWidth="2"/>

              {/* === HEAD (rendered first so the hands overlay the ears) === */}
              <g transform="translate(65, -10)">
                <RanjodhAvatar damage={20} expression="sorry" size={110} headOnly photoMode={photoMode} />
              </g>

              {/* === LEFT ARM bent up to ear === */}
              {/* shoulder to elbow (going up and out) */}
              <path d="M88 130 Q70 108 62 80" fill="none" stroke="#0e0e10" strokeWidth="14" strokeLinecap="round"/>
              {/* elbow to hand (going in to ear) */}
              <path d="M62 80 Q72 64 88 62" fill="none" stroke="#0e0e10" strokeWidth="14" strokeLinecap="round"/>
              {/* skin — forearm visible */}
              <path d="M64 78 Q73 66 88 64" fill="none" stroke="#c08960" strokeWidth="9" strokeLinecap="round"/>
              {/* left hand pinching ear */}
              <circle cx="92" cy="62" r="11" fill="#c08960" stroke="#000" strokeWidth="2.5"/>
              {/* fingers detail */}
              <path d="M88 56 Q90 52 94 54" fill="none" stroke="#000" strokeWidth="1.5"/>
              <path d="M94 54 Q98 52 100 56" fill="none" stroke="#000" strokeWidth="1.5"/>

              {/* === RIGHT ARM bent up to ear === */}
              <path d="M152 130 Q170 108 178 80" fill="none" stroke="#0e0e10" strokeWidth="14" strokeLinecap="round"/>
              <path d="M178 80 Q168 64 152 62" fill="none" stroke="#0e0e10" strokeWidth="14" strokeLinecap="round"/>
              <path d="M176 78 Q167 66 152 64" fill="none" stroke="#c08960" strokeWidth="9" strokeLinecap="round"/>
              <circle cx="148" cy="62" r="11" fill="#c08960" stroke="#000" strokeWidth="2.5"/>
              <path d="M152 56 Q150 52 146 54" fill="none" stroke="#000" strokeWidth="1.5"/>
              <path d="M146 54 Q142 52 140 56" fill="none" stroke="#000" strokeWidth="1.5"/>

              {/* sweat drops on hard rep */}
              {pose === 1 && (
                <g>
                  <path d="M44 70 Q47 78 44 84 Q41 78 44 70" fill="#6cc6ff" stroke="#1a4a6a" strokeWidth="1.2"/>
                  <path d="M196 70 Q199 78 196 84 Q193 78 196 70" fill="#6cc6ff" stroke="#1a4a6a" strokeWidth="1.2"/>
                  {/* effort lines */}
                  <line x1="35" y1="40" x2="45" y2="48" stroke={C.ink} strokeWidth="2" strokeLinecap="round"/>
                  <line x1="195" y1="48" x2="205" y2="40" stroke={C.ink} strokeWidth="2" strokeLinecap="round"/>
                </g>
              )}
            </g>
          </svg>
        </div>

        {/* count badge */}
        <div style={{ position: 'absolute', bottom: 14, right: 14, padding: '6px 12px', background: C.spark, border: `3px solid ${C.ink}`, boxShadow: `3px 3px 0 ${C.ink}`,
          fontFamily: 'Bangers, Impact', fontSize: 22, letterSpacing: 1, transform: 'rotate(3deg)' }}>
          ×{count}
        </div>
      </div>

      {/* Sorry message card */}
      <div style={{ padding: 12, marginBottom: 12, background: C.paper, border: `3px solid ${C.ink}`, boxShadow: `4px 4px 0 ${C.ink}`, textAlign: 'center' }}>
        <div style={{ fontFamily: 'Archivo, system-ui', fontSize: 14, opacity: 0.7 }}>{name} is begging:</div>
        <div style={{ marginTop: 4, fontFamily: 'Bangers, Impact', fontSize: 28, letterSpacing: 1.5, color: C.fury }}>
          "SORRY SORRY! FORGIVE ME PLEASE!"
        </div>
      </div>

      {/* End / Forgive button */}
      <button onClick={onEnd} style={{
        width: '100%', padding: '20px 0',
        background: C.spark, color: C.ink, border: `4px solid ${C.ink}`,
        fontFamily: 'Bangers, Impact', fontSize: 30, letterSpacing: 3, cursor: 'pointer',
        boxShadow: `6px 6px 0 ${C.ink}`,
      }}>JAO MAAF KIA ✓</button>
    </div>
  );
}

/* =========== App =========== */
function App() {
  const [tweaks, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [screen, setScreen] = useState('home'); // home | quiz | fight | sorry | friend
  const [hateAnswer, setHateAnswer] = useState({ v: 2, label: 'Kinda', mult: 1.0 });
  const [stats, setStats] = useState(null);

  const screenLabel = screen === 'home' ? '01 Home' : screen === 'quiz' ? '02 Quiz' : screen === 'fight' ? '03 Fight' : screen === 'sorry' ? '04 Sorry' : '05 Friend';

  function handleQuizAnswer(a) {
    setHateAnswer(a);
    if (a.v === 0) setScreen('friend');
    else setScreen('fight');
  }

  return (
    <div data-screen-label={screenLabel} style={{
      minHeight: '100vh', width: '100vw', background: C.paperDeep, color: C.ink,
      fontFamily: 'Archivo, system-ui, sans-serif',
      display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
    }}>
      <div style={{ position: 'fixed', inset: 0, opacity: 0.6 }}>
        <HalftoneBg on={tweaks.halftoneBg} />
      </div>

      <div style={{
        position: 'relative', width: 'min(100vw, 440px)', height: 'min(100vh, 900px)',
        background: C.paper, border: `4px solid ${C.ink}`,
        boxShadow: `0 30px 60px -20px rgba(0,0,0,0.3), 12px 12px 0 ${C.ink}`, overflow: 'hidden',
      }}>
        <HalftoneBg on={tweaks.halftoneBg} />
        <PhoneShell>
          {screen === 'home' && <HomeScreen name={tweaks.targetName} photoMode={tweaks.photoMode} onStart={() => setScreen('quiz')} />}
          {screen === 'quiz' && <QuizScreen name={tweaks.targetName} onAnswer={handleQuizAnswer} />}
          {screen === 'fight' && (
            <FightScreen
              name={tweaks.targetName} multiplier={hateAnswer.mult} maxHP={tweaks.enemyHP}
              photoMode={tweaks.photoMode}
              settings={{ shake: tweaks.shake, haptics: tweaks.haptics, showSFX: tweaks.showSFX }}
              onWin={(s) => { setStats(s); setScreen('sorry'); }}
            />
          )}
          {screen === 'sorry' && (
            <SorryScreen name={tweaks.targetName} photoMode={tweaks.photoMode}
              onEnd={() => setScreen('home')} />
          )}
          {screen === 'friend' && (
            <FriendScreen name={tweaks.targetName} photoMode={tweaks.photoMode}
              onExit={() => setScreen('home')} />
          )}
        </PhoneShell>
      </div>

      <TweaksPanel defaultOpen={false}>
        <TweakSection label="Game">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 12, opacity: 0.7 }}>Target name</label>
            <input value={tweaks.targetName} onChange={(e) => setTweak('targetName', e.target.value)}
              style={{ padding: '8px 10px', border: '2px solid #0e0e10', background: '#fff', fontFamily: 'inherit' }} />
          </div>
          <TweakSlider label="Enemy HP" min={80} max={500} step={10} value={tweaks.enemyHP} onChange={(v) => setTweak('enemyHP', v)} />
        </TweakSection>
        <TweakSection label="Avatar">
          <TweakToggle label="Use real photo (comic-filtered)" value={tweaks.photoMode} onChange={(v) => setTweak('photoMode', v)} />
        </TweakSection>
        <TweakSection label="Feel">
          <TweakToggle label="Comic SFX bursts" value={tweaks.showSFX} onChange={(v) => setTweak('showSFX', v)} />
          <TweakToggle label="Screen shake" value={tweaks.shake} onChange={(v) => setTweak('shake', v)} />
          <TweakToggle label="Haptic vibration (mobile)" value={tweaks.haptics} onChange={(v) => setTweak('haptics', v)} />
          <TweakToggle label="Halftone background" value={tweaks.halftoneBg} onChange={(v) => setTweak('halftoneBg', v)} />
        </TweakSection>
        <TweakSection label="Jump to screen">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            {['home','quiz','fight','sorry','friend'].map(s => (
              <button key={s} onClick={() => setScreen(s)} style={{
                padding: '8px', background: screen === s ? C.ink : C.paper, color: screen === s ? C.paper : C.ink,
                border: `2px solid ${C.ink}`, fontFamily: 'Archivo Black, system-ui', fontSize: 11, cursor: 'pointer'
              }}>{s.toUpperCase()}</button>
            ))}
          </div>
        </TweakSection>
      </TweaksPanel>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
