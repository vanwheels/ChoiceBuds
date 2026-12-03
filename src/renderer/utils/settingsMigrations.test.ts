import { describe, it, expect } from 'vitest';
import { resolveDefaultRegulation } from './settingsMigrations';
import { getLatestSeason } from '../config/seasons';

describe('resolveDefaultRegulation', () => {
  it('pins the live default to Reg M-D', () => {
    expect(getLatestSeason().regulation).toBe('Reg M-D');
    expect(resolveDefaultRegulation({}, getLatestSeason().regulation).defaultRegulation).toBe(
      'Reg M-D',
    );
  });

  it('moves a user still on the previous latest regulation to the new one', () => {
    const result = resolveDefaultRegulation(
      { defaultRegulation: 'Reg M-C', defaultRegulationLatestSeen: 'Reg M-C' },
      'Reg M-D',
    );
    expect(result).toEqual({
      defaultRegulation: 'Reg M-D',
      defaultRegulationLatestSeen: 'Reg M-D',
    });
  });

  it('keeps a deliberate older pick when a new regulation ships', () => {
    const result = resolveDefaultRegulation(
      { defaultRegulation: 'Reg M-B', defaultRegulationLatestSeen: 'Reg M-C' },
      'Reg M-D',
    );
    expect(result).toEqual({
      defaultRegulation: 'Reg M-B',
      defaultRegulationLatestSeen: 'Reg M-D',
    });
  });

  it('keeps an older pick made while the current regulation was already latest, including M-A', () => {
    const result = resolveDefaultRegulation(
      { defaultRegulation: 'Reg M-A', defaultRegulationLatestSeen: 'Reg M-D' },
      'Reg M-D',
    );
    expect(result.defaultRegulation).toBe('Reg M-A');
  });

  it('treats a legacy file (no latest-seen field) on Reg M-C as the stale default and moves it to M-D', () => {
    expect(resolveDefaultRegulation({ defaultRegulation: 'Reg M-C' }, 'Reg M-D')).toEqual({
      defaultRegulation: 'Reg M-D',
      defaultRegulationLatestSeen: 'Reg M-D',
    });
  });

  it('keeps a legacy file on Reg M-B', () => {
    expect(
      resolveDefaultRegulation({ defaultRegulation: 'Reg M-B' }, 'Reg M-D').defaultRegulation,
    ).toBe('Reg M-B');
  });

  it('still corrects a legacy file on Reg M-A, the old hardcoded fallback', () => {
    expect(
      resolveDefaultRegulation({ defaultRegulation: 'Reg M-A' }, 'Reg M-D').defaultRegulation,
    ).toBe('Reg M-D');
  });

  it('falls back to the latest regulation for a missing or unknown value', () => {
    expect(resolveDefaultRegulation({}, 'Reg M-D').defaultRegulation).toBe('Reg M-D');
    expect(
      resolveDefaultRegulation({ defaultRegulation: 'Reg Z-9' as never }, 'Reg M-D')
        .defaultRegulation,
    ).toBe('Reg M-D');
  });

  it('leaves a user already on the latest regulation unchanged', () => {
    expect(
      resolveDefaultRegulation(
        { defaultRegulation: 'Reg M-D', defaultRegulationLatestSeen: 'Reg M-D' },
        'Reg M-D',
      ),
    ).toEqual({ defaultRegulation: 'Reg M-D', defaultRegulationLatestSeen: 'Reg M-D' });
  });
});
