const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../src/index.template.html'),'utf8');
test('build metadata is unique and the final Help content',()=>{
 const main=html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
 const help=html.match(/<dialog id="helpDialog"[^>]*>([\s\S]*?)<\/dialog>/)[1];
 assert.doesNotMatch(main,/id="buildVersion"/);
 const bodyStart=help.indexOf('<div class="dialog-body">');
 const about=help.indexOf('<details data-bk-about class="build-details" id="buildInfoDetails">');
 assert.ok(about>bodyStart,'About appears in the Help body after usage and notes');
 assert.match(help.slice(about),/<\/details>[\s\S]*?data-bk-copy[\s\S]*?<\/details>\s*<\/div>\s*$/);
 assert.match(help.slice(about),/data-i18n="buildInfo">アプリ情報<\/span>/);
 assert.match(help.slice(about),/id="buildVersion"/);
 assert.match(help.slice(about),/data-i18n="appLicense">本体ライセンス<\/dt><dd>MIT License/);
 assert.match(help.slice(about),/id="builtAt"/);
 assert.match(help.slice(about),/id="appLicenseText"/);
 for(const id of ['buildVersion','builtAt','appLicenseText','footerVersion']){
   assert.equal((html.match(new RegExp(`id="${id}"`,'g'))||[]).length,1);
 }
 assert.doesNotMatch(html,/id="dependencyCount"|#buildInfoDetails\s*,\s*footer/);
 assert.match(html,/<footer data-bk-footer>[\s\S]*?<span id="footerVersion">v<!--BK:VERSION--><\/span>[\s\S]*?MIT License[\s\S]*?href="https:\/\/github\.com\/ttomohisa\/htmlapps-onefile-album"[\s\S]*?<\/footer>/);
});

test('keyboard disclosure activation is not mistaken for backdrop',{timeout:1000},()=>{
 const handler=html.match(/helpDialog\.addEventListener\('click',e=>\{(.*?)\}\);/)[1];
 const dialog={closed:0,getBoundingClientRect(){return{left:20,right:300,top:20,bottom:400}},close(){this.closed++}};
 const run=new Function('helpDialog','e',handler);run(dialog,{target:{},clientX:0,clientY:0});assert.equal(dialog.closed,0);run(dialog,{target:dialog,clientX:0,clientY:0});assert.equal(dialog.closed,1);
});

test('Help allocates scroll space without clipping its header',()=>{
 assert.match(html,/#helpDialog\[open\]\{display:flex;flex-direction:column\}/);
 assert.match(html,/#helpDialog \.dialog-header\{flex:0 0 auto\}/);
 assert.match(html,/#helpDialog \.dialog-body\{min-height:0;flex:1 1 auto;max-height:none;overflow:auto;overscroll-behavior:contain\}/);
});
