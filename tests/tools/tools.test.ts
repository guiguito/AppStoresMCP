/**
 * Table-driven tests for all 20 MCP tools.
 * The bare library names are mapped to tests/__mocks__ (jest.config.js), so the real
 * libraries are required by path to check schema enums against their actual constants.
 */

import * as store from 'app-store-scraper-ts';
import gplay from 'google-play-scraper-ts';
import { JSONSchema7 } from 'json-schema';
import { MCPTool } from '../../src/types/mcp';
import { SchemaValidator } from '../../src/utils/validation';
import { AppStoreAppDetailsTool } from '../../src/tools/app-store-app-details.tool';
import { AppStoreAppReviewsTool } from '../../src/tools/app-store-app-reviews.tool';
import { AppStoreDeveloperTool } from '../../src/tools/app-store-developer.tool';
import { AppStoreListTool } from '../../src/tools/app-store-list.tool';
import { AppStorePrivacyTool } from '../../src/tools/app-store-privacy.tool';
import { AppStoreRatingsTool } from '../../src/tools/app-store-ratings.tool';
import { AppStoreSearchTool } from '../../src/tools/app-store-search.tool';
import { AppStoreSimilarTool } from '../../src/tools/app-store-similar.tool';
import { AppStoreSuggestTool } from '../../src/tools/app-store-suggest.tool';
import { GooglePlayAppDetailsTool } from '../../src/tools/google-play-app-details.tool';
import { GooglePlayAppReviewsTool } from '../../src/tools/google-play-app-reviews.tool';
import { GooglePlayAvailabilityTool } from '../../src/tools/google-play-availability.tool';
import { GooglePlayCategoriesTool } from '../../src/tools/google-play-categories.tool';
import { GooglePlayDataSafetyTool } from '../../src/tools/google-play-datasafety.tool';
import { GooglePlayDeveloperTool } from '../../src/tools/google-play-developer.tool';
import { GooglePlayListTool } from '../../src/tools/google-play-list.tool';
import { GooglePlayPermissionsTool } from '../../src/tools/google-play-permissions.tool';
import { GooglePlaySearchTool } from '../../src/tools/google-play-search.tool';
import { GooglePlaySimilarTool } from '../../src/tools/google-play-similar.tool';
import { GooglePlaySuggestTool } from '../../src/tools/google-play-suggest.tool';

const realStore = jest.requireActual('../../node_modules/app-store-scraper-ts');
const realPlay = jest.requireActual('../../node_modules/google-play-scraper-ts').default;

const asMock = store as unknown as Record<string, jest.Mock>;
const gpMock = gplay as unknown as Record<string, jest.Mock>;

const enumOf = (tool: MCPTool, prop: string): any[] =>
  (tool.inputSchema.properties as Record<string, JSONSchema7>)[prop]!.enum as any[];

beforeEach(() => jest.clearAllMocks());

describe('schema enums match the real library constants', () => {
  it('app-store-list collection = library collection values', () => {
    const tool = new AppStoreListTool();
    expect([...enumOf(tool, 'collection')].sort()).toEqual(Object.values(realStore.constants.collection).sort());
    expect((tool.inputSchema.properties as any).collection.default).toBe(realStore.constants.collection.TOP_FREE_IOS);
  });

  it('app-store-list categories are library category keys', () => {
    for (const c of enumOf(new AppStoreListTool(), 'category')) {
      expect(realStore.constants.category).toHaveProperty(c);
    }
  });

  it('google-play-list collection = library collection keys', () => {
    expect([...enumOf(new GooglePlayListTool(), 'collection')].sort()).toEqual(Object.keys(realPlay.collection).sort());
  });

  it('google-play-list categories = library category keys', () => {
    expect([...enumOf(new GooglePlayListTool(), 'category')].sort()).toEqual(Object.keys(realPlay.category).sort());
  });

  it('google-play-list age values are library age keys or values', () => {
    const valid = [...Object.keys(realPlay.age), ...Object.values(realPlay.age)];
    for (const a of enumOf(new GooglePlayListTool(), 'age')) expect(valid).toContain(a);
  });

  it('google-play-app-reviews device = library device keys', () => {
    expect([...enumOf(new GooglePlayAppReviewsTool(), 'device')].sort()).toEqual(Object.keys(realPlay.device).sort());
  });

  it('review sort enums map onto real library sort constants', () => {
    expect(enumOf(new AppStoreAppReviewsTool(), 'sort')).toEqual(['newest', 'helpfulness']);
    expect(Object.values(realStore.constants.sort)).toEqual(expect.arrayContaining(['mostRecent', 'mostHelpful']));
    expect(enumOf(new GooglePlayAppReviewsTool(), 'sort')).toEqual(['newest', 'rating', 'helpfulness']);
    expect(Object.keys(realPlay.sort).sort()).toEqual(['HELPFULNESS', 'NEWEST', 'RATING']);
  });
});

describe('schemas', () => {
  const valid = (tool: MCPTool, params: any) => SchemaValidator.validate(params, tool.inputSchema).valid;

  it('App Store appId accepts numeric and bundle ids, ratings stays numeric', () => {
    const details = new AppStoreAppDetailsTool();
    expect(valid(details, { appId: '553834731' })).toBe(true);
    expect(valid(details, { appId: 'com.midasplayer.apps.candycrushsaga' })).toBe(true);
    expect(valid(details, { appId: 'not an id' })).toBe(false);
    expect(valid(new AppStoreRatingsTool(), { id: 'com.example.app' })).toBe(false);
    expect(valid(new AppStoreRatingsTool(), { appId: '553834731' })).toBe(false);
  });

  it('Google Play appId pattern requires a literal dot', () => {
    const tool = new GooglePlayAppDetailsTool();
    expect(valid(tool, { appId: 'com.whatsapp' })).toBe(true);
    expect(valid(tool, { appId: 'comXwhatsapp' })).toBe(false);
  });

  it('lang accepts region variants', () => {
    expect(valid(new GooglePlaySearchTool(), { query: 'abc', lang: 'pt-BR' })).toBe(true);
    expect(valid(new GooglePlaySearchTool(), { query: 'abc', lang: 'english' })).toBe(false);
  });

  it('subtitle is offered exactly on the App Store tools whose library methods support it', () => {
    const withSubtitle = [new AppStoreAppDetailsTool(), new AppStoreSearchTool(), new AppStoreDeveloperTool(), new AppStoreSimilarTool(), new AppStoreListTool()];
    for (const tool of withSubtitle) expect(Object.keys(tool.inputSchema.properties!)).toContain('subtitle');
    for (const tool of [new AppStoreAppReviewsTool(), new AppStoreRatingsTool(), new AppStorePrivacyTool(), new AppStoreSuggestTool(), new GooglePlayAppDetailsTool()]) {
      expect(Object.keys(tool.inputSchema.properties!)).not.toContain('subtitle');
    }
  });

  it('largestScreenshots is offered on the App Store tools that return screenshots', () => {
    for (const tool of [new AppStoreAppDetailsTool(), new AppStoreDeveloperTool(), new AppStoreSimilarTool(), new AppStoreListTool()]) {
      expect(Object.keys(tool.inputSchema.properties!)).toContain('largestScreenshots');
    }
    // search results are trimmed to essential fields, which have no screenshots
    expect(Object.keys(new AppStoreSearchTool().inputSchema.properties!)).not.toContain('largestScreenshots');
  });

  it('limits match library caps', () => {
    expect(valid(new AppStoreListTool(), { num: 200 })).toBe(true);
    expect(valid(new AppStoreListTool(), { num: 201 })).toBe(false);
    expect(valid(new AppStoreAppReviewsTool(), { appId: '1', page: 11 })).toBe(false);
    // 0.5.0: single-character and digit queries are the ones Play paginates past the first page
    expect(valid(new GooglePlaySearchTool(), { query: 'a' })).toBe(true);
    expect(valid(new AppStoreSearchTool(), { query: '7' })).toBe(true);
    expect(valid(new GooglePlaySearchTool(), { query: '' })).toBe(false);
    expect(valid(new GooglePlaySearchTool(), { query: 'abc', num: 250 })).toBe(true);
    expect(valid(new GooglePlaySearchTool(), { query: 'abc', num: 251 })).toBe(false);
    expect(valid(new GooglePlayAppReviewsTool(), { appId: 'com.whatsapp', num: 4500 })).toBe(true);
    expect(valid(new GooglePlayAppReviewsTool(), { appId: 'com.whatsapp', num: 4501 })).toBe(false);
    expect(valid(new GooglePlayAppReviewsTool(), { appId: 'com.whatsapp', score: 6 })).toBe(false);
    expect(valid(new GooglePlayAvailabilityTool(), { appId: 'com.venmo', countries: [] })).toBe(false);
    expect(valid(new GooglePlayAvailabilityTool(), { appId: 'com.venmo', countries: ['usa'] })).toBe(false);
    expect(valid(new GooglePlayAvailabilityTool(), { appId: 'com.venmo', countries: Array(51).fill('us') })).toBe(false);
    expect(valid(new GooglePlayAvailabilityTool(), { appId: 'com.venmo', countries: ['us', 'FR'] })).toBe(true);
    expect(valid(new GooglePlayListTool(), { num: 500 })).toBe(true);
    expect(valid(new GooglePlayDeveloperTool(), { devId: 'x', nextPaginationToken: 't' })).toBe(false);
    expect(valid(new AppStoreDeveloperTool(), { devId: 'Supercell' })).toBe(false);
  });
});

describe('execute forwards the expected library options', () => {
  const cases: Array<[string, MCPTool, any, Record<string, jest.Mock>, string, any]> = [
    ['app-store-app-details numeric', new AppStoreAppDetailsTool(), { appId: '553834731', lang: 'fr', ratings: true },
      asMock, 'app', { id: '553834731', country: 'us', lang: 'fr', ratings: true }],
    ['app-store-app-details bundle', new AppStoreAppDetailsTool(), { appId: 'com.example.app' },
      asMock, 'app', { appId: 'com.example.app', country: 'us' }],
    ['app-store-app-details subtitle', new AppStoreAppDetailsTool(), { appId: '1', subtitle: true },
      asMock, 'app', { id: '1', country: 'us', subtitle: true }],
    ['app-store-app-details largestScreenshots', new AppStoreAppDetailsTool(), { appId: '1', largestScreenshots: true },
      asMock, 'app', { id: '1', country: 'us', largestScreenshots: true }],
    ['app-store-developer largestScreenshots', new AppStoreDeveloperTool(), { devId: '1', largestScreenshots: true },
      asMock, 'developer', { devId: '1', country: 'us', lang: 'en', largestScreenshots: true }],
    ['app-store-similar largestScreenshots', new AppStoreSimilarTool(), { appId: '1', largestScreenshots: true },
      asMock, 'similar', { id: '1', country: 'us', largestScreenshots: true }],
    ['app-store-list largestScreenshots', new AppStoreListTool(), { fullDetail: true, largestScreenshots: true },
      asMock, 'list', { collection: 'topfreeapplications', country: 'us', lang: 'en', num: 50, fullDetail: true, largestScreenshots: true }],
    ['app-store-app-details inAppPurchases', new AppStoreAppDetailsTool(), { appId: 'com.example.app', inAppPurchases: true },
      asMock, 'app', { appId: 'com.example.app', country: 'us', inAppPurchases: true }],
    ['app-store-app-reviews', new AppStoreAppReviewsTool(), { appId: 'com.example.app', sort: 'helpfulness', page: 3 },
      asMock, 'reviews', { appId: 'com.example.app', page: 3, sort: 'mostHelpful', country: 'us' }],
    ['app-store-app-reviews default sort', new AppStoreAppReviewsTool(), { appId: '1' },
      asMock, 'reviews', { id: '1', page: 1, sort: 'mostRecent', country: 'us' }],
    ['app-store-developer', new AppStoreDeveloperTool(), { devId: '284882218' },
      asMock, 'developer', { devId: '284882218', country: 'us', lang: 'en' }],
    ['app-store-developer subtitle', new AppStoreDeveloperTool(), { devId: '284882218', subtitle: true },
      asMock, 'developer', { devId: '284882218', country: 'us', lang: 'en', subtitle: true }],
    ['app-store-list', new AppStoreListTool(), { category: 'GAMES', num: 200 },
      asMock, 'list', { collection: 'topfreeapplications', category: 6014, country: 'us', lang: 'en', num: 200, fullDetail: false }],
    ['app-store-list subtitle', new AppStoreListTool(), { fullDetail: true, subtitle: true },
      asMock, 'list', { collection: 'topfreeapplications', country: 'us', lang: 'en', num: 50, fullDetail: true, subtitle: true }],
    ['app-store-privacy', new AppStorePrivacyTool(), { id: '1', country: 'fr' },
      asMock, 'privacy', { id: '1', country: 'fr' }],
    ['app-store-ratings', new AppStoreRatingsTool(), { id: '1' },
      asMock, 'ratings', { id: '1', country: 'us' }],
    ['app-store-search', new AppStoreSearchTool(), { query: 'notes', page: 2, num: 10, lang: 'en-us' },
      asMock, 'search', { term: 'notes', num: 10, page: 2, country: 'us', lang: 'en-us' }],
    ['app-store-search subtitle', new AppStoreSearchTool(), { query: 'notes', subtitle: true },
      asMock, 'search', { term: 'notes', num: 50, page: 1, country: 'us', subtitle: true }],
    ['app-store-similar', new AppStoreSimilarTool(), { appId: 'com.example.app', lang: 'de' },
      asMock, 'similar', { appId: 'com.example.app', country: 'us', lang: 'de' }],
    ['app-store-similar subtitle', new AppStoreSimilarTool(), { appId: '1', subtitle: true },
      asMock, 'similar', { id: '1', country: 'us', subtitle: true }],
    ['app-store-suggest', new AppStoreSuggestTool(), { term: 'pan' },
      asMock, 'suggest', { term: 'pan', country: 'us' }],
    ['google-play-app-details', new GooglePlayAppDetailsTool(), { appId: 'com.whatsapp' },
      gpMock, 'app', { appId: 'com.whatsapp', lang: 'en', country: 'us' }],
    ['google-play-app-reviews', new GooglePlayAppReviewsTool(), { appId: 'com.whatsapp', sort: 'rating', nextPaginationToken: 'tok' },
      gpMock, 'reviews', { appId: 'com.whatsapp', num: 100, sort: realPlay.sort.RATING, lang: 'en', country: 'us', paginate: true, nextPaginationToken: 'tok' }],
    ['google-play-app-reviews filters', new GooglePlayAppReviewsTool(), { appId: 'com.whatsapp', score: 1, device: 'TABLET', num: 4500 },
      gpMock, 'reviews', { appId: 'com.whatsapp', num: 4500, sort: realPlay.sort.NEWEST, lang: 'en', country: 'us', paginate: true, score: 1, device: realPlay.device.TABLET }],
    ['google-play-availability', new GooglePlayAvailabilityTool(), { appId: 'com.venmo', countries: ['us', 'fr'] },
      gpMock, 'availability', { appId: 'com.venmo', countries: ['us', 'fr'], lang: 'en' }],
    ['google-play-categories', new GooglePlayCategoriesTool(), {}, gpMock, 'categories', undefined],
    ['google-play-datasafety', new GooglePlayDataSafetyTool(), { appId: 'com.whatsapp' },
      gpMock, 'datasafety', { appId: 'com.whatsapp', lang: 'en' }],
    ['google-play-developer', new GooglePlayDeveloperTool(), { devId: 'Google LLC' },
      gpMock, 'developer', { devId: 'Google LLC', lang: 'en', country: 'us', num: 50, fullDetail: false }],
    ['google-play-list', new GooglePlayListTool(), { collection: 'GROSSING', category: 'GAME', age: 'FIVE_UNDER', num: 500 },
      gpMock, 'list', { collection: 'GROSSING', category: 'GAME', age: 'AGE_RANGE1', num: 500, lang: 'en', country: 'us', fullDetail: false }],
    ['google-play-permissions', new GooglePlayPermissionsTool(), { appId: 'com.whatsapp', short: true },
      gpMock, 'permissions', { appId: 'com.whatsapp', lang: 'en', short: true }],
    ['google-play-search', new GooglePlaySearchTool(), { query: 'notes' },
      gpMock, 'search', { term: 'notes', num: 30, lang: 'en', country: 'us', fullDetail: false }],
    ['google-play-similar', new GooglePlaySimilarTool(), { appId: 'com.whatsapp' },
      gpMock, 'similar', { appId: 'com.whatsapp', lang: 'en', country: 'us', fullDetail: false }],
    ['google-play-suggest', new GooglePlaySuggestTool(), { term: 'pan', lang: 'pt-BR' },
      gpMock, 'suggest', { term: 'pan', lang: 'pt-BR', country: 'us' }]
  ];

  it.each(cases)('%s', async (_name, tool, params, lib, fn, expected) => {
    lib[fn]!.mockResolvedValue([]);
    await tool.execute(params);
    if (expected === undefined) expect(lib[fn]).toHaveBeenCalledWith();
    else expect(lib[fn]).toHaveBeenCalledWith(expected);
  });

  it('covers every tool', () => {
    expect(new Set(cases.map(c => c[1].name)).size).toBe(20);
  });
});

describe('Google Play summary results drop descriptionHTML (~85% of the payload since 0.5.0)', () => {
  const card = { appId: 'com.a', title: 'A', summary: 's', descriptionHTML: '<b>long</b>' };
  const tools: Array<[MCPTool, string, any]> = [
    [new GooglePlaySearchTool(), 'search', { query: 'notes' }],
    [new GooglePlayListTool(), 'list', {}],
    [new GooglePlaySimilarTool(), 'similar', { appId: 'com.whatsapp' }],
    [new GooglePlayDeveloperTool(), 'developer', { devId: 'Google LLC' }],
  ];

  it.each(tools)('%s strips it by default and keeps it with fullDetail', async (tool, fn, params) => {
    gpMock[fn]!.mockResolvedValue([card]);
    expect(await tool.execute(params)).toEqual([{ appId: 'com.a', title: 'A', summary: 's' }]);
    expect(await tool.execute({ ...params, fullDetail: true })).toEqual([card]);
  });
});

describe('app-store-list catalog options without fullDetail', () => {
  it('is rejected instead of silently ignored by the library', async () => {
    asMock.list!.mockClear();
    await expect(new AppStoreListTool().execute({ subtitle: true })).rejects.toThrow('fullDetail');
    await expect(new AppStoreListTool().execute({ largestScreenshots: true })).rejects.toThrow('fullDetail');
    expect(asMock.list).not.toHaveBeenCalled();
  });
});

describe('library errors propagate', () => {
  it('Google Play', async () => {
    gpMock.app!.mockRejectedValue(new Error('Request failed: 404 Not Found'));
    await expect(new GooglePlayAppDetailsTool().execute({ appId: 'com.nope.app' })).rejects.toThrow('404');
  });

  it('App Store', async () => {
    asMock.app!.mockRejectedValue(new Error('App not found (404)'));
    await expect(new AppStoreAppDetailsTool().execute({ appId: '1' })).rejects.toThrow('404');
  });
});
