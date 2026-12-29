import { StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

/**
 * Full-bleed, Apple-style ambient background.
 *
 * A deep vertical base gradient layered with soft, feathered radial "glows"
 * (blue, violet, faint teal) that read as a premium dark mesh and make the
 * Liquid Glass surfaces pop. Renders on iOS, Android, and web via
 * `react-native-svg`. Purely decorative — `pointerEvents="none"`.
 *
 * Place it as the first child of a screen's root, behind the scroll content:
 *
 * ```tsx
 * <>
 *   <Stack.Screen ... />
 *   <ScreenBackground />
 *   <ScrollView ...>...</ScrollView>
 * </>
 * ```
 */
export function ScreenBackground() {
  const { width, height } = useWindowDimensions();

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="sb-base" x1="0" y1="0" x2="0.4" y2="1">
            <Stop offset="0" stopColor="#0c0e18" />
            <Stop offset="0.55" stopColor="#08080d" />
            <Stop offset="1" stopColor="#040406" />
          </LinearGradient>

          <RadialGradient id="sb-blue" cx="0.16" cy="0.05" rx="0.9" ry="0.6">
            <Stop offset="0" stopColor="#0A84FF" stopOpacity="0.26" />
            <Stop offset="1" stopColor="#0A84FF" stopOpacity="0" />
          </RadialGradient>

          <RadialGradient id="sb-violet" cx="0.96" cy="0.92" rx="0.95" ry="0.7">
            <Stop offset="0" stopColor="#6E5CFF" stopOpacity="0.22" />
            <Stop offset="1" stopColor="#6E5CFF" stopOpacity="0" />
          </RadialGradient>

          <RadialGradient id="sb-teal" cx="0.55" cy="0.5" rx="0.75" ry="0.55">
            <Stop offset="0" stopColor="#00C7BE" stopOpacity="0.06" />
            <Stop offset="1" stopColor="#00C7BE" stopOpacity="0" />
          </RadialGradient>
        </Defs>

        <Rect x="0" y="0" width={width} height={height} fill="url(#sb-base)" />
        <Rect x="0" y="0" width={width} height={height} fill="url(#sb-teal)" />
        <Rect x="0" y="0" width={width} height={height} fill="url(#sb-blue)" />
        <Rect x="0" y="0" width={width} height={height} fill="url(#sb-violet)" />
      </Svg>
    </View>
  );
}
