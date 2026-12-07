// Content-ready waits for `npm run media`: each resolves only once what a
// capture pictures has actually rendered, because `networkidle` can fire
// before late sprite decodes or data-driven re-renders land (see
// .claude/rules/media-capture.md). Every wait counts its own content first,
// so it can't pass on a page where that content never mounted.

import { DEMO_TEAMS_DATABASE } from './demoData.mjs';

const TIMEOUT = 30000;

/** The demo team's species, which every team sprite uses as its alt text. */
export const DEMO_SPECIES = DEMO_TEAMS_DATABASE
  ? DEMO_TEAMS_DATABASE.teams[0].pokemon.map((p) => p.showdownData.species)
  : [];

/**
 * Waits until at least `min` <img>s intersect the viewport and every one of
 * them has decoded real pixels. A sprite that 404s never passes, which is
 * the point: a broken image shouldn't be captured as if it were content.
 */
export async function waitForImagesInView(page, min) {
  await page.waitForFunction(
    (minCount) => {
      const inView = [...document.querySelectorAll('img')].filter((img) => {
        const r = img.getBoundingClientRect();
        return (
          r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth
        );
      });
      return (
        inView.length >= minCount && inView.every((img) => img.complete && img.naturalWidth > 0)
      );
    },
    min,
    { timeout: TIMEOUT },
  );
}

/**
 * Waits until each species in `species` has an on-screen, decoded <img>
 * with that alt text: proof a team's own sprite row rendered, not just any
 * image on the page.
 */
export async function waitForSpeciesSprites(page, species) {
  await page.waitForFunction(
    (names) =>
      names.every((name) =>
        [...document.querySelectorAll('img')].some((img) => {
          const r = img.getBoundingClientRect();
          return (
            img.alt === name &&
            r.width > 0 &&
            r.bottom > 0 &&
            r.top < innerHeight &&
            img.complete &&
            img.naturalWidth > 0
          );
        }),
      ),
    species,
    { timeout: TIMEOUT },
  );
}

/**
 * Type Matchup: both coverage tables are up (they replace the "Loading move
 * data..." line only once every move's type has resolved) and the
 * offensive table's six column sprites, plus everything else on screen,
 * have decoded.
 */
export async function waitForTypeMatchup(page) {
  await page.waitForFunction(
    () =>
      document.querySelectorAll('table').length === 2 &&
      !document.body.innerText.includes('Loading move data'),
    null,
    { timeout: TIMEOUT },
  );
  await waitForSpeciesSprites(page, DEMO_SPECIES);
  await waitForImagesInView(page, DEMO_SPECIES.length);
}

/**
 * Speed Tiers: the tier grid holds all six team tiles (labelled "You") plus
 * threat tiles, and every sprite on screen has decoded. Counting "You"
 * proves the selected team's speeds were computed, not just the empty-state
 * line.
 */
export async function waitForSpeedTiers(page) {
  await page.waitForFunction(
    (teamSize) => {
      const tiles = [...document.querySelectorAll('div[title] > span:last-child')];
      const own = tiles.filter((s) => s.textContent === 'You').length;
      return own === teamSize && tiles.length > teamSize;
    },
    DEMO_SPECIES.length,
    { timeout: TIMEOUT },
  );
  await waitForImagesInView(page, DEMO_SPECIES.length);
}

/** Phone Teams list: the demo team's row shows all six decoded sprites. */
export async function waitForMobileTeams(page) {
  await waitForSpeciesSprites(page, DEMO_SPECIES);
  await waitForImagesInView(page, DEMO_SPECIES.length);
}

/**
 * Empty Teams page (the import GIF's first frame): the header reads
 * "0 teams" and no team sprite is on screen.
 */
export async function waitForEmptyTeams(page) {
  await page.getByText('0 teams', { exact: true }).filter({ visible: true }).waitFor({
    timeout: TIMEOUT,
  });
  await page.waitForFunction(
    (names) => ![...document.querySelectorAll('img')].some((img) => names.includes(img.alt)),
    DEMO_SPECIES,
    { timeout: TIMEOUT },
  );
}
