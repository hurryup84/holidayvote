import { InAppReview } from '@capacitor-community/in-app-review';
import { APP_CONFIG } from '../core/config';
import { openUrl } from './browser';
import { isNative, platform } from './platform';

export function storeUrl(): string {
  if (platform === 'ios' && APP_CONFIG.appStoreId) {
    return `https://apps.apple.com/app/id${APP_CONFIG.appStoreId}?action=write-review`;
  }
  if (platform === 'android') {
    return `https://play.google.com/store/apps/details?id=${APP_CONFIG.playStoreId}`;
  }
  return APP_CONFIG.websiteUrl;
}

/**
 * Settings → "Rate Holiday". The OS decides whether the in-app dialog really appears,
 * so an explicit tap also opens the store page as a fallback.
 */
export async function rateApp(explicit: boolean): Promise<void> {
  if (isNative) {
    try {
      await InAppReview.requestReview();
      if (!explicit) return;
    } catch {
      /* fall through to store page */
    }
  }
  if (explicit) await openUrl(storeUrl());
}
