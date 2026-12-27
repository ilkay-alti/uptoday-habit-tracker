import { memo } from 'react';
import { Text, type TextProps } from 'react-native';
import { fontFamilies, typography } from '@/theme/tokens';

interface MonoTextProps extends TextProps {
  variant?: 'big' | 'medium' | 'small' | 'label';
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
}

export const MonoText = memo(function MonoText({
  variant = 'small',
  weight,
  style,
  ...rest
}: MonoTextProps) {
  const base =
    variant === 'big'
      ? typography.monoBig
      : variant === 'medium'
        ? typography.monoMedium
        : variant === 'label'
          ? typography.label
          : typography.monoSmall;

  const fontFamily =
    weight === 'regular'
      ? fontFamilies.monoRegular
      : weight === 'medium'
        ? fontFamilies.monoMedium
        : weight === 'semibold'
          ? fontFamilies.monoSemiBold
          : weight === 'bold'
            ? fontFamilies.monoBold
            : base.fontFamily;

  return (
    <Text
      style={[
        base,
        { fontFamily, fontVariant: ['tabular-nums'] },
        style,
      ]}
      {...rest}
    />
  );
});
