import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';

import { useTheme } from '@/contexts/ThemeContext';
import type { WeeklyVolumePoint } from '@/lib/progress/progressStats';

export interface VolumeChartProps {
  points: readonly WeeklyVolumePoint[];
  unitLabel: string;
  accessibilityLabel: string;
}

const CHART_WIDTH = 300;
const CHART_HEIGHT = 128;
const TOP_PAD = 12;
const BOTTOM_PAD = 24;
const BAR_GAP = 8;

/**
 * Compact weekly volume bar chart built on react-native-svg using theme tokens only.
 */
export function VolumeChart({ points, unitLabel, accessibilityLabel }: VolumeChartProps) {
  const { colors } = useTheme();
  const maxVolume = Math.max(...points.map((point) => point.volumeKg), 1);
  const count = Math.max(points.length, 1);
  const barWidth = (CHART_WIDTH - BAR_GAP * (count - 1)) / count;
  const plotHeight = CHART_HEIGHT - TOP_PAD - BOTTOM_PAD;

  return (
    <View
      testID="volume-chart"
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${accessibilityLabel} (${unitLabel})`}
      style={styles.container}>
      <Svg
        width="100%"
        height={CHART_HEIGHT}
        viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}>
        {points.map((point, index) => {
          const ratio = point.volumeKg / maxVolume;
          const barHeight = point.volumeKg > 0 ? Math.max(6, Math.round(ratio * plotHeight)) : 3;
          const x = index * (barWidth + BAR_GAP);
          const y = TOP_PAD + (plotHeight - barHeight);
          return (
            <React.Fragment key={point.weekStart}>
              <Rect
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                rx={4}
                fill={point.volumeKg > 0 ? colors.accent : colors.border}
              />
              <SvgText
                x={x + barWidth / 2}
                y={CHART_HEIGHT - 6}
                fontSize={9}
                fill={colors.secondaryText}
                textAnchor="middle">
                {point.label}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
});
