import React from 'react';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

afterEach(() => {
  cleanup();
});

function flattenStyle(style: unknown): React.CSSProperties {
  if (!style) return {};
  if (Array.isArray(style)) {
    return style.reduce<React.CSSProperties>(
      (acc, item) => ({ ...acc, ...flattenStyle(item) }),
      {}
    );
  }
  if (typeof style === 'object') {
    const src = style as Record<string, unknown>;
    const out: Record<string, unknown> = { ...src };
    if (Array.isArray(src.fontVariant)) {
      out.fontVariantNumeric = src.fontVariant.join(' ');
      delete out.fontVariant;
    }
    if (Array.isArray(src.transform)) {
      out.transform = src.transform
        .map((t) => {
          if (t && typeof t === 'object') {
            const [k, v] = Object.entries(t as Record<string, unknown>)[0] ?? [];
            if (k && v !== undefined) {
              return typeof v === 'number' ? `${k}(${v})` : `${k}(${v})`;
            }
          }
          return '';
        })
        .filter(Boolean)
        .join(' ');
    }
    return out as React.CSSProperties;
  }
  return {};
}

function mapA11yProps(props: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (props.testID) out['data-testid'] = props.testID;
  if (props.accessibilityLabel) out['aria-label'] = props.accessibilityLabel;
  if (props.accessibilityRole) out.role = props.accessibilityRole;
  const a11yState = props.accessibilityState as
    | { checked?: boolean; selected?: boolean; disabled?: boolean }
    | undefined;
  if (a11yState) {
    if (a11yState.checked !== undefined) out['aria-checked'] = a11yState.checked;
    if (a11yState.selected !== undefined) out['aria-selected'] = a11yState.selected;
    if (a11yState.disabled !== undefined) out['aria-disabled'] = a11yState.disabled;
  }
  return out;
}

vi.mock('react-native', () => {
  const Platform = {
    OS: 'ios' as 'ios' | 'android' | 'web',
    select<T>(spec: { ios?: T; android?: T; web?: T; default?: T }): T | undefined {
      return spec[Platform.OS] ?? spec.default;
    },
  };

  const View = React.forwardRef<HTMLDivElement, Record<string, unknown>>(
    ({ children, style, onLayout, ...rest }, ref) => {
      React.useEffect(() => {
        if (typeof onLayout === 'function') {
          onLayout({
            nativeEvent: { layout: { x: 0, y: 0, width: 358, height: 120 } },
          });
        }
      }, [onLayout]);
      return (
        <div
          ref={ref}
          style={flattenStyle(style)}
          {...mapA11yProps(rest)}
        >
          {children as React.ReactNode}
        </div>
      );
    }
  );
  View.displayName = 'View';

  const ScrollView = React.forwardRef<HTMLDivElement, Record<string, unknown>>(
    ({ children, style, ...rest }, ref) => (
      <div
        ref={ref}
        style={flattenStyle(style)}
        {...mapA11yProps(rest)}
      >
        {children as React.ReactNode}
      </div>
    )
  );
  ScrollView.displayName = 'ScrollView';

  const Text = React.forwardRef<HTMLSpanElement, Record<string, unknown>>(
    ({ children, style, ...rest }, ref) => {
      const flat = flattenStyle(style);
      const fontVariantNumeric = (flat as Record<string, unknown>).fontVariantNumeric;
      return (
        <span
          ref={ref}
          style={flat}
          data-font-variant={
            typeof fontVariantNumeric === 'string' ? fontVariantNumeric : undefined
          }
          {...mapA11yProps(rest)}
        >
          {children as React.ReactNode}
        </span>
      );
    }
  );
  Text.displayName = 'Text';

  const Pressable = React.forwardRef<HTMLButtonElement, Record<string, unknown>>(
    (
      {
        children,
        style,
        onPress,
        onLongPress,
        disabled,
        hitSlop: _hitSlop,
        ...rest
      },
      ref
    ) => {
      const resolvedStyle =
        typeof style === 'function' ? style({ pressed: false }) : style;
      const resolvedChildren =
        typeof children === 'function' ? children({ pressed: false }) : children;
      return (
        <button
          ref={ref}
          type="button"
          disabled={Boolean(disabled)}
          style={flattenStyle(resolvedStyle)}
          onClick={(e) => {
            if (!disabled && typeof onPress === 'function') {
              onPress({
                ...e,
                nativeEvent: {
                  ...e.nativeEvent,
                  locationX: e.clientX,
                  locationY: e.clientY,
                },
              });
            }
          }}
          onContextMenu={(e) => {
            if (!disabled && typeof onLongPress === 'function') {
              e.preventDefault();
              onLongPress(e);
            }
          }}
          {...mapA11yProps(rest)}
        >
          {resolvedChildren as React.ReactNode}
        </button>
      );
    }
  );
  Pressable.displayName = 'Pressable';

  const TextInput = React.forwardRef<HTMLInputElement, Record<string, unknown>>(
    ({ value, onChangeText, placeholder, style, ...rest }, ref) => (
      <input
        ref={ref}
        value={(value as string) ?? ''}
        placeholder={placeholder as string | undefined}
        style={flattenStyle(style)}
        onChange={(e) => {
          if (typeof onChangeText === 'function') {
            onChangeText(e.target.value);
          }
        }}
        {...mapA11yProps(rest)}
      />
    )
  );
  TextInput.displayName = 'TextInput';

  const Modal = ({
    visible,
    children,
    onRequestClose,
  }: {
    visible?: boolean;
    children?: React.ReactNode;
    onRequestClose?: () => void;
  }) => {
    if (!visible) return null;
    return (
      <div
        data-testid="modal"
        role="dialog"
        data-has-close={onRequestClose ? 'true' : 'false'}
      >
        {children}
      </div>
    );
  };

  const KeyboardAvoidingView = React.forwardRef<HTMLDivElement, Record<string, unknown>>(
    ({ children, style, ...rest }, ref) => (
      <div ref={ref} style={flattenStyle(style)} {...mapA11yProps(rest)}>
        {children as React.ReactNode}
      </div>
    )
  );
  KeyboardAvoidingView.displayName = 'KeyboardAvoidingView';

  const FlatList = <T,>({
    data,
    renderItem,
    keyExtractor,
    ListHeaderComponent,
    ListEmptyComponent,
    ItemSeparatorComponent,
    contentContainerStyle,
    style,
  }: {
    data?: readonly T[];
    renderItem: (info: { item: T; index: number }) => React.ReactNode;
    keyExtractor?: (item: T, index: number) => string;
    ListHeaderComponent?: React.ReactNode | React.ComponentType;
    ListEmptyComponent?: React.ReactNode | React.ComponentType;
    ItemSeparatorComponent?: React.ComponentType;
    contentContainerStyle?: unknown;
    style?: unknown;
  }) => {
    const items = data ?? [];
    const header =
      typeof ListHeaderComponent === 'function'
        ? React.createElement(ListHeaderComponent)
        : ListHeaderComponent;
    const empty =
      typeof ListEmptyComponent === 'function'
        ? React.createElement(ListEmptyComponent)
        : ListEmptyComponent;
    return (
      <div style={{ ...flattenStyle(style), ...flattenStyle(contentContainerStyle) }}>
        {header}
        {items.length === 0
          ? empty
          : items.map((item, index) => (
              <React.Fragment key={keyExtractor ? keyExtractor(item, index) : String(index)}>
                {index > 0 && ItemSeparatorComponent ? React.createElement(ItemSeparatorComponent) : null}
                {renderItem({ item, index })}
              </React.Fragment>
            ))}
      </div>
    );
  };

  const Alert = {
    alert: vi.fn(),
  };

  const Share = {
    share: vi.fn().mockResolvedValue({ action: 'sharedAction' }),
  };

  return {
    Platform,
    View,
    ScrollView,
    FlatList,
    KeyboardAvoidingView,
    Text,
    Pressable,
    TouchableOpacity: Pressable,
    TextInput,
    Modal,
    Alert,
    Share,
    StyleSheet: {
      create: <T extends Record<string, unknown>>(styles: T): T => styles,
      flatten: flattenStyle,
      absoluteFill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
    },
    Dimensions: {
      get: () => ({ width: 390, height: 844, scale: 2, fontScale: 1 }),
    },
    Animated: {
      View,
      Text,
    },
  };
});

vi.mock('react-native-svg', () => {
  const makeSvgEl = (tag: string, displayName: string) => {
    const Comp = ({
      children,
      style,
      testID,
      ...rest
    }: Record<string, unknown>) => {
      const attrs: Record<string, unknown> = {
        ...rest,
        style: style ? flattenStyle(style) : undefined,
      };
      if (testID) attrs['data-testid'] = testID;
      // Avoid passing RN-only callbacks directly onto SVG DOM nodes
      const onPress = attrs.onPress;
      delete attrs.onPress;
      if (typeof onPress === 'function') {
        attrs.onClick = onPress;
      }
      return React.createElement(tag, attrs, children as React.ReactNode);
    };
    Comp.displayName = displayName;
    return Comp;
  };

  const Svg = makeSvgEl('svg', 'Svg');
  return {
    __esModule: true,
    default: Svg,
    Svg,
    G: makeSvgEl('g', 'G'),
    Rect: makeSvgEl('rect', 'Rect'),
    Circle: makeSvgEl('circle', 'Circle'),
    Path: makeSvgEl('path', 'Path'),
    Polygon: makeSvgEl('polygon', 'Polygon'),
    Line: makeSvgEl('line', 'Line'),
    Polyline: makeSvgEl('polyline', 'Polyline'),
    Text: makeSvgEl('text', 'SvgText'),
    Defs: makeSvgEl('defs', 'Defs'),
    RadialGradient: makeSvgEl('radialGradient', 'RadialGradient'),
    LinearGradient: makeSvgEl('linearGradient', 'LinearGradient'),
    Stop: makeSvgEl('stop', 'Stop'),
  };
});

vi.mock('react-native-reanimated', () => {
  const passThrough = <T,>(v: T): T => v;
  const Animated = {
    View: ({
      children,
      style,
      testID,
    }: {
      children?: React.ReactNode;
      style?: unknown;
      testID?: string;
    }) => (
      <div
        data-testid={testID}
        style={flattenStyle(style)}
      >
        {children}
      </div>
    ),
    createAnimatedComponent: <T,>(Comp: T): T => Comp,
  };
  return {
    __esModule: true,
    default: Animated,
    ...Animated,
    useSharedValue: <T,>(initial: T) => ({ value: initial }),
    useAnimatedStyle: (fn: () => Record<string, unknown>) => fn(),
    useAnimatedProps: (fn: () => Record<string, unknown>) => fn(),
    withTiming: passThrough,
    withSpring: passThrough,
    withSequence: (...args: unknown[]) => args[args.length - 1],
    withDelay: (_ms: number, v: unknown) => v,
    Easing: {
      linear: (t: number) => t,
      out: (fn: (t: number) => number) => fn,
      cubic: (t: number) => t,
      bezier: () => (t: number) => t,
    },
    FadeInDown: { duration: () => ({}) },
    FadeOutUp: { duration: () => ({}) },
  };
});

vi.mock('lucide-react-native', () => {
  const names = [
    'Activity',
    'AlarmClockOff',
    'Apple',
    'Archive',
    'Ban',
    'BarChart3',
    'BellOff',
    'Bike',
    'Book',
    'BookOpen',
    'Bookmark',
    'Calendar',
    'CalendarCheck',
    'Check',
    'ChevronDown',
    'ChevronLeft',
    'ChevronRight',
    'ChevronUp',
    'Circle',
    'Code',
    'Coffee',
    'CreditCard',
    'Crown',
    'Database',
    'Droplet',
    'Dumbbell',
    'Eye',
    'FileText',
    'Flame',
    'Folder',
    'Footprints',
    'Gamepad2',
    'GitCommitHorizontal',
    'GraduationCap',
    'Headphones',
    'Heart',
    'HeartPulse',
    'Hourglass',
    'Keyboard',
    'Landmark',
    'Languages',
    'Layers',
    'LayoutGrid',
    'List',
    'ListChecks',
    'Lock',
    'Mail',
    'Mic',
    'Minus',
    'Moon',
    'MoreHorizontal',
    'Music',
    'Newspaper',
    'Palette',
    'Pause',
    'PenTool',
    'Pencil',
    'Phone',
    'PieChart',
    'PiggyBank',
    'Pill',
    'Play',
    'Plus',
    'Receipt',
    'RotateCcw',
    'Scale',
    'Scissors',
    'Search',
    'Settings',
    'Share2',
    'Shield',
    'ShoppingBag',
    'Sigma',
    'Smartphone',
    'Snowflake',
    'Sparkles',
    'Sun',
    'Target',
    'Terminal',
    'Timer',
    'Trash2',
    'Trees',
    'TrendingUp',
    'Tv',
    'Utensils',
    'Vault',
    'Wallet',
    'Waves',
    'Wind',
    'X',
    'Zap',
  ];
  const mod: Record<string, unknown> = { __esModule: true };
  for (const name of names) {
    const Icon = ({
      size,
      color,
      strokeWidth,
    }: {
      size?: number;
      color?: string;
      strokeWidth?: number;
    }) => (
      <svg
        data-testid={`icon-${name}`}
        data-icon={name}
        width={size}
        height={size}
        stroke={color}
        strokeWidth={strokeWidth}
      />
    );
    Icon.displayName = name;
    mod[name] = Icon;
  }
  return mod;
});

vi.mock('expo-router', () => ({
  router: {
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    canDismiss: vi.fn(() => true),
    dismissAll: vi.fn(),
  },
  useLocalSearchParams: vi.fn(() => ({})),
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    canDismiss: vi.fn(() => true),
    dismissAll: vi.fn(),
  }),
  Link: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
}));

vi.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children, style }: { children?: React.ReactNode; style?: unknown }) => (
    <div style={flattenStyle(style)}>{children}</div>
  ),
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

vi.mock('react-native-view-shot', () => ({
  captureRef: vi.fn().mockResolvedValue('file:///cache/share.png'),
}));

vi.mock('expo-sharing', () => ({
  isAvailableAsync: vi.fn().mockResolvedValue(true),
  shareAsync: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('expo-keep-awake', () => ({
  activateKeepAwakeAsync: vi.fn().mockResolvedValue(undefined),
  deactivateKeepAwake: vi.fn(),
}));

vi.mock('expo-sqlite', () => ({
  openDatabaseAsync: vi.fn(),
}));

vi.mock('expo-crypto', () => {
  let seq = 0;
  return {
    randomUUID: vi.fn(() => {
      seq += 1;
      return `00000000-0000-4000-8000-${String(seq).padStart(12, '0')}`;
    }),
  };
});

vi.mock('expo-haptics', () => ({
  impactAsync: vi.fn().mockResolvedValue(undefined),
  notificationAsync: vi.fn().mockResolvedValue(undefined),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning' },
}));

vi.mock('expo-notifications', () => ({
  setNotificationHandler: vi.fn(),
  getPermissionsAsync: vi.fn().mockResolvedValue({ granted: false }),
  requestPermissionsAsync: vi.fn().mockResolvedValue({ granted: false }),
  getAllScheduledNotificationsAsync: vi.fn().mockResolvedValue([]),
  cancelScheduledNotificationAsync: vi.fn().mockResolvedValue(undefined),
  scheduleNotificationAsync: vi.fn().mockResolvedValue('mock-id'),
  SchedulableTriggerInputTypes: { DAILY: 'daily' },
}));
