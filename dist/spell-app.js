// The "This week's words" chapter screen (state.screen 'words'); the word sets and patterns are in spelling.js.
// spell.view: menu, family (find the pattern), build, test (Monday practice), result, fix (missed words three times), write.
// Uses the app's globals (state, t, $, $$, render, persist, cheer, shuffle, stopSound, TeacherVoice, sprout) at call time.
let spell={view:'menu',fam:0,current:null,found:new Set(),round:null,write:null,lastTest:null},spellPadObserver=null;
const spellDayKey=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
// The learning record for the current set lives in spellingDone (app.js) and is saved with the member's progress:
// f families found, b words built, w words written, best/last test score, days practised (for the grown-up who signs the word book).
function spellRec(){const s=currentSpelling();if(!spellingDone[s.id]||typeof spellingDone[s.id]!=='object')spellingDone[s.id]={};const r=spellingDone[s.id];for(const k of ['f','b','w','days'])if(!Array.isArray(r[k]))r[k]=[];return r}
function spellNote(kind,value){const r=spellRec();if(value!==undefined&&Array.isArray(r[kind])&&!r[kind].includes(value))r[kind].push(value);const day=spellDayKey();if(!r.days.includes(day))r.days=[...r.days,day].slice(-30);persist()}
// The teacher voice plays each fixed clip; if it cannot (offline before the clip was cached), the device's own voice reads the same text.
let spellClipText=null;
function spellLocalVoice(id){if(!globalThis.speechSynthesis)return;spellClipText??=spellingClips();const c=spellClipText[id];if(!c)return;
 const want=c.lang==='th'?'th':'en',voices=speechSynthesis.getVoices(),voice=voices.find(v=>v.lang?.toLowerCase().startsWith(want));if(voices.length&&!voice)return;
 const u=new SpeechSynthesisUtterance(c.text.replace(/\.\.\./g,', '));u.lang=want==='th'?'th-TH':'en-US';if(voice)u.voice=voice;u.rate=want==='th'?.8:.95;speechSynthesis.cancel();speechSynthesis.speak(u)}
document.addEventListener?.('teacher-voice-state',({detail:{id,phase}})=>{if(phase==='error'&&/^sp/.test(id)&&state.screen==='words')spellLocalVoice(id)});
function spellSay(id,button,times=1,onEnd){globalThis.speechSynthesis?.cancel();return TeacherVoice.play(id,null,button,times,onEnd)}
const setHint2=text=>{if($('#spell-hint'))$('#spell-hint').textContent=text};
const spellPic=(w,cls='',say='')=>`<span class="spell-pic ${cls}${w.img?' art-loading':''}" aria-hidden="true"${say?` data-say="${say}"`:''}>${w.img?`<img src="${w.img}" alt="" draggable="false" onload="this.parentNode.classList.replace('art-loading','has-art')" onerror="this.parentNode.classList.remove('art-loading');this.remove()">`:''}<span class="spell-emoji">${w.emo}</span></span>`;
// Colour the pattern inside a whole word: vowel parts coral, an ending letter teal, มะ lilac. A mark above or below a letter stays in
// the same span as that letter (and takes its colour): split into its own element, Safari may draw it on a dotted circle.
function spellColour(w){const p=spellPieces(w);let out='';for(let i=0;i<p.length;i++){let ch=p[i].ch;const type=p[i].type;while(p[i+1]&&/[ัิ-ฺ็-๎]/.test(p[i+1].ch))ch+=p[++i].ch;out+=`<span class="pc-${type}">${ch}</span>`}return out}
const spellIsBuild=v=>['build','test','fix'].includes(v);
function spellPrompt(){const v=spell.view;if(v==='family')return `sp-fam-${currentSpelling().families[spell.fam].key}`;return {menu:'sp-intro',build:'sp-build',test:'sp-test',fix:'sp-fix',write:'sp-write',result:'sp-ready'}[v]||'sp-intro'}
function goWords(view='menu',options={}){stopSound();state.screen='words';spell.view=view;Object.assign(spell,options);
 if(view==='family'){spell.found=new Set();spell.current=null}
 if(spellIsBuild(view))spell.round=spellRound(view,options.order);
 if(view==='write')spell.write={n:spell.write?.n||1,mode:'trace',hidden:false,checked:false,strokes:[],count:spell.write?.count||{}};
 render();spellIntro()}
// Each page opens with its spoken prompt; a building page then says the first word (also if the prompt cannot play).
function spellIntro(){const v=spell.view,r=spell.round;if(v==='result')return;
 if(spellIsBuild(v)){let asked=false;const ask=()=>{if(asked||spell.round!==r)return;asked=true;spellAsk()};setTimeout(ask,7000);TeacherVoice.play(spellPrompt(),null,null,1,ask).then(ok=>{if(!ok)setTimeout(ask,300)});return}
 TeacherVoice.play(spellPrompt(),null,null,1,()=>{if(v==='family'&&spell.view==='family')spellSay(`sp-vowel-${currentSpelling().families[spell.fam].key}`,$('#fam-vowel'))})}
function spellLeave(){spellPadObserver?.disconnect();spellPadObserver=null}
function spellHTML(){const s=currentSpelling(),v=spell.view;
 const title={menu:t('This week’s words','本週單字'),family:t('Find the pattern','找出規律'),build:t('Build the word','拼拼看'),test:t('Monday practice test','星期一小考練習'),result:t('Practice test','小考練習'),fix:t('Fix it three times','訂正三次'),write:t('Write it','寫寫看')}[v];
 return `<section class="spell-card"><div class="spell-top"><button class="back" id="spell-back">← ${v==='menu'?t('Map','選擇小島'):t('All activities','回到單字')}</button><div class="spell-title"><h1>${title}</h1><small><span lang="th">${s.th}</span> · ${t(s.en,s.zh)}</small></div><div class="coach" role="status"><span class="coach-face">${sprout}</span><p id="spell-hint">${spellHint()}</p><button id="spell-hint-button" class="hint-button" aria-label="${t('Hint','提示')}"><span aria-hidden="true">💡</span>${t('Hint','提示')}</button></div></div><div class="spell-body spell-${v}" id="spell-body">${spellBody()}</div></section>`}
function spellHint(){const v=spell.view;if(v==='menu')return t('Ten words, only three patterns. Start with Find the pattern!','十個字，只有三個規律。先從「找出規律」開始！');
 if(v==='family')return t(...currentSpelling().families[spell.fam].rule);if(v==='build'||v==='fix')return t('Tap the pieces in writing order. The colours show the pattern.','照寫字的順序點字塊，顏色就是規律。');if(v==='test')return t('Listen, then build the word. No colours this time!','聽完再拼出單字。這次沒有顏色提示喔！');
 if(v==='write')return spell.write?.mode==='memory'?t('Look, say, hide, write, check!','看、念、遮、寫、對！'):t('Say the word, then trace it with your finger.','念出單字，再用手指描一描。');return t('Every try makes you stronger!','每一次練習都讓你更厲害！')}
function spellBody(){return {menu:spellMenuHTML,family:spellFamilyHTML,build:spellBuildHTML,test:spellBuildHTML,fix:spellBuildHTML,result:spellResultHTML,write:spellWriteHTML}[spell.view]()}
function spellMenuHTML(){const s=currentSpelling(),r=spellRec();
 const fams=s.families.map((f,i)=>`<button class="fam-card${r.f.includes(f.key)?' found':''}" data-family="${i}"><span class="fam-vowel" lang="th">${f.vowel}</span><span class="fam-words" lang="th">${f.members.filter(m=>m.word).map(m=>`<b>${spellColour(spellWord(s,m.word))}</b>`).join(' ')}</span><span class="fam-name">${t(...f.name)}</span>${r.f.includes(f.key)?'<span class="fam-check" aria-hidden="true">✓</span>':''}</button>`).join('');
 const act=(go,emo,name,sub,note)=>`<button class="spell-act" data-go="${go}"><span class="act-emo" aria-hidden="true">${emo}</span><strong>${name}</strong><small>${sub}</small><span class="act-note">${note}</span></button>`;
 const days=r.days.slice(-5).map(d=>{const [y,m,dd]=d.split('-').map(Number);return new Date(y,m-1,dd).toLocaleDateString(state.lang==='zh'?'zh-TW':'en-GB',{weekday:'short',day:'numeric',month:'short'})});
 return `<div class="spell-menu"><div class="fam-cards">${fams}</div><div class="spell-acts">${act('family','🔍',t('1 · Find the pattern','1・找出規律'),t('Make the words from 3 patterns','用 3 個規律變出單字'),`${r.f.length} / ${s.families.length}`)}${act('build','🧩',t('2 · Build the word','2・拼拼看'),t('Pieces in writing order','照書寫順序拼字'),`${r.b.length} / ${s.words.length}`)}${act('write','✏️',t('3 · Write it','3・寫寫看'),t('Trace, then from memory','先描，再憑記憶寫'),`${r.w.length} / ${s.words.length}`)}${act('test','📝',t('4 · Monday test','4・星期一小考'),t('Listen and spell all 10','聽音拼出 10 個字'),r.best===undefined?t('Not yet','還沒考'):`★ ${r.best} / ${s.words.length}`)}</div>
 <p class="spell-parent"><span aria-hidden="true">📅</span> ${t('For grown-ups: the spelling test is on Monday. Review together on Thursday and sign the back of the word book. Words spelled wrong are corrected three times each.','給家長：星期一考聽寫。星期四一起複習，並在單字本背面簽名。寫錯的字每個訂正三次。')}${days.length?` <b>${t('Practised:','已練習：')} ${days.join(' · ')}</b>`:''}</p></div>`}

// ---- 1. find the pattern: the vowel frame with one empty place; a letter friend fills it and the word appears
function spellFrame(f,m){const s=currentSpelling(),k=m?f.members.indexOf(m):-1,w=m&&(m.bonus||spellWord(s,m.word)),clip=m&&(m.bonus?`sp${s.id}-bs-${f.key}-${k+1}`:`sp${s.id}-s-${m.word}`);
 const shown=f.frame.map(([ch,type],i)=>({text:ch===''?(m?m.tile:'?'):ch,type,slot:ch==='',drop:!!m&&f.drop===i}));if(m?.front)shown.unshift({text:m.front,type:'x',join:true});
 // Which pieces of the word each frame piece holds, so it lights up while the voice spells that part (the dropped hat holds none);
 // the vowel pieces also light up while the vowel button says the vowel (สระอัว… อัว).
 let p=0;const pieces=w?spellPieces(w):[],own=shown.map(x=>{if(!m||x.drop)return [];const got=[];let acc='';while(p<pieces.length&&acc.length<x.text.length){acc+=pieces[p].ch;got.push(p++)}return got});
 return `<div class="frame${m?' made':''}">${shown.map((x,i)=>{const parts=[...new Set(own[i].flatMap(n=>spellParts(w,n)))],say=[parts.length?`${clip}:${parts.join(',')}`:'',x.type==='v'&&!x.drop?`sp-vowel-${f.key}:*`:''].filter(Boolean).join(' ');return `<span class="piece pc-${x.type}${x.slot?' slot':''}${x.slot&&m?' filled':''}${x.drop?' drop':''}${x.join?' join':''}" lang="th"${say?` data-say="${say}"`:''}>${x.slot||x.join?x.text:spellLabel(x.text)}</span>`}).join('')}</div>`}
function spellResultWord(m){const s=currentSpelling(),w=m.bonus||spellWord(s,m.word);return `<button class="fam-result" id="fam-result" aria-label="${w.th}, ${t(w.en,w.zh)}">${spellPic(w)}<span class="fam-word" lang="th">${m.bonus?w.th:spellColour(w)}</span><span class="fam-mean">${t(w.en,w.zh)}</span>${m.note?`<span class="fam-note">${t(...m.note)}</span>`:''}</button>`}
function spellFoundHTML(){const s=currentSpelling(),f=s.families[spell.fam];return f.members.map((x,k)=>spell.found.has(k)?`<button class="mini-word" data-hear="${k}" lang="th" data-say="sp${s.id}-chant-${f.key}:${k}">${(x.bonus||spellWord(s,x.word)).th}</button>`:`<span class="mini-word empty" aria-hidden="true">?</span>`).join('')}
function spellFamilyHTML(){const s=currentSpelling(),f=s.families[spell.fam],m=spell.current===null?null:f.members[spell.current],all=spell.found.size===f.members.length,slotType=f.frame.find(p=>p[0]==='')[1];
 return `<div class="fam-view"><div class="fam-stage"><div class="fam-head"><span class="fam-step">${t(`Pattern ${spell.fam+1} of ${s.families.length}`,`規律 ${spell.fam+1} / ${s.families.length}`)}</span><h2>${t(...f.name)}</h2><button class="vowel-chip small-listen" id="fam-vowel">♫ <span lang="th">${f.vowel}</span></button></div><div class="fam-frame" id="fam-frame">${spellFrame(f,m)}</div><div class="fam-show" id="fam-show">${m?spellResultWord(m):`<p class="fam-ask">${t('Tap a letter friend to put it in the empty place.','點一個子音朋友，放進空格裡。')}</p>`}</div></div>
 <div class="fam-side"><p class="fam-label">${t('Letter friends','子音朋友')}</p><div class="fam-bank">${f.members.map((x,k)=>`<button class="tile pc-${slotType}${spell.found.has(k)?' found':''}${x.bonus?' bonus':''}" data-member="${k}" lang="th">${x.tile}${x.bonus?`<small>${t('bonus','加碼')}</small>`:''}</button>`).join('')}</div>
 <p class="fam-label">${t('Words we made','變出來的字')}</p><div class="fam-found" id="fam-found">${spellFoundHTML()}</div>
 <button class="next${all?' ready':' locked'}" id="fam-next" aria-disabled="${!all}">${spell.fam<s.families.length-1?t('Next pattern','下一個規律'):t('Build the words','開始拼字')} →</button></div></div>`}
// Show an already made word in the frame again (tapping it in the list), so its pieces light up while it is spelled.
function spellShow(k){const f=currentSpelling().families[spell.fam],m=f.members[k];if(!m||spell.current===k)return;spell.current=k;$('#fam-frame').innerHTML=spellFrame(f,m);$('#fam-show').innerHTML=spellResultWord(m);$('#fam-result').onclick=()=>spellHear(k)}
function spellHear(k,onEnd){const s=currentSpelling(),f=s.families[spell.fam],m=f.members[k];if(!m)return;spellSay(m.bonus?`sp${s.id}-bs-${f.key}-${k+1}`:`sp${s.id}-s-${m.word}`,$('#fam-result'),1,onEnd)}
function spellFamilyTap(k){const s=currentSpelling(),f=s.families[spell.fam],m=f.members[k];if(!m)return;const first=!spell.found.has(k);spell.current=k;spell.found.add(k);
 $('#fam-frame').innerHTML=spellFrame(f,m);$('#fam-show').innerHTML=spellResultWord(m);$('#fam-result').onclick=()=>spellHear(k);
 $$('[data-member]').forEach(b=>b.classList.toggle('found',spell.found.has(+b.dataset.member)));$('#fam-found').innerHTML=spellFoundHTML();$$('[data-hear]').forEach(b=>b.onclick=()=>{spellShow(+b.dataset.hear);spellHear(+b.dataset.hear)});
 const all=spell.found.size===f.members.length,next=$('#fam-next');next.classList.toggle('locked',!all);next.classList.toggle('ready',all);next.setAttribute('aria-disabled',String(!all));
 TeacherVoice.effect('yay');
 // The last new word ends with the rhyme: every word of the family read together.
 if(all&&first){spellNote('f',f.key);setHint2(t('You found the pattern! Listen: they all sound the same at the end.','你找到規律了！聽，它們的尾音都一樣。'));
  spellHear(k,()=>setTimeout(()=>{if(spell.view==='family'&&currentSpelling().families[spell.fam]===f)spellSay('sp-rhyme',null,1,()=>spellSay(`sp${s.id}-chant-${f.key}`,$('#fam-found')))},300))}
 else spellHear(k)}

// ---- 2. build the word (also the practice test and the corrections). Pieces are tapped in writing order; a wrong piece shakes and says why.
function spellRound(mode,order){const s=currentSpelling(),words=order?.length?order.slice():shuffle(s.words.map((w,i)=>i+1));return {mode,order:words,i:0,missed:[],...spellTiles(mode,words[0])}}
function spellTiles(mode,n){const s=currentSpelling(),w=spellWord(s,n),f=spellFamilyOf(s,n),pieces=spellPieces(w);
 const pool=shuffle((s.decoys[f.key]||[]).filter(ch=>!pieces.some(p=>p.ch===ch))).slice(0,mode==='test'?3:2);
 return {n,placed:0,wrong:false,tiles:shuffle([...pieces.map(p=>p.ch),...pool].map(ch=>({ch,used:false})))}}
// Pure step (tested): 'ok' places the piece, 'done' completes the word, 'wrong' changes nothing but the mistake flag.
function spellTry(r,k){const pieces=spellPieces(spellWord(currentSpelling(),r.n)),tile=r.tiles[k];if(!tile||tile.used||r.placed>=pieces.length)return 'used';
 if(tile.ch!==pieces[r.placed].ch){r.wrong=true;return 'wrong'}tile.used=true;r.placed++;return r.placed===pieces.length?'done':'ok'}
// Why a piece does not fit yet, in terms of the pattern (practice only; the test just says look again).
function spellWhy(r,k){const w=spellWord(currentSpelling(),r.n),want=spellPieces(w)[r.placed],got=r.tiles[k]?.ch;
 if(got==='ั'&&w.types.includes('f'))return t('No hat here! When an ending letter comes, ◌ั flies away.','這裡沒有小帽子！後面有收尾字母時，◌ั 會飛走。');
 if(want.ch==='เ')return t('เ is written first, even though you hear the letter friend first!','เ 要先寫！雖然先聽到的是子音朋友。');
 if(want.type==='x')return t('First write มะ, then เขือ.','先寫 มะ，再寫 เขือ。');
 if(want.type==='c')return t('Listen to the first sound. Which letter friend is it?','聽聽第一個音，是哪個子音朋友？');
 if(want.type==='f')return t('Now the ending letter.','現在是收尾的字母。');
 if(/[ัิ-ฺ็-๎]/.test(want.ch))return t('Now the little mark that sits on top.','現在是戴在頭上的小符號。');
 return t('Now the part that comes behind.','現在是跟在後面的部分。')}
function spellAsk(){const r=spell.round;if(!r||!spellIsBuild(spell.view))return;spellSay(`sp${currentSpelling().id}-w-${r.n}`,$('#build-listen'),r.mode==='test'?2:1)}
function spellBuildHTML(){const s=currentSpelling(),r=spell.round,w=spellWord(s,r.n),p=spellPieces(w),test=r.mode==='test',done=r.placed===p.length,total=r.order.length;
 const rep=r.order.slice(0,r.i+1).filter(n=>n===r.n).length;
 return `<div class="build-view"><div class="build-pic">${spellPic(w,'big',`sp${s.id}-w-${r.n}:*`)}<span class="build-mean">${t(w.en,w.zh)}</span><div class="build-sounds"><button class="small-listen" id="build-listen">♫ ${t('Hear the word','聽單字')}</button>${!test||done?`<button class="small-listen" id="build-spell">🔤 ${t('Hear it spelled','聽拼讀')}</button>`:''}</div></div>
 <div class="build-work"><div class="build-count"><span>${r.mode==='fix'?t(`${w.th} · time ${rep} of 3`,`${w.th}・第 ${rep} / 3 次`):t(`Word ${r.i+1} of ${total}`,`第 ${r.i+1} / ${total} 個字`)}</span><span class="words-progress" aria-hidden="true">${r.order.map((x,i)=>`<i class="${i<r.i||i===r.i&&done?'on':''}"></i>`).join('')}</span></div>
 <div class="slots${test?' plain':''}">${p.map((x,i)=>`<span class="slot-box pc-${x.type}${i<r.placed?' filled':''}${i===r.placed&&!done?' next-slot':''}" lang="th" data-say="sp${s.id}-s-${r.n}:${spellParts(w,i).join(',')}">${i<r.placed?spellLabel(x.ch):''}</span>`).join('')}</div>
 <div class="build-word${done?' done':''}" lang="th">${done?`<span data-say="sp${s.id}-w-${r.n}:*">${test?w.th:spellColour(w)}</span>`:p.slice(0,r.placed).map(x=>x.ch).join('')||'&nbsp;'}</div>
 <div class="tile-bank">${r.tiles.map((x,k)=>`<button class="tile${x.used?' used':''}" data-tile="${k}" lang="th" ${x.used?'disabled':''}>${spellLabel(x.ch)}</button>`).join('')}</div>
 <p class="build-feedback" id="build-feedback" role="status">${done?t('You built it! ★','拼好了！★'):''}</p>
 <button class="next${done?' ready':' locked'}" id="build-next" aria-disabled="${!done}">${r.i<total-1?t('Next word','下一個字'):test?t('See my test','看小考結果'):t('Finish','完成')} →</button></div></div>`}
function spellTile(k,button){const r=spell.round,s=currentSpelling(),res=spellTry(r,k);if(res==='used')return;
 if(res==='wrong'){TeacherVoice.effect('oops');button.classList.remove('shake');void button.offsetWidth;button.classList.add('shake');
  if(r.mode==='test'){if(!r.missed.includes(r.n))r.missed.push(r.n);$('#build-feedback').textContent=t('Hmm, look again!','嗯，再看一次！')}else{const why=spellWhy(r,k);$('#build-feedback').textContent=why;setHint2(why)}return}
 $('#spell-body').innerHTML=spellBuildHTML();spellBindBuild();
 if(res==='done'){TeacherVoice.effect('yay');cheer($('.build-word'),'yay',t('You built it!','拼好了！'));if(r.mode==='test')spellNote('days');else spellNote('b',r.n);
  setTimeout(()=>{if(spell.round===r&&r.placed)spellSay(`sp${s.id}-s-${r.n}`,$('#build-spell'))},900)}}
function spellNextWord(){const r=spell.round,s=currentSpelling();if(r.placed<spellPieces(spellWord(s,r.n)).length){TeacherVoice.effect('oops');setHint2(t('Finish building this word first!','先把這個字拼完喔！'));return}
 if(r.i>=r.order.length-1){
  if(r.mode==='test'){const rec=spellRec(),score=s.words.length-r.missed.length;rec.last=score;rec.best=Math.max(rec.best??0,score);spell.lastTest={missed:r.missed.slice(),score};spellNote('days');goWords('result')}
  else if(r.mode==='fix'){if(spell.lastTest)spell.lastTest.fixed=true;goWords('result')}else goWords('menu');return}
 stopSound();r.i++;Object.assign(r,spellTiles(r.mode,r.order[r.i]));$('#spell-body').innerHTML=spellBuildHTML();spellBindBuild();setHint2(spellHint());setTimeout(spellAsk,250)}
function spellBindBuild(){const s=currentSpelling(),r=spell.round;$('#build-listen').onclick=e=>spellSay(`sp${s.id}-w-${r.n}`,e.currentTarget,r.mode==='test'?2:1);if($('#build-spell'))$('#build-spell').onclick=e=>spellSay(`sp${s.id}-s-${r.n}`,e.currentTarget);
 $$('[data-tile]').forEach(b=>b.onclick=()=>spellTile(+b.dataset.tile,b));$('#build-next').onclick=spellNextWord;
 const next=r.order[r.i+1];[`sp${s.id}-w-${r.n}`,`sp${s.id}-s-${r.n}`,...next?[`sp${s.id}-w-${next}`]:[]].forEach(TeacherVoice.prefetch)}
function spellResultHTML(){const s=currentSpelling(),L=spell.lastTest||{missed:[],score:spellRec().last??0},perfect=!L.missed.length;
 return `<div class="result-view"><div class="result-stars" aria-hidden="true">${'★'.repeat(Math.max(1,Math.round(L.score/s.words.length*5)))}</div><h2>${perfect?t('Perfect! Ready for Monday!','全對！星期一準備好了！'):L.fixed?t('Great fixing! Try the test again?','訂正得很棒！要再考一次嗎？'):t(`${L.score} of ${s.words.length} right on the first try`,`一次就拼對 ${L.score} / ${s.words.length} 個`)}</h2>
 <div class="result-words">${s.words.map((w,i)=>`<span class="result-word${L.missed.includes(i+1)?' miss':''}" lang="th">${w.th}<i aria-hidden="true">${L.missed.includes(i+1)?'↻':'✓'}</i></span>`).join('')}</div>
 ${!perfect&&!L.fixed?`<p class="result-note">${t('At school, each word spelled wrong is corrected three times. Let’s do the same!','在學校，寫錯的字每個要訂正三次。我們也來試試！')}</p>`:''}
 <div class="result-actions">${!perfect&&!L.fixed?`<button class="next ready" id="fix-words">${t('Fix each tricky word 3 times','每個錯字訂正 3 次')} →</button>`:''}<button class="back" id="retest">↻ ${t('Take the test again','再考一次')}</button><button class="back" id="to-menu">${t('All activities','回到單字')}</button></div></div>`}

// ---- 3. write it: trace on a pale model, or look, say, hide, write and check. The child checks; nothing is graded.
function spellWriteHTML(){const s=currentSpelling(),W=spell.write,w=spellWord(s,W.n),r=spellRec(),times=W.count[W.n]||0,memory=W.mode==='memory',show=!memory||!W.hidden||W.checked;
 return `<div class="write-view"><div class="write-chips">${s.words.map((x,i)=>`<button class="mini-word${i+1===W.n?' selected':''}${(W.count[i+1]||0)>=3?' done':''}" data-write="${i+1}" lang="th">${x.th}</button>`).join('')}</div>
 <div class="write-main"><div class="write-model">${spellPic(w,'',`sp${s.id}-w-${W.n}:*`)}<span class="write-word${show?'':' covered'}" lang="th"${show?` data-say="sp${s.id}-w-${W.n}:*"`:''}>${show?spellColour(w):'?'}</span>${show?`<span class="say-strip" aria-hidden="true">${spellPieces(w).map((x,i)=>`<span class="tile pc-${x.type}" lang="th" data-say="sp${s.id}-s-${W.n}:${spellParts(w,i).join(',')}">${spellLabel(x.ch)}</span>`).join('')}</span>`:''}<button class="small-listen" id="write-listen">🔤 ${t('Hear it spelled','聽拼讀')}</button>
 <div class="write-modes" role="group" aria-label="${t('Writing mode','書寫模式')}"><button data-wmode="trace" class="${memory?'':'selected'}" aria-pressed="${!memory}">${t('Trace','描一描')}</button><button data-wmode="memory" class="${memory?'selected':''}" aria-pressed="${memory}">${t('From memory','憑記憶寫')}</button></div>
 <div class="write-times" aria-label="${t('Written','已寫')} ${times} / 3"><span>${t('Write it 3 times','寫 3 次')}</span>${[0,1,2].map(i=>`<i class="${i<times?'on':''}"></i>`).join('')}</div></div>
 <div class="write-pad"><div class="pad-wrap"><canvas id="spell-pad" aria-label="${t('Writing space','寫字區')}"></canvas>${memory&&!W.hidden?`<div class="pad-cover"><p>${t('Look at the word and say it. Ready?','看看這個字，念一念。準備好了嗎？')}</p><button class="next ready" id="hide-word">🙈 ${t('Hide it and write','遮起來寫寫看')}</button></div>`:''}</div>
 <div class="write-tools"><button class="back" id="pad-undo">↶ ${t('Undo','復原')}</button><button class="back" id="pad-clear">✕ ${t('Clear','清除')}</button>${memory&&W.checked?`<button class="back" id="pad-again">↻ ${t('Try again','再寫一次')}</button>`:''}${memory&&!W.hidden?'':memory&&!W.checked?`<button class="next ready" id="pad-check">👀 ${t('Check','對對看')}</button>`:`<button class="next" id="pad-done">✓ ${memory?t('I got it','我寫對了'):t('Done','寫好了')}</button>`}</div></div></div></div>`}
function spellWriteShow(){$('#spell-body').innerHTML=spellWriteHTML();setHint2(spellHint());spellBindWrite()}
const spellWrote=()=>spell.write.strokes.some(x=>x.length>4);
function spellBindWrite(){const s=currentSpelling(),W=spell.write,on=(id,fn)=>{const el=$('#'+id);if(el)el.onclick=fn};
 $$('[data-write]').forEach(b=>b.onclick=()=>{stopSound();Object.assign(W,{n:+b.dataset.write,hidden:false,checked:false,strokes:[]});spellWriteShow();spellSay(`sp${s.id}-w-${W.n}`)});
 $$('[data-wmode]').forEach(b=>b.onclick=()=>{Object.assign(W,{mode:b.dataset.wmode,hidden:false,checked:false,strokes:[]});spellWriteShow()});
 on('write-listen',e=>spellSay(`sp${s.id}-s-${W.n}`,e.currentTarget));
 on('hide-word',()=>{W.hidden=true;W.strokes=[];spellWriteShow();spellSay(`sp${s.id}-w-${W.n}`)});
 on('pad-undo',()=>{W.strokes.pop();spellDrawPad()});on('pad-clear',()=>{W.strokes=[];spellDrawPad()});
 on('pad-check',()=>{if(!spellWrote()){setHint2(t('Write the word first, then check!','先寫字，再對對看！'));return}W.checked=true;spellWriteShow();setHint2(t('Look at the orange word on top of yours. Is every piece there?','看看蓋在上面的橘色字，每個部分都寫到了嗎？'));spellSay(`sp${s.id}-s-${W.n}`)});
 on('pad-again',()=>{Object.assign(W,{hidden:true,checked:false,strokes:[]});spellWriteShow()});
 on('pad-done',()=>{if(!spellWrote()){setHint2(t('Try writing it first. It does not have to be perfect!','先試著寫寫看，不用寫得完美喔！'));$('.pad-wrap')?.classList.add('hint-glow');setTimeout(()=>$('.pad-wrap')?.classList.remove('hint-glow'),1600);return}
  const times=W.count[W.n]=Math.min(3,(W.count[W.n]||0)+1);spellNote('w',W.n);TeacherVoice.effect('yay');
  if(times>=3){cheer($('.write-model'),'yay',t('Three times!','寫了三次！'));const next=s.words.findIndex((x,i)=>(W.count[i+1]||0)<3);Object.assign(W,{n:next>=0?next+1:W.n,hidden:false,checked:false,strokes:[]});spellWriteShow();if(next>=0)setTimeout(()=>spellSay(`sp${s.id}-w-${W.n}`),1200);return}
  Object.assign(W,{hidden:false,checked:false,strokes:[]});spellWriteShow();setHint2(t(`Lovely! ${3-times} more to go.`,`很棒！再寫 ${3-times} 次。`))});
 spellSetupPad()}
function spellSetupPad(){spellLeave();const canvas=$('#spell-pad');if(!canvas)return;const W=spell.write;
 const resize=()=>{const r=canvas.getBoundingClientRect(),d=devicePixelRatio||1;canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);spellDrawPad()};
 spellPadObserver=new ResizeObserver(resize);spellPadObserver.observe(canvas);resize();let pointer=null,stroke=null;
 const at=e=>{const r=canvas.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))]};
 canvas.onpointerdown=e=>{if(pointer!==null)return;e.preventDefault();pointer=e.pointerId;canvas.setPointerCapture(pointer);stroke=[at(e)];W.strokes.push(stroke);spellDrawPad()};
 canvas.onpointermove=e=>{if(e.pointerId!==pointer||!stroke)return;e.preventDefault();for(const p of (e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]))stroke.push(at(p));spellDrawPad()};
 const end=e=>{if(e.pointerId!==pointer)return;pointer=null;stroke=null};canvas.onpointerup=end;canvas.onpointercancel=end;canvas.onlostpointercapture=end}
// A four-line Thai notebook: marks on top, letter top, base line, marks below. The model word stands on the base line.
function spellDrawPad(){const canvas=$('#spell-pad'),W=spell.write;if(!canvas||!W)return;const d=devicePixelRatio||1,w=canvas.width/d,h=canvas.height/d;if(!w||!h)return;const ctx=canvas.getContext('2d');ctx.setTransform(d,0,0,d,0,0);
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#fffdf8';ctx.fillRect(0,0,w,h);const top=h*.38,base=h*.7;
 ctx.lineWidth=1.5;[[h*.16,'#efe6cf',[6,7]],[top,'#ddd2b4',[]],[base,'#c9bd9c',[]],[h*.88,'#efe6cf',[6,7]]].forEach(([y,c,dash])=>{ctx.strokeStyle=c;ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(14,y);ctx.lineTo(w-14,y);ctx.stroke()});ctx.setLineDash([]);
 const word=spellWord(currentSpelling(),W.n).th;
 const model=color=>{ctx.font='500 100px "Noto Sans Thai Looped", Tahoma, sans-serif';const body=(ctx.measureText('น').actualBoundingBoxAscent||55)/100,size=Math.min((base-top)/body,(w*.86)/(ctx.measureText(word).width/100||1));
  ctx.font=`500 ${size}px "Noto Sans Thai Looped", Tahoma, sans-serif`;ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.fillStyle=color;ctx.fillText(word,w/2,base)};
 if(W.mode==='trace')model('#ebe3cc');
 ctx.strokeStyle='#5b8d3f';ctx.lineCap=ctx.lineJoin='round';ctx.lineWidth=Math.max(5,h*.028);
 for(const s of W.strokes){ctx.beginPath();s.forEach(([x,y],i)=>i?ctx.lineTo(x*w,y*h):ctx.moveTo(x*w,y*h));if(s.length===1)ctx.lineTo(s[0][0]*w+.1,s[0][1]*h);ctx.stroke()}
 if(W.checked){ctx.globalAlpha=.4;model('#e0704a');ctx.globalAlpha=1}}

// ---- wiring, after render() draws the screen
function mountSpell(){const s=currentSpelling(),v=spell.view;
 $('#spell-back').onclick=()=>v==='menu'?goMap():goWords('menu');
 $('#spell-hint-button').onclick=e=>{spellSay(spellPrompt(),e.currentTarget);setHint2(spellHint());const coach=$('.spell-top .coach');coach?.classList.add('hint-glow');setTimeout(()=>coach?.classList.remove('hint-glow'),1800);
  const r=spell.round;if((v==='build'||v==='fix')&&r?.wrong){const want=spellPieces(spellWord(s,r.n))[r.placed];$$('[data-tile]').find(b=>!r.tiles[+b.dataset.tile].used&&r.tiles[+b.dataset.tile].ch===want?.ch)?.classList.add('hint-answer')}};
 if(v==='menu'){$$('[data-family]').forEach(b=>b.onclick=()=>goWords('family',{fam:+b.dataset.family}));
  $$('[data-go]').forEach(b=>b.onclick=()=>{const go=b.dataset.go;goWords(go,go==='family'?{fam:Math.max(0,s.families.findIndex(f=>!spellRec().f.includes(f.key)))}:{})})}
 if(v==='family'){$('#fam-vowel').onclick=e=>spellSay(`sp-vowel-${s.families[spell.fam].key}`,e.currentTarget);$$('[data-member]').forEach(b=>b.onclick=()=>spellFamilyTap(+b.dataset.member));$$('[data-hear]').forEach(b=>b.onclick=()=>{spellShow(+b.dataset.hear);spellHear(+b.dataset.hear)});
  $('#fam-next').onclick=()=>{const f=s.families[spell.fam];if(spell.found.size<f.members.length){TeacherVoice.effect('oops');setHint2(t('Try every letter friend first!','先把每個子音朋友都試一次！'));$$('.fam-bank .tile:not(.found)').forEach(b=>{b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake')});return}
   if(spell.fam<s.families.length-1)goWords('family',{fam:spell.fam+1});else goWords('build')}}
 if(spellIsBuild(v))spellBindBuild();
 if(v==='result'){const L=spell.lastTest;if(L&&!L.missed.length){TeacherVoice.effect('yay');setTimeout(()=>{if(spell.view!=='result')return;cheer($('.result-stars'),'yay',t('Ready for Monday!','星期一沒問題！'));spellSay('sp-ready')},300)}
  if($('#fix-words'))$('#fix-words').onclick=()=>goWords('fix',{order:L.missed.flatMap(n=>[n,n,n])});$('#retest').onclick=()=>goWords('test');$('#to-menu').onclick=()=>goWords('menu')}
 if(v==='write')spellBindWrite()}
