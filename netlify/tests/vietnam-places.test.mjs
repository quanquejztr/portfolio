import test from 'node:test';
import assert from 'node:assert/strict';
import { findVietnamPlaces } from '../lib/vietnam-places.mjs';
import { handleCitySearch } from '../functions/city-search.mjs';

test('Vietnamese, English, accentless and unspaced city names resolve to the same city', async () => {
  for (const aliases of [
    ['Hà Nội','Hanoi','Ha Noi','hanoi','HàNội','HaNoiVietNam'],
    ['Hồ Chí Minh','Ho Chi Minh City','HoChiMinhCity','HoChiMinhCityVietnam','ThànhPhốHồChíMinh','Sài Gòn','Saigon','TPHCM'],
    ['Hải Phòng','Haiphong','Hai Phong','HảiPhòng'],
    ['Đà Nẵng','Da Nang','Danang','ĐàNẵng'],
    ['Huế','Hue'], ['Vinh','Vinh, Việt Nam'],
  ]) {
    const ids = [];
    for (const name of aliases) {
      const matches = await findVietnamPlaces(name);
      assert.ok(matches.length, `No match: ${name}`);
      ids.push(matches[0].id);
    }
    assert.equal(new Set(ids).size, 1, aliases.join(', '));
  }
});
test('does not silently choose one city when names are ambiguous', async () => {
  const matches = await findVietnamPlaces('Tân Phú');
  assert.ok(matches.length > 1);
  assert.ok(matches.every(item => item.country_code === 'VN'));
});
test('local Vietnam lookups never need an upstream geocoder', async () => {
  const response = await handleCitySearch(new Request('https://site/api/city-search?name=haiphong'), {fetcher:()=>{throw Error('External call');}});
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.results[0].id, 1581298);
});
test('international cities still use the geocoder, malformed inputs do not', async () => {
  let calls = 0;
  const fetcher = async () => { calls++; return Response.json({results:[{name:'Tampa',latitude:27.95,longitude:-82.45}]}); };
  const response = await handleCitySearch(new Request('https://site/api/city-search?name=Tampa'), {fetcher});
  assert.equal((await response.json()).results[0].name, 'Tampa');
  assert.equal(calls,1);
  assert.equal((await handleCitySearch(new Request('https://site/api/city-search'),{fetcher})).status,400);
  assert.equal((await handleCitySearch(new Request('https://site/api/city-search',{method:'POST'}),{fetcher})).status,405);
  assert.equal(calls,1);
});
