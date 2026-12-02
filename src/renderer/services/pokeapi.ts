/**
 * Network communication service for PokeAPI integration
 * Direct fetch pipelines to https://pokeapi.co REST endpoints
 * NO web scraping or proxy middleware - official API only
 * All returned strings are forced to lowercase before hitting state
 */

import type {
  PokemonStats,
  PokeAPICacheEntry,
  ShowdownPokemon,
  ImportedPokemonInfo,
} from '../types/pokemon';
import { NEVER_EXPIRES } from '../utils/cacheExpiry';

/**
 * Base URL for PokeAPI v2
 */
const POKEAPI_BASE_URL = 'https://pokeapi.co/api/v2';

/**
 * Raw PokeAPI response structure for pokemon endpoint
 * Only includes fields we actually use
 */
interface PokeAPISpeciesResponse {
  id: number;
  name: string;
  // The true National Dex number, regardless of which form/gender-variant
  // resource was fetched - see transformAPIResponse's pokedexNumber comment
  // for why this app needs it instead of the top-level `id` above.
  species: { name: string; url: string };
  types: Array<{
    slot: number;
    type: {
      name: string;
    };
  }>;
  stats: Array<{
    base_stat: number;
    stat: {
      name: string;
    };
  }>;
  sprites: {
    front_default: string | null;
    other?: {
      'official-artwork'?: {
        front_default: string | null;
      };
    };
  };
  abilities: Array<{
    ability: {
      name: string;
    };
    is_hidden: boolean;
  }>;
}

/**
 * Fetches Pokémon data from PokeAPI
 * @param speciesName - Pokémon species name (will be normalized to lowercase)
 * @param gender - Optional gender for species with gender-divergent forms
 * @returns Promise resolving to PokeAPICacheEntry
 * @throws Error if fetch fails or species not found
 */
export async function fetchPokemonData(
  speciesName: string,
  gender?: 'M' | 'F' | 'N' | '',
): Promise<PokeAPICacheEntry> {
  // Normalize species name to lowercase and remove special characters
  const normalizedName = normalizeSpeciesForAPI(speciesName, gender);

  // Construct API URL
  const url = `${POKEAPI_BASE_URL}/pokemon/${normalizedName}`;

  try {
    const response = await fetch(url);

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error(`Pokémon species "${speciesName}" not found in PokeAPI`);
      }
      throw new Error(`PokeAPI request failed with status ${response.status}`);
    }

    const data: PokeAPISpeciesResponse = await response.json();

    // Transform API response to our cache entry format
    return transformAPIResponse(data);
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error(`Failed to fetch Pokémon data: ${String(error)}`, { cause: error });
  }
}

/**
 * Normalizes species name for API requests with gender-divergent form handling
 * Converts to lowercase, handles special forms and characters
 * Maps Showdown names to correct PokeAPI slugs for gender-divergent species
 * @param name - Raw species name
 * @param gender - Optional gender for species with gender-divergent forms
 * @returns Normalized lowercase species name for PokeAPI endpoint
 */
export function normalizeSpeciesForAPI(name: string, gender?: 'M' | 'F' | 'N' | ''): string {
  const nameLower = name.toLowerCase().trim();

  // Handle Basculegion Form/Gender Divergence
  if (nameLower === 'basculegion') {
    return gender === 'F' ? 'basculegion-female' : 'basculegion-male';
  }
  if (nameLower === 'basculegion-f') {
    return 'basculegion-female';
  }
  if (nameLower === 'basculegion-m') {
    return 'basculegion-male';
  }

  // Handle Indeedee Gender Divergence
  if (nameLower === 'indeedee') {
    return gender === 'F' ? 'indeedee-female' : 'indeedee-male';
  }
  if (nameLower === 'indeedee-f') {
    return 'indeedee-female';
  }
  if (nameLower === 'indeedee-m') {
    return 'indeedee-male';
  }

  // Handle Oinkologne Gender Divergence
  if (nameLower === 'oinkologne') {
    return gender === 'F' ? 'oinkologne-female' : 'oinkologne-male';
  }
  if (nameLower === 'oinkologne-f') {
    return 'oinkologne-female';
  }
  if (nameLower === 'oinkologne-m') {
    return 'oinkologne-male';
  }

  // Handle Meowstic Gender Divergence
  if (nameLower === 'meowstic') {
    return gender === 'F' ? 'meowstic-female' : 'meowstic-male';
  }
  if (nameLower === 'meowstic-f') {
    return 'meowstic-female';
  }
  if (nameLower === 'meowstic-m') {
    return 'meowstic-male';
  }

  // Handle common special cases
  let normalized = nameLower.replace(/['']/g, ''); // Remove apostrophes
  normalized = normalized.replace(/\s+/g, '-'); // Spaces to hyphens
  normalized = normalized.replace(/[.]/g, ''); // Remove periods

  // Handle specific form names that PokeAPI expects
  const formMappings: Record<string, string> = {
    'nidoran-f': 'nidoran-f',
    'nidoran-m': 'nidoran-m',
    'mr-mime': 'mr-mime',
    'mime-jr': 'mime-jr',
    'type-null': 'type-null',
    'tapu-koko': 'tapu-koko',
    'tapu-lele': 'tapu-lele',
    'tapu-bulu': 'tapu-bulu',
    'tapu-fini': 'tapu-fini',
    // PokeAPI has no bare "aegislash" slug - only its Blade/Shield stat-formes
    // (see utils/pokemonRules.ts). Showdown/pokepast.es exports always say
    // just "Aegislash" for its default forme, which is Shield.
    aegislash: 'aegislash-shield',
    // PokeAPI has no bare "palafin" slug either - only its Zero/Hero formes
    // (see utils/pokemonRules.ts). Showdown/pokepast.es exports always say
    // just "Palafin" for its default (team-building) forme, which is Zero.
    palafin: 'palafin-zero',
    // Same class of gap as aegislash/palafin above, found live 2026-07-19 while
    // auditing PokeAPI's new "champions" version group: these species also have
    // no bare PokeAPI slug, only their default-variety forme, but weren't
    // caught yet because Showdown/pokepast.es exports them by bare name for
    // their default forme same as Aegislash/Palafin. Confirmed live 404 on
    // `/pokemon/mimikyu` etc. before this fix - Mimikyu is an extremely common
    // VGC pick, so this was a real, silent import-enrichment failure.
    gourgeist: 'gourgeist-average',
    lycanroc: 'lycanroc-midday',
    maushold: 'maushold-family-of-four',
    mimikyu: 'mimikyu-disguised',
    morpeko: 'morpeko-full-belly',
    pyroar: 'pyroar-male',
    // Same class of gap as the block above, found 2026-09-14 while diagnosing
    // VGCPastes catalog sprite-matching gaps (see docs/investigations/
    // vgcpastes-catalog-sprite-matching.md) rather than the original 2026-07-19
    // audit - confirmed live 404 on `/pokemon/toxtricity` (200 on
    // `/pokemon/toxtricity-amped`) before this fix. Toxtricity is a common
    // enough VGC pick that this was a real, silent import-enrichment failure
    // the same way Mimikyu's was.
    toxtricity: 'toxtricity-amped',
    // Reg M-D: Showdown exports Curly Tatsugiri as bare "Tatsugiri", but PokeAPI
    // has no bare `tatsugiri` resource (confirmed 404 on 2026-11-24). Droopy and
    // Stretchy export with their suffix, which already matches PokeAPI's slugs.
    tatsugiri: 'tatsugiri-curly',
    // @smogon/calc spells the Paldean Tauros breeds without "-breed" (see
    // utils/pokemonRules.ts) but PokeAPI's actual slugs all keep it - confirmed
    // live 404 on `/pokemon/tauros-paldea-combat` before this fix.
    'tauros-paldea-combat': 'tauros-paldea-combat-breed',
    'tauros-paldea-blaze': 'tauros-paldea-blaze-breed',
    'tauros-paldea-aqua': 'tauros-paldea-aqua-breed',
    // Reg M-D: Showdown's "Greninja-Bond" is PokeAPI's `greninja-battle-bond`
    // (bare `greninja-bond` 404s). utils/pokemonRules.ts maps it the same way.
    'greninja-bond': 'greninja-battle-bond',
  };

  return formMappings[normalized] || normalized;
}

/**
 * Parses the trailing numeric id out of a PokeAPI resource URL (e.g.
 * "https://pokeapi.co/api/v2/pokemon-species/876/" -> 876) - same pattern
 * useSpeciesRoster.ts's extractIdFromUrl already uses for the roster list.
 * Null (not NaN) when the URL is missing or doesn't end in a number, so
 * callers can `?? fallback` cleanly.
 */
function extractPokedexNumberFromSpeciesUrl(url: string | undefined): number | null {
  if (!url) return null;
  const match = url.match(/\/(\d+)\/?$/);
  return match ? Number(match[1]) : null;
}

/**
 * Transforms raw PokeAPI response into our cache entry format
 * Forces all string values to lowercase
 * @param data - Raw API response
 * @returns Formatted PokeAPICacheEntry
 */
function transformAPIResponse(data: PokeAPISpeciesResponse): PokeAPICacheEntry {
  const now = Date.now();

  // Extract types array (forced to lowercase)
  const types = data.types.sort((a, b) => a.slot - b.slot).map((t) => t.type.name.toLowerCase());

  // Extract base stats
  const baseStats: PokemonStats = {
    hp: 0,
    attack: 0,
    defense: 0,
    specialAttack: 0,
    specialDefense: 0,
    speed: 0,
  };

  for (const stat of data.stats) {
    const statName = stat.stat.name.toLowerCase();
    switch (statName) {
      case 'hp':
        baseStats.hp = stat.base_stat;
        break;
      case 'attack':
        baseStats.attack = stat.base_stat;
        break;
      case 'defense':
        baseStats.defense = stat.base_stat;
        break;
      case 'special-attack':
        baseStats.specialAttack = stat.base_stat;
        break;
      case 'special-defense':
        baseStats.specialDefense = stat.base_stat;
        break;
      case 'speed':
        baseStats.speed = stat.base_stat;
        break;
    }
  }

  // Extract sprite URL (prefer official artwork, fallback to front_default)
  let spriteUrl = data.sprites.front_default || '';
  if (data.sprites.other?.['official-artwork']?.front_default) {
    spriteUrl = data.sprites.other['official-artwork'].front_default;
  }

  // Extract abilities (forced to lowercase)
  const abilities = data.abilities.map((a) => a.ability.name.toLowerCase());

  return {
    species: data.name.toLowerCase(),
    // This specific form/gender-variant RESOURCE's own id (PokeAPI assigns
    // ids from its 10001+ "extra forms" space to anything that isn't a
    // species' single default form) - utils/spriteUrl.ts's getPixelSpriteUrl
    // needs this exact value to build that form's own correct sprite URL
    // (e.g. Indeedee-Female's real sprite file is .../10186.png). Must NOT
    // be replaced with the species' National Dex number - see
    // nationalDexNumber below for that.
    pokedexNumber: data.id,
    // The true National Dex number regardless of which form was fetched
    // (Indeedee #876, Rotom #479, not their form-resource ids above) -
    // parsed from this same response's species.url, not a second fetch.
    // Undefined (not a bad fallback value) if that url is ever missing/
    // malformed - see PokeAPICacheEntry's own doc comment for why this is a
    // separate optional field rather than overwriting pokedexNumber.
    nationalDexNumber: extractPokedexNumberFromSpeciesUrl(data.species?.url) ?? undefined,
    types,
    baseStats,
    spriteUrl,
    abilities,
    cachedAt: now,
    expiresAt: NEVER_EXPIRES,
  };
}

/**
 * Fetches item sprite URL from PokeAPI
 * @param itemName - Item name (will be normalized to lowercase)
 * @returns Promise resolving to sprite URL or null if not found
 */
export async function fetchItemSprite(itemName: string): Promise<string | null> {
  const normalizedName = itemName.toLowerCase().trim().replace(/\s+/g, '-');
  const url = `${POKEAPI_BASE_URL}/item/${normalizedName}`;

  try {
    const response = await fetch(url);

    if (!response.ok) {
      return null; // Item not found, return null instead of throwing
    }

    const data = await response.json();
    return data.sprites?.default || null;
  } catch (error) {
    console.warn(`Failed to fetch item sprite for "${itemName}":`, error);
    return null;
  }
}

/**
 * Validates if a cache entry is still valid (not expired)
 * @param entry - Cache entry to validate
 * @returns True if cache entry is still valid
 */
export function isCacheEntryValid(entry: PokeAPICacheEntry): boolean {
  return Date.now() < entry.expiresAt;
}

/**
 * Batch fetches multiple Pokémon data entries
 * Useful for importing full teams
 * @param speciesNames - Array of species names
 * @returns Promise resolving to array of cache entries (nulls for failures)
 */
export async function fetchPokemonBatch(
  speciesNames: string[],
): Promise<Array<PokeAPICacheEntry | null>> {
  const promises = speciesNames.map(async (name) => {
    try {
      return await fetchPokemonData(name);
    } catch (error) {
      console.error(`Failed to fetch data for "${name}":`, error);
      return null;
    }
  });

  return Promise.all(promises);
}

/**
 * Enriches parsed Showdown Pokémon data with PokeAPI metadata
 * Checks cache first, fetches from API if needed, then caches result
 * Handles gender-divergent species by passing gender to API normalization
 * @param showdownPokemon - Parsed Showdown format Pokémon
 * @param getCachedEntry - Cache getter function
 * @param setCacheEntry - Cache setter function
 * @returns Promise resolving to fully enriched ImportedPokemonInfo
 */
export async function enrichPokemonWithAPI(
  showdownPokemon: ShowdownPokemon,
  getCachedEntry: (species: string) => PokeAPICacheEntry | null,
  setCacheEntry: (species: string, entry: PokeAPICacheEntry) => Promise<boolean>,
): Promise<ImportedPokemonInfo> {
  const species = showdownPokemon.species;
  const gender = showdownPokemon.gender;

  // Generate cache key using normalized API name to ensure consistency
  const cacheKey = normalizeSpeciesForAPI(species, gender);

  // Step 1: Check cache first using the normalized cache key
  let apiData = getCachedEntry(cacheKey);

  // Step 2: If not cached or expired, fetch from API
  if (!apiData) {
    apiData = await fetchPokemonData(species, gender);

    // Step 3: Cache the fetched data using the normalized cache key
    await setCacheEntry(cacheKey, apiData);
  }

  // Step 4: Combine Showdown data with API data
  const enrichedPokemon: ImportedPokemonInfo = {
    showdownData: showdownPokemon,
    pokedexNumber: apiData.pokedexNumber,
    nationalDexNumber: apiData.nationalDexNumber,
    types: apiData.types,
    baseStats: apiData.baseStats,
    spriteUrl: apiData.spriteUrl,
    importedAt: Date.now(),
    id: crypto.randomUUID(),
  };

  return enrichedPokemon;
}
