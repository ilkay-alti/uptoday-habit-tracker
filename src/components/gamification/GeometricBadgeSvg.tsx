import { memo } from 'react';
import Svg, { Circle, Line, Path, Polygon, Rect } from 'react-native-svg';
import type { BadgeCode } from '@/data/types';

interface GeometricBadgeSvgProps {
  code: BadgeCode;
  unlocked: boolean;
  accentHex: string;
  size?: number;
}

export const GeometricBadgeSvg = memo(function GeometricBadgeSvg({
  code,
  unlocked,
  accentHex,
  size = 40,
}: GeometricBadgeSvgProps) {
  const stroke = unlocked ? accentHex : '#3A3F4D';
  const fill = unlocked ? `${accentHex}18` : 'transparent';

  const renderGlyph = () => {
    switch (code) {
      case '7_DAY_CHAIN':
        return (
          <Path
            d="M15 20.5 L18.5 24 L25.5 16.5"
            stroke={stroke}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        );
      case 'BAD_DAY_SAVER':
        return <Circle cx={20} cy={20} r={4.5} stroke={stroke} strokeWidth={2} fill="none" />;
      case '10H_DEEP_FOCUS':
        return (
          <Line
            x1={14}
            y1={20}
            x2={26}
            y2={20}
            stroke={stroke}
            strokeWidth={2}
            strokeLinecap="round"
          />
        );
      case '30_DAY_IRON':
        return (
          <Rect
            x={16}
            y={16}
            width={8}
            height={8}
            rx={1.5}
            stroke={stroke}
            strokeWidth={2}
            fill="none"
          />
        );
      case 'FIRST_CHAIN':
        return <Circle cx={20} cy={20} r={3} fill={stroke} />;
      case 'PERFECT_WEEK':
        return (
          <Polygon
            points="20,14 25,20 20,26 15,20"
            stroke={stroke}
            strokeWidth={1.8}
            fill="none"
          />
        );
      case 'FREEZE_GUARDIAN':
        return (
          <>
            <Line x1={20} y1={14} x2={20} y2={26} stroke={stroke} strokeWidth={1.8} strokeLinecap="round" />
            <Line x1={14} y1={20} x2={26} y2={20} stroke={stroke} strokeWidth={1.8} strokeLinecap="round" />
          </>
        );
      case 'HUNDRED_LOGS':
      default:
        return (
          <Path
            d="M15 17 H25 M15 23 H25"
            stroke={stroke}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
        );
    }
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Polygon
        points="20,4 34,12 34,28 20,36 6,28 6,12"
        fill={fill}
        stroke={stroke}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {renderGlyph()}
    </Svg>
  );
});
