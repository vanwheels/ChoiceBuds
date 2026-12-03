import { describe, it, expect } from 'vitest';
import {
  CALC_TYPES,
  TYPELESS,
  formatTyping,
  pickType1,
  pickType2,
  resolveTypeOverride,
  type2Options,
} from './calcTypeOverride';

const CHARIZARD = ['Fire', 'Flying'] as const;

describe('calc type override picks', () => {
  it('offers all 18 types, capitalized like @smogon/calc', () => {
    expect(CALC_TYPES).toHaveLength(18);
    expect(CALC_TYPES).toContain('Fire');
    expect(CALC_TYPES).not.toContain(TYPELESS);
  });

  it('Type 1 replaces the first slot and keeps Type 2', () => {
    expect(pickType1(['Fire', 'Flying'], 'Water')).toEqual(['Water', 'Flying']);
  });

  it('Type 1 drops Type 2 when they would match', () => {
    expect(pickType1(['Fire', 'Flying'], 'Flying')).toEqual(['Flying']);
  });

  it('Typeless is only a whole typing: picking it drops Type 2', () => {
    expect(pickType1(['Fire', 'Flying'], TYPELESS)).toEqual([TYPELESS]);
  });

  it('a real Type 1 after Typeless starts a mono type', () => {
    expect(pickType1([TYPELESS], 'Water')).toEqual(['Water']);
  });

  it('Type 2 None leaves a single type (Soak)', () => {
    expect(pickType2(['Water', 'Flying'], null)).toEqual(['Water']);
  });

  it('Type 2 sets the second slot', () => {
    expect(pickType2(['Water'], 'Ground')).toEqual(['Water', 'Ground']);
  });

  it('Type 2 is ignored while Typeless', () => {
    expect(pickType2([TYPELESS], 'Ground')).toEqual([TYPELESS]);
  });

  it('Type 2 options exclude Type 1 and are empty while Typeless', () => {
    expect(type2Options('Fire')).not.toContain('Fire');
    expect(type2Options('Fire')).toHaveLength(17);
    expect(type2Options(TYPELESS)).toEqual([]);
  });
});

describe('resolveTypeOverride', () => {
  it('keeps a typing that differs from the species', () => {
    expect(resolveTypeOverride(['Water'], [...CHARIZARD])).toEqual(['Water']);
  });

  it('returns null when the pick matches the species typing, in either order', () => {
    expect(resolveTypeOverride(['Fire', 'Flying'], [...CHARIZARD])).toBeNull();
    expect(resolveTypeOverride(['Flying', 'Fire'], [...CHARIZARD])).toBeNull();
  });

  it('a mono type is not the same as a dual type containing it', () => {
    expect(resolveTypeOverride(['Fire'], [...CHARIZARD])).toEqual(['Fire']);
  });
});

describe('formatTyping', () => {
  it('joins with a slash and names the typeless type', () => {
    expect(formatTyping(['Fire', 'Flying'])).toBe('Fire/Flying');
    expect(formatTyping([TYPELESS])).toBe('Typeless');
  });
});
