#!/usr/bin/env node
// `npm run media` - regenerates docs/media/*.png and *.gif from the fixed demo
// dataset (scripts/media/demoData.mjs), never real user data. Starts the web
// dev server if it isn't already up, seeds a fresh browser context's
// IndexedDB per capture, then screenshots each screen at a fixed viewport and
// records the GIFs (scripts/media/gifs.mjs). File names describe the screen,
// so reruns replace files without touching README links.

import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DEMO_TEAM_NAME, DEMO_TEAMS_DATABASE } from './media/demoData.mjs';
import { captureGifs } from './media/gifs.mjs';
import { waitForMobileTeams, waitForSpeedTiers, waitForTypeMatchup } from './media/ready.mjs';
import {
  OUT_DIR,
  ensureServer,
  launch,
  openTab,
  seed,
  waitForTeamsPage,
} from './media/session.mjs';

const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 375, height: 812 };
// TeamCardRosterGrid only lays the six Pokémon out in one row once its
// container reaches 1220px, which DESKTOP's width leaves it just short of.
const WIDE = { width: 1600, height: 900 };

/**
 * Screens to capture. `tab` is the sidebar label to click first (null =
 * landing tab). `fitHeight` grows the viewport to the page's full content
 * height, for screens whose point is below the fold. `ready` runs last,
 * right before the screenshot, and resolves once the pictured content has
 * rendered (scripts/media/ready.mjs).
 */
const SHOTS = [
  { name: 'teams.png', viewport: WIDE, tab: null, fitHeight: true, ready: waitForMoveColors },
  { name: 'type-matchup.png', viewport: DESKTOP, tab: 'Type Matchup', ready: waitForTypeMatchup },
  { name: 'speed-tiers.png', viewport: DESKTOP, tab: 'Speed Tiers', ready: waitForSpeedTiers },
  {
    name: 'teams-mobile.png',
    viewport: PHONE,
    tab: null,
    mobile: true,
    ready: waitForMobileTeams,
  },
];

/**
 * The expanded team card runs two rows of three cards, past a 900px viewport;
 * growing the viewport to the tallest element's scrollHeight brings the
 * second row into frame.
 */
async function fitViewportToContent(page, width) {
  const height = await page.evaluate(() =>
    Math.max(...[...document.querySelectorAll('*')].map((el) => el.scrollHeight)),
  );
  await page.setViewportSize({ width, height });
  await page.waitForLoadState('networkidle');
}

/**
 * Waits until all 24 move bubbles show their type color. Expanding fires
 * hundreds of movepool requests, and each equipped move's bubble keeps
 * MoveBubbleGrid's NEUTRAL_THEME until its own data lands, which can be after
 * networkidle. Checked last, right before the screenshot: checked any
 * earlier, the bubbles were seen colored and still captured gray. Counting
 * the bubbles first stops the check passing before any have rendered, and
 * the text class tells neutral apart from Dark-type moves (same bg-zinc-800).
 */
async function waitForMoveColors(page) {
  await page.waitForFunction(
    () => {
      const bubbles = document.querySelectorAll('[data-pokemon-card] .cursor-grab');
      const neutral = document.querySelectorAll(
        '[data-pokemon-card] .cursor-grab.bg-zinc-800.text-zinc-400',
      );
      return bubbles.length === 24 && neutral.length === 0;
    },
    null,
    { timeout: 30000 },
  );
}

async function capture(browser, shot) {
  // Fresh context per shot: empty storage every time, so no run depends on the last.
  const context = await browser.newContext({
    viewport: shot.viewport,
    deviceScaleFactor: 1,
    ...(shot.mobile ? { isMobile: true, hasTouch: true } : {}),
  });
  const page = await context.newPage();
  await seed(page, DEMO_TEAMS_DATABASE);
  await page.reload();
  await waitForTeamsPage(page);
  await page.getByRole('img').filter({ visible: true }).first().waitFor();
  // Desktop only: the expanded card shows full sets (the phone card has no expand control).
  if (!shot.mobile) await page.getByTitle('Expand').first().click();
  if (shot.tab) await openTab(page, shot.tab, DEMO_TEAM_NAME);
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  if (shot.fitHeight) await fitViewportToContent(page, shot.viewport.width);
  await shot.ready(page);
  await page.screenshot({ path: path.join(OUT_DIR, shot.name) });
  console.log(`wrote docs/media/${shot.name}`);
  await context.close();
}

async function main() {
  if (!DEMO_TEAMS_DATABASE) {
    throw new Error(
      'scripts/media/demoTeam.json is missing: run node scripts/media/freezeDemoTeam.mjs',
    );
  }
  mkdirSync(OUT_DIR, { recursive: true });
  const server = await ensureServer();
  try {
    const browser = await launch();
    try {
      for (const shot of SHOTS) await capture(browser, shot);
      await captureGifs(browser);
    } finally {
      await browser.close();
    }
  } finally {
    if (server) server.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
