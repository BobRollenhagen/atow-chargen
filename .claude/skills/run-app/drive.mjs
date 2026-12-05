// Walks character creation in headless Chromium: New, then stages 0 to 2 and a stage 3,
// always taking the first available option. Screenshots go to /out; console errors are printed.
// Run with drive.sh (needs serve.sh running).
import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1400, height: 1100 } });
const errors = [];
page.on('console', m => { if (['error', 'warning'].includes(m.type())) errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));

const settle = () => page.waitForTimeout(400);

/** Picks the first option in the first visible, unset select. Returns its text, or undefined. */
async function pickNext() {
  for (const select of await page.$$('select:visible')) {
    const picked = await select.evaluate(e => {
      if (e.selectedIndex > 0 || e.options.length < 2) return undefined;
      const option = [...e.options].find((o, i) => i > 0 && !o.disabled);
      if (!option) return undefined;
      e.value = option.value;
      e.dispatchEvent(new Event('change'));
      return option.textContent.trim();
    });
    if (picked) return picked;
  }
  return undefined;
}

/**
 * Fills every visible empty text box (open sub-skills, the name). Open sub-skill boxes
 * save on blur, so leave each box after typing, as a person would.
 */
async function fillText() {
  let filled = false;
  for (const box of await page.$$('input[type=text]:visible:not([disabled])')) {
    if (!(await box.inputValue())) {
      await box.fill('Something');
      await box.dispatchEvent('change');
      await box.evaluate(b => b.blur());
      filled = true;
    }
  }
  return filled;
}

/**
 * Ticks the first unticked "Accept this outcome?" box of a life event. A JS click, since a
 * mouse click can land while the page is still shifting from the last pick.
 */
async function acceptOutcome() {
  for (const box of await page.$$('input[name=accept]:visible')) {
    if (!(await box.isChecked())) { await box.evaluate(b => b.click()); return true; }
  }
  return false;
}

async function fillAll(tag) {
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
await fillAll('stages 0-2');
await page.screenshot({ path: '/out/02-stages-0-2.png', fullPage: true });

const addThree = page.locator('text=Add Stage 3');
if (await addThree.isEnabled()) {
  await addThree.click();
  await settle();
  await fillAll('stage 3');
}
await page.screenshot({ path: '/out/03-stage3.png', fullPage: true });

console.log('HEADINGS', await page.$$eval('h1,h2', hs => hs.map(h => h.textContent.trim()).join(' | ')));
console.log('ERRORS', errors.length ? errors : 'none');
await browser.close();
