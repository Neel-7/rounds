import React, { useContext, useEffect } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Metrics, ink, orange } from './ui';

// A dial that winds into place as the final scores flip.
export function WinnerSeal() {
  const { reduce } = useContext(Metrics);
  const progress = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    progress.value = reduce ? 1 : withSpring(1, { mass: 0.7, damping: 15, stiffness: 145 });
  }, [progress, reduce]);
  const turn = useAnimatedStyle(() => ({
    transform: [{ rotate: (progress.value - 1) * 195 + 'deg' }, { scale: Math.min(1, progress.value) }],
  }));
  return (
    <View style={{ width: 82, height: 82 }} accessible={false}>
      <Animated.View style={turn}>
        <Svg viewBox="0 0 84 84" width={82} height={82}>
          <Circle cx={42} cy={42} r={41} fill={orange} />
          {Array.from({ length: 36 }, (_, i) => (
            <Line
              key={i}
              x1={42}
              x2={42}
              y1={4}
              y2={i % 3 === 0 ? 12 : 8}
              stroke={ink}
              strokeWidth={i % 3 === 0 ? 2.3 : 1.1}
              rotation={i * 10}
              origin="42,42"
            />
          ))}
          <Path d="M42 17 48 33 66 34 52 45 57 63 42 53 27 63 32 45 18 34 36 33Z" fill={ink} />
        </Svg>
      </Animated.View>
    </View>
  );
}
