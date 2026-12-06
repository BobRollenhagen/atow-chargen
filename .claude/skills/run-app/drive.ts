// Walks character creation in headless Chromium: New, then the character sheet and the chapters
// for stages 0 to 2 and a stage 3, one page at a time, always taking the first available option. Screenshots go to /out; console errors are printed.
// Run with drive.sh (needs serve.sh running). Node runs this file directly, stripping the types.
import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1400, height: 1100 } });
const errors: string[] = [];
page.on('console', message => { if (['error', 'warning'].includes(message.type())) errors.push(message.text()); });
page.on('pageerror', error => errors.push(String(error)));

const settle = (): Promise<void> => page.waitForTimeout(400);

/** Picks the first option in the first visible, unset select. Returns its text, or undefined. */
async function pickNext(): Promise<string | undefined> {
  for (const select of await page.locator('select:visible').all()) {
    const picked = await select.evaluate((element: HTMLSelectElement) => {
      if (element.selectedIndex > 0 || element.options.length < 2) return undefined;
      const option = [...element.options].find((candidate, index) => index > 0 && !candidate.disabled);
      if (!option) return undefined;
      element.value = option.value;
      element.dispatchEvent(new Event('change'));
      return option.textContent?.trim();
    });
    if (picked) return picked;
  }
  return undefined;
}

/**
 * Fills every visible empty text box (open sub-skills, the name). Open sub-skill boxes
 * save on blur, so leave each box after typing, as a person would.
 */
async function fillText(): Promise<boolean> {
  let filled = false;
  for (const box of await page.locator('input[type=text]:visible:not([disabled])').all()) {
    if (!(await box.inputValue())) {
      await box.fill('Something');
      await box.dispatchEvent('change');
      await box.blur();
      filled = true;
    }
  }
  return filled;
}

/**
 * Ticks the first unticked "Accept this outcome?" box of a life event. A JS click, since a
 * mouse click can land while the page is still shifting from the last pick.
 */
async function acceptOutcome(): Promise<boolean> {
  for (const box of await page.locator('input[name=accept]:visible').all()) {
    if (!(await box.isChecked())) {
      await box.evaluate((element: HTMLInputElement) => element.click());
      return true;
    }
  }
  return false;
}

async function fillAll(tag: string): Promise<void> {
  for (let round = 0; round < 60; round++) {
    // One action per round, then settle: a box typed into before Angular wires up its
    // ngModel (it registers asynchronously) shows the text but never reports it.
    const picked = await pickNext();
    if (picked) console.log(`${tag}: picked ${picked}`);
    else if (!(await fillText()) && !(await acceptOutcome())) return;
    await settle();
  }
}

await page.goto('http://localhost:4200/');
await page.waitForTimeout(1500);
await page.screenshot({ path: '/out/01-start.png' });

await page.click('text=+');
await settle();
await fillAll('sheet');
await page.screenshot({ path: '/out/02-sheet.png', fullPage: true });

/** Turns to the next page, if there is one. Returns its heading. */
async function turnPage(): Promise<string | undefined> {
  const next = page.locator('.turn-page .next');
  if (!(await next.count())) return undefined;
  const title = (await next.textContent())?.replace('→', '').trim();
  await next.click();
  await settle();
  return title;
}

// Chapters open one at a time, each once the one before it is complete.
for (let chapter = 0; chapter < 3; chapter++) {
  const title = await turnPage();
  if (!title) break;
  await fillAll(title);
}
await page.screenshot({ path: '/out/03-chapter2.png', fullPage: true });

const addThree = page.locator('button[title=AddStage3]');
if (await addThree.count() && await addThree.isEnabled()) {
  await addThree.click();
  await settle();
  await fillAll('stage 3');
}
await page.screenshot({ path: '/out/04-stage3.png', fullPage: true });

await page.locator('.contents .entry').first().click();
await settle();
await page.screenshot({ path: '/out/05-sheet-after.png', fullPage: true });

const headings = await page.locator('h1,h2').allTextContents();
console.log('HEADINGS', headings.map(heading => heading.trim()).join(' | '));
console.log('ERRORS', errors.length ? errors : 'none');
await browser.close();
