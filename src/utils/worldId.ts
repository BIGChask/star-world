import { MiniKit } from '@worldcoin/minikit-js';

// Retrieve World ID App ID from NEXT_PUBLIC_WLD_APP_ID
export const WLD_APP_ID =
  (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_WLD_APP_ID) ||
  (import.meta as unknown as { env?: Record<string, string> }).env?.NEXT_PUBLIC_WLD_APP_ID ||
  'app_c6d2427dfc745ce26c0a8b431617bc81';

export const WLD_RP_ID =
  (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_WLD_RP_ID) ||
  (import.meta as unknown as { env?: Record<string, string> }).env?.NEXT_PUBLIC_WLD_RP_ID ||
  '';

let isInitialized = false;

/**
 * Initializes the World ID MiniKit SDK with the specified or environment App ID
 */
export function initWorldIdSDK(overrideAppId?: string) {
  const appId = overrideAppId || WLD_APP_ID;

  if (isInitialized && MiniKit.isInstalled()) {
    return {
      success: true,
      appId,
      installed: true,
    };
  }

  try {
    const installResult = MiniKit.install(appId);
    isInitialized = true;
    console.log('[World ID] MiniKit SDK initialized successfully with App ID:', appId, installResult);
    return {
      success: true,
      appId,
      result: installResult,
      installed: MiniKit.isInstalled(),
    };
  } catch (error) {
    console.warn('[World ID] MiniKit installation exception:', error);
    return {
      success: false,
      appId,
      error,
      installed: false,
    };
  }
}

/**
 * Check if the app is currently running inside World App
 */
export function isInWorldApp(): boolean {
  try {
    return typeof window !== 'undefined' && Boolean((window as unknown as { WorldApp?: unknown }).WorldApp);
  } catch {
    return false;
  }
}

/**
 * Returns current World ID configuration details
 */
export function getWorldIdConfig() {
  return {
    appId: WLD_APP_ID,
    rpId: WLD_RP_ID,
    isInstalled: typeof window !== 'undefined' && Boolean(MiniKit.isInstalled?.()),
    isInWorldApp: isInWorldApp(),
  };
}
