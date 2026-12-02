import { describe, it, expect, vi, afterEach } from 'vitest';
import type { MoveData } from '../types/pokemon';
import { applyEffectChance, isMissingEffectChance } from './moveEffectChance';
import { applyMoveReadBoundary } from './gameDataReadBoundary';
import { fetchMoveData } from '../services/pokeapiService';
import rockSlideResponse from '../services/__fixtures__/pokeapiMoveRockSlide.json';

function makeMove(overrides: Partial<MoveData> = {}): MoveData {
  return {
    name: 'thunderbolt',
    type: 'electric',
    category: 'special',
    power: 90,
    pp: 15,
    accuracy: 100,
    description: 'Has a chance to paralyze the target.',
    flags: [],
    target: 'selected-pokemon',
    meta: { ailment: 'paralysis', ailmentChance: 10, flinchChance: 0, critRate: 0 },
    effectChance: 10,
    cachedAt: 0,
    expiresAt: 1,
    ...overrides,
  };
}

describe('applyEffectChance', () => {
  it('puts the effect chance into a bare "a chance to" clause', () => {
    expect(applyEffectChance(makeMove()).description).toBe(
      'Has a 10% chance to paralyze the target.',
    );
  });

  it('fills every chance clause, since one effect_chance covers them all', () => {
    const move = makeMove({
      description: 'Has a chance to paralyze the target and a chance to make the target flinch.',
    });
    expect(applyEffectChance(move).description).toBe(
      'Has a 10% chance to paralyze the target and a 10% chance to make the target flinch.',
    );
  });

  it('leaves crit-rate and "higher chance" wording alone', () => {
    const blazeKick = makeMove({
      description: 'Has an increased chance for a critical hit and a chance to burn the target.',
    });
    expect(applyEffectChance(blazeKick).description).toBe(
      'Has an increased chance for a critical hit and a 10% chance to burn the target.',
    );
    const chatter = makeMove({
      description: 'Has a higher chance to confuse the target when the recorded sound is louder.',
      effectChance: 100,
    });
    expect(applyEffectChance(chatter).description).toBe(chatter.description);
  });

  it('leaves text unchanged when the chance is unknown', () => {
    const legacy = makeMove();
    delete legacy.effectChance;
    expect(applyEffectChance(legacy).description).toBe('Has a chance to paralyze the target.');
    expect(applyEffectChance(makeMove({ effectChance: null })).description).toBe(
      'Has a chance to paralyze the target.',
    );
  });

  it('leaves text that already states its percentage alone', () => {
    const move = makeMove({ description: 'Has a 20% chance to make the target flinch.' });
    expect(applyEffectChance(move).description).toBe(move.description);
  });
});

describe('isMissingEffectChance', () => {
  it('flags only a legacy entry whose text still needs a number', () => {
    const legacy = makeMove();
    delete legacy.effectChance;
    expect(isMissingEffectChance(legacy)).toBe(true);

    const legacyNoChance = makeMove({ description: 'Inflicts regular damage.' });
    delete legacyNoChance.effectChance;
    expect(isMissingEffectChance(legacyNoChance)).toBe(false);

    expect(isMissingEffectChance(makeMove({ effectChance: null }))).toBe(false);
    expect(isMissingEffectChance(makeMove())).toBe(false);
  });
});

describe('Rock Slide from a saved PokeAPI response', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('shows 30% under Reg M-C and the Champions 20% under Reg M-D', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => rockSlideResponse }),
    );
    const move = await fetchMoveData('rock-slide');
    expect(move?.effectChance).toBe(30);

    expect(applyMoveReadBoundary(move!, 'REG-MC').description).toBe(
      'Has a 30% chance to make the target flinch.',
    );
    expect(applyMoveReadBoundary(move!, 'REG-MD').description).toBe(
      'Has a 20% chance to make the target flinch.',
    );
  });
});
