import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  continueRender,
  delayRender,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { baseTheme, CLAMP } from "./theme";
import data from "./data.json";

/* Local font, no network in render */
const loadFont = () => {
  const handle = delayRender("Loading Inter");
  const face = new FontFace("Inter", `url(${staticFile("fonts/Inter-var.woff2")})`, {
    weight: "500 800",
    style: "normal",
  });
  face
    .load()
    .then((f) => {
      document.fonts.add(f);
      continueRender(handle);
    })
    .catch(() => continueRender(handle));
};
loadFont();

type Char = {
  name: string; skin: string; hair: string; hairStyle: string;
  clothes: string; pants: string; accessory: string;
  beard?: boolean; mustache?: boolean; small?: boolean;
};
type SceneDef = { start: number; end: number; object: string; para: number };
type StoryDef = {
  id: string; title: string; audio: string; backdrop: string;
  hero: string; accent: string; bg: string; bg2: string; ground: string; ink: string;
  main: Char; second: Char; duration: number;
  captions: [number, number, string][]; scenes: SceneDef[];
};
const STORIES = data as unknown as Record<string, StoryDef>;
export const storyDurationFrames = (id: string, fps: number) =>
  Math.round(STORIES[id].duration * fps);

/* ---------- Entrance: spring, 2-3 properties together (rules 1-3) ---------- */
const Entrance: React.FC<{ delay?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
  delay = 0, children, style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config: baseTheme.spring.smooth });
  return (
    <div
      style={{
        opacity: p,
        transform: `translateY(${interpolate(p, [0, 1], [46, 0], CLAMP)}px) scale(${interpolate(p, [0, 1], [0.93, 1], CLAMP)})`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/* ---------- Layer 1: background mesh, never flat (rule 5) ---------- */
const BgMesh: React.FC<{ s: StoryDef }> = ({ s }) => {
  const frame = useCurrentFrame();
  const d1 = Math.sin(frame / 55) * 50;
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at ${18 + d1 / 12}% 8%, ${s.hero}40, transparent 42%), radial-gradient(circle at 88% 92%, ${s.accent}33, transparent 46%), linear-gradient(180deg, ${s.bg} 0%, ${s.bg2} 58%, ${s.ground} 100%)`,
      }}
    />
  );
};

/* ---------- Layer 4/5: grade, grain, vignette ---------- */
const Grade: React.FC<{ s: StoryDef }> = ({ s }) => (
  <AbsoluteFill
    style={{
      pointerEvents: "none",
      background: `radial-gradient(ellipse at center, transparent 56%, rgba(0,0,0,0.24) 100%), linear-gradient(180deg, rgba(0,0,0,0.10), transparent 28%, transparent 72%, rgba(0,0,0,0.20))`,
      boxShadow: `inset 0 0 0 9999px ${s.hero}12`,
    }}
  />
);
const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        backgroundImage: `url(${staticFile("fb-storytelling/grain.png")})`,
        backgroundSize: "256px",
        backgroundPosition: `${(Math.floor(frame / 6) * 37) % 256}px ${(Math.floor(frame / 6) * 53) % 256}px`,
        opacity: 0.032,
      }}
    />
  );
};
/* ---------- Animated flat character ---------- */
const Character: React.FC<{ c: Char; s: StoryDef; phase?: number; flip?: boolean }> = ({ c, s, phase = 0, flip }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps + phase;
  const bob = Math.sin(t * 2.2) * 6; // idle breathing (rule 7)
  const armSwing = Math.sin(t * 2.6) * 22;
  const armWave = Math.sin(t * 3.4) * 14 - 18;
  const legSwing = Math.sin(t * 3.0) * 13;
  const blink = Math.sin(t * 0.9) > 0.97 ? 0.12 : 1;
  const mouth = 3 + Math.abs(Math.sin(t * 5.2)) * 5;
  const breathe = 1 + Math.sin(frame / 22 + phase * 10) * 0.012;
  return (
    <svg width={380} height={640} viewBox="0 0 380 640" style={{ transform: `${flip ? "scaleX(-1) " : ""}scale(${breathe})`, overflow: "visible" }}>
      {/* legs */}
      <g transform={`rotate(${legSwing} 165 430)`}><rect x={140} y={420} width={46} height={180} rx={20} fill={c.pants} /><rect x={132} y={592} width={66} height={26} rx={12} fill="#22252D" /></g>
      <g transform={`rotate(${-legSwing} 215 430)`}><rect x={194} y={420} width={46} height={180} rx={20} fill={c.pants} opacity={0.88} /><rect x={188} y={592} width={66} height={26} rx={12} fill="#22252D" /></g>
      {/* back arm */}
      <g transform={`rotate(${armSwing} 118 270)`}><rect x={96} y={258} width={42} height={185} rx={21} fill={c.clothes} opacity={0.85} /><circle cx={117} cy={452} r={24} fill={c.skin} /></g>
      {/* torso */}
      <g transform={`translate(0 ${bob * 0.4})`}>
        <rect x={112} y={238} width={156} height={212} rx={46} fill={c.clothes} />
        {c.accessory === "apron" && <path d="M140 270 h100 l14 180 h-128 z" fill="#FFFFFF" opacity={0.92} />}
        {c.accessory === "vest" && <><rect x={128} y={250} width={46} height={190} fill="#FFD23F" /><rect x={206} y={250} width={46} height={190} fill="#FFD23F" /></>}
        {c.accessory === "scarf" && <rect x={138} y={226} width={104} height={34} rx={16} fill={s.hero} />}
        {c.accessory === "keys" && (
          <g transform={`translate(262 430) rotate(${Math.sin(t * 4) * 10})`}>
            <circle cx={0} cy={0} r={20} fill="none" stroke="#D9D9D9" strokeWidth={7} />
            <rect x={-6} y={16} width={12} height={44} fill="#F2B705" /><rect x={12} y={14} width={10} height={36} fill="#C0C0C0" />
          </g>
        )}
        {/* front arm gestures toward the object */}
        <g transform={`rotate(${armWave} 262 270)`}><rect x={242} y={258} width={42} height={185} rx={21} fill={c.clothes} /><circle cx={263} cy={452} r={24} fill={c.skin} /></g>
        {/* head */}
        <g transform={`translate(0 ${bob})`}>
          <circle cx={190} cy={160} r={82} fill={c.skin} />
          {c.hairStyle === "bun" && <><path d="M108 160 a82 82 0 0 1 164 0 l0 -26 a82 60 0 0 0 -164 0 z" fill={c.hair} /><circle cx={190} cy={66} r={34} fill={c.hair} /></>}
          {c.hairStyle === "curly" && <>{[[-58, -30], [-30, -62], [8, -70], [46, -54], [66, -18], [-70, 8], [72, 16]].map(([dx, dy], i) => <circle key={i} cx={190 + dx} cy={150 + dy} r={36} fill={c.hair} />)}</>}
          {c.hairStyle === "braid" && <><path d="M108 158 a82 82 0 0 1 164 0 l0 -30 a82 58 0 0 0 -164 0 z" fill={c.hair} /><path d="M262 170 q34 90 6 190" stroke={c.hair} strokeWidth={30} fill="none" strokeLinecap="round" /></>}
          {c.hairStyle === "ponytail" && <><path d="M108 158 a82 82 0 0 1 164 0 l0 -30 a82 58 0 0 0 -164 0 z" fill={c.hair} /><path d="M258 118 q58 70 30 190" stroke={c.hair} strokeWidth={34} fill="none" strokeLinecap="round" /></>}
          {c.hairStyle === "short" && <path d="M110 152 a80 80 0 0 1 160 0 l0 -34 a80 54 0 0 0 -160 0 z" fill={c.hair} />}
          {c.hairStyle === "cap" && <><path d="M104 140 a86 70 0 0 1 172 0 z" fill={s.accent} /><rect x={96} y={132} width={188} height={22} rx={11} fill={s.accent} /></>}
          {c.accessory === "souwester" && <><path d="M100 138 a90 72 0 0 1 180 0 z" fill={s.hero} /><rect x={82} y={130} width={216} height={24} rx={12} fill={s.hero} /></>}
          {c.beard && <path d="M128 196 q62 74 124 0 q-8 76 -62 82 q-54 -6 -62 -82" fill={c.hair} />}
          {c.mustache && <rect x={152} y={206} width={76} height={16} rx={8} fill={c.hair} />}
          <ellipse cx={158} cy={164} rx={9} ry={11 * blink} fill="#1E2430" />
          <ellipse cx={222} cy={164} rx={9} ry={11 * blink} fill="#1E2430" />
          <path d="M140 138 q18 -10 36 -2 M204 136 q18 -8 36 2" stroke="#1E2430" strokeWidth={6} fill="none" strokeLinecap="round" />
          <ellipse cx={190} cy={206} rx={17} ry={mouth} fill="#7A3B2E" />
          <circle cx={132} cy={192} r={13} fill="#F2A49A" opacity={0.55} />
          <circle cx={248} cy={192} r={13} fill="#F2A49A" opacity={0.55} />
          {c.accessory === "glasses" && <g fill="none" stroke="#1E2430" strokeWidth={6}><circle cx={158} cy={164} r={30} /><circle cx={222} cy={164} r={30} /><path d="M188 164 h4" /></g>}
        </g>
      </g>
    </svg>
  );
};

/* ---------- Supporting story objects ---------- */
const ObjectIcon: React.FC<{ kind: string; s: StoryDef }> = ({ kind, s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const float = Math.sin(t * 1.8) * 10;
  const glow = 0.55 + Math.sin(t * 3) * 0.2;
  const H = s.hero, A = s.accent;
  const common = { transform: `translateY(${float}px)` } as React.CSSProperties;
  const svg = (children: React.ReactNode) => (
    <svg width={520} height={520} viewBox="0 0 520 520" style={{ ...common, overflow: "visible" }}>{children}</svg>
  );
  switch (kind) {
    case "bus": return svg(<><rect x={40} y={150} width={440} height={230} rx={44} fill={A} /><rect x={40} y={292} width={440} height={34} fill={H} />{[0, 1, 2, 3].map((i) => <rect key={i} x={72 + i * 104} y={182} width={82} height={82} rx={14} fill="#FFE9B8" />)}<rect x={168} y={104} width={184} height={42} rx={10} fill="#10182B" /><circle cx={140} cy={404} r={52} fill="#1B2030" /><circle cx={140} cy={404} r={24} fill="#C7D2DE" /><circle cx={386} cy={404} r={52} fill="#1B2030" /><circle cx={386} cy={404} r={24} fill="#C7D2DE" /><circle cx={486} cy={330} r={20} fill={H} opacity={glow} /></>);
    case "seat": return svg(<><rect x={130} y={110} width={260} height={240} rx={36} fill={A} /><rect x={104} y={330} width={312} height={74} rx={30} fill={H} /><rect x={150} y={404} width={34} height={80} fill="#334155" /><rect x={336} y={404} width={34} height={80} fill="#334155" /></>);
    case "coin": return svg(<><circle cx={260} cy={260} r={168} fill={H} /><circle cx={260} cy={260} r={132} fill="none" stroke="#FFF3C4" strokeWidth={14} /><text x={260} y={318} textAnchor="middle" fontSize={150} fontWeight={800} fill="#7A4A00" fontFamily="Inter">$</text></>);
    case "cocoa": return svg(<><path d="M140 210 h240 l-24 220 h-192 z" fill={H} /><path d="M380 250 q92 24 0 110" fill="none" stroke={H} strokeWidth={30} /><ellipse cx={260} cy={210} rx={120} ry={26} fill="#6B3A24" />{[200, 260, 320].map((x, i) => <path key={i} d={`M${x} 168 q${Math.sin(t * 3 + i) * 18} -44 0 -88`} stroke="#FFFFFF" strokeWidth={13} fill="none" strokeLinecap="round" opacity={0.8} />)}</>);
    case "bench": return svg(<>{[0, 1, 2].map((i) => <rect key={i} x={70} y={200 + i * 52} width={380} height={34} rx={14} fill={A} />)}<rect x={96} y={368} width={36} height={110} fill="#334155" /><rect x={388} y={368} width={36} height={110} fill="#334155" /><rect x={70} y={330} width={380} height={30} rx={12} fill={H} /></>);
    case "notice": case "letter": case "card": case "note": return svg(<><g transform={`rotate(${Math.sin(t * 1.6) * 3} 260 260)`}><rect x={110} y={90} width={300} height={360} rx={18} fill="#FFFDF4" />{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={150} y={150 + i * 52} width={kind === "card" && i === 4 ? 90 : 220 - (i % 3) * 36} height={20} rx={10} fill={i === 0 ? H : "#B9C2CE"} />)}{kind === "card" && <rect x={150} y={358} width={220} height={6} fill={A} />}</g></>);
    case "cookie": return svg(<><circle cx={260} cy={260} r={172} fill="#D9A05B" />{[[190, 190], [300, 170], [350, 280], [230, 330], [160, 300], [310, 370]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={24} fill="#6B3A24" />)}<path d="M140 150 a172 172 0 0 1 220 -60" stroke="#FFF0D6" strokeWidth={18} fill="none" strokeLinecap="round" opacity={0.7} /></>);
    case "oven": return svg(<><rect x={90} y={110} width={340} height={330} rx={28} fill="#8A4B2F" /><rect x={126} y={196} width={268} height={190} rx={20} fill="#2B1A12" /><rect x={126} y={196} width={268} height={190} rx={20} fill={H} opacity={glow * 0.55} />{[0, 1, 2, 3].map((i) => <circle key={i} cx={150 + i * 74} cy={150} r={17} fill="#FFF3E0" />)}<rect x={150} y={318} width={220} height={20} rx={10} fill="#D9A05B" /></>);
    case "keys": return svg(<><circle cx={210} cy={190} r={92} fill="none" stroke="#C7D2DE" strokeWidth={26} /><g transform={`rotate(${Math.sin(t * 3) * 8} 280 280)`}><rect x={258} y={258} width={34} height={190} rx={14} fill={H} /><rect x={292} y={392} width={52} height={28} fill={H} /><rect x={292} y={330} width={40} height={26} fill={H} /></g><rect x={330} y={270} width={26} height={150} rx={12} fill="#C7D2DE" transform="rotate(18 343 345)" /></>);
    case "box": return svg(<><rect x={90} y={210} width={340} height={220} rx={18} fill="#A9714B" /><rect x={70} y={168} width={380} height={64} rx={16} fill="#8A5A38" /><rect x={238} y={168} width={44} height={262} fill={H} /></>);
    case "spoon": return svg(<><ellipse cx={260} cy={170} rx={86} ry={112} fill="#C7D2DE" /><rect x={242} y={262} width={36} height={210} rx={18} fill="#AEBBC9" /><ellipse cx={260} cy={170} rx={54} ry={78} fill="#E8EEF4" /></>);
    case "shop": case "shelf": return svg(<>{[150, 270, 390].map((y, r) => <g key={r}><rect x={60} y={y + 66} width={400} height={22} fill="#8A5A38" />{[0, 1, 2, 3].map((i) => <rect key={i} x={86 + i * 102} y={y - 8} width={64} height={74} rx={12} fill={i % 2 ? A : H} />)}</g>)}</>);
    case "receipt": return svg(<><path d="M150 70 h220 v380 l-28 -22 l-28 22 l-28 -22 l-28 22 l-28 -22 l-28 22 l-26 -22 z" fill="#FFFDF4" />{[0, 1, 2, 3].map((i) => <rect key={i} x={186} y={130 + i * 48} width={148 - (i % 2) * 40} height={18} rx={9} fill="#B9C2CE" />)}<text x={260} y={398} textAnchor="middle" fontSize={54} fontWeight={800} fill={H} fontFamily="Inter">$118</text></>);
    case "cart": return svg(<><path d="M90 150 h50 l42 220 h240 l34 -170 H150" fill="none" stroke={A} strokeWidth={26} strokeLinejoin="round" />{[0, 1, 2].map((i) => <path key={i} d={`M${190 + i * 70} 210 l14 140`} stroke={A} strokeWidth={12} />)}<circle cx={200} cy={430} r={30} fill="#334155" /><circle cx={390} cy={430} r={30} fill="#334155" /><rect x={205} y={118} width={90} height={86} rx={14} fill={H} /><circle cx={350} cy={160} r={46} fill={A} /></>);
    case "list": return svg(<><rect x={130} y={70} width={260} height={390} rx={20} fill="#FFFDF4" /><rect x={205} y={44} width={110} height={52} rx={16} fill={A} />{[0, 1, 2, 3, 4].map((i) => <g key={i}><rect x={168} y={140 + i * 60} width={34} height={34} rx={8} fill="none" stroke={A} strokeWidth={8} />{i < 3 && <path d={`M174 ${156 + i * 60} l12 12 l22 -26`} stroke={H} strokeWidth={10} fill="none" strokeLinecap="round" />}<rect x={222} y={148 + i * 60} width={128 - (i % 3) * 24} height={18} rx={9} fill="#B9C2CE" /></g>)}</>);
    case "soup": return svg(<><path d="M90 240 h340 q-16 170 -170 170 q-154 0 -170 -170" fill={A} /><ellipse cx={260} cy={240} rx={170} ry={34} fill="#F2A65A" /><rect x={60} y={224} width={400} height={26} rx={13} fill="#334155" />{[200, 260, 320].map((x, i) => <path key={i} d={`M${x} 196 q${Math.sin(t * 3 + i) * 16} -40 0 -80`} stroke="#FFFFFF" strokeWidth={12} fill="none" strokeLinecap="round" opacity={0.85} />)}</>);
    case "bike": return svg(<><circle cx={150} cy={380} r={84} fill="none" stroke="#334155" strokeWidth={18} /><circle cx={380} cy={380} r={84} fill="none" stroke="#334155" strokeWidth={18} /><path d="M150 380 L250 240 L380 380 L215 380 L285 240 M250 240 h-52 M285 240 l24 -44 h44" fill="none" stroke={H} strokeWidth={20} strokeLinejoin="round" strokeLinecap="round" /></>);
    case "bag": return svg(<><path d="M140 190 h240 l26 260 h-292 z" fill={H} /><path d="M200 190 q60 -110 120 0" fill="none" stroke={A} strokeWidth={24} /><circle cx={215} cy={150} r={42} fill={A} /><rect x={285} y={92} width={54} height={110} rx={14} fill="#FFF3E0" /></>);
    case "lighthouse": return svg(<><path d="M218 450 L242 170 h56 l24 280 z" fill="#F8FAFC" /><path d="M232 330 h76 l8 74 h-92 z M240 218 h60 l6 62 h-72 z" fill={H} /><rect x={228} y={116} width={84} height={58} rx={10} fill="#1E293B" /><circle cx={270} cy={145} r={24} fill="#FFE9A8" opacity={glow} /><path d={`M294 145 L500 ${96 + Math.sin(t * 1.4) * 60} L500 ${210 + Math.sin(t * 1.4) * 60} z`} fill="#FFE9A8" opacity={0.35} /><path d={`M246 145 L30 ${100 - Math.sin(t * 1.4) * 50} L30 ${205 - Math.sin(t * 1.4) * 50} z`} fill="#FFE9A8" opacity={0.22} /><rect x={214} y={92} width={112} height={26} rx={12} fill={H} /></>);
    case "lantern": return svg(<><circle cx={260} cy={270} r={150} fill={H} opacity={glow * 0.35} /><rect x={196} y={150} width={128} height={230} rx={26} fill="#1E293B" /><rect x={216} y={178} width={88} height={160} rx={18} fill="#FFE9A8" opacity={glow} /><path d="M216 150 q44 -76 88 0" fill="none" stroke="#1E293B" strokeWidth={18} /><rect x={182} y={380} width={156} height={30} rx={14} fill="#1E293B" /></>);
    case "boat": return svg(<><g transform={`rotate(${Math.sin(t * 1.8) * 4} 260 330)`}><path d="M80 330 h360 l-58 96 H150 z" fill={H} /><rect x={238} y={150} width={20} height={184} fill="#8A5A38" /><path d="M262 160 L400 322 H262 z" fill="#FFF7E0" /><path d="M232 190 L130 322 h102 z" fill={A} /></g>{[0, 1, 2].map((i) => <path key={i} d={`M${40 + i * 30} ${452 + i * 4} q60 -34 120 0 q60 34 120 0 q60 -34 120 0`} stroke={A} strokeWidth={14} fill="none" strokeLinecap="round" opacity={0.8} />)}</>);
    case "stairs": return svg(<>{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={70 + i * 76} y={400 - i * 72} width={150} height={34} rx={10} fill={i % 2 ? A : H} />)}<path d="M84 380 L452 84" stroke="#C7D2DE" strokeWidth={16} strokeLinecap="round" /></>);
    case "fog": case "snow": return svg(<>{Array.from({ length: 26 }).map((_, i) => { const x = (i * 83 + Math.sin(t + i) * 24 + 520) % 520; const y = (i * 61 + t * (kind === "snow" ? 46 : 12)) % 520; return kind === "snow" ? <circle key={i} cx={x} cy={y} r={6 + (i % 4) * 3} fill="#FFFFFF" opacity={0.9} /> : <ellipse key={i} cx={x} cy={140 + (i % 6) * 58} rx={86} ry={30} fill="#E2E8F0" opacity={0.34} />; })}</>);
    case "pier": return svg(<>{[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={50 + i * 74} y={300} width={58} height={26} fill="#8A5A38" />)}<rect x={40} y={326} width={440} height={24} fill="#6B4429" />{[90, 240, 390].map((x, i) => <g key={i}><rect x={x} y={350} width={26} height={120} fill="#5C3A22" /><circle cx={x + 13} cy={262} r={26} fill="#FFE9A8" opacity={glow} /><rect x={x + 4} y={286} width={18} height={44} fill="#1E293B" /></g>)}</>);
    case "trophy": return svg(<><path d="M170 90 h180 v110 q0 110 -90 110 q-90 0 -90 -110 z" fill={H} /><path d="M170 120 q-96 6 -70 84 q20 62 92 54 M350 120 q96 6 70 84 q-20 62 -92 54" fill="none" stroke={H} strokeWidth={26} /><rect x={238} y={306} width={44} height={70} fill="#D99A06" /><rect x={176} y={376} width={168} height={44} rx={12} fill="#5C3A22" /><path d="M260 150 l17 36 l39 5 l-28 27 l7 39 l-35 -19 l-35 19 l7 -39 l-28 -27 l39 -5 z" fill="#FFF3C4" /></>);
    case "project": return svg(<><rect x={110} y={150} width={300} height={270} rx={20} fill="#FFFDF4" /><circle cx={260} cy={280} r={72} fill={A} /><ellipse cx={260} cy={280} rx={150} ry={52} fill="none" stroke={H} strokeWidth={14} transform={`rotate(-18 260 280)`} /><circle cx={392} cy={222} r={24} fill={H} /><rect x={180} y={420} width={160} height={26} rx={12} fill="#8A5A38" /></>);
    case "school": return svg(<><rect x={90} y={190} width={340} height={250} fill="#FFF3E0" /><path d="M70 196 L260 84 L450 196 z" fill={A} /><rect x={226} y={310} width={68} height={130} fill="#5C3A22" />{[130, 330].map((x) => <rect key={x} x={x} y={240} width={62} height={62} fill="#BFE3F2" />)}<rect x={252} y={40} width={14} height={70} fill="#334155" /><path d="M266 42 h76 l-18 22 l18 22 h-76 z" fill={H} /></>);
    case "sunset": return svg(<><circle cx={260} cy={300} r={118} fill={H} opacity={glow} /><path d="M30 420 q120 -90 240 -30 q120 -70 220 10 v80 H30 z" fill={A} opacity={0.85} /><path d="M120 420 v-110 M120 350 q-52 -8 -58 -58 M120 330 q52 -16 54 -66" stroke="#2E7D4F" strokeWidth={30} fill="none" strokeLinecap="round" /></>);
    case "heart": return svg(<><path d={`M260 ${430 + Math.sin(t * 3) * 6} C120 330 92 240 92 176 C92 104 148 66 202 66 C234 66 254 84 260 104 C266 84 286 66 318 66 C372 66 428 104 428 176 C428 240 400 330 260 430`} fill={H} /></>);
    case "people": return svg(<>{[130, 260, 390].map((x, i) => <g key={i} transform={`translate(0 ${Math.sin(t * 2.4 + i * 1.6) * 9})`}><circle cx={x} cy={210} r={52} fill={["#C68863", "#7A4A2B", "#E8B48C"][i]} /><path d={`M${x - 62} 440 q0 -150 62 -150 q62 0 62 150 z`} fill={i === 1 ? H : A} /></g>)}</>);
    default: return svg(<circle cx={260} cy={260} r={140} fill={H} opacity={glow} />);
  }
};

/* ---------- Illustrated backdrop variants (asset layer) ---------- */
const Backdrop: React.FC<{ s: StoryDef; variant: number }> = ({ s, variant }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const drift = Math.sin(t * 0.5) * 14;
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
      {s.backdrop === "city" && <>
        <circle cx={880} cy={300} r={62} fill="#F8FAFC" opacity={0.9} />
        {[0, 1, 2, 3, 4].map((i) => { const x = -40 + i * 230 + drift * (i % 2 ? 1 : -0.5); const h = 560 + ((i * 173 + variant * 97) % 430); return <g key={i}><rect x={x} y={1460 - h} width={205} height={h} fill={i % 2 ? "#16294D" : "#1D3A66"} />{Array.from({ length: 12 }).map((_, j) => <rect key={j} x={x + 26 + (j % 3) * 58} y={1460 - h + 44 + Math.floor(j / 3) * 96} width={32} height={42} fill={(j + i + variant) % 3 ? "#FFDC8C" : "#35507A"} opacity={0.92} />)}</g>; })}
        <rect x={0} y={1460} width={1080} height={460} fill={s.ground} /><rect x={0} y={1460} width={1080} height={54} fill="#EAF2FA" />
        {Array.from({ length: 18 }).map((_, i) => <circle key={i} cx={(i * 149 + Math.sin(t + i) * 30 + t * 22) % 1080} cy={(i * 197 + t * 130) % 1500} r={4 + (i % 4)} fill="#FFFFFF" opacity={0.9} />)}
      </>}
      {s.backdrop === "bakery" && <>
        <circle cx={890} cy={300} r={84} fill="#FFD98A" />
        <path d="M0 1180 q270 -150 540 -40 q270 -110 540 10 v770 H0 z" fill="#D98E63" opacity={0.55} />
        <rect x={90} y={760} width={900} height={700} rx={36} fill="#C97B57" />
        <path d="M60 790 L540 600 L1020 790 z" fill="#8A4B2F" />
        {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${110 + i * 150} 790 h130 l-18 92 h-94 z`} fill={i % 2 ? s.accent : "#FFF3E0"} />)}
        <rect x={150} y={980} width={300} height={300} rx={24} fill="#BFE3F2" /><rect x={630} y={980} width={300} height={300} rx={24} fill="#FFE9B8" />
        <rect x={472} y={1020} width={136} height={440} rx={20} fill={s.accent} />
        <rect x={0} y={1460} width={1080} height={460} fill={s.ground} />
      </>}
      {s.backdrop === "market" && <>
        <rect x={0} y={620} width={1080} height={840} fill="#FDF3D8" opacity={0.72} />
        {[760, 1010, 1260].map((y, r) => <g key={r}><rect x={50} y={y + 120} width={980} height={26} fill="#8A5A38" />{Array.from({ length: 8 }).map((_, i) => <rect key={i} x={76 + i * 122} y={y + ((i + r + variant) % 3) * 8} width={84} height={112} rx={16} fill={[s.hero, s.accent, "#F2C14E", "#E4572E"][(i + r) % 4]} opacity={0.92} />)}</g>)}
        <rect x={0} y={1460} width={1080} height={460} fill={s.ground} />
        {[0, 1, 2, 3].map((i) => <circle key={i} cx={150 + i * 260} cy={560} r={30} fill="#FFE9A8" opacity={0.75 + Math.sin(t * 2 + i) * 0.2} />)}
      </>}
      {s.backdrop === "coast" && <>
        <circle cx={880} cy={300} r={56} fill="#F8FAFC" opacity={0.9} />
        {Array.from({ length: 22 }).map((_, i) => <circle key={i} cx={(i * 167) % 1080} cy={120 + ((i * 89) % 620)} r={3 + (i % 3)} fill="#FFFFFF" opacity={0.55 + ((i * 7) % 40) / 100} />)}
        <path d="M0 1280 q180 -70 360 0 q180 70 360 0 q180 -70 360 0 v640 H0 z" fill="#1D5C73" />
        {[0, 1, 2].map((r) => <path key={r} d={`M-40 ${1360 + r * 120} q135 -46 270 0 q135 46 270 0 q135 -46 270 0 q135 46 270 0`} stroke="#9AD6E8" strokeWidth={13} fill="none" opacity={0.55} transform={`translate(${Math.sin(t * 1.2 + r) * 26} 0)`} />)}
        <path d="M0 1500 L300 1330 L560 1500 L820 1360 L1080 1520 V1920 H0 z" fill="#2E3B4E" />
        <path d="M60 1560 L330 1420 L520 1560 z M620 1580 L880 1440 L1060 1580 z" fill="#46586E" />
      </>}
      {s.backdrop === "school" && <>
        <circle cx={880} cy={330} r={96} fill="#FFB347" opacity={0.9} />
        <path d="M0 1240 q300 -130 560 -30 q280 -90 520 20 v690 H0 z" fill="#7A3B5C" opacity={0.6} />
        <rect x={80} y={760} width={920} height={700} fill="#FFF1D6" />
        <path d="M50 780 L540 590 L1030 780 z" fill={s.accent} />
        {[0, 1, 2, 3].map((i) => <rect key={i} x={150 + i * 215} y={900} width={140} height={170} rx={14} fill="#BFE3F2" />)}
        <rect x={462} y={1120} width={156} height={340} fill="#5C3A22" />
        <rect x={524} y={470} width={16} height={150} fill="#334155" /><path d="M540 474 h130 l-30 38 l30 38 H540 z" fill={s.hero} />
        <rect x={0} y={1460} width={1080} height={460} fill={s.ground} />
        <path d="M130 1460 v-190 M130 1340 q-70 -10 -80 -84 M130 1310 q70 -20 74 -92" stroke="#2E7D4F" strokeWidth={36} fill="none" strokeLinecap="round" />
      </>}
    </svg>
  );
};

/* ---------- One scene: camera + staggered assets + fast exit ---------- */
const CAMERAS = [
  { scale: [1.02, 1.16], x: [26, -34], y: [10, -26] },   // push-in, pan right, tilt up
  { scale: [1.16, 1.03], x: [-30, 28], y: [-24, 18] },  // pull-out, pan left, tilt down
  { scale: [1.04, 1.15], x: [-36, 30], y: [22, -18] },  // push-in, pan left
  { scale: [1.15, 1.04], x: [32, -28], y: [-18, 24] },  // pull-out, pan right
] as const;

const Scene: React.FC<{ s: StoryDef; scene: SceneDef; index: number }> = ({ s, scene, index }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const cam = CAMERAS[index % CAMERAS.length];
  const scale = interpolate(frame, [0, durationInFrames], [cam.scale[0], cam.scale[1]], { easing: baseTheme.ease.inOut, ...CLAMP });
  const camX = interpolate(frame, [0, durationInFrames], [cam.x[0], cam.x[1]], { easing: baseTheme.ease.inOut, ...CLAMP });
  const camY = interpolate(frame, [0, durationInFrames], [cam.y[0], cam.y[1]], { easing: baseTheme.ease.inOut, ...CLAMP });
  // exit faster than entrance: ~10 frames (rule 4)
  const exitP = interpolate(frame, [durationInFrames - Math.round(fps * 0.42), durationInFrames - 2], [0, 1], { easing: baseTheme.ease.in, ...CLAMP });
  const showSecond = index % 2 === 1;
  return (
    <AbsoluteFill style={{ opacity: 1 - exitP, transform: `translateY(${-exitP * 44}px)` }}>
      {/* world layer moves with camera; subtitle is outside this layer */}
      <AbsoluteFill style={{ transform: `scale(${scale}) translate(${camX}px, ${camY}px)` }}>
        <Backdrop s={s} variant={index} />
        {/* supporting object, staggered entrance */}
        <Entrance delay={Math.round(fps * 0.15)} style={{ position: "absolute", right: 54, top: 652 }}>
          <ObjectIcon kind={scene.object} s={s} />
        </Entrance>
        {/* main character */}
        <Entrance delay={0} style={{ position: "absolute", left: showSecond ? 44 : 128, bottom: 96, transform: "scale(1.28)", transformOrigin: "bottom left" }}>
          <Character c={s.main} s={s} />
        </Entrance>
        {/* second character on alternate scenes, staggered 5 frames later */}
        {showSecond && (
          <Entrance delay={5} style={{ position: "absolute", right: 318, bottom: 96, transform: `scale(${s.second.small ? 0.78 : 1.02})`, transformOrigin: "bottom right" }}>
            <Character c={s.second} s={s} phase={1.7} flip />
          </Entrance>
        )}
        {/* staggered sparkle/particle accents */}
        {Array.from({ length: 5 }).map((_, i) => (
          <Entrance key={i} delay={i * 4} style={{ position: "absolute", left: 90 + ((i * 113) % 900), top: 560 + ((i * 167) % 760) }}>
            <div style={{ width: 13, height: 13, borderRadius: "50%", background: i % 2 ? s.hero : s.accent, opacity: 0.75, transform: `translateY(${Math.sin(frame / 18 + i * 1.4) * 12}px)` }} />
          </Entrance>
        ))}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ---------- Fixed large top subtitle (wayu standard, never moves) ---------- */
const Subtitle: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame, fps, config: baseTheme.spring.snappy });
  const size = text.length <= 45 ? 64 : text.length <= 64 ? 56 : text.length <= 80 ? 50 : 44;
  return (
    <div
      style={{
        position: "absolute", top: 220, left: 55, right: 55,
        background: "rgba(14,16,22,0.92)", borderRadius: 30,
        padding: "22px 34px",
        opacity: p,
        transform: `translateY(${interpolate(p, [0, 1], [22, 0], CLAMP)}px) scale(${interpolate(p, [0, 1], [0.97, 1], CLAMP)})`,
      }}
    >
      <div style={{ fontFamily: baseTheme.fonts.body, fontWeight: 750, fontSize: size, lineHeight: 1.18, color: "#FFFFFF", textAlign: "center", letterSpacing: -0.4 }}>
        {text}
      </div>
    </div>
  );
};

/* ---------- Title graphics layer, first seconds, staggered words ---------- */
const TitleCard: React.FC<{ s: StoryDef }> = ({ s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exitP = interpolate(frame, [Math.round(fps * 3.6), Math.round(fps * 4.1)], [0, 1], { easing: baseTheme.ease.in, ...CLAMP });
  return (
    <div style={{ position: "absolute", left: 70, right: 70, bottom: 430, opacity: 1 - exitP, transform: `translateY(${-exitP * 40}px)`, textAlign: "center" }}>
      {s.title.split(" ").map((w, i) => {
        const p = spring({ frame: frame - i * 4, fps, config: baseTheme.spring.snappy });
        return (
          <span key={i} style={{ display: "inline-block", marginRight: 18, fontFamily: baseTheme.fonts.display, fontWeight: 800, fontSize: 76, lineHeight: 1.08, letterSpacing: -1.6, color: "#FFFFFF", textShadow: "0 6px 34px rgba(0,0,0,0.55)", opacity: p, transform: `translateY(${interpolate(p, [0, 1], [34, 0], CLAMP)}px)` }}>
            {w}
          </span>
        );
      })}
      <div style={{ margin: "22px auto 0", width: 190, height: 10, borderRadius: 5, background: s.hero, transform: `scaleX(${spring({ frame: frame - 14, fps, config: baseTheme.spring.smooth })})` }} />
    </div>
  );
};

export const FbStory: React.FC<{ storyId: string }> = ({ storyId }) => {
  const { fps } = useVideoConfig();
  const s = STORIES[storyId];
  return (
    <AbsoluteFill style={{ background: s.bg, overflow: "hidden" }}>
      <BgMesh s={s} />
      {s.scenes.map((scene, i) => (
        <Sequence
          key={i}
          from={Math.round(scene.start * fps)}
          durationInFrames={Math.max(1, Math.round((scene.end - scene.start) * fps))}
          layout="none"
        >
          <Scene s={s} scene={scene} index={i} />
        </Sequence>
      ))}
      <Sequence durationInFrames={Math.round(fps * 4.2)} layout="none">
        <TitleCard s={s} />
      </Sequence>
      <Grade s={s} />
      <Grain />
      {/* subtitle above grade/grain, fixed at top */}
      {s.captions.map(([a, b, text], i) => (
        <Sequence
          key={i}
          from={Math.round(a * fps)}
          durationInFrames={Math.max(1, Math.round((b - a) * fps))}
          layout="none"
        >
          <Subtitle text={text} />
        </Sequence>
      ))}
      <Audio src={staticFile(s.audio)} />
    </AbsoluteFill>
  );
};
