/**
 * Centralized Environment Configuration for SloveCare Patient App.
 *
 * SINGLE SWITCH FOR LOCAL vs PRODUCTION:
 *   Change `ACTIVE_ENV` below between `'local'` and `'production'`,
 *   then restart Metro with cache reset (`npx react-native start --port 8083 --reset-cache`).
 *
 * Security & Build-Time Enforcement:
 *   - Release builds (`!__DEV__` / `BABEL_ENV=production`) ALWAYS enforce `'production'`
 *     and load `.env.production` at bundle time so local URLs can never leak into
 *     production APKs / AABs / IPAs.
 *   - Local mode (`'local'`) blocks any production API or WebSocket URLs and keeps
 *     uploads isolated under `development/`.
 */

import { NativeModules, Platform } from 'react-native';

export type AppEnvironment = 'local' | 'production';

/**
 * ============================================================================
 *  SINGLE ENVIRONMENT SWITCH
 *  Set to 'local' for local development (.env.local)
 *  Set to 'production' for production (.env.production)
 * ============================================================================
 */
export const ACTIVE_ENV = 'local' as AppEnvironment;

const isReleaseBundle = typeof __DEV__ !== 'undefined' ? !__DEV__ : false;

const readEnv = (value: string | undefined): string => (value || '').trim();

const splitList = (value: string): string[] =>
  value
    .split(',')
    .map(item => item.trim().replace(/\/+$/, ''))
    .filter(Boolean);

const uniqueNonEmpty = (items: string[]): string[] =>
  Array.from(new Set(items.map(s => s.trim().replace(/\/+$/, '')).filter(Boolean)));

/**
 * In local development, Metro's bundle URL (`SourceCode.scriptURL`) carries the
 * dev PC's reachable IP (e.g. USB tethering / Wi-Fi LAN IP) when running on a
 * physical device. Reuse that hostname on port 5005 automatically.
 */
function resolveMetroDevHostUrl(templateUrl: string): string {
  if (!templateUrl) {
    return '';
  }
  try {
    const sourceCode = (NativeModules as Record<string, any> | undefined)?.SourceCode;
    const scriptUrl: string | undefined =
      sourceCode?.getConstants?.()?.scriptURL ?? sourceCode?.scriptURL;
    if (!scriptUrl) {
      return '';
    }
    const metroHost = new URL(scriptUrl).hostname;
    if (
      !metroHost ||
      metroHost === 'localhost' ||
      metroHost === '127.0.0.1' ||
      metroHost === '10.0.2.2'
    ) {
      return '';
    }
    const parsed = new URL(templateUrl);
    const portSuffix = parsed.port ? `:${parsed.port}` : '';
    return `${parsed.protocol}//${metroHost}${portSuffix}`;
  } catch {
    return '';
  }
}

function isAndroidEmulator(): boolean {
  if (Platform.OS !== 'android') {
    return false;
  }
  try {
    const constants = (Platform.constants || {}) as Record<string, unknown>;
    const fingerprint = String(constants.Fingerprint || '').toLowerCase();
    const model = String(constants.Model || '').toLowerCase();
    const manufacturer = String(constants.Manufacturer || '').toLowerCase();
    const hardware = String(constants.Hardware || '').toLowerCase();
    return (
      fingerprint.includes('generic') ||
      fingerprint.includes('emulator') ||
      fingerprint.includes('sdk_gphone') ||
      fingerprint.includes('vbox') ||
      model.includes('sdk') ||
      model.includes('emulator') ||
      model.includes('android sdk built for') ||
      manufacturer.includes('genymotion') ||
      hardware.includes('goldfish') ||
      hardware.includes('ranchu')
    );
  } catch {
    return false;
  }
}

const injectedAppEnv = readEnv(process.env.APP_ENV).toLowerCase();

/**
 * Effective runtime environment.
 * Release bundles always lock to `'production'` regardless of `ACTIVE_ENV`.
 */
export const ACTIVE_ENVIRONMENT: AppEnvironment = isReleaseBundle
  ? 'production'
  : injectedAppEnv === 'production' || ACTIVE_ENV === 'production'
    ? 'production'
    : 'local';

export const isProduction = ACTIVE_ENVIRONMENT === 'production';
export const isLocal = !isProduction;
export const ENV_LABEL = isProduction ? 'PRODUCTION' : 'LOCAL';

const envApiUrl = readEnv(process.env.APP_API_BASE_URL);
const envAndroidApiUrl = readEnv(process.env.APP_ANDROID_API_BASE_URL);
const metroDevApiUrl = isLocal ? resolveMetroDevHostUrl(envApiUrl) : '';
const emulator = isLocal && isAndroidEmulator();

// In local Android dev:
// - Emulators try 10.0.2.2 first (instant host loopback, zero failed attempts).
// - Physical devices try Metro LAN IP and localhost (adb reverse) before 10.0.2.2
//   so they never wait 20s for 10.0.2.2 to time out.
const apiHosts = isLocal
  ? emulator
    ? uniqueNonEmpty([
        envAndroidApiUrl,
        metroDevApiUrl,
        envApiUrl,
        ...splitList(readEnv(process.env.APP_API_FALLBACK_URLS)),
      ])
    : uniqueNonEmpty([
        metroDevApiUrl,
        envApiUrl,
        ...splitList(readEnv(process.env.APP_API_FALLBACK_URLS)),
        Platform.OS === 'android' ? envAndroidApiUrl : '',
      ])
  : uniqueNonEmpty([
      Platform.OS === 'android' ? envAndroidApiUrl || envApiUrl : envApiUrl,
      ...splitList(readEnv(process.env.APP_API_FALLBACK_URLS)),
    ]);

const envWsUrl = readEnv(process.env.APP_WS_URL);
const envAndroidWsUrl = readEnv(process.env.APP_ANDROID_WS_URL);
const metroDevWsUrl = isLocal ? resolveMetroDevHostUrl(envWsUrl) : '';
const primaryWsUrl = isProduction
  ? Platform.OS === 'android'
    ? envAndroidWsUrl || envWsUrl
    : envWsUrl
  : emulator
    ? envAndroidWsUrl || envWsUrl
    : metroDevWsUrl || envWsUrl;

const wsUrls = uniqueNonEmpty([primaryWsUrl, ...apiHosts]);
const socketPath = readEnv(process.env.APP_SOCKET_PATH) || '/socket.io';

const cloudinaryCloudName = readEnv(process.env.APP_CLOUDINARY_CLOUD_NAME);
const cloudinaryUploadFolder = (
  readEnv(process.env.APP_CLOUDINARY_UPLOAD_FOLDER) ||
  (isProduction ? 'slovecare' : 'development/slovecare')
).replace(/^\/+|\/+$/g, '');
const cloudinaryUploadPreset = readEnv(process.env.APP_CLOUDINARY_UPLOAD_PRESET);

const storagePrefix =
  readEnv(process.env.APP_STORAGE_PREFIX) || (isProduction ? 'slovecare_' : 'slovecare_dev_');

const googleWebClientId = readEnv(process.env.APP_GOOGLE_WEB_CLIENT_ID);

const isLocalhostUrl = (url: string): boolean =>
  /(^|\/\/)(localhost|127\.0\.0\.1|0\.0\.0\.0|10\.0\.2\.2)(:|\/|$)/i.test(url);

const isProductionDomainUrl = (url: string): boolean =>
  /slovecare\.in|vercel\.app/i.test(url);

function validateEnvironmentConfig(): void {
  if (apiHosts.length === 0) {
    throw new Error(
      `[environment] No API base URL configured for ${ENV_LABEL}. Copy .env.example to .env.${ACTIVE_ENVIRONMENT} and restart Metro with --reset-cache.`,
    );
  }

  if (isLocal) {
    for (const host of [...apiHosts, ...wsUrls]) {
      if (isProductionDomainUrl(host)) {
        throw new Error(
          `[environment] ISOLATION ERROR: LOCAL environment cannot target production host "${host}".`,
        );
      }
    }
    if (!cloudinaryUploadFolder.startsWith('development')) {
      throw new Error(
        `[environment] ISOLATION ERROR: LOCAL Cloudinary upload folder must start with "development" (received "${cloudinaryUploadFolder}").`,
      );
    }
  } else {
    for (const host of [...apiHosts, ...wsUrls]) {
      if (isLocalhostUrl(host)) {
        throw new Error(
          `[environment] ISOLATION ERROR: PRODUCTION build cannot target local host "${host}".`,
        );
      }
    }
    if (cloudinaryUploadFolder.startsWith('development')) {
      throw new Error(
        `[environment] ISOLATION ERROR: PRODUCTION Cloudinary upload folder cannot start with "development" (received "${cloudinaryUploadFolder}").`,
      );
    }
  }
}

validateEnvironmentConfig();

export const environment = {
  activeEnv: ACTIVE_ENVIRONMENT,
  configuredEnv: ACTIVE_ENV,
  envLabel: ENV_LABEL,
  isProduction,
  isLocal,
  isReleaseBundle,
  apiHosts,
  apiBaseUrl: `${apiHosts[0]}/api/v1`,
  healthUrl: `${apiHosts[0]}/api/health`,
  wsUrls,
  socketPath,
  cloudinary: {
    cloudName: cloudinaryCloudName,
    uploadFolder: cloudinaryUploadFolder,
    avatarsFolder: `${cloudinaryUploadFolder}/avatars`,
    documentsFolder: `${cloudinaryUploadFolder}/documents`,
    uploadPreset: cloudinaryUploadPreset,
  },
  storage: {
    keyPrefix: storagePrefix,
    tokenKey: `${storagePrefix}user_token`,
    rtcConfigCacheKey: `${storagePrefix}rtc_config_v1`,
    chatCachePrefix: `${storagePrefix}chat_cache_`,
  },
  googleWebClientId,
} as const;

export type AppEnvironmentConfig = typeof environment;
export default environment;
