const TIERS = [
  { y: 28, width: 24, height: 14 },
  { y: 40, width: 44, height: 16 },
  { y: 54, width: 64, height: 16 },
  { y: 68, width: 84, height: 16 },
  { y: 82, width: 104, height: 18 },
  { y: 98, width: 124, height: 18 },
] as const;

const ORNAMENTS: readonly { x: number; y: number; fill: string }[] = [
  { x: 64, y: 46, fill: "#d7263d" },
  { x: 48, y: 62, fill: "#f2c14e" },
  { x: 86, y: 60, fill: "#3d7edb" },
  { x: 40, y: 78, fill: "#d7263d" },
  { x: 70, y: 76, fill: "#f7fbff" },
  { x: 98, y: 78, fill: "#f2c14e" },
  { x: 28, y: 96, fill: "#3d7edb" },
  { x: 56, y: 100, fill: "#d7263d" },
  { x: 84, y: 98, fill: "#f2c14e" },
  { x: 110, y: 100, fill: "#3dba6a" },
];

const BULB_COLORS = ["#d7263d", "#f2c14e", "#3dba6a", "#3d7edb"] as const;

const BULBS: readonly { x: number; y: number }[] = [
  { x: 58, y: 36 },
  { x: 74, y: 36 },
  { x: 46, y: 50 },
  { x: 66, y: 52 },
  { x: 88, y: 50 },
  { x: 36, y: 66 },
  { x: 58, y: 68 },
  { x: 80, y: 66 },
  { x: 100, y: 68 },
  { x: 26, y: 84 },
  { x: 48, y: 86 },
  { x: 70, y: 84 },
  { x: 92, y: 86 },
  { x: 114, y: 84 },
  { x: 18, y: 104 },
  { x: 40, y: 106 },
  { x: 62, y: 104 },
  { x: 84, y: 106 },
  { x: 106, y: 104 },
  { x: 124, y: 106 },
];

export function ChristmasTree() {
  return (
    <svg
      className="xmas-tree"
      viewBox="0 0 150 196"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      <g className="tree-star">
        <rect x="69" y="0" width="12" height="4" fill="#fff6cc" />
        <rect x="65" y="4" width="20" height="4" fill="#f2c14e" />
        <rect x="61" y="8" width="28" height="8" fill="#f2c14e" />
        <rect x="65" y="16" width="20" height="4" fill="#fff6cc" />
        <rect x="69" y="20" width="12" height="4" fill="#f2c14e" />
        <rect x="73" y="2" width="4" height="20" fill="#fff6cc" />
      </g>
      {TIERS.map((tier) => {
        const x = 75 - tier.width / 2;
        return (
          <g key={tier.y}>
            <rect x={x} y={tier.y} width={tier.width} height={tier.height} fill="#1f6b3a" />
            <rect x={x + 4} y={tier.y} width={tier.width - 8} height={4} fill="#2f8f4e" />
          </g>
        );
      })}
      <rect x="67" y="116" width="16" height="28" fill="#6b3a1f" />
      <rect x="63" y="140" width="24" height="6" fill="#5c3a1e" />
      {ORNAMENTS.map((ornament) => (
        <rect
          key={`${ornament.x}-${ornament.y}`}
          x={ornament.x}
          y={ornament.y}
          width={6}
          height={6}
          fill={ornament.fill}
        />
      ))}
      {BULBS.map((bulb, index) => (
        <rect
          key={`${bulb.x}-${bulb.y}`}
          className="tree-light"
          x={bulb.x}
          y={bulb.y}
          width={5}
          height={5}
          fill={BULB_COLORS[index % BULB_COLORS.length]}
          style={{ animationDelay: `${index * 0.12}s` }}
        />
      ))}
      <g>
        <rect x="16" y="156" width="30" height="24" fill="#d7263d" />
        <rect x="28" y="156" width="6" height="24" fill="#f2c14e" />
        <rect x="16" y="164" width="30" height="6" fill="#f2c14e" />
        <rect x="52" y="148" width="36" height="32" fill="#1f6b3a" />
        <rect x="66" y="148" width="8" height="32" fill="#d7263d" />
        <rect x="52" y="160" width="36" height="6" fill="#d7263d" />
        <rect x="96" y="160" width="28" height="20" fill="#3d7edb" />
        <rect x="106" y="160" width="6" height="20" fill="#f2c14e" />
        <rect x="96" y="166" width="28" height="6" fill="#f2c14e" />
      </g>
    </svg>
  );
}
