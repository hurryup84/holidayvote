import { test, type Page } from '@playwright/test';
import { completeOnboarding, seedDemoVacation } from './screenshotFlow';

/**
 * App Store / Play screenshots with the demo data and real holiday home photos (assets/demo-photos/).
 *   STORE_SCREENSHOTS=1 npx playwright test store-screenshots --workers=2
 * → ios/fastlane/screenshots/<locale>/ (iPhone 6.9", iPhone Duo, iPad 13") for `fastlane ios upload_screenshots`
 * → android/fastlane/metadata/android/<locale>/images/phoneScreenshots/ (1080 × 1920) for Google Play
 *
 * Writes into ios/fastlane/screenshots/<locale>/ using the committed naming convention
 * (<device>-<n>-<scene>.png, 5 key scenes per device) so they are committed for fastlane.
 * The empty 0-vacations scene is dropped (it shows an empty state) and light/dark is collapsed
 * to a single light scheme, matching the sibling app Esstisch/dining_table.
 */
test.skip(!process.env.STORE_SCREENSHOTS, 'only on demand: npm run screenshots:store');
test.setTimeout(120_000);

const DEVICES = [
  // iPhone 6.9" (1320 × 2868 @ 3x): 440 × 956 CSS px
  { prefix: 'iphone69', viewport: { width: 440, height: 956 }, scale: 3, android: false },
  // iPhone Duo unfolded (2007 × 2853 @ 3x): 669 × 951 CSS px
  { prefix: 'iphoneduo', viewport: { width: 669, height: 951 }, scale: 3, android: false },
  // iPad 13" (2064 × 2752 @ 2x): 1032 × 1376 CSS px
  { prefix: 'ipad13', viewport: { width: 1032, height: 1376 }, scale: 2, android: false },
  // Google Play phone screenshot size: 1080 × 1920 (9:16)
  { prefix: 'phone', viewport: { width: 360, height: 640 }, scale: 3, android: true },
] as { prefix: string; viewport: { width: number; height: number }; scale: number; android: boolean }[];

async function goToHouses(page: Page) {
  await page.locator('.vacation-card').first().click();
  await page.waitForTimeout(2000);
}

async function goToMap(page: Page) {
  await page.locator('ion-segment-button').filter({ hasText: /Karte|Map/ }).click();
  await page.waitForTimeout(1200);
}

async function goToPeople(page: Page) {
  // The third segment is "More" (und mehr / and more), which holds the people section.
  await page.locator('ion-segment-button').filter({ hasText: /und mehr|and more/ }).click();
  await page.waitForTimeout(800);
}

async function goToDetail(page: Page) {
  await page.locator('ion-segment-button').filter({ hasText: /Häuser|Houses/ }).click();
  await page.locator('.property-card').first().click();
  await page.waitForTimeout(800);
}

async function goToSettings(page: Page) {
  await page.locator('ion-back-button').last().click();
  await page.waitForTimeout(600);
  await page.goto('/settings');
  await page.waitForTimeout(600);
}

for (const locale of ['de-DE', 'en-US'] as const) {
  for (const device of DEVICES) {
    test(`store ${device.prefix} ${locale}`, async ({ browser }) => {
      const dir = device.android
        ? `android/fastlane/metadata/android/${locale}/images/phoneScreenshots`
        : `ios/fastlane/screenshots/${locale}`;
      const ctx = await browser.newContext({
        colorScheme: 'light',
        locale,
        viewport: device.viewport,
        deviceScaleFactor: device.scale,
      });
      const page = await ctx.newPage();
      let n = 0;
      const shot = async (scene: string) => {
        await page.screenshot({ path: `${dir}/${device.prefix}-${++n}-${scene}.png` });
      };

      await page.goto('/');
      await completeOnboarding(page);
      await seedDemoVacation(page, locale);
      // Reload so the home_location written by seedDemo is read into the app context on boot.
      // Without this, `home` stays null in React because it's only read once at app start.
      await page.reload();
      await page.waitForTimeout(800);
      await page.goto('/vacations');
      await page.waitForTimeout(800);

      // Houses: open first vacation
      await goToHouses(page);
      await shot('2-houses');
      // Map
      await goToMap(page);
      await page.waitForTimeout(1500);
      await shot('3-map');
      // People (lives on the More tab)
      await goToPeople(page);
      await shot('4-people');
      // Detail: back to houses then open first property
      await goToDetail(page);
      await shot('5-detail');
      // Settings: back from detail then open settings
      await goToSettings(page);
      await shot('6-settings');

      await ctx.close();
    });
  }
}
