import type { ReactNode } from "react";

function Pine({
  x,
  y,
  dark = "#14502c",
  mid = "#1f6b3a",
}: {
  x: number;
  y: number;
  dark?: string;
  mid?: string;
}) {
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
          fill={index % 2 === 0 ? mid : dark}
        />
      ))}
      <rect x={x - 6} y={y - 16} width={12} height={18} fill="#6b3a1f" />
    </g>
  );
}

function Stars({
  points,
  fill = "#f7fbff",
}: {
  points: readonly [number, number, number][];
  fill?: string;
}) {
  return (
    <>
      {points.map(([x, y, size]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={size} height={size} fill={fill} />
      ))}
    </>
  );
}

const NIGHT_STARS: readonly [number, number, number][] = [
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

function SceneSvg({
  theme,
  children,
}: {
  theme: string;
  children: ReactNode;
}) {
  return (
    <svg
      className="scene theme-scene"
      data-scene={theme}
      viewBox="0 0 960 360"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      {children}
    </svg>
  );
}

function ChristmasScene() {
  return (
    <SceneSvg theme="christmas">
      <g>
        <rect x="150" y="36" width="36" height="8" fill="#f2c14e" />
        <rect x="142" y="44" width="52" height="28" fill="#f2c14e" />
        <rect x="150" y="72" width="36" height="8" fill="#f2c14e" />
        <rect x="162" y="52" width="8" height="8" fill="#e0b03a" />
        <rect x="178" y="62" width="6" height="6" fill="#e0b03a" />
      </g>
      <Stars points={NIGHT_STARS} />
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
    </SceneSvg>
  );
}

function WinterScene() {
  return (
    <SceneSvg theme="winter">
      <Stars points={NIGHT_STARS} fill="#e8f4ff" />
      <g>
        <rect x="790" y="28" width="28" height="8" fill="#d7e6f5" />
        <rect x="782" y="36" width="44" height="28" fill="#eef6ff" />
        <rect x="790" y="64" width="28" height="8" fill="#d7e6f5" />
        <rect x="804" y="44" width="8" height="8" fill="#b7cce0" />
      </g>
      <polygon
        fill="#16324f"
        points="0,268 0,188 80,188 80,160 170,160 170,196 280,196 280,148 380,148 380,184 500,184 500,156 620,156 620,190 760,190 760,164 960,164 960,268"
      />
      <Pine x={64} y={270} dark="#1a4a62" mid="#2a6a84" />
      <Pine x={148} y={282} dark="#163e54" mid="#245e78" />
      <Pine x={250} y={268} dark="#1a4a62" mid="#2a6a84" />
      <g>
        <rect x="430" y="168" width="10" height="100" fill="#5a4638" />
        <rect x="404" y="176" width="62" height="10" fill="#4a382c" />
        <rect x="392" y="188" width="86" height="8" fill="#d7e6f5" />
        <rect x="410" y="200" width="50" height="8" fill="#c5d8ea" />
      </g>
      <g>
        <rect x="620" y="188" width="150" height="12" fill="#8aa4bc" />
        <rect x="632" y="200" width="126" height="68" fill="#6d4a32" />
        <rect x="678" y="228" width="28" height="40" fill="#3d2a1c" />
        <rect x="688" y="246" width="6" height="6" fill="#f2c14e" />
        <rect className="window-glow" x="648" y="220" width="22" height="18" />
        <rect className="window-glow" x="722" y="220" width="22" height="18" />
        <rect x="668" y="156" width="14" height="32" fill="#4a382c" />
        <rect x="664" y="148" width="22" height="10" fill="#3a2a1e" />
      </g>
      <rect x="0" y="268" width="960" height="92" fill="#eef6ff" />
      <rect x="0" y="258" width="960" height="14" fill="#c5d8ea" />
      <rect x="300" y="278" width="220" height="18" fill="#d7e6f5" />
      <rect x="330" y="286" width="160" height="8" fill="#b7cce0" />
    </SceneSvg>
  );
}

function Blossom({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x + 18} y={y + 36} width="10" height="70" fill="#8a5a3a" />
      <rect x={x} y={y + 10} width="48" height="28" fill="#f4b8c8" />
      <rect x={x + 8} y={y} width="32" height="16" fill="#ffd0dc" />
      <rect x={x + 4} y={y + 28} width="40" height="16" fill="#e89aaf" />
      <rect x={x + 14} y={y + 8} width="6" height="6" fill="#fff4f7" />
      <rect x={x + 28} y={y + 18} width="6" height="6" fill="#fff4f7" />
    </g>
  );
}

function SpringScene() {
  return (
    <SceneSvg theme="spring">
      <rect x="0" y="0" width="960" height="220" fill="#9fd4f0" />
      <g>
        <rect x="120" y="36" width="70" height="16" fill="#f7fbff" />
        <rect x="136" y="24" width="42" height="16" fill="#f7fbff" />
        <rect x="620" y="48" width="84" height="16" fill="#f7fbff" />
        <rect x="640" y="36" width="48" height="16" fill="#eef8ff" />
      </g>
      <g>
        <rect x="800" y="28" width="36" height="8" fill="#ffe08a" />
        <rect x="792" y="36" width="52" height="28" fill="#ffd36a" />
        <rect x="800" y="64" width="36" height="8" fill="#ffe08a" />
      </g>
      <polygon fill="#7fbf6a" points="0,250 0,190 120,170 240,198 380,168 540,196 700,172 860,198 960,180 960,250" />
      <Blossom x={70} y={150} />
      <Blossom x={210} y={138} />
      <Blossom x={470} y={146} />
      <g>
        <rect x="640" y="176" width="150" height="12" fill="#f0c9a0" />
        <rect x="652" y="188" width="126" height="62" fill="#f7e2c8" />
        <rect x="698" y="214" width="26" height="36" fill="#c47a62" />
        <rect className="window-glow" x="668" y="206" width="22" height="18" />
        <rect className="window-glow" x="740" y="206" width="22" height="18" />
      </g>
      <rect x="0" y="248" width="960" height="112" fill="#8fce72" />
      <rect x="0" y="240" width="960" height="12" fill="#b6e08a" />
      <rect x="40" y="268" width="8" height="8" fill="#f4b8c8" />
      <rect x="90" y="286" width="8" height="8" fill="#ffe08a" />
      <rect x="180" y="274" width="8" height="8" fill="#f7fbff" />
      <rect x="340" y="292" width="8" height="8" fill="#f4b8c8" />
      <rect x="520" y="270" width="8" height="8" fill="#c9a0e8" />
      <rect x="760" y="284" width="8" height="8" fill="#ffe08a" />
    </SceneSvg>
  );
}

function SummerScene() {
  return (
    <SceneSvg theme="summer">
      <rect x="0" y="0" width="960" height="230" fill="#6ec4f0" />
      <g>
        <rect x="96" y="34" width="28" height="8" fill="#ffe27a" />
        <rect x="84" y="42" width="52" height="36" fill="#ffd24a" />
        <rect x="96" y="78" width="28" height="8" fill="#ffe27a" />
        <rect x="108" y="50" width="8" height="8" fill="#fff3bf" />
      </g>
      <g>
        <rect x="540" y="40" width="78" height="14" fill="#f7fbff" />
        <rect x="556" y="28" width="46" height="14" fill="#eef8ff" />
      </g>
      <polygon fill="#3f9a4a" points="0,248 0,196 140,176 280,206 430,170 590,200 760,174 960,198 960,248" />
      <g>
        <rect x="820" y="168" width="12" height="80" fill="#7a4b27" />
        <rect x="788" y="148" width="76" height="28" fill="#2f8f4e" />
        <rect x="800" y="132" width="52" height="22" fill="#3dba6a" />
        <rect x="808" y="120" width="36" height="16" fill="#2f8f4e" />
      </g>
      <g>
        <rect x="620" y="188" width="160" height="60" fill="#f2c14e" />
        <rect x="612" y="176" width="176" height="16" fill="#d7263d" />
        <rect x="680" y="214" width="28" height="34" fill="#7a4b27" />
        <rect className="window-glow" x="640" y="204" width="24" height="18" />
        <rect className="window-glow" x="728" y="204" width="24" height="18" />
      </g>
      <rect x="0" y="248" width="960" height="112" fill="#e8c56a" />
      <rect x="0" y="240" width="960" height="12" fill="#f2d48a" />
      <rect x="80" y="268" width="180" height="16" fill="#5eb0d8" />
      <rect x="96" y="276" width="148" height="8" fill="#7ec4e4" />
    </SceneSvg>
  );
}

function Maple({ x, y, fill }: { x: number; y: number; fill: string }) {
  return (
    <g>
      <rect x={x + 20} y={y + 40} width="10" height="68" fill="#6b3a1f" />
      <rect x={x} y={y + 12} width="52" height="28" fill={fill} />
      <rect x={x + 8} y={y} width="36" height="16" fill={fill} />
      <rect x={x + 6} y={y + 32} width="40" height="14" fill={fill} />
    </g>
  );
}

function FallScene() {
  return (
    <SceneSvg theme="fall">
      <rect x="0" y="0" width="960" height="220" fill="#f0b15a" />
      <g>
        <rect x="760" y="30" width="40" height="8" fill="#ffe08a" />
        <rect x="750" y="38" width="60" height="28" fill="#f2c14e" />
        <rect x="760" y="66" width="40" height="8" fill="#e0a020" />
      </g>
      <polygon fill="#8a3d24" points="0,250 0,188 130,168 270,196 420,160 580,192 740,166 960,190 960,250" />
      <Maple x={60} y={148} fill="#d7263d" />
      <Maple x={180} y={136} fill="#e07a2f" />
      <Maple x={430} y={142} fill="#c98412" />
      <Maple x={820} y={150} fill="#8e1224" />
      <g>
        <rect x="600" y="196" width="36" height="28" fill="#e07a2f" />
        <rect x="610" y="188" width="16" height="10" fill="#3d6b2a" />
        <rect x="648" y="204" width="28" height="22" fill="#c98412" />
        <rect x="656" y="196" width="12" height="10" fill="#3d6b2a" />
        <rect x="700" y="188" width="90" height="50" fill="#7a4b27" />
        <rect x="692" y="176" width="106" height="14" fill="#8e1224" />
        <rect x="732" y="210" width="22" height="28" fill="#3d2414" />
      </g>
      <rect x="0" y="248" width="960" height="112" fill="#c98412" />
      <rect x="0" y="240" width="960" height="12" fill="#e0a020" />
      <rect x="40" y="270" width="10" height="6" fill="#d7263d" />
      <rect x="120" y="286" width="10" height="6" fill="#e07a2f" />
      <rect x="300" y="274" width="10" height="6" fill="#8e1224" />
      <rect x="510" y="290" width="10" height="6" fill="#f2c14e" />
    </SceneSvg>
  );
}

function Firework({
  x,
  y,
  color,
}: {
  x: number;
  y: number;
  color: string;
}) {
  return (
    <g>
      <rect x={x} y={y} width="8" height="8" fill="#f7fbff" />
      <rect x={x - 16} y={y} width="8" height="8" fill={color} />
      <rect x={x + 16} y={y} width="8" height="8" fill={color} />
      <rect x={x} y={y - 16} width="8" height="8" fill={color} />
      <rect x={x} y={y + 16} width="8" height="8" fill={color} />
      <rect x={x - 12} y={y - 12} width="8" height="8" fill="#f2c14e" />
      <rect x={x + 12} y={y - 12} width="8" height="8" fill="#f2c14e" />
      <rect x={x - 12} y={y + 12} width="8" height="8" fill="#d7263d" />
      <rect x={x + 12} y={y + 12} width="8" height="8" fill="#3d7edb" />
      <rect x={x - 28} y={y} width="6" height="6" fill="#f2c14e" />
      <rect x={x + 28} y={y} width="6" height="6" fill="#f2c14e" />
      <rect x={x} y={y - 28} width="6" height="6" fill="#f7fbff" />
      <rect x={x} y={y + 28} width="6" height="6" fill="#f7fbff" />
    </g>
  );
}

function NewYearScene() {
  return (
    <SceneSvg theme="new-year">
      <Stars points={NIGHT_STARS} fill="#f2c14e" />
      <Firework x={120} y={88} color="#f2c14e" />
      <Firework x={470} y={118} color="#d7263d" />
      <Firework x={800} y={78} color="#3d7edb" />
      <g>
        <rect x="40" y="168" width="70" height="100" fill="#123056" />
        <rect x="120" y="140" width="54" height="128" fill="#0c2340" />
        <rect x="186" y="156" width="80" height="112" fill="#163a66" />
        <rect x="280" y="120" width="48" height="148" fill="#0c2340" />
        <rect x="340" y="148" width="90" height="120" fill="#123056" />
        <rect x="700" y="136" width="64" height="132" fill="#0c2340" />
        <rect x="776" y="160" width="86" height="108" fill="#163a66" />
        <rect x="874" y="148" width="50" height="120" fill="#123056" />
        <rect x="56" y="184" width="10" height="10" fill="#f2c14e" />
        <rect x="76" y="204" width="10" height="10" fill="#f2c14e" />
        <rect x="136" y="160" width="10" height="10" fill="#f7fbff" />
        <rect x="300" y="140" width="10" height="10" fill="#f2c14e" />
        <rect x="720" y="156" width="10" height="10" fill="#f2c14e" />
        <rect x="800" y="180" width="10" height="10" fill="#f7fbff" />
      </g>
      <rect x="0" y="268" width="960" height="92" fill="#0a1830" />
      <rect x="0" y="260" width="960" height="12" fill="#1a3358" />
    </SceneSvg>
  );
}

function Heart({ x, y, fill }: { x: number; y: number; fill: string }) {
  return (
    <g>
      <rect x={x + 4} y={y} width="8" height="6" fill={fill} />
      <rect x={x + 16} y={y} width="8" height="6" fill={fill} />
      <rect x={x} y={y + 6} width="28" height="8" fill={fill} />
      <rect x={x + 4} y={y + 14} width="20" height="6" fill={fill} />
      <rect x={x + 8} y={y + 20} width="12" height="6" fill={fill} />
      <rect x={x + 12} y={y + 26} width="4" height="4" fill={fill} />
    </g>
  );
}

function ValentinesScene() {
  return (
    <SceneSvg theme="valentines">
      <rect x="0" y="0" width="960" height="230" fill="#f4b8c8" />
      <Heart x={120} y={36} fill="#d7263d" />
      <Heart x={780} y={48} fill="#8e1224" />
      <g>
        <rect x="430" y="28" width="36" height="8" fill="#fff4f0" />
        <rect x="422" y="36" width="52" height="28" fill="#ffe8e4" />
        <rect x="430" y="64" width="36" height="8" fill="#fff4f0" />
      </g>
      <polygon fill="#c47a8a" points="0,250 0,196 160,176 320,204 500,170 700,200 960,178 960,250" />
      <g transform="translate(760 118) scale(1.35)">
        <Blossom x={0} y={0} />
      </g>
      <Heart x={860} y={168} fill="#d7263d" />
      <g>
        <rect x="600" y="176" width="160" height="14" fill="#d7263d" />
        <rect x="612" y="190" width="136" height="60" fill="#fff4f0" />
        <rect x="666" y="214" width="26" height="36" fill="#8e1224" />
        <rect className="window-glow" x="628" y="206" width="24" height="18" />
        <rect className="window-glow" x="708" y="206" width="24" height="18" />
      </g>
      <rect x="0" y="248" width="960" height="112" fill="#f7d6c8" />
      <rect x="0" y="240" width="960" height="12" fill="#f4b8c8" />
      <Heart x={80} y={268} fill="#d7263d" />
      <Heart x={860} y={276} fill="#8e1224" />
    </SceneSvg>
  );
}

function Pumpkin({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x + 10} y={y} width="8" height="8" fill="#3d6b2a" />
      <rect x={x} y={y + 8} width="32" height="22" fill="#e07a2f" />
      <rect x={x + 4} y={y + 12} width="6" height="6" fill="#1b1420" />
      <rect x={x + 20} y={y + 12} width="6" height="6" fill="#1b1420" />
      <rect x={x + 10} y={y + 22} width="12" height="4" fill="#1b1420" />
    </g>
  );
}

function HalloweenScene() {
  return (
    <SceneSvg theme="halloween">
      <Stars points={NIGHT_STARS} fill="#f2c14e" />
      <g>
        <rect x="812" y="78" width="36" height="8" fill="#f2c14e" />
        <rect x="800" y="86" width="60" height="36" fill="#ffe08a" />
        <rect x="812" y="122" width="36" height="8" fill="#f2c14e" />
        <rect x="818" y="96" width="10" height="10" fill="#e0b03a" />
        <rect x="838" y="108" width="8" height="8" fill="#c98412" />
        <rect x="826" y="112" width="6" height="6" fill="#e0b03a" />
      </g>
      <polygon
        fill="#2a1840"
        points="0,268 0,196 90,196 90,168 180,168 180,198 300,198 300,156 400,156 400,188 540,188 540,164 700,164 700,194 860,194 860,170 960,170 960,268"
      />
      <g>
        <rect x="70" y="150" width="12" height="118" fill="#3d2414" />
        <rect x="40" y="168" width="72" height="10" fill="#3d2414" />
        <rect x="48" y="148" width="56" height="10" fill="#2a1840" />
        <rect x="210" y="168" width="10" height="100" fill="#3d2414" />
        <rect x="188" y="180" width="54" height="8" fill="#3d2414" />
      </g>
      <g>
        <rect x="600" y="176" width="170" height="14" fill="#5a2d82" />
        <rect x="616" y="190" width="138" height="78" fill="#3d2414" />
        <rect x="668" y="228" width="28" height="40" fill="#1b1420" />
        <rect className="window-glow" x="632" y="210" width="24" height="18" />
        <rect className="window-glow" x="716" y="210" width="24" height="18" />
      </g>
      <Pumpkin x={430} y={228} />
      <Pumpkin x={500} y={236} />
      <rect x="0" y="268" width="960" height="92" fill="#1a1028" />
      <rect x="0" y="258" width="960" height="14" fill="#3a2458" />
    </SceneSvg>
  );
}

export function ThemeScenes() {
  return (
    <>
      <WinterScene />
      <SpringScene />
      <SummerScene />
      <FallScene />
      <NewYearScene />
      <ValentinesScene />
      <HalloweenScene />
      <ChristmasScene />
    </>
  );
}
