import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {cleanData,mergeData} from '../netlify/account-core.mjs';
const catalog=JSON.parse(fs.readFileSync('netlify/voice-catalog.json','utf8'));
// The word sets with the chapter screen logic; the DOM is not needed for the data and the building step.
function load(){const ctx={document:{},globalThis:{},state:{screen:'home',lang:'en'},spellingDone:{},persist(){},shuffle:a=>a};vm.createContext(ctx);
 vm.runInContext(fs.readFileSync('dist/spelling.js','utf8')+fs.readFileSync('dist/spell-app.js','utf8')+';globalThis.S=spellingSets;globalThis.api={spellPieces,spellTry,spellTiles,spellFamilyOf,spellWhy,currentSpelling,spellRound,spellCatchRound,spellCatchPick,spellTestPut,spellTestUndo,spellTestCheck,spellStars}',ctx);
 ctx.t=(en)=>en;return {S:ctx.globalThis.S,...ctx.globalThis.api,ctx}}
test('set 3 has the ten words from the teacher, each built from its pieces in writing order',()=>{
 const {S,spellPieces}=load(),set=S.find(s=>s.id===3);
 assert.deepEqual([...set.words.map(w=>w.th)],['เรือ','เสือ','เกลือ','มะเขือ','บัว','วัว','ตัว','หัว','มัว','พวก']);
 for(const w of set.words){assert.equal(spellPieces(w).map(p=>p.ch).join(''),w.th,w.th);assert.equal(w.types.length,spellPieces(w).length,w.th);assert.match(w.types,/c/,w.th+' has a letter friend')}
});
test('every word belongs to exactly one pattern, and each family frame makes its words',()=>{
 const {S}=load(),set=S[S.length-1];
 set.words.forEach((w,i)=>assert.equal(set.families.filter(f=>f.members.some(m=>m.word===i+1)).length,1,w.th));
 for(const f of set.families)for(const m of f.members){const made=f.frame.map(([ch],i)=>ch===''?m.tile:i===f.drop?'':ch).join(''),w=m.bonus||set.words[m.word-1];assert.equal((m.front||'')+made,w.th,f.key+' makes '+w.th)}
});
test('every sound the chapter plays is a fixed clip in the voice catalog',()=>{
 const {S}=load();
 for(const set of S){set.words.forEach((w,i)=>{assert.equal(catalog[`sp${set.id}-w-${i+1}`]?.text,w.th);assert.ok(catalog[`sp${set.id}-s-${i+1}`].text.endsWith(w.th),'spelled out, then the whole word')});
  for(const f of set.families){assert.ok(catalog[`sp${set.id}-chant-${f.key}`],f.key);assert.ok(catalog[`sp-vowel-${f.key}`],f.key);assert.ok(catalog[`sp-fam-${f.key}`],f.key)}}
 for(const id of ['sp-intro','sp-rhyme','sp-build','sp-write','sp-test','sp-fix','sp-ready'])assert.equal(catalog[id]?.lang,'en',id);
 const src=fs.readFileSync('dist/spell-app.js','utf8');for(const m of src.matchAll(/'(sp-[a-z]+)'/g))assert.ok(catalog[m[1]],m[1]);
});
test('building: only the next piece in writing order fits; เ comes before the letter friend',()=>{
 const {spellTry,spellTiles,ctx}=load(),r=spellTiles('build',1),k=ch=>r.tiles.findIndex(x=>x.ch===ch&&!x.used);
 assert.equal(spellTry(r,k('ร')),'wrong');assert.equal(r.placed,0);ctx.r=r;
 assert.match(vm.runInContext(`spellWhy(r,${k('ร')})`,ctx),/เ is written first/);
 assert.equal(spellTry(r,k('เ')),'ok');assert.equal(spellTry(r,k('ร')),'ok');assert.equal(spellTry(r,k('ื')),'ok');assert.equal(spellTry(r,k('อ')),'done');
 assert.equal(spellTry(r,0),'used','a finished word takes no more pieces');
});
test('พวก offers the hat ◌ั as a decoy and explains that it flies away; the test adds a third decoy where it can',()=>{
 const {spellTry,spellTiles,ctx}=load(),r=spellTiles('build',10);assert.ok(r.tiles.some(x=>x.ch==='ั'));
 spellTry(r,r.tiles.findIndex(x=>x.ch==='พ'));ctx.r=r;const hat=r.tiles.findIndex(x=>x.ch==='ั');assert.equal(spellTry(r,hat),'wrong');assert.match(vm.runInContext(`spellWhy(r,${hat})`,ctx),/flies away/);
 assert.equal(spellTiles('test',1).tiles.length,4+3);assert.equal(spellTiles('build',1).tiles.length,4+2);
 const v=spellTiles('build',6);assert.equal(v.tiles.filter(x=>x.ch==='ว').length,2,'วัว needs both ว tiles');
});
test('school-word progress is cleaned and only grows when two devices meet',()=>{
 const clean=cleanData({spelling:{3:{f:['uea','uea','<b>'],b:[1,2,2,99,'x'],w:[3],best:7,last:5,days:['2026-11-26','nope'],evil:1},abc:{b:[1]},0:{b:[1]}}});
 assert.deepEqual(clean.spelling,{3:{b:[1,2],w:[3],f:['uea'],days:['2026-11-26'],best:7,last:5}});
 assert.equal(cleanData({}).spelling,undefined,'records without school words stay as they were');
 const merged=mergeData({spelling:{3:{b:[1,2],best:8,days:['2026-11-25']}}},{spelling:{3:{b:[3],best:6,last:6,days:['2026-11-26']},4:{f:['ua']}}});
 assert.deepEqual(merged.spelling,{3:{b:[1,2,3],best:8,last:6,days:['2026-11-25','2026-11-26']},4:{f:['ua']}});
});
test('every teacher-voice clip ships as a file, so a static host needs no voice server',()=>{
 const missing=Object.keys(catalog).filter(id=>!fs.existsSync(`dist/assets/voice/${id}.mp3`));
 assert.deepEqual(missing,[],'run node tools/build-voice-files.mjs');
 assert.match(fs.readFileSync('dist/voice.js','utf8'),/assets\/voice\//);
});
test('on GitHub Pages the app opens as a guest on the sprout garden hub; elsewhere sign-in stays',()=>{
 const run=hostname=>{const ctx={location:{hostname,search:''},window:{},document:{querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}},localStorage:{getItem:()=>null,setItem(){}},matchMedia:()=>({matches:false}),setTimeout:()=>0,clearTimeout(){},TeacherVoice:{}};
  vm.createContext(ctx);vm.runInContext(['data.js','vocab.js','spelling.js','spell-app.js','islands.js','app.js'].map(f=>fs.readFileSync('dist/'+f,'utf8')).join('\n')+';globalThis.out={screen:state.screen,guest:!!member?.guest,header:accountHTML(),hub:hubHTML()}',ctx);return ctx.out};
 const gh=run('lovemage.github.io');
 assert.equal(gh.screen,'hub');assert.equal(gh.guest,true);assert.equal(gh.header,'');
 assert.match(gh.hub,/seed-svg/);assert.match(gh.hub,/go-islands/);assert.match(gh.hub,/go-words/);
 const nl=run('thai-sprout-learning.netlify.app');
 assert.equal(nl.screen,'login');assert.equal(nl.guest,false);
});
test('both games return to the hub and feed their progress into the growing seed',()=>{
 const nodes={};const el=()=>({onclick:null,scrollIntoView(){},classList:{add(){},remove(){},toggle(){},contains:()=>false},setAttribute(){}});
 const ctx={location:{hostname:'lovemage.github.io',search:''},window:{},padObserver:null,document:{documentElement:{lang:'en',classList:{toggle(){}}},querySelector:s=>s==='.island.reviving'?null:(nodes[s]??=el()),querySelectorAll:()=>[],addEventListener(){}},localStorage:{getItem:()=>null,setItem(){}},matchMedia:()=>({matches:false}),setTimeout:()=>0,clearTimeout(){},TeacherVoice:{stop(){},play:()=>Promise.resolve(false),prefetch(){},effect(){}}};
 nodes['#app']={innerHTML:''};
 vm.createContext(ctx);vm.runInContext(['data.js','vocab.js','spelling.js','spell-app.js','art.js','islands.js','app.js'].map(f=>fs.readFileSync('dist/'+f,'utf8')).join('\n'),ctx);
 const run=c=>vm.runInContext(c,ctx);
 const basePts=run('hubStats().pts');
 // Progress in both Islands and Weekly Words increases the seed's nourishment and berries.
 run('progress[1]={wrote:true,quiz:true};progress[2]={wrote:true,quiz:true};spellingDone[3]={c:[1,2,3],b:[1,2],w:[1],best:9}');
 const grown=run('hubStats()');
 assert.ok(grown.pts>basePts);assert.ok(grown.fruits>=2);
 // Entering Weekly Words and tapping Back on the menu returns straight to the Hub.
 run("goWords('menu')");assert.equal(run('state.screen'),'words');
 nodes['#spell-back'].onclick();assert.equal(run('state.screen'),'hub');
 // Entering the Island Map and tapping Home returns straight to the Hub.
 run('goMap()');assert.equal(run('state.screen'),'home');
 nodes['#map-hub'].onclick();assert.equal(run('state.screen'),'hub');
});
test('spelling-out lights its pieces: one group per spoken part, the last part lights the whole word, and every part has a start time',()=>{
 const {S,spellPieces}=load(),timings=JSON.parse(fs.readFileSync('dist/assets/voice/timings.json','utf8'));
 for(const set of S){const words=[...set.words.map((w,i)=>[w,`sp${set.id}-s-${i+1}`]),...set.families.flatMap(f=>f.members.map((m,k)=>m.bonus&&[m.bonus,`sp${set.id}-bs-${f.key}-${k+1}`]).filter(Boolean))];
  for(const [w,clip] of words){const said=w.say.split('...').length,groups=w.hl.split(' ');
   assert.equal(groups.length,said,w.th);assert.equal(groups.at(-1),'*',w.th);
   for(const g of groups.slice(0,-1))for(const d of g)assert.ok(+d<spellPieces(w).length,w.th+' piece '+d);
   assert.equal(timings[clip]?.length,said,clip);assert.ok(timings[clip].every((t,i,a)=>!i||t>a[i-1]),clip+' starts in order')}}
 for(let i=1;i<=44;i++)assert.equal(timings[`letter-${i}`]?.length,2,`letter-${i}: name, then picture word`);
});
test('the caption names each spoken part, so a word, its spelling-out and a vowel can be told apart',()=>{
 const ctx={fetch:()=>Promise.resolve({ok:false}),document:{addEventListener(){}},globalThis:{}};vm.createContext(ctx);
 vm.runInContext(['data.js','vocab.js','spelling.js','say-sync.js'].map(f=>fs.readFileSync('dist/'+f,'utf8')).join('\n')+';globalThis.cap=id=>{const c=sayCaption(id);return c&&{kind:c.kind[0],parts:c.parts.map(p=>p.th+(p.label?" ("+p.label[0]+")":""))}}',ctx);
 const cap=id=>JSON.parse(JSON.stringify(ctx.globalThis.cap(id)));
 assert.deepEqual(cap('sp3-s-1'),{kind:'Spelling out',parts:['รอ (letter)','เอือ (vowel)','เรือ (whole word)']});
 assert.deepEqual(cap('sp3-s-4').parts,['มอ (letter)','อะ (vowel)','มะ (put together)','ขอ (letter)','เอือ (vowel)','เขือ (put together)','มะเขือ (whole word)']);
 assert.deepEqual(cap('sp3-s-10').parts,['พอ (letter)','อัว (vowel)','กอ (ending letter)','พวก (whole word)']);
 assert.deepEqual(cap('sp-vowel-ua'),{kind:'Vowel',parts:['สระอัว (vowel name)','อัว (vowel sound)']});
 assert.deepEqual(cap('sp3-w-9'),{kind:'Word',parts:['มัว (blurry, foggy)']});
 assert.deepEqual(cap('letter-1'),{kind:'Letter name',parts:['กอ (the letter)','ไก่ (chicken)']});
 assert.equal(cap('sp-intro'),null,'English prompts have no caption');
});
test('sound catch offers same-family distractors and re-queues missed words for mastery',()=>{
 const {spellCatchRound,spellCatchPick}=load(),c=spellCatchRound(false);
 assert.equal(c.n,1);assert.equal(c.choices.length,4);assert.ok(c.choices.includes(1));
 // Word 1 (เรือ, uea family) includes at least two look-alike uea words among its choices.
 assert.ok(c.choices.filter(id=>[1,2,3,4].includes(id)).length>=3);
 const wrongId=c.choices.find(id=>id!==1);
 assert.equal(spellCatchPick(c,wrongId),'wrong');assert.ok(c.deck.slice(1).includes(1),'missed word comes back later');
 assert.equal(spellCatchPick(c,1),'recovered');assert.equal(spellCatchPick(c,1),'used');
});
test('Monday blank dictation lets a child arrange tiles without length hints, backspace, and grade on submit',()=>{
 const {spellTiles,spellTestPut,spellTestUndo,spellTestCheck}=load(),r=spellTiles('test',1);r.missed=[];
 const idx=ch=>r.tiles.findIndex((t,i)=>t.ch===ch&&!t.used);
 // Accidental wrong order (ร before เ) can be undone before submitting, just like erasing on paper.
 spellTestPut(r,idx('ร'));assert.equal(r.draft.length,1);spellTestUndo(r);assert.equal(r.draft.length,0);
 for(const ch of ['เ','ร','ื','อ'])assert.equal(spellTestPut(r,idx(ch)),'ok');
 assert.equal(spellTestCheck(r),'right');assert.deepEqual(r.missed,[]);
 // Submitting พัวก with the decoy hat ◌ั fails and records word 10 for 3x correction.
 const r2=spellTiles('test',10);r2.missed=[];
 for(const ch of ['พ','ั','ว','ก']){const k=r2.tiles.findIndex(t=>t.ch===ch&&!t.used);if(k>=0)spellTestPut(r2,k)}
 assert.equal(spellTestCheck(r2),'wrong');assert.deepEqual(r2.missed,[10]);
});
test('say-sync hides the top caption whenever data-no-caption is present so blind tests never leak answers',()=>{
 let hasNoCaption=true;
 const box={classList:{removed:false,add(){},remove(){this.removed=true}}};
 const ctx={fetch:()=>Promise.resolve({ok:false}),document:{addEventListener(){},getElementById:()=>box,querySelector:sel=>sel.includes('data-no-caption')&&hasNoCaption?{}:null},globalThis:{}};
 vm.createContext(ctx);vm.runInContext(['data.js','vocab.js','spelling.js','say-sync.js'].map(f=>fs.readFileSync('dist/'+f,'utf8')).join('\n')+';sayShowCaption("sp3-w-1")',ctx);
 assert.equal(box.classList.removed,true,'caption stays hidden during blind dictation');
});
test('caught words and tricky monsters sync cleanly across devices',()=>{
 const merged=mergeData({spelling:{3:{c:[1,2],m:[4,10]}}},{spelling:{3:{c:[3],b:[4],m:[10]}}});
 assert.deepEqual(merged.spelling[3].c,[1,2,3]);
 assert.deepEqual(merged.spelling[3].m,[10],'newest tricky list wins when monsters are tamed');
});
