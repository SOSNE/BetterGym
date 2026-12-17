import React from 'react';
import Svg, { Ellipse, G, Path, Rect } from 'react-native-svg';

import { useTheme } from '@/contexts/ThemeContext';
import type { BodyPartId } from '@/types/workout';

export type BodyCounts = Partial<Record<BodyPartId, number>>;

interface Region {
  part: BodyPartId;
  d: string;
}

// One figure is drawn in a 60x140 box. Only the screen-left half is described;
// the right half is the same paths mirrored around x=30.
const BASE_HALF = [
  // torso, upper arm, forearm + hand, leg + foot
  'M30 21.5 C25.5 21.5 20.5 22.5 17.5 26 C18.5 33 19 40 19.5 46 C20 53 20.5 59 21 64.5 L30 65 Z',
  'M17.5 25.5 C13.5 26.5 11.5 31 11 37 L10 51 L16.5 52 L17.5 40 L19 28 Z',
  'M10 51.5 L7.5 67 L6.5 76 C6.5 78 9 79 10.5 77 L13 67 L16.5 52 Z',
  'M21 64.5 C20 72 20.5 82 22 91 L22.5 96 C22.5 106 23 114 24 121 L24.5 128 C24 130 24 132 26 133 L29.5 133 L29 121 L29.5 96 L29.4 65 Z',
];

const SHOULDER = 'M21.5 25.8 C17.5 25.2 13.5 28 12 34 C13.2 37.2 16.2 38 18.6 36.6 C19 32.5 20.2 29 23 27 Z';
const UPPER_ARM = 'M12 38 C14.5 39.5 17 39.5 18.3 38 L17 50.6 L10.8 50 Z';
const FOREARM = 'M10.6 52.6 L16.2 53 L13.4 67.5 L8.4 66.4 Z';
const CALF = 'M22.4 97 C24.6 95.6 27.4 95.6 29 97 L28.4 121 L24.2 121 Z';

const REGIONS: Record<'front' | 'back', Region[]> = {
  front: [
    { part: 'shoulders', d: SHOULDER },
    { part: 'chest', d: 'M29.4 27.2 C26 26.2 22.6 26.8 21.3 29 C20.8 33.2 22.2 37.6 25.2 39.2 C27 40.2 28.6 39.6 29.4 39.2 Z' },
    { part: 'core', d: 'M29.4 41.5 C27 41 25 41.6 24.6 42.8 C23.8 48 23.8 54 25.2 60 C26.8 62 28.4 62 29.4 62 Z' },
    { part: 'arms', d: UPPER_ARM },
    { part: 'arms', d: FOREARM },
    { part: 'legs', d: 'M21.4 66 L29.4 66 L29 90 C27 94.4 23.6 94 22.2 90.6 C20.6 82 20.2 74 21.4 66 Z' },
    { part: 'legs', d: CALF },
  ],
  back: [
    { part: 'shoulders', d: SHOULDER },
    { part: 'back', d: 'M29.4 21.8 C26 21.8 22.8 23.4 21 26.4 L22.4 33 C21.8 41 22.4 49 24.4 57 C26 58.6 28 58.8 29.4 58.8 Z' },
    { part: 'arms', d: UPPER_ARM },
    { part: 'arms', d: FOREARM },
    { part: 'legs', d: 'M29.4 61.5 L21.6 61.5 C20.2 67.5 21.6 73.5 25 75.2 C27.4 75.8 28.8 75.4 29.4 75 Z' },
    { part: 'legs', d: 'M21.6 77 L29.4 77 L29 90 C27 94.4 23.6 94 22.2 90.6 C21 86 20.8 82 21.6 77 Z' },
    { part: 'legs', d: CALF },
  ],
};

const FIGURE_W = 60;
const FIGURE_H = 140;

interface Props {
  counts: BodyCounts;
  /** 'both' draws front and back side by side. */
  view?: 'both' | 'front' | 'back';
  height?: number;
  testID?: string;
}

export function BodySilhouette({ counts, view = 'both', height = 160, testID }: Props) {
  const { colors } = useTheme();
  const max = Math.max(1, ...Object.values(counts).map((c) => c ?? 0));
  const views = view === 'both' ? (['front', 'back'] as const) : ([view] as const);
  const base = { fill: colors.secondaryBackground, stroke: colors.border, strokeWidth: 0.5 };

  return (
    <Svg
      testID={testID}
      width={Math.round((height * views.length * FIGURE_W) / FIGURE_H)}
      height={height}
      viewBox={`0 0 ${views.length * FIGURE_W} ${FIGURE_H}`}>
      {views.map((v, i) => (
        <G key={v} transform={`translate(${i * FIGURE_W},0)`}>
          <Ellipse cx={30} cy={9} rx={6.2} ry={7.8} {...base} />
          <Rect x={27} y={15.5} width={6} height={6} rx={1.5} {...base} />
          {[false, true].map((mirrored) => (
            <G key={String(mirrored)} transform={mirrored ? `translate(${FIGURE_W},0) scale(-1,1)` : undefined}>
              {BASE_HALF.map((d) => (
                <Path key={d} d={d} {...base} />
              ))}
              {REGIONS[v].map((r, idx) => {
                const count = counts[r.part] ?? 0;
                return (
                  <Path
                    key={idx}
                    testID={`body-${v}-${r.part}`}
                    d={r.d}
                    fill={count > 0 ? colors.accent : colors.card}
                    fillOpacity={count > 0 ? 0.35 + (0.65 * count) / max : 1}
                    stroke={colors.border}
                    strokeWidth={0.4}
                  />
                );
              })}
            </G>
          ))}
        </G>
      ))}
    </Svg>
  );
}
