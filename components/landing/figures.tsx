// Both figures stand with their feet at 0,0, so a transform places them on a floor.

export function SherlockFigure({ transform }: { transform?: string }) {
  return (
    <g transform={transform}>
      <path
        d="M-6 -47C-17 -40 -22 -20 -25 -3L-13 -7 0 -2 13 -7 25 -3C22 -20 17 -40 6 -47z"
        fill="#1d56b8"
        stroke="#081626"
        strokeWidth="2"
      />
      <path d="M-12 -46L0 -37 12 -46 8 -52h-16z" fill="#c3e0fb" stroke="#081626" strokeWidth="1.5" />
      <circle cx="0" cy="-64" r="14" fill="#081626" stroke="#ffffff" strokeWidth="6" />
      <path d="M-4.500 -66v4M4.500 -66v4" stroke="#c3e0fb" strokeWidth="3" strokeLinecap="round" />
    </g>
  )
}

export function AuditorFigure({ transform, shirtColor }: { transform: string; shirtColor: string }) {
  return (
    <g transform={transform}>
      <path d="M-12 0v-36h24v36h-9v-28h-6v28z" fill="#0a1a2c" />
      <path d="M-17 -34v-20c0 -12 8 -17 17 -17s17 5 17 17v20z" fill={shirtColor} />
      <circle cx="0" cy="-86" r="12" fill="#5a3420" />
    </g>
  )
}
