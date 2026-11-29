import { useState } from 'react';
import { PanResponder, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { c, radius } from './theme';

// Original illustration set: a mug mascot, drawn therapist portraits and a few scenes.
// Portraits are illustrations, not photos. Swap <Portrait> for an <Image> once
// therapists supply real headshots.

type Mood = 'happy' | 'calm' | 'wave' | 'sleepy';

export function Mug({ size = 120, mood = 'happy', tint = c.primary }: { size?: number; mood?: Mood; tint?: string }) {
  const eyeY = 58;
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" accessibilityLabel="Staffroom mug mascot">
      {/* steam */}
      <Path d="M46 22c-5-6 5-9 0-15M62 24c-5-6 5-9 0-15M78 22c-5-6 5-9 0-15" stroke="#C9BFAE" strokeWidth={3} strokeLinecap="round" fill="none" />
      {/* handle */}
      <Path d="M92 52h6a12 12 0 0 1 0 24h-6" stroke={tint} strokeWidth={8} fill="none" strokeLinecap="round" />
      {mood === 'wave' ? <Path d="M24 62c-10-4-12-16-8-22" stroke={tint} strokeWidth={7} fill="none" strokeLinecap="round" /> : null}
      {/* body */}
      <Path d="M26 34h68v48a22 22 0 0 1-22 22H48a22 22 0 0 1-22-22z" fill={tint} />
      <Path d="M26 34h68v10H26z" fill="#fff" opacity={0.18} />
      {/* face */}
      {mood === 'calm' || mood === 'sleepy' ? (
        <Path d={`M44 ${eyeY}q5 5 10 0M66 ${eyeY}q5 5 10 0`} stroke="#fff" strokeWidth={3.5} fill="none" strokeLinecap="round" />
      ) : (
        <>
          <Circle cx={49} cy={eyeY} r={4.5} fill="#fff" />
          <Circle cx={71} cy={eyeY} r={4.5} fill="#fff" />
        </>
      )}
      <Circle cx={40} cy={70} r={5} fill="#F6B8A6" opacity={0.75} />
      <Circle cx={80} cy={70} r={5} fill="#F6B8A6" opacity={0.75} />
      {mood === 'sleepy' ? (
        <Path d="M55 74h10" stroke="#fff" strokeWidth={3.5} strokeLinecap="round" />
      ) : (
        <Path d="M52 70q8 9 16 0" stroke="#fff" strokeWidth={3.5} fill="none" strokeLinecap="round" />
      )}
      <Ellipse cx={60} cy={110} rx={30} ry={4} fill="#000" opacity={0.07} />
    </Svg>
  );
}

export type Look = { skin: string; hair: string; style: 'bob' | 'short' | 'long' | 'bun' | 'curly'; top: string; bg: string; glasses?: boolean; beard?: boolean };

export const LOOKS: Record<string, Look> = {
  t1: { skin: '#F2C9A8', hair: '#7A4A2B', style: 'bob', top: '#1F5C4A', bg: '#FBE7B4' },
  t2: { skin: '#8D5A3B', hair: '#1E1A17', style: 'short', top: '#D9654C', bg: '#D5E3F3', beard: true },
  t3: { skin: '#C68C5E', hair: '#231A14', style: 'long', top: '#6B4E9B', bg: '#E2D9F1' },
  t4: { skin: '#F5D3BA', hair: '#C9A15A', style: 'bun', top: '#2F6F8F', bg: '#CFE3D9', glasses: true },
  t5: { skin: '#B97A4E', hair: '#3A2A1E', style: 'curly', top: '#3F5B4C', bg: '#F6D9CF', glasses: true },
};
const FALLBACK: Look = { skin: '#E8B894', hair: '#4A3526', style: 'short', top: c.primary, bg: '#ECE7DD' };

export function Portrait({ id, size = 48 }: { id: string; size?: number }) {
  const l = LOOKS[id] ?? FALLBACK;
  const hair = {
    bob: <Path d="M26 54c-4-30 12-40 24-40s28 10 24 40c-3-10-5-22-10-26-8 4-22 5-28 0-5 4-7 16-10 26z" fill={l.hair} />,
    long: <Path d="M24 78c-6-44 10-64 26-64s32 20 26 64c-4-16-6-42-12-50-8 4-20 5-28 0-6 8-8 34-12 50z" fill={l.hair} />,
    short: <Path d="M30 40c-2-18 8-26 20-26s22 8 20 26c-3-8-8-12-20-12s-17 4-20 12z" fill={l.hair} />,
    bun: (
      <>
        <Circle cx={50} cy={12} r={9} fill={l.hair} />
        <Path d="M29 44c-3-20 8-29 21-29s24 9 21 29c-4-10-9-15-21-15s-17 5-21 15z" fill={l.hair} />
      </>
    ),
    curly: (
      <>
        {[[32, 26], [42, 18], [54, 16], [65, 20], [71, 30], [28, 36], [73, 40]].map(([x, y]) => <Circle key={`${x}-${y}`} cx={x} cy={y} r={9} fill={l.hair} />)}
      </>
    ),
  }[l.style];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: l.bg }}>
      <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Therapist portrait">
        <Path d="M12 104c0-22 16-32 38-32s38 10 38 32z" fill={l.top} />
        <Rect x={42} y={58} width={16} height={18} rx={7} fill={l.skin} />
        {l.style === 'long' || l.style === 'bob' ? hair : null}
        <Ellipse cx={50} cy={42} rx={19} ry={22} fill={l.skin} />
        {l.style === 'long' || l.style === 'bob' ? (
          <Path d="M31 38c2-12 10-16 19-16s17 4 19 16c-6-6-12-8-19-8s-13 2-19 8z" fill={l.hair} />
        ) : (
          hair
        )}
        {l.beard ? <Path d="M33 48c2 16 10 20 17 20s15-4 17-20c-5 6-10 8-17 8s-12-2-17-8z" fill={l.hair} opacity={0.9} /> : null}
        <Circle cx={43} cy={43} r={2.2} fill="#2A1F1A" />
        <Circle cx={57} cy={43} r={2.2} fill="#2A1F1A" />
        {l.glasses ? (
          <G stroke="#2A1F1A" strokeWidth={1.6} fill="none">
            <Circle cx={43} cy={43} r={6} />
            <Circle cx={57} cy={43} r={6} />
            <Path d="M49 43h2" />
          </G>
        ) : null}
        <Path d="M44 52q6 5 12 0" stroke={l.beard ? '#fff' : '#9A4B3C'} strokeWidth={2} fill="none" strokeLinecap="round" />
      </Svg>
    </View>
  );
}

// A tangle that grows with the stress value (0 to 10). Pairs with the slider question.
export function Tangle({ value, size = 220 }: { value: number; size?: number }) {
  const loops = [
    'M40 120c-20-40 30-80 70-60s50 70 10 80-90-10-60-50 90-30 100 10-40 60-70 40',
    'M30 90c10-50 90-70 130-30s10 100-40 90-80-60-30-90 110 10 80 50',
    'M60 60c40-40 110 0 100 50s-90 70-120 30 20-100 70-80 60 70 10 80',
    'M50 150c-30-30 0-110 60-110s90 60 50 100-110 20-90-30 80-50 100-10',
    'M90 40c50-10 90 40 60 90s-110 40-110-10 60-90 100-50 10 90-40 70',
  ];
  const n = Math.max(1, Math.round((value / 10) * loops.length));
  const mood: Mood = value <= 3 ? 'happy' : value <= 6 ? 'calm' : 'sleepy';
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 220 200" style={{ position: 'absolute' }}>
        {loops.slice(0, n).map((d, i) => (
          <Path key={i} d={d} stroke={value >= 7 ? c.accent : '#8C958F'} strokeWidth={1.6} fill="none" opacity={0.25 + (i / loops.length) * 0.5} strokeLinecap="round" />
        ))}
      </Svg>
      <Mug size={size * 0.5} mood={mood} />
    </View>
  );
}

// A staff-room table of mugs: "you are not the only one".
export function Together({ width = 300 }: { width?: number }) {
  const tints = [c.accent, c.primary, '#6B4E9B', c.sun, '#2F6F8F'];
  const s = width / 5.2;
  return (
    <View style={{ width, height: s * 1.5, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' }}>
      {tints.map((t, i) => (
        <View key={t} style={{ marginHorizontal: -s * 0.06, marginBottom: i % 2 ? s * 0.28 : 0 }}>
          <Mug size={i === 2 ? s * 1.25 : s} tint={t} mood={(['calm', 'happy', 'wave', 'happy', 'calm'] as Mood[])[i]} />
        </View>
      ))}
    </View>
  );
}

export function Sunrise({ size = 200 }: { size?: number }) {
  return (
    <Svg width={size} height={size * 0.62} viewBox="0 0 200 124">
      <Circle cx={100} cy={104} r={54} fill={c.sunSoft} />
      <Circle cx={100} cy={104} r={36} fill={c.sun} />
      {[-70, -45, -20, 5, 30, 55, 80].map((a) => (
        <Path key={a} d="M100 36v-14" stroke={c.sun} strokeWidth={4} strokeLinecap="round" transform={`rotate(${a - 5} 100 104)`} />
      ))}
      <Path d="M0 104q50-18 100 0t100 0v20H0z" fill={c.primarySoft} />
      <Path d="M0 112q50-14 100 0t100 0v12H0z" fill="#CFE3D9" />
    </Svg>
  );
}

// Finger signature for the commitment screen. Nothing is stored or uploaded.
export function SignaturePad({ onChange, height = 150 }: { onChange: (signed: boolean) => void; height?: number }) {
  const [paths, setPaths] = useState<string[]>([]);
  const [live, setLive] = useState('');
  const [responder] = useState(() => {
    const buf = { d: '' }; // stroke buffer owned by the gesture handlers
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        buf.d = `M${e.nativeEvent.locationX.toFixed(1)} ${e.nativeEvent.locationY.toFixed(1)}`;
        setLive(buf.d);
      },
      onPanResponderMove: (e) => {
        buf.d += ` L${e.nativeEvent.locationX.toFixed(1)} ${e.nativeEvent.locationY.toFixed(1)}`;
        setLive(buf.d);
      },
      onPanResponderRelease: () => {
        const done = buf.d;
        buf.d = '';
        setLive('');
        if (done.length > 30) {
          setPaths((p) => [...p, done]);
          onChange(true);
        }
      },
    });
  });
  return (
    <View
      {...responder.panHandlers}
      accessibilityLabel="Signature area"
      style={{ height, borderRadius: radius.md, borderWidth: 1.5, borderColor: c.line, backgroundColor: c.surface, overflow: 'hidden' }}>
      <Svg width="100%" height={height} pointerEvents="none">
        {[...paths, live].filter(Boolean).map((d, i) => (
          <Path key={i} d={d} stroke={c.ink} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </Svg>
    </View>
  );
}

// A desk plant that grows a little for each day you talk. Stage 0 is a seedling.
export function Plant({ stage, size = 90 }: { stage: number; size?: number }) {
  const s = Math.max(0, Math.min(5, stage));
  const leaves = [
    'M50 62c-14-2-20-12-20-20 12 0 20 8 20 20z',
    'M50 54c14-2 20-12 20-20-12 0-20 8-20 20z',
    'M50 42c-12-4-16-14-14-22 10 2 16 12 14 22z',
    'M50 32c12-4 16-14 14-22-10 2-16 12-14 22z',
    'M50 22c-6-6-6-14-2-20 6 4 8 12 2 20z',
  ];
  const top = 66 - s * 10;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel={`Plant, growth stage ${s} of 5`}>
      <Path d={`M50 70V${Math.max(14, top)}`} stroke="#3E8E6D" strokeWidth={4} strokeLinecap="round" />
      {leaves.slice(0, Math.max(1, s)).map((d, i) => <Path key={i} d={d} fill={i % 2 ? '#5DAF8A' : '#3E8E6D'} />)}
      {s >= 5 ? <Circle cx={50} cy={8} r={7} fill={c.sun} /> : null}
      <Path d="M32 70h36l-4 24a4 4 0 0 1-4 4H40a4 4 0 0 1-4-4z" fill="#C97B5A" />
      <Rect x={29} y={66} width={42} height={8} rx={3} fill="#B5674A" />
    </Svg>
  );
}

// Full-bleed backdrop for the companion: sky that follows the time of day, and a hill.
export function Scene({ width, height }: { width: number; height: number }) {
  const hour = new Date().getHours();
  const [top, bottom] = hour < 7 ? ['#F7C9A8', '#FBE9D2'] : hour < 17 ? ['#9FD4EE', '#E4F3EC'] : hour < 20 ? ['#F2A98C', '#FBE3C4'] : ['#27405E', '#5B6F8F'];
  const night = hour >= 20 || hour < 5;
  return (
    <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0 }}>
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={top} />
          <Stop offset="1" stopColor={bottom} />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#sky)" />
      {night
        ? [[0.15, 0.08], [0.7, 0.05], [0.85, 0.16], [0.35, 0.14], [0.55, 0.22]].map(([x, y]) => <Circle key={`${x}`} cx={width * x} cy={height * y} r={1.8} fill="#fff" opacity={0.8} />)
        : <Circle cx={width * 0.8} cy={height * 0.13} r={26} fill="#fff" opacity={0.55} />}
      <Ellipse cx={width * 0.2} cy={height * 0.62} rx={width * 0.7} ry={height * 0.16} fill={night ? '#2F5A4A' : '#9CCB8E'} />
      <Ellipse cx={width * 0.75} cy={height * 0.72} rx={width * 0.9} ry={height * 0.24} fill={night ? '#274E40' : '#86BD7C'} />
      <Rect y={height * 0.72} width={width} height={height * 0.3} fill={night ? '#274E40' : '#86BD7C'} />
    </Svg>
  );
}
