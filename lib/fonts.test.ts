import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EN_FONTS,
  UR_FONTS,
  FONT_SCALES,
  resolveFontEn,
  resolveFontUr,
  resolveFontScale,
  buildGoogleFontsUrl,
  allExtraFontsUrl,
} from './fonts';

test('font registries provide multiple professional English and Urdu options', () => {
  assert.ok(EN_FONTS.length >= 5);
  assert.ok(UR_FONTS.length >= 5);
  assert.equal(FONT_SCALES.length, 3);
});

test('resolvers return valid defaults for unknown ids', () => {
  assert.equal(resolveFontEn('unknown').id, 'clinical');
  assert.equal(resolveFontEn('modern').id, 'modern');
  assert.equal(resolveFontUr('unknown').id, 'nastaliq');
  assert.equal(resolveFontUr('cairo').id, 'cairo');
  assert.equal(resolveFontScale('unknown').id, 'md');
  assert.equal(resolveFontScale('lg').rootPercent, 108);
});

test('buildGoogleFontsUrl deduplicates and builds a valid CSS2 URL', () => {
  const url = buildGoogleFontsUrl(['Cairo:wght@400;700', 'Cairo:wght@400;700', 'Gulzar']);
  assert.equal(
    url,
    'https://fonts.googleapis.com/css2?family=Cairo:wght@400;700&family=Gulzar&display=swap',
  );
  assert.equal(buildGoogleFontsUrl([]), '');
  assert.ok(allExtraFontsUrl().includes('Gulzar'));
  assert.ok(allExtraFontsUrl().includes('Outfit'));
});
