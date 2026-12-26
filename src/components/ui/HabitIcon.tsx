import {
  BookOpen,
  Brain,
  Code,
  Coffee,
  Dumbbell,
  Flame,
  Heart,
  Languages,
  Laptop,
  Leaf,
  Moon,
  Music,
  PenTool,
  Target,
  Zap,
  type LucideProps,
} from 'lucide-react-native';
import type { ComponentType } from 'react';

export const HABIT_ICON_KEYS = [
  'code',
  'book-open',
  'dumbbell',
  'brain',
  'pen-tool',
  'music',
  'flame',
  'heart',
  'coffee',
  'languages',
  'target',
  'zap',
  'moon',
  'laptop',
  'leaf',
] as const;

export type HabitIconKey = (typeof HABIT_ICON_KEYS)[number];

const ICON_MAP: Record<HabitIconKey, ComponentType<LucideProps>> = {
  code: Code,
  'book-open': BookOpen,
  dumbbell: Dumbbell,
  brain: Brain,
  'pen-tool': PenTool,
  music: Music,
  flame: Flame,
  heart: Heart,
  coffee: Coffee,
  languages: Languages,
  target: Target,
  zap: Zap,
  moon: Moon,
  laptop: Laptop,
  leaf: Leaf,
};

interface HabitIconProps {
  name: string;
  size?: number;
  color: string;
}

export function HabitIcon({ name, size = 18, color }: HabitIconProps) {
  const IconComp = ICON_MAP[name as HabitIconKey] ?? Flame;
  return <IconComp size={size} color={color} strokeWidth={2.1} />;
}
