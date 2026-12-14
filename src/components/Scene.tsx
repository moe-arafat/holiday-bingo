function Pine({ x, y }: { x: number; y: number }) {
  const layers = [14, 26, 38, 50, 62];
  return (
    <g>
      {layers.map((width, index) => (
        <rect
          key={width}
          x={x - width / 2}
          y={y - 86 + index * 14}
          width={width}
          height={16}
          fill={index % 2 === 0 ? "#1f6b3a" : "#14502c"}
        />
      ))}
      <rect x={x - 6} y={y - 16} width={12} height={18} fill="#6b3a1f" />
    </g>
  );
}

const STARS: readonly [number, number, number][] = [
  [40, 28, 2],
  [90, 70, 2],
  [210, 24, 3],
  [260, 86, 2],
  [340, 40, 2],
  [410, 18, 3],
  [480, 64, 2],
  [700, 30, 2],
  [760, 78, 3],
  [840, 22, 2],
  [900, 58, 2],
  [310, 96, 2],
  [560, 36, 2],
];

export function Scene() {
  return (
    <svg
      className="scene"
      viewBox="0 0 960 360"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      <g>
        <rect x="150" y="36" width="36" height="8" fill="#f2c14e" />
        <rect x="142" y="44" width="52" height="28" fill="#f2c14e" />
        <rect x="150" y="72" width="36" height="8" fill="#f2c14e" />
        <rect x="162" y="52" width="8" height="8" fill="#e0b03a" />
        <rect x="178" y="62" width="6" height="6" fill="#e0b03a" />
      </g>
      {STARS.map(([x, y, size]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={size} height={size} fill="#f7fbff" />
      ))}
      <polygon
        fill="#0c2340"
        points="0,268 0,200 70,200 70,176 140,176 140,198 230,198 230,160 310,160 310,190 400,190 400,172 500,172 500,200 600,200 600,168 700,168 700,196 820,196 820,176 960,176 960,268"
      />
      <Pine x={70} y={268} />
      <Pine x={150} y={278} />
      <Pine x={250} y={268} />
      <Pine x={500} y={274} />
      <Pine x={430} y={286} />
      <g>
        <rect x="668" y="150" width="16" height="30" fill="#5c3a1e" />
        <rect x="664" y="142" width="24" height="10" fill="#3d2414" />
        <rect x="676" y="124" width="6" height="6" fill="#d7e6f5" />
        <rect x="684" y="112" width="6" height="6" fill="#f7fbff" />
        <rect x="548" y="176" width="186" height="14" fill="#d7263d" />
        <rect x="560" y="190" width="162" height="14" fill="#8e1224" />
        <rect x="572" y="204" width="140" height="64" fill="#7a4b27" />
        <rect x="628" y="228" width="26" height="40" fill="#3d2414" />
        <rect x="634" y="248" width="6" height="6" fill="#f2c14e" />
        <rect className="window-glow" x="590" y="220" width="26" height="20" />
        <rect className="window-glow" x="668" y="220" width="26" height="20" />
        <rect x="548" y="168" width="8" height="8" fill="#f2c14e" />
        <rect x="572" y="168" width="8" height="8" fill="#1f6b3a" />
        <rect x="596" y="168" width="8" height="8" fill="#d7263d" />
        <rect x="620" y="168" width="8" height="8" fill="#f2c14e" />
        <rect x="644" y="168" width="8" height="8" fill="#1f6b3a" />
        <rect x="668" y="168" width="8" height="8" fill="#d7263d" />
        <rect x="692" y="168" width="8" height="8" fill="#f2c14e" />
        <rect x="716" y="168" width="8" height="8" fill="#1f6b3a" />
      </g>
      <g>
        <rect x="430" y="236" width="28" height="18" fill="#f7fbff" />
        <rect x="434" y="220" width="20" height="18" fill="#f7fbff" />
        <rect x="438" y="226" width="4" height="4" fill="#1b1420" />
        <rect x="448" y="226" width="4" height="4" fill="#1b1420" />
        <rect x="454" y="230" width="10" height="3" fill="#d7263d" />
        <rect x="436" y="212" width="16" height="8" fill="#1f6b3a" />
        <rect x="442" y="208" width="4" height="6" fill="#f2c14e" />
      </g>
      <rect x="0" y="268" width="960" height="92" fill="#f7fbff" />
      <rect x="0" y="260" width="960" height="12" fill="#d7e6f5" />
      <rect x="40" y="252" width="90" height="12" fill="#f7fbff" />
      <rect x="360" y="254" width="70" height="10" fill="#f7fbff" />
      <rect x="780" y="250" width="110" height="14" fill="#f7fbff" />
    </svg>
  );
}
