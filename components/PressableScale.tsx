import React, { useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);

export interface PressableScaleProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  /** Full-width rows: highlight the background instead of scaling. */
  pressedBackgroundColor?: string;
}

export function PressableScale({
  style,
  pressedBackgroundColor,
  onPressIn,
  onPressOut,
  ...rest
}: PressableScaleProps) {
  const [pressed, setPressed] = useState(false);
  const reduceMotion = useReducedMotion();

  // Reduced motion keeps the state change but drops the scale.
  const pressedStyle: ViewStyle = pressedBackgroundColor
    ? { backgroundColor: pressedBackgroundColor }
    : reduceMotion
      ? { opacity: 0.7 }
      : { transform: [{ scale: 0.97 }] };

  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e) => {
        setPressed(true);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        onPressOut?.(e);
      }}
      style={[
        style,
        {
          transitionProperty: ['transform', 'opacity', 'backgroundColor'],
          transitionDuration: 120,
          transitionTimingFunction: EASE_OUT,
        },
        pressed && pressedStyle,
      ]}
    />
  );
}
