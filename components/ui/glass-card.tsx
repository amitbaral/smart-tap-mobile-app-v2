import { colors } from "@/theme/colors";
import {
  GlassView,
  isLiquidGlassAvailable,
  type GlassStyle,
} from "expo-glass-effect";
import { View, type ViewProps } from "react-native";

/**
 * Whether the running device supports Apple's Liquid Glass (iOS 26+).
 * Evaluated once at module load. `false` on Android, web, and older iOS.
 */
export const GLASS_AVAILABLE = isLiquidGlassAvailable();

export type GlassCardProps = ViewProps & {
  /** Glass material style. `regular` is frosted, `clear` is more transparent. */
  glassEffectStyle?: GlassStyle;
  /** Optional tint applied to the glass material. */
  tintColor?: string;
  /** Enables the interactive (press-reactive) glass shimmer. */
  isInteractive?: boolean;
  /** Background used when Liquid Glass is unavailable (Android / iOS < 26). */
  fallbackColor?: string;
  /** Border used when Liquid Glass is unavailable. Pass `null` to disable. */
  fallbackBorderColor?: string | null;
};

/**
 * A surface that renders Apple Liquid Glass on iOS 26+ and gracefully falls
 * back to a solid themed card everywhere else.
 *
 * When passing `style`, do NOT include a solid `backgroundColor`/`border` —
 * those are applied automatically only in the fallback path so the glass
 * material stays visible on supported devices.
 */
export function GlassCard({
  style,
  glassEffectStyle = "regular",
  tintColor,
  isInteractive,
  fallbackColor = colors.card,
  fallbackBorderColor = colors.cardBorder,
  children,
  ...rest
}: GlassCardProps) {
  if (GLASS_AVAILABLE) {
    return (
      <GlassView
        style={style}
        glassEffectStyle={glassEffectStyle}
        tintColor={tintColor}
        isInteractive={isInteractive}
        {...rest}
      >
        {children}
      </GlassView>
    );
  }

  return (
    <View
      style={[
        {
          backgroundColor: fallbackColor,
          ...(fallbackBorderColor
            ? { borderWidth: 1, borderColor: fallbackBorderColor }
            : null),
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}
