// Browser/server plumbing shared by `npm run media`'s screenshot and GIF
// passes: start the web dev server if needed, launch real Chrome, and seed a
// fresh context's IndexedDB with demo data before the app reads it.

import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const WEB_URL = 'http://localhost:5174';
export const APP_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const OUT_DIR = path.join(APP_DIR, 'docs', 'media');

async function isUp() {
  try {
    await fetch(WEB_URL, { signal: AbortSignal.timeout(1000) });
    return true;
  } catch {
    return false;
  }
}

/** Starts the web dev server unless one is already up; returns the child to kill, or null. */
export async function ensureServer() {
  if (await isUp()) return null;
  console.log('Starting web dev server...');
  // Runs Vite's bin directly: Node on Windows can't spawn a .cmd shim without
  // a shell, and a shell would orphan the real process on kill (see devMobile.mjs).
  const child = spawn(
    process.execPath,
    [path.join(APP_DIR, 'node_modules/vite/bin/vite.js'), '--config', 'web/vite.config.ts'],
    { cwd: APP_DIR, stdio: 'ignore' },
  );
  for (let i = 0; i < 100; i++) {
    if (await isUp()) return child;
    await new Promise((r) => setTimeout(r, 300));
  }
  child.kill();
  throw new Error(`Timed out waiting for ${WEB_URL}`);
}

/** Real Chrome, falling back to a local Opera GX install (Chromium-based) when Chrome isn't found. */
export async function launch() {
  try {
    return await chromium.launch({ channel: 'chrome' });
  } catch (err) {
    const opera =
      process.env.LOCALAPPDATA &&
      path.join(process.env.LOCALAPPDATA, 'Programs', 'Opera GX', 'opera.exe');
    if (!opera || !existsSync(opera)) throw err;
    return chromium.launch({ executablePath: opera });
  }
}

/** Writes `db` as the 'teams-database' value; the caller reloads so the app picks it up. */
export async function seed(page, db) {
  await page.goto(WEB_URL);
  await page.evaluate(
    (value) =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('choicebuds', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('kv');
        req.onsuccess = () => {
          const tx = req.result.transaction('kv', 'readwrite');
          tx.objectStore('kv').put(value, 'teams-database');
          tx.oncomplete = () => {
            req.result.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
        req.onerror = () => reject(req.error);
      }),
    db,
  );
}

/** Waits until the Teams page has rendered and fonts are in, so captures aren't mid-load. */
export async function waitForTeamsPage(page) {
  await page.getByText('My Teams', { exact: true }).filter({ visible: true }).waitFor();
  await page.evaluate(() => document.fonts.ready);
}

/**
 * Clicks a sidebar tab and, on tabs that open on an empty team picker (Type
 * Matchup, Speed Tiers), picks `teamName` so the capture shows real content.
 */
export async function openTab(page, tab, teamName) {
  await page.getByRole('button', { name: tab }).first().click();
  const picker = page.getByRole('button', { name: 'Select a team...' }).filter({ visible: true });
  const hasPicker = await picker.waitFor({ timeout: 3000 }).then(
    () => true,
    () => false,
  );
  if (hasPicker) {
    await picker.click();
    await page.getByText(teamName, { exact: true }).filter({ visible: true }).click();
  }
  await page.waitForLoadState('networkidle');
  // The sidebar's active highlight animates; capturing straight away
  // catches both the old and new tab lit.
  await page.waitForTimeout(500);
}

/**
 * Imports `text` as a team named `name` through the real Import Team modal,
 * starting from an empty Teams page; resolves once the team's card is saved.
 * `typeDelay` (ms per key) types the name visibly for recordings; 0 is instant.
 */
export async function importTeam(page, name, text, typeDelay) {
  await page.getByRole('button', { name: 'Add New Team' }).filter({ visible: true }).click();
  await page.locator('#teamName').pressSequentially(name, { delay: typeDelay });
  await page.locator('#pasteArea').fill(text);
  if (typeDelay) await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Import Team' }).click();
  await page.locator('#pasteArea').waitFor({ state: 'detached', timeout: 30000 });
  // The team name renders in an <input>, which getByText can't see; the
  // header's count is plain text.
  await page.getByText('1 team', { exact: true }).filter({ visible: true }).waitFor();
  await page.waitForLoadState('networkidle');
}

/** Reads the 'teams-database' value back out of the page's IndexedDB. */
export function readTeamsDatabase(page) {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('choicebuds', 1);
        req.onsuccess = () => {
          const get = req.result.transaction('kv').objectStore('kv').get('teams-database');
          get.onsuccess = () => {
            req.result.close();
            resolve(get.result);
          };
          get.onerror = () => reject(get.error);
        };
        req.onerror = () => reject(req.error);
      }),
  );
}
