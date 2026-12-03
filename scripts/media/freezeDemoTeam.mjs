#!/usr/bin/env node
// Regenerates scripts/media/demoTeam.json by importing DEMO_IMPORT_TEXT
// through the web app's real Import Team modal and reading back the saved
// team. Run it after changing the demo text; `npm run media` then seeds the
// frozen result without a PokeAPI round-trip per screenshot. Ids and
// timestamps are replaced with constants so the file only changes when the
// team does.

import { writeFileSync } from 'node:fs';
import {
  DEMO_IMPORT_TEXT,
  DEMO_TEAM_ID,
  DEMO_TEAM_NAME,
  EMPTY_TEAMS_DATABASE,
  FIXED_TIME,
} from './demoData.mjs';
import {
  WEB_URL,
  ensureServer,
  importTeam,
  launch,
  readTeamsDatabase,
  seed,
  waitForTeamsPage,
} from './session.mjs';

const OUT = new URL('./demoTeam.json', import.meta.url);

/** Swaps the import's random ids and wall-clock times for fixed values. */
function normalize(team) {
  return {
    ...team,
    id: DEMO_TEAM_ID,
    createdAt: FIXED_TIME,
    updatedAt: FIXED_TIME,
    pokemon: team.pokemon.map((p, i) => ({
      ...p,
      id: `${DEMO_TEAM_ID}-mon-${i}`,
      importedAt: FIXED_TIME,
    })),
  };
}

async function main() {
  const server = await ensureServer();
  const browser = await launch();
  try {
    const page = await (await browser.newContext()).newPage();
    await seed(page, EMPTY_TEAMS_DATABASE);
    await page.goto(WEB_URL);
    await waitForTeamsPage(page);
    await importTeam(page, DEMO_TEAM_NAME, DEMO_IMPORT_TEXT, 0);
    const { teams } = await readTeamsDatabase(page);
    if (teams.length !== 1 || teams[0].pokemon.length !== 6) {
      throw new Error(
        `Expected one 6-Pokémon team, got ${JSON.stringify(teams.map((t) => t.pokemon.length))}`,
      );
    }
    writeFileSync(OUT, `${JSON.stringify(normalize(teams[0]), null, 2)}\n`);
    console.log('wrote scripts/media/demoTeam.json');
  } finally {
    await browser.close();
    if (server) server.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
