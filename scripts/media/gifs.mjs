// GIF pass of `npm run media`: each GIF is one scripted interaction recorded
// by Playwright to .webm, then cut and converted with the system `ffmpeg`.
// Only the interaction itself is kept: setup (seeding, page load, sprite
// fetches) happens before the clip's start mark, so it never shows up.

import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  DEMO_IMPORT_TEXT,
  DEMO_TEAM_NAME,
  DEMO_TEAMS_DATABASE,
  EMPTY_TEAMS_DATABASE,
} from './demoData.mjs';
import { OUT_DIR, WEB_URL, openTab, seed, waitForTeamsPage } from './session.mjs';

// Recorded larger than the GIF and scaled down, so text stays crisp after
// lanczos scaling instead of rendering at a cramped 800px layout.
const VIEWPORT = { width: 1200, height: 750 };
const GIF_WIDTH = 800;
const GIF_FPS = 12;
/** README budget: past this a GIF slows the GitHub page noticeably. */
const MAX_BYTES = 5 * 1024 * 1024;
/** Still frames kept after the interaction so the result is readable before the loop restarts. */
const HOLD_MS = 1500;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Opens the import modal, fills it from demo data, and waits for the saved team's card. */
async function importDemoTeam(page, typeDelay) {
  await page.getByRole('button', { name: 'Add New Team' }).filter({ visible: true }).click();
  await page.locator('#teamName').pressSequentially(DEMO_TEAM_NAME, { delay: typeDelay });
  await page.locator('#pasteArea').fill(DEMO_IMPORT_TEXT);
  await sleep(typeDelay ? 600 : 0);
  await page.getByRole('button', { name: 'Import Team' }).click();
  await page.locator('#pasteArea').waitFor({ state: 'detached', timeout: 30000 });
  // The team name renders in an <input>, which getByText can't see; the
  // header's count is plain text.
  await page.getByText('1 team', { exact: true }).filter({ visible: true }).waitFor();
  await page.waitForLoadState('networkidle');
}

/**
 * Each GIF: `db` is seeded before load, `prepare` gets the page to the
 * clip's first frame, `act` is the one interaction that's recorded.
 */
const GIFS = [
  {
    name: 'team-import.gif',
    db: EMPTY_TEAMS_DATABASE,
    // A cold import spends ~6s on PokeAPI enrichment, which alone would blow
    // the 3-8s clip length. Importing once off-clip fills the context's
    // 'pokeapi-cache' key; re-seeding the teams then resets the page to empty
    // while the cache stays, so the recorded import runs at cached speed.
    prepare: async (page) => {
      await importDemoTeam(page, 0);
      await seed(page, EMPTY_TEAMS_DATABASE);
      await page.reload();
      await waitForTeamsPage(page);
      await page.waitForLoadState('networkidle');
    },
    act: (page) => importDemoTeam(page, 40),
  },
  {
    name: 'speed-tiers-trick-room.gif',
    db: DEMO_TEAMS_DATABASE,
    prepare: async (page) => {
      await openTab(page, 'Speed Tiers', DEMO_TEAM_NAME);
      // The reorder happens in the list below the field controls; scroll so
      // the Trick Room row sits at the top and the list fills the frame.
      await page.mouse.move(VIEWPORT.width / 2, VIEWPORT.height / 2);
      const { y } = await page.getByText('Trick Room', { exact: true }).boundingBox();
      await page.mouse.wheel(0, y - 40);
      await sleep(500);
    },
    act: async (page) => {
      const toggle = page.locator(
        "xpath=//label[normalize-space()='Trick Room']/following-sibling::button",
      );
      await sleep(800);
      await toggle.click();
      await sleep(1800);
      await toggle.click();
    },
  },
];

function toGif(videoPath, startMs, durationMs, outPath) {
  const filter =
    `fps=${GIF_FPS},scale=${GIF_WIDTH}:-1:flags=lanczos,split[a][b];` +
    '[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle';
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-loglevel',
      'error',
      '-i',
      videoPath,
      '-ss',
      (startMs / 1000).toFixed(2),
      '-t',
      (durationMs / 1000).toFixed(2),
      '-vf',
      filter,
      '-loop',
      '0',
      outPath,
    ],
    { stdio: 'inherit' },
  );
}

async function record(browser, gif, videoDir) {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    recordVideo: { dir: videoDir, size: VIEWPORT },
  });
  const page = await context.newPage();
  // Recording starts with the page, so marks are measured from here.
  const t0 = Date.now();
  await seed(page, gif.db);
  await page.goto(WEB_URL);
  await waitForTeamsPage(page);
  await page.waitForLoadState('networkidle');
  await gif.prepare(page);
  const start = Date.now() - t0;
  await gif.act(page);
  await sleep(HOLD_MS);
  const end = Date.now() - t0;
  const video = page.video();
  await context.close();
  return { videoPath: await video.path(), start, duration: end - start };
}

/** Records every GIF into docs/media; throws if one is over the size budget. */
export async function captureGifs(browser) {
  const videoDir = mkdtempSync(path.join(os.tmpdir(), 'choicebuds-media-'));
  const oversized = [];
  try {
    for (const gif of GIFS) {
      const { videoPath, start, duration } = await record(browser, gif, videoDir);
      const outPath = path.join(OUT_DIR, gif.name);
      toGif(videoPath, start, duration, outPath);
      const bytes = statSync(outPath).size;
      const mb = (bytes / 1024 / 1024).toFixed(2);
      console.log(`wrote docs/media/${gif.name} (${(duration / 1000).toFixed(1)}s, ${mb} MB)`);
      if (bytes > MAX_BYTES) oversized.push(`${gif.name} (${mb} MB)`);
    }
  } finally {
    // Best-effort: Windows can refuse the delete while Chrome still holds a
    // handle, and that must not mask the error that actually stopped the run.
    try {
      rmSync(videoDir, { recursive: true, force: true });
    } catch (err) {
      console.warn(`Could not remove ${videoDir}: ${err.message}`);
    }
  }
  if (oversized.length) throw new Error(`Over the GIF size budget: ${oversized.join(', ')}`);
}
