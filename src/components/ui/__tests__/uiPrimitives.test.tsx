import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getThemePalette } from '@/theme/themes';
import { hexToRgba } from '@/theme/tokens';
import { resetStores } from '@/test/factories';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { HabitIconBadge } from '../HabitIconBadge';
import { HairlineSwitch } from '../HairlineSwitch';
import { MonoText } from '../MonoText';
import { RadialRingButton } from '../RadialRingButton';
import { TactileCard } from '../TactileCard';

describe('UI primitives', () => {
  beforeEach(() => {
    resetStores();
  });

  it('TactileCard switches surface/recessed palette and honors custom borderColor', () => {
    const palette = getThemePalette('obsidian_telemetry');
    const { container, rerender } = render(
      <TactileCard>
        <span>Card Body</span>
      </TactileCard>
    );
    const card = container.firstChild as HTMLElement;
    expect(card.style.backgroundColor).toBe(palette.surface);
    expect(card.style.borderColor).toBe(palette.border);
    expect(screen.getByText('Card Body')).toBeTruthy();

    rerender(
      <TactileCard variant="recessed" borderColor="#FF5468">
        <span>Well</span>
      </TactileCard>
    );
    const well = container.firstChild as HTMLElement;
    expect(well.style.backgroundColor).toBe(palette.recessed);
    expect(well.style.borderColor).toBe('#FF5468');
  });

  it('MonoText enforces tabular-nums and applies explicit weight variants', () => {
    render(
      <MonoText variant="big" weight="bold">
        12:34
      </MonoText>
    );
    const el = screen.getByText('12:34');
    expect(el.getAttribute('data-font-variant')).toBe('tabular-nums');
    expect(el.style.fontFamily).toContain('Bold');
  });

  it('HairlineSwitch toggles state, exposes aria-checked, and ignores press when disabled', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <HairlineSwitch value={false} onValueChange={onChange} accessibilityLabel="Auto Freeze" />
    );

    const sw = screen.getByRole('switch', { name: 'Auto Freeze' });
    expect(sw.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(sw);
    expect(onChange).toHaveBeenCalledWith(true);

    rerender(
      <HairlineSwitch
        value={true}
        onValueChange={onChange}
        disabled
        accessibilityLabel="Auto Freeze"
      />
    );
    const disabledSw = screen.getByRole('switch', { name: 'Auto Freeze' });
    expect(disabledSw.getAttribute('aria-checked')).toBe('true');
    expect(disabledSw.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(disabledSw);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('HabitIconBadge renders emojis, known lucide icons, fallback Terminal, and boxed tint', () => {
    const { container, rerender } = render(
      <HabitIconBadge iconKind="EMOJI" iconValue="🔥" color="#FFB020" size={20} boxed />
    );
    expect(screen.getByText('🔥')).toBeTruthy();
    const box = container.firstChild as HTMLElement;
    expect(box.style.backgroundColor).toBe(hexToRgba('#FFB020', 0.1));

    rerender(<HabitIconBadge iconKind="ICON" iconValue="droplet" color="#22D3EE" />);
    expect(screen.getByTestId('icon-Droplet')).toBeTruthy();

    rerender(<HabitIconBadge iconKind="ICON" iconValue="does-not-exist" color="#2EE59D" />);
    expect(screen.getByTestId('icon-Terminal')).toBeTruthy();
  });

  it('RadialRingButton clamps progress, rotates svg -90deg, renders all center modes, and handles press/longPress', () => {
    useSettingsStore.setState({ theme: 'obsidian_telemetry' });
    const onPress = vi.fn();
    const onLongPress = vi.fn();

    const { container, rerender } = render(
      <RadialRingButton
        progress={1.5}
        color="#2EE59D"
        isCompleted
        centerMode="check"
        onPress={onPress}
        onLongPress={onLongPress}
        accessibilityLabel="Complete habit"
      />
    );

    const svg = container.querySelector('svg')!;
    expect(svg.style.transform).toContain('rotate(-90deg)');
    const circles = container.querySelectorAll('circle');
    expect(circles).toHaveLength(2);
    // Clamped to 1.0 => dashOffset === 0
    expect(Number(circles[1]?.getAttribute('stroke-dashoffset'))).toBeCloseTo(0, 5);
    expect(screen.getByTestId('icon-Check')).toBeTruthy();

    const btn = screen.getByRole('button', { name: 'Complete habit' });
    fireEvent.click(btn);
    fireEvent.contextMenu(btn);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onLongPress).toHaveBeenCalledTimes(1);

    // progress=0 hides foreground arc
    rerender(
      <RadialRingButton
        progress={-0.2}
        color="#22D3EE"
        centerMode="plus"
        onPress={onPress}
      />
    );
    expect(container.querySelectorAll('circle')).toHaveLength(1);
    expect(screen.getByTestId('icon-Plus')).toBeTruthy();

    rerender(
      <RadialRingButton progress={0.5} color="#2EE59D" centerMode="play" onPress={onPress} />
    );
    expect(screen.getByTestId('icon-Play')).toBeTruthy();

    rerender(
      <RadialRingButton progress={0.5} color="#2EE59D" centerMode="pause" onPress={onPress} />
    );
    expect(screen.getByTestId('icon-Pause')).toBeTruthy();

    rerender(
      <RadialRingButton
        progress={0.4}
        color="#FF5468"
        centerMode="text"
        centerText="18m"
        onPress={onPress}
      />
    );
    expect(screen.getByText('18m')).toBeTruthy();
  });
});
