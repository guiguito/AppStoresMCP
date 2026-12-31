/**
 * Schema fragments shared by the MCP tools. Validation happens once in mcp-handler
 * (validateToolParams) before execute(), so tools only map params to library options.
 */

import { JSONSchema7 } from 'json-schema';

/** Language code; pass a default only where the tool applies one itself. */
export const lang = (defaultValue?: string): JSONSchema7 => ({
  type: 'string',
  description: `Language code, e.g. "en", "pt-BR" or "en_us"${defaultValue ? ` (default: ${defaultValue})` : ''}`,
  pattern: '^[a-z]{2}([-_][A-Za-z]{2})?$',
  ...(defaultValue ? { default: defaultValue } : {})
});

export const country: JSONSchema7 = {
  type: 'string',
  description: 'Two-letter country code (default: us)',
  pattern: '^[a-z]{2}$',
  default: 'us'
};

export const fullDetail: JSONSchema7 = {
  type: 'boolean',
  description: 'Whether to return full app details (default: false)',
  default: false
};

/** App Store only: Apple's lookup API has no subtitle, so the library fetches it from the catalog API on request. */
export const subtitle: JSONSchema7 = {
  type: 'boolean',
  description: 'Also return each app\'s App Store subtitle (the short tagline under the name, e.g. "Spanish, French, Chess & Math") in `subtitle` (default: false). Costs one extra request to Apple per 99 apps; the subtitle is in the `country` storefront\'s language and is omitted when the app has none or the extra request fails.',
  default: false
};

/** App Store only: lookup returns the 5.5-inch iPhone set when an app has one, which developers often stop updating. */
export const largestScreenshots: JSONSchema7 = {
  type: 'boolean',
  description: 'Return each device\'s largest, full-size screenshot set instead of the default one, which is outdated for some apps (default: false). Costs one extra request to Apple per 99 apps, shared with `subtitle`; the call fails if that request fails.',
  default: false
};

/** Google Play search/list/similar/developer: summary cards lose descriptionHTML unless fullDetail is set. */
export const playFullDetail: JSONSchema7 = {
  ...fullDetail,
  description: 'Return full app details, one extra request per app (default: false). Without it, results are summary cards without descriptionHTML.'
};

export const googlePlayAppId: JSONSchema7 = {
  type: 'string',
  description: 'The Google Play Store app ID (package name, e.g., com.example.app)',
  pattern: '^[a-zA-Z][a-zA-Z0-9_]*(\\.[a-zA-Z][a-zA-Z0-9_]*)+$'
};

export const appStoreNumericId: JSONSchema7 = {
  type: 'string',
  description: 'The Apple App Store numeric app ID (e.g., 553834731)',
  pattern: '^\\d+$'
};

export const appStoreAppId: JSONSchema7 = {
  type: 'string',
  description: 'The Apple App Store app: numeric track ID (e.g., 553834731) or bundle ID (e.g., com.midasplayer.apps.candycrushsaga)',
  pattern: '^(\\d+|[A-Za-z][A-Za-z0-9_-]*(\\.[A-Za-z0-9_-]+)+)$'
};

/** Numeric App Store ids go to the library as `id`, bundle ids as `appId`. */
export function appStoreIdOption(appId: string): { id: string } | { appId: string } {
  return /^\d+$/.test(appId) ? { id: appId } : { appId };
}
