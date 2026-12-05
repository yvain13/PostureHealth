// "Posi", the app's mascot: a round peach bean with a sprout, stretching tall.
// mood: 'happy' (done for the day), 'sleepy' (rest day), 'calm' (breathing / meditating) or 'normal'.
export function mascot(mood = 'normal', { size = 120, bg = false } = {}) {
  const eyes = {
    happy: `<path d="M72 106 q8 -10 16 0" /><path d="M112 106 q8 -10 16 0" />`,
    sleepy: `<path d="M72 106 q8 7 16 0" /><path d="M112 106 q8 7 16 0" />`,
    calm: `<path d="M72 104 q8 8 16 0" /><path d="M112 104 q8 8 16 0" />`,
    normal: `<g class="blink"><ellipse cx="80" cy="104" rx="6.5" ry="7.5" fill="#3b2a35" stroke="none"/><ellipse cx="120" cy="104" rx="6.5" ry="7.5" fill="#3b2a35" stroke="none"/>
      <circle cx="82.5" cy="101" r="2.3" fill="#fff" stroke="none"/><circle cx="122.5" cy="101" r="2.3" fill="#fff" stroke="none"/></g>`,
  }[mood];
  const mouth = mood === 'sleepy'
    ? `<ellipse cx="100" cy="124" rx="4" ry="3" fill="#c2566b" stroke="none"/>`
    : mood === 'calm'
    ? `<path d="M93 121 q7 6 14 0" fill="none" stroke="#3b2a35" stroke-width="3.2" stroke-linecap="round"/>`
    : `<path d="M90 120 q10 11 20 0" fill="#e0607a" stroke="#3b2a35" stroke-width="3.2"/>`;
  const zzz = mood === 'sleepy'
    ? `<text x="150" y="58" font-family="ui-rounded, system-ui" font-weight="800" font-size="20" fill="#9a86e8">z</text><text x="164" y="42" font-family="ui-rounded, system-ui" font-weight="800" font-size="14" fill="#b9a6f5">z</text>` : '';
  const sparkles = mood === 'happy'
    ? `<g fill="#FFD66B"><path d="M30 60 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z"/><path d="M168 40 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5z"/></g>` : '';
  const arms = mood === 'sleepy'
    ? `<path class="arm" d="M44 128 q-10 6 -6 16" /><path class="arm" d="M156 128 q10 6 6 16" />`
    : mood === 'calm' // hands resting on the knees, like sitting to meditate
    ? `<path class="arm" d="M44 124 q-14 16 -2 34" /><path class="arm" d="M156 124 q14 16 2 34" />
       <circle cx="43" cy="160" r="8" fill="#FFB38A" stroke="none"/><circle cx="157" cy="160" r="8" fill="#FFB38A" stroke="none"/>`
    : `<path class="arm armL" d="M46 116 q-18 -18 -16 -46" /><path class="arm armR" d="M154 116 q18 -18 16 -46" />
       <circle cx="30" cy="68" r="8" fill="#FFB38A" stroke="none" class="armL"/><circle cx="170" cy="68" r="8" fill="#FFB38A" stroke="none" class="armR"/>`;
  return `<svg class="posi posi-${mood}" width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Posi the posture buddy">
  ${bg ? '<rect width="200" height="200" rx="44" fill="#FFF1E6"/><circle cx="100" cy="100" r="88" fill="#FFE2D1"/>' : ''}
  <ellipse cx="100" cy="182" rx="50" ry="7" fill="#000" opacity=".08"/>
  <g class="bob">
    <g fill="none" stroke="#FFB38A" stroke-width="15" stroke-linecap="round">${arms}</g>
    <ellipse cx="78" cy="174" rx="15" ry="8" fill="#F59A72"/><ellipse cx="122" cy="174" rx="15" ry="8" fill="#F59A72"/>
    <path d="M100 48 C146 48 164 84 164 118 C164 152 138 174 100 174 C62 174 36 152 36 118 C36 84 54 48 100 48Z" fill="#FFB38A"/>
    <ellipse cx="100" cy="140" rx="38" ry="28" fill="#FFD3B8"/>
    <path d="M70 66 q14 -10 30 -10" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/>
    <g class="sprout"><path d="M100 50 q-2 -14 2 -24" fill="none" stroke="#5FBF8F" stroke-width="5" stroke-linecap="round"/>
      <path d="M102 28 q16 -14 30 -6 q-12 14 -30 6Z" fill="#7ED7A6"/><path d="M100 34 q-14 -12 -26 -4 q10 12 26 4Z" fill="#9BE3B9"/></g>
    <ellipse cx="64" cy="120" rx="10" ry="6.5" fill="#FF7E95" opacity=".5"/><ellipse cx="136" cy="120" rx="10" ry="6.5" fill="#FF7E95" opacity=".5"/>
    <g fill="none" stroke="#3b2a35" stroke-width="4" stroke-linecap="round">${eyes}</g>
    ${mouth}
  </g>
  ${sparkles}${zzz}${mood === 'calm' ? `<g fill="#fff" opacity=".9"><path d="M36 54 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5z"/><path d="M166 70 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z"/></g>` : ''}
</svg>`;
}
