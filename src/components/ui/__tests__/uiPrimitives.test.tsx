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

  it('TactileCard renders calm surface/recessed colors without nested borders or glow gradients', () => {
    const palette = getThemePalette('obsidian_telemetry');
    const { container, rerender } = render(
      <TactileCard>
        <span>Card Body</span>
      </TactileCard>
    );
    const card = container.firstChild as HTMLElement;
    expect(card.style.backgroundColor).toBe(palette.surface);
    expect(card.style.borderRadius).toBe('16px');
    expect(container.querySelector('radialGradient')).toBeNull();
    expect(screen.getByText('Card Body')).toBeTruthy();

    rerender(
      <TactileCard variant="recessed">
        <span>Well</span>
      </TactileCard>
    );
    const well = container.firstChild as HTMLElement;
    expect(well.style.backgroundColor).toBe(palette.recessed);
    expect(well.style.borderRadius).toBe('10px');
    expect(well.style.borderWidth).toBe('0px');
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

  it('HabitIconBadge renders emojis, known lucide icons, fallback Terminal, and calm borderless box', () => {
    const { container, rerender } = render(
      <HabitIconBadge iconKind="EMOJI" iconValue="🔥" color="#F59E0B" size={18} boxed />
    );
    expect(screen.getByText('🔥')).toBeTruthy();
    const box = container.firstChild as HTMLElement;
    expect(box.style.backgroundColor).toBe(hexToRgba('#F59E0B', 0.15));
    expect(box.style.width).toBe('34px');
    expect(box.style.height).toBe('34px');

    rerender(<HabitIconBadge iconKind="ICON" iconValue="droplet" color="#38BDF8" />);
    expect(screen.getByTestId('icon-Droplet')).toBeTruthy();

    rerender(<HabitIconBadge iconKind="ICON" iconValue="does-not-exist" color="#10B981" />);
    expect(screen.getByTestId('icon-Terminal')).toBeTruthy();
  });

  it('RadialRingButton renders calm rounded-square check button with partial perimeter rect and all modes', () => {
    useSettingsStore.setState({ theme: 'obsidian_telemetry' });
    const onPress = vi.fn();
    const onLongPress = vi.fn();

    const { container, rerender } = render(
      <RadialRingButton
        progress={1}
        color="#10B981"
        isCompleted
        centerMode="check"
        onPress={onPress}
        onLongPress={onLongPress}
        accessibilityLabel="Complete habit"
      />
    );

    const btn = screen.getByRole('button', { name: 'Complete habit' });
    expect(btn.style.borderRadius).toBe('10px');
    expect(container.querySelector('rect')).toBeNull();
    expect(screen.getByTestId('icon-Check')).toBeTruthy();

    fireEvent.click(btn);
    fireEvent.contextMenu(btn);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onLongPress).toHaveBeenCalledTimes(1);

    // Partial progress (0 < p < 1) renders perimeter SVG rect
    rerender(
      <RadialRingButton progress={0.5} color="#38BDF8" centerMode="plus" onPress={onPress} />
    );
    expect(container.querySelectorAll('rect')).toHaveLength(1);
    expect(screen.getByTestId('icon-Plus')).toBeTruthy();

    rerender(
      <RadialRingButton progress={0} color="#10B981" centerMode="play" onPress={onPress} />
    );
    expect(container.querySelector('rect')).toBeNull();
    expect(screen.getByTestId('icon-Play')).toBeTruthy();

    rerender(
      <RadialRingButton progress={0.5} color="#10B981" centerMode="pause" onPress={onPress} />
    );
    expect(screen.getByTestId('icon-Pause')).toBeTruthy();

    rerender(
      <RadialRingButton
        progress={0.4}
        color="#F43F5E"
        centerMode="text"
        centerText="18m"
        onPress={onPress}
      />
    );
    expect(screen.getByText('18m')).toBeTruthy();
  });
});
