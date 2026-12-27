import {
  Activity,
  AlarmClockOff,
  Apple,
  Ban,
  BarChart3,
  BellOff,
  Bike,
  Book,
  BookOpen,
  Bookmark,
  CalendarCheck,
  Circle,
  Code,
  Coffee,
  CreditCard,
  Crown,
  Droplet,
  Dumbbell,
  Eye,
  FileText,
  Flame,
  Folder,
  Footprints,
  Gamepad2,
  GitCommitHorizontal,
  GraduationCap,
  Headphones,
  Heart,
  HeartPulse,
  Hourglass,
  Keyboard,
  Landmark,
  Languages,
  Layers,
  LayoutGrid,
  List,
  ListChecks,
  Mail,
  Mic,
  Moon,
  Music,
  Newspaper,
  Palette,
  PenTool,
  Phone,
  PieChart,
  PiggyBank,
  Pill,
  Receipt,
  Scale,
  Scissors,
  Search,
  Shield,
  ShoppingBag,
  Sigma,
  Smartphone,
  Snowflake,
  Sparkles,
  Sun,
  Target,
  Terminal,
  Timer,
  Trees,
  TrendingUp,
  Tv,
  Utensils,
  Wallet,
  Waves,
  Wind,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';
import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { IconKind } from '@/data/types';
import { hexToRgba, radii } from '@/theme/tokens';

const ICON_MAP: Record<string, LucideIcon> = {
  activity: Activity,
  'alarm-clock-off': AlarmClockOff,
  apple: Apple,
  ban: Ban,
  'bar-chart-3': BarChart3,
  'bell-off': BellOff,
  bike: Bike,
  book: Book,
  'book-open': BookOpen,
  bookmark: Bookmark,
  'calendar-check': CalendarCheck,
  circle: Circle,
  code: Code,
  coffee: Coffee,
  'credit-card': CreditCard,
  crown: Crown,
  droplet: Droplet,
  dumbbell: Dumbbell,
  eye: Eye,
  'file-text': FileText,
  flame: Flame,
  folder: Folder,
  footprints: Footprints,
  'gamepad-2': Gamepad2,
  'git-commit-horizontal': GitCommitHorizontal,
  'graduation-cap': GraduationCap,
  headphones: Headphones,
  heart: Heart,
  'heart-pulse': HeartPulse,
  hourglass: Hourglass,
  keyboard: Keyboard,
  landmark: Landmark,
  languages: Languages,
  layers: Layers,
  'layout-grid': LayoutGrid,
  list: List,
  'list-checks': ListChecks,
  mail: Mail,
  mic: Mic,
  moon: Moon,
  music: Music,
  newspaper: Newspaper,
  palette: Palette,
  'pen-tool': PenTool,
  phone: Phone,
  'pie-chart': PieChart,
  'piggy-bank': PiggyBank,
  pill: Pill,
  receipt: Receipt,
  scale: Scale,
  scissors: Scissors,
  search: Search,
  shield: Shield,
  'shopping-bag': ShoppingBag,
  sigma: Sigma,
  'smartphone-off': Smartphone,
  snowflake: Snowflake,
  sparkles: Sparkles,
  sun: Sun,
  target: Target,
  terminal: Terminal,
  timer: Timer,
  trees: Trees,
  'trending-up': TrendingUp,
  tv: Tv,
  utensils: Utensils,
  wallet: Wallet,
  waves: Waves,
  wind: Wind,
  zap: Zap,
};

export const HABIT_ICON_KEYS = Object.keys(ICON_MAP);

interface HabitIconBadgeProps {
  iconKind: IconKind;
  iconValue: string;
  color: string;
  size?: number;
  boxed?: boolean;
}

export const HabitIconBadge = memo(function HabitIconBadge({
  iconKind,
  iconValue,
  color,
  size = 18,
  boxed = false,
}: HabitIconBadgeProps) {
  const Icon = ICON_MAP[iconValue] ?? Terminal;

  const glyph =
    iconKind === 'EMOJI' ? (
      <Text style={{ fontSize: size - 1, lineHeight: size + 2 }}>{iconValue}</Text>
    ) : (
      <Icon size={size} color={color} strokeWidth={2} />
    );

  if (!boxed) {
    return glyph;
  }

  return (
    <View
      style={[
        styles.box,
        {
          backgroundColor: hexToRgba(color, 0.1),
          borderColor: hexToRgba(color, 0.28),
          width: size + 16,
          height: size + 16,
        },
      ]}
    >
      {glyph}
    </View>
  );
});

const styles = StyleSheet.create({
  box: {
    borderRadius: radii.well,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
