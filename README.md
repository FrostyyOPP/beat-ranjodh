# Beat Ranjodh

A cathartic tap-fighter — pummel the avatar, watch him beg for forgiveness with sit-ups.

## Stack

- Plain HTML + React 18 + JSX
- No build step. Babel Standalone compiles JSX in-browser.
- All dependencies loaded from unpkg CDN.

## Running locally

Any static server works:

```sh
python3 -m http.server 5180
# then open http://localhost:5180/
```

## Files

- `index.html` — entry point
- `avatar.jsx` — SVG avatar (turban, glasses, beard, expressions, damage states)
- `prototype.jsx` — game screens (home, quiz, fight, sorry, friend)
- `tweaks-panel.jsx` — dev tweaks UI
- `ranjodh-photo.png` — used by photo mode (toggle in tweaks panel)
