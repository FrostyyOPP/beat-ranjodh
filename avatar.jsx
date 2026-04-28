/* global React */
// Stylized cartoon avatar of Ranjodh — redrawn to match the reference photo.
// Props:
//   damage: 0..100
//   size: pixel width
//   expression: neutral | smug | hurt | dazed | ko | sorry | love
//   photoMode: bool — render real photo with comic filter
//   photoSrc: image url

function RanjodhAvatar({ damage = 0, size = 260, expression = 'neutral', photoMode = false, photoSrc = 'ranjodh-photo.png', emote = null, headOnly = false }) {
  const stage = expression === 'sorry' ? 'sorry'
    : expression === 'love' ? 'love'
    : damage >= 100 ? 'ko'
    : damage >= 75 ? 'dazed'
    : damage >= 40 ? 'hurt'
    : (expression === 'smug' ? 'smug' : 'neutral');

  if (photoMode) {
    return (
      <div style={{ position: 'relative', width: size, height: size, display: 'inline-block' }}>
        <svg width={size} height={size} viewBox="0 0 300 300" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <defs>
            <clipPath id="ph-clip"><circle cx="150" cy="150" r="140" /></clipPath>
            <radialGradient id="ph-vignette" cx="0.5" cy="0.5" r="0.7">
              <stop offset="60%" stopColor="#000" stopOpacity="0" />
              <stop offset="100%" stopColor="#000" stopOpacity="0.55" />
            </radialGradient>
            <filter id="comicify">
              <feColorMatrix type="matrix" values="1.18 0 0 0 0  0 1.12 0 0 0  0 0 1.12 0 0  0 0 0 1 0" />
              <feComponentTransfer><feFuncR type="discrete" tableValues="0 0.2 0.45 0.7 0.95"/><feFuncG type="discrete" tableValues="0 0.2 0.45 0.7 0.95"/><feFuncB type="discrete" tableValues="0 0.2 0.45 0.7 0.95"/></feComponentTransfer>
            </filter>
          </defs>
          <circle cx="150" cy="150" r="142" fill="none" stroke="#0E0E10" strokeWidth="6" />
          <g clipPath="url(#ph-clip)">
            <image href={photoSrc} x="0" y="0" width="300" height="300" preserveAspectRatio="xMidYMid slice" filter="url(#comicify)" />
            <rect x="0" y="0" width="300" height="300" fill="url(#ph-vignette)" />
            {damage > 15 && <ellipse cx="138" cy="180" rx="14" ry="10" fill="#7a3a8a" opacity="0.55"/>}
            {damage > 30 && <ellipse cx="92" cy="200" rx="11" ry="8" fill="#3a4a8a" opacity="0.55"/>}
            {damage > 50 && <ellipse cx="180" cy="220" rx="13" ry="9" fill="#7a3a8a" opacity="0.55"/>}
            {damage > 65 && <ellipse cx="115" cy="245" rx="10" ry="7" fill="#5a2a6a" opacity="0.55"/>}
            {damage > 80 && (
              <g>
                <rect x="105" y="155" width="80" height="14" fill="#f4d28a" stroke="#000" strokeWidth="2" transform="rotate(-12, 145, 162)"/>
                <line x1="125" y1="155" x2="125" y2="169" stroke="#000" strokeWidth="1.5" transform="rotate(-12, 145, 162)"/>
                <line x1="165" y1="155" x2="165" y2="169" stroke="#000" strokeWidth="1.5" transform="rotate(-12, 145, 162)"/>
              </g>
            )}
            {stage === 'ko' && (
              <g>
                <line x1="105" y1="170" x2="135" y2="200" stroke="#000" strokeWidth="6" strokeLinecap="round"/>
                <line x1="135" y1="170" x2="105" y2="200" stroke="#000" strokeWidth="6" strokeLinecap="round"/>
                <line x1="165" y1="170" x2="195" y2="200" stroke="#000" strokeWidth="6" strokeLinecap="round"/>
                <line x1="195" y1="170" x2="165" y2="200" stroke="#000" strokeWidth="6" strokeLinecap="round"/>
              </g>
            )}
            {stage === 'love' && (
              <g>
                <text x="100" y="120" fontSize="32" fill="#E63946">♥</text>
                <text x="200" y="105" fontSize="24" fill="#E63946">♥</text>
                <text x="220" y="170" fontSize="28" fill="#E63946">♥</text>
              </g>
            )}
          </g>
        </svg>
        {emote && (
          <div style={{ position: 'absolute', top: -10, right: -10, fontSize: 36 }}>{emote}</div>
        )}
      </div>
    );
  }

  // === SVG avatar — redrawn to match reference photo ===

  // Bruise positions (centered around face/jaw/forehead area).
  const bruises = [
    { x: 135, y: 218, r: 9, c: '#7a3a8a', show: damage > 15 },
    { x: 90,  y: 205, r: 7, c: '#3a4a8a', show: damage > 30 },
    { x: 178, y: 222, r: 8, c: '#7a3a8a', show: damage > 50 },
    { x: 110, y: 232, r: 6, c: '#5a2a6a', show: damage > 65 },
    { x: 158, y: 158, r: 5, c: '#3a4a8a', show: damage > 80 },
  ];

  // Mouth path varies with expression (mouth sits inside the moustache/beard area).
  let mouthPath;
  if (stage === 'ko')         mouthPath = "M126 252 Q150 244 174 252";
  else if (stage === 'dazed') mouthPath = "M128 252 Q150 264 172 252";
  else if (stage === 'hurt')  mouthPath = "M130 252 Q150 248 170 252";
  else if (stage === 'smug')  mouthPath = "M126 248 Q150 260 174 248";
  else if (stage === 'sorry') mouthPath = "M130 254 Q150 248 170 254";
  else if (stage === 'love')  mouthPath = "M122 248 Q150 264 178 248";
  else                        mouthPath = "M132 252 Q150 254 168 252";

  const eyeY = stage === 'ko' ? 192 : 190;

  return (
    <svg viewBox="0 0 300 360" width={size} height={size * 360 / 300} style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        {/* halftone — used for skin & turban shading */}
        <pattern id="halftone" x="0" y="0" width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="0.95" fill="#000" opacity="0.18" />
        </pattern>
        <pattern id="dastarShade" x="0" y="0" width="4" height="4" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.55" fill="#000" opacity="0.10" />
        </pattern>
        <pattern id="beardTexture" x="0" y="0" width="3" height="3" patternUnits="userSpaceOnUse">
          <circle cx="0.7" cy="0.7" r="0.4" fill="#3a2a1f" opacity="0.4" />
        </pattern>

        {/* skin gradient — warm brown with subtle highlight */}
        <linearGradient id="skin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"  stopColor="#cc9468" />
          <stop offset="60%" stopColor="#bb845a" />
          <stop offset="100%" stopColor="#a47049" />
        </linearGradient>
        <radialGradient id="skinHighlight" cx="0.5" cy="0.45" r="0.55">
          <stop offset="0%"  stopColor="#e8b88a" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#e8b88a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="cheek" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%"   stopColor="#ff8a7a" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ff8a7a" stopOpacity="0" />
        </radialGradient>

        {/* turban gradient — off-white with slight cool shadow on the right */}
        <linearGradient id="turban" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%"   stopColor="#fcfaf3" />
          <stop offset="55%"  stopColor="#f4f0e3" />
          <stop offset="100%" stopColor="#d8d2c1" />
        </linearGradient>

        {/* beard gradient */}
        <linearGradient id="beard" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="#1a1410" />
          <stop offset="60%"  stopColor="#120e0a" />
          <stop offset="100%" stopColor="#080604" />
        </linearGradient>

        {/* glass lens reflection */}
        <linearGradient id="lens" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%"  stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0.04" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.05" />
        </linearGradient>
      </defs>

      {/* === SHIRT (black tee, slight v-neck) === */}
      {!headOnly && (
        <g>
          <path d="M36 360 L36 318 Q60 286 108 276 L108 296 Q128 308 150 308 Q172 308 192 296 L192 276 Q240 286 264 318 L264 360 Z"
            fill="#0a0a0c" stroke="#000" strokeWidth="3" strokeLinejoin="round" />
          <path d="M108 276 Q150 312 192 276" fill="none" stroke="#1f1f24" strokeWidth="2.5" />
          <path d="M40 320 Q70 300 105 290" fill="none" stroke="#2a2a30" strokeWidth="2" opacity="0.7" />
          <path d="M260 320 Q230 300 195 290" fill="none" stroke="#2a2a30" strokeWidth="2" opacity="0.7" />
        </g>
      )}

      {/* === NECK === */}
      <path d="M126 268 Q126 290 132 302 Q150 310 168 302 Q174 290 174 268 Z"
        fill="url(#skin)" stroke="#000" strokeWidth="2.5" />
      <path d="M126 268 Q126 290 132 302 Q150 310 168 302 Q174 290 174 268 Z"
        fill="url(#halftone)" opacity="0.5" />
      {/* neck shadow */}
      <path d="M126 268 Q140 280 150 282 Q160 280 174 268 Q170 278 150 280 Q130 278 126 268 Z"
        fill="#000" opacity="0.25" />

      {/* === BEARD (full, voluminous, slightly pointed) === */}
      <path d="M78 215 Q70 260 88 295 Q104 318 130 326 Q150 332 170 326 Q196 318 212 295 Q230 260 222 215 Q210 234 188 240 Q150 248 112 240 Q90 234 78 215 Z"
        fill="url(#beard)" stroke="#000" strokeWidth="2.8" strokeLinejoin="round" />
      {/* beard texture overlay */}
      <path d="M78 215 Q70 260 88 295 Q104 318 130 326 Q150 332 170 326 Q196 318 212 295 Q230 260 222 215 Q210 234 188 240 Q150 248 112 240 Q90 234 78 215 Z"
        fill="url(#beardTexture)" opacity="0.7" />
      {/* hair-flow lines */}
      <path d="M92 238 Q98 275 112 305" fill="none" stroke="#3a2a1f" strokeWidth="1.6" opacity="0.65" />
      <path d="M118 244 Q122 280 134 315" fill="none" stroke="#3a2a1f" strokeWidth="1.6" opacity="0.65" />
      <path d="M150 248 Q150 285 150 320" fill="none" stroke="#3a2a1f" strokeWidth="1.4" opacity="0.55" />
      <path d="M182 244 Q178 280 166 315" fill="none" stroke="#3a2a1f" strokeWidth="1.6" opacity="0.65" />
      <path d="M208 238 Q202 275 188 305" fill="none" stroke="#3a2a1f" strokeWidth="1.6" opacity="0.65" />
      {/* highlight on chin */}
      <path d="M132 305 Q150 314 168 305" fill="none" stroke="#4a3526" strokeWidth="1.2" opacity="0.5" />

      {/* === FACE (skin) — slightly narrower, taller forehead area exposed === */}
      <path d="M96 178 Q92 215 108 240 Q122 250 150 250 Q178 250 192 240 Q208 215 204 178 Q200 158 184 152 Q150 148 116 152 Q100 158 96 178 Z"
        fill="url(#skin)" stroke="#000" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M96 178 Q92 215 108 240 Q122 250 150 250 Q178 250 192 240 Q208 215 204 178 Q200 158 184 152 Q150 148 116 152 Q100 158 96 178 Z"
        fill="url(#skinHighlight)" />
      <path d="M96 178 Q92 215 108 240 Q122 250 150 250 Q178 250 192 240 Q208 215 204 178 Q200 158 184 152 Q150 148 116 152 Q100 158 96 178 Z"
        fill="url(#halftone)" opacity="0.55" />
      {/* nose bridge shadow */}
      <path d="M148 192 Q146 215 145 228 Q150 232 155 228 Q154 215 152 192 Z" fill="#000" opacity="0.10" />
      <path d="M145 228 Q150 234 155 228" fill="none" stroke="#000" strokeWidth="1.4" opacity="0.45" />
      {/* nostril hint */}
      <ellipse cx="146" cy="231" rx="1.4" ry="1" fill="#000" opacity="0.45" />
      <ellipse cx="154" cy="231" rx="1.4" ry="1" fill="#000" opacity="0.45" />
      {/* cheek shading */}
      {(damage > 20 || stage === 'sorry') && (
        <>
          <ellipse cx="115" cy="218" rx="14" ry="9" fill="url(#cheek)" />
          <ellipse cx="185" cy="218" rx="14" ry="9" fill="url(#cheek)" />
        </>
      )}

      {/* === MOUSTACHE (separate, prominent, merges into beard) === */}
      <path d="M108 236 Q128 230 150 234 Q172 230 192 236 Q186 246 168 246 Q150 244 132 246 Q114 246 108 236 Z"
        fill="#0a0805" stroke="#000" strokeWidth="2" strokeLinejoin="round" />
      <path d="M108 236 Q128 230 150 234 Q172 230 192 236" fill="none" stroke="#3a2a1f" strokeWidth="1" opacity="0.5" />

      {/* === GLASSES (thick black rect frames) === */}
      <g stroke="#0a0805" strokeWidth="4.5" fill="none" strokeLinejoin="round">
        <rect x="92" y="174" width="50" height="32" rx="6" fill="url(#lens)" />
        <rect x="158" y="174" width="50" height="32" rx="6" fill="url(#lens)" />
        {/* nose bridge of glasses */}
        <path d="M142 184 Q150 180 158 184" />
        {/* temples */}
        <line x1="92" y1="182" x2="78" y2="178" />
        <line x1="208" y1="182" x2="222" y2="178" />
        {/* lens shine */}
        <line x1="100" y1="180" x2="118" y2="180" stroke="#fff" strokeWidth="2" opacity="0.55" />
        <line x1="166" y1="180" x2="184" y2="180" stroke="#fff" strokeWidth="2" opacity="0.55" />
      </g>

      {/* === EYES === */}
      {stage === 'ko' ? (
        <g stroke="#000" strokeWidth="3.8" strokeLinecap="round">
          <line x1="108" y1="184" x2="128" y2="200" /><line x1="128" y1="184" x2="108" y2="200" />
          <line x1="172" y1="184" x2="192" y2="200" /><line x1="192" y1="184" x2="172" y2="200" />
        </g>
      ) : stage === 'sorry' ? (
        <g stroke="#000" strokeWidth="2.8" fill="none" strokeLinecap="round">
          <path d="M108 192 Q118 188 128 192" />
          <path d="M172 192 Q182 188 192 192" />
          <path d="M118 200 Q116 210 120 214 Q124 210 122 200" fill="#6cc6ff" stroke="#1a4a6a" strokeWidth="1.2" />
        </g>
      ) : stage === 'love' ? (
        <g>
          <text x="118" y="198" textAnchor="middle" fontSize="22" fill="#E63946">♥</text>
          <text x="182" y="198" textAnchor="middle" fontSize="22" fill="#E63946">♥</text>
        </g>
      ) : stage === 'dazed' ? (
        <g>
          <circle cx="118" cy={eyeY} r="6" fill="#fff" stroke="#000" strokeWidth="2.5" />
          <circle cx="118" cy={eyeY} r="2.2" fill="#000" />
          <circle cx="182" cy={eyeY} r="6" fill="#fff" stroke="#000" strokeWidth="2.5" />
          <text x="182" y={eyeY + 3} textAnchor="middle" fontSize="9" fill="#000" fontFamily="monospace">@</text>
        </g>
      ) : (
        <g>
          {/* eye whites */}
          <ellipse cx="118" cy={eyeY} rx="6" ry={stage === 'hurt' ? 2.5 : 4.8} fill="#fffaf0" stroke="#000" strokeWidth="0.8" />
          <ellipse cx="182" cy={eyeY} rx="6" ry={stage === 'hurt' ? 2.5 : 4.8} fill="#fffaf0" stroke="#000" strokeWidth="0.8" />
          {/* iris */}
          <ellipse cx="118" cy={eyeY} rx="3.6" ry={stage === 'hurt' ? 2.2 : 4} fill="#3d2718" />
          <ellipse cx="182" cy={eyeY} rx="3.6" ry={stage === 'hurt' ? 2.2 : 4} fill="#3d2718" />
          {/* pupil */}
          <circle cx="118" cy={eyeY} r={stage === 'hurt' ? 1.4 : 2.2} fill="#0a0805" />
          <circle cx="182" cy={eyeY} r={stage === 'hurt' ? 1.4 : 2.2} fill="#0a0805" />
          {/* catchlight */}
          {stage !== 'hurt' && (
            <>
              <circle cx="120" cy={eyeY - 1.5} r="1.2" fill="#fff" />
              <circle cx="184" cy={eyeY - 1.5} r="1.2" fill="#fff" />
            </>
          )}
        </g>
      )}

      {/* === BROWS (thick, dark) === */}
      {stage === 'sorry' ? (
        <g stroke="#0a0805" strokeWidth="5" fill="none" strokeLinecap="round">
          <path d="M104 168 Q118 164 134 172" />
          <path d="M166 172 Q182 164 196 168" />
        </g>
      ) : stage === 'smug' ? (
        <g stroke="#0a0805" strokeWidth="5" fill="none" strokeLinecap="round">
          <path d="M104 162 Q118 156 134 164" />
          <path d="M166 164 Q182 156 196 162" />
        </g>
      ) : stage === 'hurt' || stage === 'dazed' ? (
        <g stroke="#0a0805" strokeWidth="5" fill="none" strokeLinecap="round">
          <path d="M104 170 L134 162" />
          <path d="M166 162 L196 170" />
        </g>
      ) : (
        <g stroke="#0a0805" strokeWidth="5.5" fill="none" strokeLinecap="round">
          <path d="M104 165 Q118 159 134 162" />
          <path d="M166 162 Q182 159 196 165" />
        </g>
      )}

      {/* === MOUTH (lips peeking through moustache/beard) === */}
      <path d={mouthPath} fill="none" stroke="#5a2a1a" strokeWidth="3" strokeLinecap="round" />
      {stage === 'ko' && <ellipse cx="150" cy="258" rx="11" ry="5" fill="#5a1a1a" />}
      {(stage === 'love' || stage === 'smug') && (
        <path d={mouthPath} fill="none" stroke="#a05a4a" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
      )}

      {/* === TURBAN (Sikh dastar) — base shape + wrap layers + front peak === */}
      <g>
        {/* base dome */}
        <path d="M68 168 Q56 120 78 86 Q108 60 150 56 Q192 60 222 86 Q244 120 232 168 Q222 172 200 162 Q150 150 100 162 Q78 172 68 168 Z"
          fill="url(#turban)" stroke="#000" strokeWidth="3" strokeLinejoin="round" />

        {/* shadow on right side */}
        <path d="M150 56 Q192 60 222 86 Q244 120 232 168 Q222 172 200 162 Q200 130 190 100 Q175 70 150 60 Z"
          fill="#000" opacity="0.07" />

        {/* wrap fold lines (descending bands) */}
        <path d="M75 165 Q92 158 115 156 Q150 152 185 156 Q210 158 225 165"
          fill="none" stroke="#000" strokeWidth="2.2" opacity="0.55" />
        <path d="M82 152 Q105 142 135 140 Q170 140 200 142 Q218 146 222 152"
          fill="none" stroke="#000" strokeWidth="2" opacity="0.5" />
        <path d="M90 138 Q115 124 145 122 Q175 122 200 126 Q215 132 218 138"
          fill="none" stroke="#000" strokeWidth="1.8" opacity="0.45" />
        <path d="M100 122 Q128 108 158 108 Q185 110 205 116"
          fill="none" stroke="#000" strokeWidth="1.6" opacity="0.4" />
        <path d="M115 104 Q140 92 168 92 Q190 96 200 102"
          fill="none" stroke="#000" strokeWidth="1.4" opacity="0.35" />
        <path d="M132 86 Q152 78 175 80"
          fill="none" stroke="#000" strokeWidth="1.2" opacity="0.3" />

        {/* central front peak (larh) */}
        <path d="M132 122 L150 138 L168 122" fill="none" stroke="#000" strokeWidth="1.6" opacity="0.55" />
        <path d="M128 138 L150 156 L172 138" fill="none" stroke="#000" strokeWidth="1.6" opacity="0.55" />
        <path d="M124 154 L150 168 L176 154" fill="none" stroke="#000" strokeWidth="1.4" opacity="0.45" />

        {/* halftone shading overlay on right side */}
        <path d="M150 56 Q192 60 222 86 Q244 120 232 168 Q222 172 200 162 Q200 130 190 100 Q175 70 150 60 Z"
          fill="url(#dastarShade)" opacity="0.8" />

        {/* hairline shadow under turban */}
        <path d="M98 162 Q150 172 202 162 Q200 172 150 174 Q100 172 98 162 Z" fill="#000" opacity="0.22" />

        {/* tiny highlight on left front fold */}
        <path d="M88 110 Q98 95 118 86" fill="none" stroke="#fff" strokeWidth="2" opacity="0.55" />
        <path d="M76 138 Q82 124 96 116" fill="none" stroke="#fff" strokeWidth="1.5" opacity="0.4" />
      </g>

      {/* === DAMAGE OVERLAYS === */}
      {damage > 35 && (<path d="M88 162 Q92 170 88 176 Q84 170 88 162" fill="#6cc6ff" stroke="#1a4a6a" strokeWidth="1.2" />)}
      {damage > 60 && (<path d="M212 167 Q216 175 212 181 Q208 175 212 167" fill="#6cc6ff" stroke="#1a4a6a" strokeWidth="1.2" />)}

      {bruises.map((b, i) => b.show && (
        <g key={i}>
          <ellipse cx={b.x} cy={b.y} rx={b.r * 1.3} ry={b.r} fill={b.c} opacity="0.55" />
          <ellipse cx={b.x} cy={b.y} rx={b.r * 0.6} ry={b.r * 0.5} fill={b.c} opacity="0.85" />
        </g>
      ))}

      {damage > 70 && stage !== 'sorry' && stage !== 'love' && (
        <g transform="rotate(-15, 150, 168)">
          <rect x="118" y="158" width="64" height="14" fill="#f4d28a" stroke="#000" strokeWidth="2" />
          <line x1="135" y1="158" x2="135" y2="172" stroke="#000" strokeWidth="1.5" />
          <line x1="165" y1="158" x2="165" y2="172" stroke="#000" strokeWidth="1.5" />
        </g>
      )}

      {stage === 'ko' && (
        <g>
          <text x="80" y="120" fontFamily="Bangers" fontSize="36" fill="#FFD23F" stroke="#000" strokeWidth="1.5">★</text>
          <text x="200" y="100" fontFamily="Bangers" fontSize="28" fill="#FFD23F" stroke="#000" strokeWidth="1.5">★</text>
          <text x="240" y="160" fontFamily="Bangers" fontSize="32" fill="#FFD23F" stroke="#000" strokeWidth="1.5">★</text>
        </g>
      )}

      {stage === 'love' && (
        <g>
          <text x="60" y="100" fontFamily="Bangers" fontSize="28" fill="#E63946">♥</text>
          <text x="220" y="80" fontFamily="Bangers" fontSize="22" fill="#E63946">♥</text>
          <text x="250" y="150" fontFamily="Bangers" fontSize="32" fill="#E63946">♥</text>
          <text x="40" y="170" fontFamily="Bangers" fontSize="20" fill="#E63946">♥</text>
        </g>
      )}
    </svg>
  );
}

window.RanjodhAvatar = RanjodhAvatar;
