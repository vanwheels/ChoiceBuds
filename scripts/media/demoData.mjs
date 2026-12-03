// Fixed demo dataset for `npm run media`: one of Vanny's own teams, used with
// permission, never data read from a user's storage. Timestamps and ids are
// constants so repeated runs seed identical state.
//
// DEMO_IMPORT_TEXT is the team's Showdown export, verbatim. demoTeam.json is
// what the app's own import produced from that text (PokeAPI enrichment
// included), frozen by `node scripts/media/freezeDemoTeam.mjs`; rerun that
// after editing the text so the screenshots and the import GIF stay the same
// team.

import { readFileSync } from 'node:fs';

export const DEMO_TEAM_NAME = 'Pod Sand';

export const DEMO_IMPORT_TEXT = `Tough Cookie (Golisopod) @ Golisopite
Ability: Emergency Exit
Level: 50
Shiny: Yes
EVs: 13 HP / 32 Atk / 21 Spe
Adamant Nature
- Leech Life
- Iron Head
- Close Combat
- First Impression

Zutter (Tyranitar) @ Sitrus Berry
Ability: Sand Stream
Level: 50
Shiny: Yes
EVs: 32 HP / 11 Def / 20 SpD / 3 Spe
Careful Nature
- Rock Slide
- Crunch
- Low Kick
- Protect

Activated (Salamence) @ Salamencite
Ability: Intimidate
Level: 50
Shiny: Yes
EVs: 16 Atk / 18 SpA / 32 Spe
Hasty Nature
- Double Edge
- Hyper Voice
- Tailwind
- Protect

Coastal Wave (Basculegion) @ Choice Scarf
Ability: Adaptability
Level: 50
Shiny: Yes
EVs: 2 HP / 32 Atk / 32 Spe
Adamant Nature
- Wave Crash
- Last Respects
- Flip Turn
- Aqua Jet

BoomBoomPow (Rillaboom) @ Miracle Seed
Ability: Grassy Surge
Level: 50
Shiny: Yes
EVs: 32 HP / 15 Atk / 1 Def / 10 SpD / 8 Spe
Adamant Nature
- Fake Out
- Wood Hammer
- Grassy Glide
- U Turn

BodyToFlame (Volcarona) @ Grassy Seed
Ability: Flame Body
Level: 50
Shiny: Yes
EVs: 15 HP / 19 SpA / 32 Spe
Modest Nature
- Heat Wave
- Bug Buzz
- Quiver Dance
- Protect`;

export const FIXED_TIME = Date.UTC(2026, 0, 1);
export const DEMO_TEAM_ID = 'demo-team-1';

const DEMO_TEAM_JSON = new URL('./demoTeam.json', import.meta.url);

/** The frozen Team, or null before freezeDemoTeam.mjs has written it. */
function loadDemoTeam() {
  try {
    return JSON.parse(readFileSync(DEMO_TEAM_JSON, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

/** Mirrors TeamsDatabase (schemaVersion 2). */
const database = (teams) => ({
  schemaVersion: 2,
  teams,
  tombstones: [],
  lastModified: FIXED_TIME,
});

const demoTeam = loadDemoTeam();

/** Value for the 'teams-database' key: just the demo team. */
export const DEMO_TEAMS_DATABASE = demoTeam ? database([demoTeam]) : null;

/** A database with no teams, so the import GIF starts from an empty Teams page. */
export const EMPTY_TEAMS_DATABASE = database([]);
