'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const zlib=require('node:zlib');
let html=fs.readFileSync(process.env.ALBUM_HTML||path.join(__dirname,'../src/index.template.html'),'utf8');
const gzip=html.match(/<script id="self-extract-payload"[^>]*>([\s\S]*?)<\/script>/);
if(gzip)html=zlib.gunzipSync(Buffer.from(gzip[1],'base64')).toString('utf8');

function functions(start,end){const a=html.indexOf(start),b=html.indexOf(end,a);assert.ok(a!==-1&&b>a);return html.slice(a,b)}
const dimensionCtx=vm.createContext({Blob,Uint8Array,DataView});
vm.runInContext(functions('function jpegDisplaySize(','async function verifyThumbBlob('),dimensionCtx);
// Minimal JPEG markers. Use both TIFF byte orders, including APP1 after SOF.
function jpegHead(orientation,little=true,afterSof=false){
  const app=Buffer.alloc(36);app.set([0xff,0xe1,0,34,69,120,105,102,0,0],0);
  const v=new DataView(app.buffer,app.byteOffset+10,26);
  v.setUint16(0,little?0x4949:0x4d4d);v.setUint16(2,42,little);v.setUint32(4,8,little);
  v.setUint16(8,1,little);v.setUint16(10,0x0112,little);v.setUint16(12,3,little);v.setUint32(14,1,little);v.setUint16(18,orientation,little);
  const sof=Buffer.from([0xff,0xc0,0,11,8,0,80,0,120,1,1,0x11,0]);
  return Buffer.concat([Buffer.from([0xff,0xd8]),...(afterSof?[sof,app]:[app,sof]),Buffer.from([0xff,0xda])]);
}
for(const little of [true,false])test('EXIF JPEG display size, '+(little?'little':'big')+' endian',async()=>{
  for(let value=1;value<=8;value++){
    const bytes=jpegHead(value,little,value%2===0);
    assert.deepEqual(Array.from(await dimensionCtx.readImageDimensions(new Blob([bytes]))),value<5?[120,80]:[80,120]);
  }
});
test('incomplete JPEG header defers to the browser decoder',()=>{
  const bytes=jpegHead(8,true,true);
  assert.deepEqual(Array.from(dimensionCtx.jpegDisplaySize(bytes.subarray(0,-5))),[0,0]);
});

function encoder(offscreenType,htmlType){
  const context={drawImage(){},clearRect(){}};
  const bare=()=>({getContext:()=>context});
  const calls=[];
  const canvas=()=>({...bare(),toBlob(cb){calls.push('canvas');cb(new Blob(['test'],{type:htmlType}))}});
  const OffscreenCanvas=offscreenType?class{
    getContext(){return context}
    async convertToBlob(){calls.push('offscreen');return new Blob(['test'],{type:offscreenType})}
  }:undefined;
  const scope=vm.createContext({OffscreenCanvas,document:{createElement:canvas},Blob});
  vm.runInContext(functions('function canvasBlob(','function memoryYield('),scope);
  vm.runInContext(functions('async function encodeNativeWebp(','async function readSourceDimensions('),scope);
  return {scope,calls,encode:()=>scope.encodeNativeWebp({drawable:{}},120,80,.8)};
}
test('offscreen PNG falls through to a genuine HTML Canvas WebP',async()=>{
  const h=encoder('image/png','image/webp');
  assert.equal((await h.encode()).type,'image/webp');assert.deepEqual(h.calls,['offscreen','canvas']);
});
test('PNG returned by HTML Canvas is never accepted as WebP',async()=>{
  for(const offscreenType of [null,'image/png']){
    const h=encoder(offscreenType,'image/png');
    await assert.rejects(h.encode(),{code:'NO_WEBP_ENCODER'});
  }
});
test('an unavailable WebP encoder keeps the original bytes without retrying every pixel budget',async()=>{
  const h=encoder('image/png','image/png'),ctx=h.scope;
  Object.assign(ctx,{renderCard(){},generation:1,readSourceDimensions:()=>[120,80],fitPixelBudget:()=>[120,80],
    nativePixelBudgets:()=>[9600,3600],preferredConversionSource:file=>({blob:file}),
    tryPixelBudget:()=>h.encode(),memoryYield:async()=>{},sourceImageFormat:()=>({mime:'image/png',ext:'png'}),console:{warn(){}}});
  vm.runInContext(functions('async function convertOne(','async function continueFromOptimization('),ctx);
  const file=new Blob(['source'],{type:'image/png'}),item={file,width:120,height:80};
  assert.equal(await ctx.convertOne(item,0,.82,1),true);
  assert.equal(item.outputBlob,file);assert.equal(item.outputMime,'image/png');assert.equal(item.outputExt,'png');
  assert.equal(item.optimizationFallbackOriginal,true);assert.deepEqual(h.calls,['offscreen','canvas']);
});
test('one-click optimization never downloads before the fallback metadata warning can be reviewed',async()=>{
  const ctx=vm.createContext({items:[{optimizationFallbackOriginal:true}],getProcessingMode:()=>'webp',mobilePage:'export',
    converting:false,exportBusy:false,albumImportJob:null,convertAll:async()=>true,exportViewer:async()=>{ctx.saved++},
    saved:0,$:()=>({focus(){}})});
  vm.runInContext(functions('async function optimizeAndExport(','function applyLanguage('),ctx);
  await ctx.optimizeAndExport();assert.equal(ctx.saved,0);
  ctx.items[0].optimizationFallbackOriginal=false;await ctx.optimizeAndExport();assert.equal(ctx.saved,1);
});
