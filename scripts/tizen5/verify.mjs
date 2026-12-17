// Static checks specific to the local variant. Run after build:tizen5.
import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { Script } from 'node:vm';
const dir = new URL('../../dist/wgt5/', import.meta.url);
const read = file=>readFileSync(new URL(file,dir),'utf8');
const xml = read('config.xml');
assert.match(xml, /id="AugerTv050.Auger" package="AugerTv050" required_version="5\.0"/);
assert.match(xml,/<tizen:profile name="tv-samsung"/);
const original = read('../../app/config.xml');
const privileges = config => [...config.matchAll(/<tizen:privilege name="([^"]+)"/g)].map(m=>m[1]);
assert.deepEqual(privileges(xml),privileges(original));
const html=read('index.html');
assert.match(html, /\$WEBAPIS\/webapis\/webapis\.js[\s\S]*js\/compat\.js[\s\S]*js\/main\.js/);
const catalogs = readdirSync(new URL('catalog/',dir));
assert.equal(catalogs.length,21);
assert.ok(catalogs.includes('pt-BR.js'));
for(const file of ['js/compat.js','js/main.js',...catalogs.map(f=>'catalog/'+f)]){
    const text=read(file);
    new Script(text,{filename:file});
    assert.ok(!text.includes('??='),file);
    assert.doesNotMatch(text,/\\p\{[LMN]\}|\bBigInt\s*\(/);
}
const css=read('js/main.css');
assert.doesNotMatch(css,/:(?:is|where|has)\(/);
assert.match(css,/data-aug5-h/);
assert.match(css,/grid-gap:/);
console.log('Tizen 5 manifest, privileges, JS, CSS and all translation catalogs verified.');
