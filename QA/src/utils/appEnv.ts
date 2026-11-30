export type AppEnvironment = 'prod' | 'staging';

export const IS_STAGING: boolean = globalThis.__TZAVMAN_IS_STAGING__ === true;

export const APP_ENV: AppEnvironment = IS_STAGING ? 'staging' : 'prod';

export const APP_VERSION: string = (globalThis.__TZAVMAN_APP_VERSION__ || '1.0.0').trim();

/**
 * Isolated Firebase App name, IndexedDB name, BroadcastChannel name and localStorage keys
 * so Prod and Pre-Prod NEVER collide even if ever opened on the same origin.
 * Prod keeps its exact original keys so existing team sessions and preferences stay untouched.
 */
export const FIREBASE_APP_NAME = IS_STAGING ? 'tzavman-staging' : '[DEFAULT]';
export const ENV_BROADCAST_CHANNEL = IS_STAGING
  ? 'std_qa_live_channel_staging'
  : 'std_qa_live_channel';
export const ENV_IDB_NAME = IS_STAGING ? 'tzavman_qa_staging_idb_v1' : 'tzavman_qa_idb_v1';

export function envStorageKey(baseKey: string): string {
  return IS_STAGING ? `staging__${baseKey}` : baseKey;
}

export const APP_ICON_SVG = IS_STAGING ? './icon-staging.svg' : './icon.svg';
export const APP_ICON_192 = IS_STAGING ? 'icon-staging-192.png' : 'icon-192.png';

export const PROD_APP_URL = 'https://abkss001-art.github.io/python-task/';
/**
 * Dedicated free Firebase Hosting origin (tzavman-qa-staging.web.app) so Android Chrome
 * and iOS Safari can install BOTH Prod and Pre-Prod as completely separate phone apps
 * with zero PWA scope collision.
 */
export const STAGING_APP_URL = 'https://tzavman-qa-staging.web.app/';
