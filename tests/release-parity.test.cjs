function expandAboutSource() {
  const script = "$t=[IO.File]::ReadAllText((Join-Path $PWD 'src/index.template.html'));" +
    "$s=& ./scripts/expand-app-info.ps1 -Template $t;" +
    "[Console]::Write([Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($s)))";
  const bytes = require('node:child_process').execFileSync('pwsh', ['-NoProfile','-Command',script],
    {cwd: root, encoding:'utf8', maxBuffer: 12 * 1024 * 1024});
  return Buffer.from(bytes, 'base64').toString('utf8');
}

// Normalize only the metadata emitted afresh by expand-app-info.ps1 and
// build-standalone.ps1. Keep version, config, assets, app code and all other
// links significant (including old release URLs hardcoded in the app).
function comparableRelease(value) {
  return value.replace(/\r\n/g, '\n')
    .replace(/(<div data-bk-info [^>\n]*? data-built=")\d{4}-\d\d-\d\d \d\d:\d\d UTC(" data-revision=")(?:[a-f0-9]{40})?"/g, '$1BUILD_TIME$2"')
    .replace(/(<a data-bk-source href=")(https:\/\/github\.com\/ttomohisa\/htmlapps-onefile-album)\/tree\/([a-f0-9]{40})(" rel="noopener noreferrer" target="_blank">)\2\/tree\/\3<\/a>/g, '$1$2$4$2</a>')
    .replace(/^(\s*const BUILD_MANIFEST = \{[^\n]*?"generatedAtUtc":")\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z"/m, '$1BUILD_TIME"');
}
function assertTrackedCurrent(tracked, built) {
  assert.ok(comparableRelease(tracked) === comparableRelease(built),
    'onefile-album.html is stale. Run build-standalone.ps1 with its default output and commit the refreshed HTML.');
}

'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const zlib=require('node:zlib');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const source=expandAboutSource();
const readable=read('dist/index.html');
const published=read('onefile-album.html');
const wrapper=read('dist/index.self-extract.html');
const payload=wrapper.match(/<script id="self-extract-payload" type="application\/octet-stream">([\s\S]*?)<\/script>/)[1];
const restored=zlib.gunzipSync(Buffer.from(payload,'base64')).toString('utf8');
const runtime=html=>comparableRelease(html.slice(html.indexOf('      const translations=')));
test('the footer carries the configured version before JavaScript runs',()=>{
  const {version}=JSON.parse(read('app.config.json'));
  for(const html of [readable,published,restored]){
    assert.equal(html.match(/<span id="footerVersion">([^<]*)<\/span>/)?.[1],'v'+version);
  }
});
test('checked-in HTML matches a fresh build except for build metadata; gzip restores exactly',()=>{
  assertTrackedCurrent(published, readable);
  assert.equal(restored, readable);
});
test('a stale tracked fixture is rejected even outside the application scripts',()=>{
  assertTrackedCurrent(readable, readable);
  assert.throws(()=>assertTrackedCurrent(readable.replace('<!doctype html>', '<!doctype html><!-- stale -->'), readable), /onefile-album.html is stale/);
});
test('all release variants carry the current editable application runtime',()=>{
  for(const html of [readable,published,restored])assert.equal(runtime(html),runtime(source));
});
test('all executable inline scripts parse without launching a browser',()=>{
  for(const [name,html] of [['source',source],['readable',readable],['root',published],['restored',restored],['loader',wrapper]]){
    let count=0;
    for(const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      if(/type=["'](?:application\/json|application\/octet-stream)["']/.test(match[1]))continue;
      new vm.Script(match[2],{filename:name+'-'+(++count)});
    }
    assert(count>0);
  }
});
