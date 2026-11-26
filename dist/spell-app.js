// The "This week's words" chapter screen (state.screen 'words'); the word sets and patterns are in spelling.js.
// spell.view: menu, family (find the pattern), catch (flashcard speed match), build, blitz (tricky monsters), test (Monday blank dictation), result, fix, write.
// Uses the app's globals (state, t, $, $$, render, persist, cheer, shuffle, stopSound, TeacherVoice, sprout) at call time.
let spell={view:'menu',fam:0,current:null,found:new Set(),round:null,catch:null,write:null,lastTest:null,streak:0,testStyle:'tiles',hardBuild:false,lastTap:0,lastSticker:0},spellPadObserver=null,spellAudioCtx=null;
const spellDayKey=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
// The learning record for the current set lives in spellingDone (app.js) and is saved with the member's progress:
// f families found, c words caught, b words built, w words written from memory, m tricky words, best/last test score, days practised.
function spellRec(){const s=currentSpelling();if(!spellingDone[s.id]||typeof spellingDone[s.id]!=='object')spellingDone[s.id]={};const r=spellingDone[s.id];for(const k of ['f','c','b','w','m','days'])if(!Array.isArray(r[k]))r[k]=[];return r}
const spellStars=(n,r=spellRec())=>(r.c.includes(n)?1:0)+(r.b.includes(n)?1:0)+(r.w.includes(n)?1:0);
function spellNote(kind,value){const r=spellRec();if(value!==undefined&&Array.isArray(r[kind])&&!r[kind].includes(value))r[kind].push(value);const day=spellDayKey();if(!r.days.includes(day))r.days=[...r.days,day].slice(-30);persist()}
function spellTricky(n,add){const r=spellRec();if(add){if(!r.m.includes(n))r.m.push(n)}else r.m=r.m.filter(x=>x!==n);persist()}
// Joyful Web Audio chimes (rising combo, sticker unlock fanfare, magic stamp) so feedback feels alive without extra audio files.
function spellChime(kind,step=1){const AC=globalThis.window?.AudioContext||globalThis.window?.webkitAudioContext;if(!AC)return;
 try{spellAudioCtx??=new AC();spellAudioCtx.resume().catch(()=>{});const now=spellAudioCtx.currentTime,semi=Math.min(8,Math.max(0,step-1)),mul=Math.pow(2,semi/12);
  const seq=kind==='sticker'?[523.25,659.25,783.99,1046.5,1318.5]:kind==='stamp'?[392,523.25,783.99,1046.5]:[523.25*mul,659.25*mul,783.99*mul];
  seq.forEach((f,i)=>{const o=spellAudioCtx.createOscillator(),g=spellAudioCtx.createGain(),at=now+i*.075;o.type=i===seq.length-1?'triangle':'sine';o.frequency.value=f;
   g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.18,at+.018);g.gain.exponentialRampToValueAtTime(.001,at+.32);o.connect(g).connect(spellAudioCtx.destination);o.start(at);o.stop(at+.36)})}catch{}}
function spellAward(kind,n){const before=spellStars(n);spellNote(kind,n);if(before===0&&spellStars(n)>0)spellStickerBanner(n)}
function spellStickerBanner(n){spellChime('sticker');if(!globalThis.document?.body?.append)return;const w=spellWord(currentSpelling(),n),el=document.createElement('div');
 el.className='sticker-toast';el.innerHTML=`<span class="sticker-toast-pic">${spellPic(w)}</span><div><small>🎁 ${t('New sticker unlocked!','解鎖新貼紙！')}</small><strong lang="th">${w.th}</strong> <span>${t(w.en,w.zh)}</span></div>`;
 document.body.append(el);setTimeout(()=>el.remove(),2300)}
function spellCombo(ok,anchor){if(ok){spell.streak=(spell.streak||0)+1;if(spell.streak>=2){spellChime('combo',spell.streak);if(anchor&&globalThis.document?.body?.append){const r=anchor.getBoundingClientRect?.();if(r){const b=document.createElement('div');b.className='combo-pop';b.innerHTML=`🔥 ${t(`Combo ×${spell.streak}!`,`連對 ${spell.streak} 題！`)}`;b.style.left=(r.left+r.width/2)+'px';b.style.top=Math.max(50,r.top)+'px';document.body.append(b);setTimeout(()=>b.remove(),1150)}}}}else spell.streak=0;
 const pill=$('#spell-streak');if(pill){pill.hidden=spell.streak<2;pill.textContent=`🔥 ×${spell.streak}`}}
// The teacher voice plays each fixed clip; if it cannot (offline before the clip was cached), the device's own voice reads the same text.
let spellClipText=null;
function spellLocalVoice(id){if(!globalThis.speechSynthesis)return;spellClipText??=spellingClips();const c=spellClipText[id];if(!c)return;
 const want=c.lang==='th'?'th':'en',voices=speechSynthesis.getVoices(),voice=voices.find(v=>v.lang?.toLowerCase().startsWith(want));if(voices.length&&!voice)return;
 const u=new SpeechSynthesisUtterance(c.text.replace(/\.\.\./g,', '));u.lang=want==='th'?'th-TH':'en-US';if(voice)u.voice=voice;u.rate=want==='th'?.8:.95;speechSynthesis.cancel();speechSynthesis.speak(u)}
document.addEventListener?.('teacher-voice-state',({detail:{id,phase}})=>{if(phase==='error'&&/^sp/.test(id)&&state.screen==='words')spellLocalVoice(id)});
function spellSay(id,button,times=1,onEnd){globalThis.speechSynthesis?.cancel();return TeacherVoice.play(id,null,button,times,onEnd)}
const setHint2=text=>{if($('#spell-hint'))$('#spell-hint').textContent=text};
const spellPic=(w,cls='',say='')=>`<span class="spell-pic ${cls}${w.img?' art-loading':''}" aria-hidden="true"${say?` data-say="${say}"`:''}>${w.img?`<img src="${w.img}" alt="" draggable="false" onload="this.parentNode.classList.replace('art-loading','has-art')" onerror="this.parentNode.classList.remove('art-loading');this.remove()">`:''}<span class="spell-emoji">${w.emo}</span></span>`;
// Colour the pattern inside a whole word: vowel parts coral, an ending letter teal, มะ lilac.
function spellColour(w){const p=spellPieces(w);let out='';for(let i=0;i<p.length;i++){let ch=p[i].ch;const type=p[i].type;while(p[i+1]&&/[ัิ-ฺ็-๎]/.test(p[i+1].ch))ch+=p[++i].ch;out+=`<span class="pc-${type}">${ch}</span>`}return out}
const spellIsBuild=v=>['build','test','fix','blitz'].includes(v);
function spellPrompt(){const v=spell.view;if(v==='family')return `sp-fam-${currentSpelling().families[spell.fam].key}`;return {menu:'sp-intro',catch:'sp-intro',build:'sp-build',blitz:'sp-fix',test:'sp-test',fix:'sp-fix',write:'sp-write',result:'sp-ready'}[v]||'sp-intro'}
function spellMountMic(w,clipId){const host=$('#spell-mic');if(host&&globalThis.window?.SpeechPractice?.mount)window.SpeechPractice.mount({word:w.th,clip:clipId,compact:true},host)}
function spellSprout(unlocked,gold,perfect){
 const crown=perfect||gold>=10?`<g filter="url(#sticker-sm)"><path d="M22 20 27 8l13 9 13-9 5 12Z" fill="#ffd447" stroke="#c88d19" stroke-width="2.2" stroke-linejoin="round"/><circle cx="27" cy="8" r="3" fill="#ff8b7b"/><circle cx="40" cy="6" r="3.5" fill="#7fd1c8"/><circle cx="53" cy="8" r="3" fill="#ff8b7b"/></g>`
  :unlocked>=4?`<g filter="url(#sticker-sm)"><ellipse cx="40" cy="21" rx="24" ry="6" fill="#f5cf70" stroke="#c59233" stroke-width="2"/><path d="M26 20c2-11 26-11 28 0Z" fill="#fbe196" stroke="#c59233" stroke-width="2"/><path d="M26 19q14 4 28 0" stroke="#e57a64" stroke-width="3.5" fill="none" stroke-linecap="round"/></g>`:'';
 return `<span class="sprout-buddy${perfect?' crowned':unlocked>=4?' hatted':''}">${sprout}${crown?`<svg class="sprout-gear" viewBox="0 0 80 80" aria-hidden="true">${crown}</svg>`:''}</span>`}
function spellBlitzOrder(){const s=currentSpelling(),r=spellRec(),tricky=r.m.filter(n=>n>=1&&n<=s.words.length);
 const need=s.words.map((_,i)=>i+1).filter(n=>!tricky.includes(n)&&spellStars(n,r)<3);
 const rest=s.words.map((_,i)=>i+1).filter(n=>!tricky.includes(n)&&!need.includes(n));
 return [...shuffle(tricky),...shuffle(need),...shuffle(rest)].slice(0,Math.max(3,Math.min(5,tricky.length||5)))}
function goWords(view='menu',options={}){stopSound();window.SpeechPractice?.cancel();state.screen='words';spell.view=view;if(view==='menu')spell.streak=0;Object.assign(spell,options);
 if(view==='family'){spell.found=new Set();spell.current=null}
 if(view==='catch')spell.catch=spellCatchRound(options.blind);
 if(spellIsBuild(view)){const ord=view==='blitz'&&!options.order?spellBlitzOrder():options.order;spell.round=spellRound(view,ord)}
 if(view==='write'){const r=spellRec(),first=currentSpelling().words.findIndex((_,i)=>!r.w.includes(i+1));
  spell.write={n:options.n||(first>=0?first+1:spell.write?.n||1),step:options.step??0,checked:false,stamped:false,strokes:[]}}
 render();spellIntro()}
function spellIntro(){const v=spell.view,r=spell.round,c=spell.catch;if(v==='result')return;
 if(v==='catch'){setTimeout(()=>{if(spell.view==='catch'&&spell.catch===c)spellCatchAsk()},260);return}
 if(v==='blitz'){setTimeout(()=>{if(spell.view==='blitz'&&spell.round===r)spellAsk()},280);return}
 if(spellIsBuild(v)){let asked=false;const ask=()=>{if(asked||spell.round!==r)return;asked=true;spellAsk()};setTimeout(ask,7000);TeacherVoice.play(spellPrompt(),null,null,1,ask).then(ok=>{if(!ok)setTimeout(ask,300)});return}
 if(v==='write'){TeacherVoice.play(spellPrompt(),null,null,1,()=>{if(spell.view==='write'&&spell.write?.step>0)spellSay(`sp${currentSpelling().id}-w-${spell.write.n}`)});return}
 TeacherVoice.play(spellPrompt(),null,null,1,()=>{if(v==='family'&&spell.view==='family')spellSay(`sp-vowel-${currentSpelling().families[spell.fam].key}`,$('#fam-vowel'))})}
function spellLeave(){spellPadObserver?.disconnect();spellPadObserver=null;window.SpeechPractice?.cancel()}
function spellHTML(){const s=currentSpelling(),v=spell.view;
 const title={menu:t('This week’s words','本週單字'),family:t('Find the pattern','找出規律'),catch:t('Sound catch!','聽音抓抓樂'),build:t('Build the word','拼拼看'),blitz:t('Monster blitz!','易錯小怪獸閃電戰'),test:t('Monday practice test','星期一模擬聽寫'),result:t('Practice test','聽寫結果'),fix:t('Fix it three times','錯字訂正三次'),write:t('Magic writing','魔法默寫三步闖關')}[v];
 return `<section class="spell-card"><div class="spell-top"><button class="back" id="spell-back">← ${v==='menu'?t('Home','回首頁'):t('All activities','回到單字簿')}</button><div class="spell-title"><h1>${title} <span id="spell-streak" class="combo-pill"${spell.streak<2?' hidden':''}>🔥 ×${spell.streak}</span></h1><small><span lang="th">${s.th}</span> · ${t(s.en,s.zh)}</small></div><div class="coach" role="status"><span class="coach-face">${sprout}</span><p id="spell-hint">${spellHint()}</p><button id="spell-hint-button" class="hint-button" aria-label="${t('Hint','提示')}"><span aria-hidden="true">💡</span>${t('Hint','提示')}</button></div></div><div class="spell-body spell-${v}" id="spell-body">${spellBody()}</div></section>`}
function spellHint(){const v=spell.view;if(v==='menu')return t('Unlock all 10 stickers! Start with Patterns and Sound catch!','收集 10 張可愛貼紙！先玩「找出規律」和「聽音抓抓樂」！');
 if(v==='catch')return spell.catch?.blind?t('Listen carefully and tap the matching Thai word!','仔細聽聲音，拍對那個泰文字卡！'):t('Listen to the teacher and catch the right sticker card!','聽老師念哪個字，快手拍下那張貼紙卡！');
 if(v==='family')return t(...currentSpelling().families[spell.fam].rule);
 if(v==='blitz')return t('Listen and build each tricky word to tame the little monster!','聽聲音把單字拼出來，就能收服易錯小怪獸！');
 if(v==='build'||v==='fix')return t('Tap the pieces in writing order. Say it out loud when done!','照書寫順序點字塊，拼完再跟著大聲念一次！');
 if(v==='test')return spell.testStyle==='paper'?t('Just like Monday! Listen, write on blank lines, then check.','跟禮拜一考試一樣！聽聲音在空白線寫出來，再翻開對答案。'):t('Real Monday dictation: listen, arrange the pieces, then hand in!','真實聽寫模擬：沒有圖片與格數提示，排好字塊再按「交卷」！');
 if(v==='write'){const st=spell.write?.step||0;return st===0?t('Step 1: Say the word and trace it once to warm up!','第 1 步：念出單字，順著描一次暖暖手！'):st===1?t('Step 2: Fill in the missing vowel around the letter friend!','第 2 步：子音朋友在等你，補寫出母音和尾音！'):t('Step 3: Curtain down! Listen, write from memory, and stamp a star!','第 3 步：蓋上魔法布簾！聽音憑記憶寫出來，自己蓋好棒章！')}
 return t('Every try makes your memory stronger!','每一次提取記憶，大腦就記更牢！')}
function spellBody(){return {menu:spellMenuHTML,family:spellFamilyHTML,catch:spellCatchHTML,build:spellBuildHTML,blitz:spellBuildHTML,test:spellTestHTML,fix:spellBuildHTML,result:spellResultHTML,write:spellWriteHTML}[spell.view]()}

// ---- 0. menu: 10-sticker collection book + growing sprout + tricky monster blitz + 5 adventure steps
function spellMenuHTML(){const s=currentSpelling(),r=spellRec();
 const stars=s.words.map((_,i)=>spellStars(i+1,r)),unlocked=stars.filter(x=>x>0).length,gold=stars.filter(x=>x===3).length,perfect=(r.best??0)>=s.words.length;
 const buddyNote=perfect?t('Monday Champion Crown unlocked! 👑','已戴上星期一滿分皇冠！👑'):gold>=10?t('All 10 gold stickers mastered! 🌟','10 張金貼紙全部滿星！🌟'):unlocked>=4?t(`Little hat unlocked! ${10-unlocked} more stickers to go!`,`小豆芽戴上小帽子了！還差 ${10-unlocked} 張貼紙！`):t(`Collect ${4-unlocked} more stickers to give Sprout a hat!`,`再收集 ${4-unlocked} 張貼紙，幫小豆芽戴上小帽子！`);
 const shelf=s.words.map((w,i)=>{const n=i+1,st=stars[i],open=st>0,tricky=r.m.includes(n);
  return `<button class="stk-item${open?' open':' mystery'}${st===3?' gold':''}${tricky?' tricky':''}" data-sticker="${n}" aria-label="${open?`${w.th} ${t(w.en,w.zh)} (${st}/3)`:t(`Mystery sticker ${n}`,`神秘貼紙 ${n}`)}">${tricky?'<span class="stk-bug" title="易錯字">👾</span>':''}${spellPic(w,'stk-pic')}<span class="stk-word" lang="th">${open?w.th:'?'}</span><span class="stk-stars" aria-hidden="true">${'★'.repeat(st)}${'☆'.repeat(3-st)}</span></button>`}).join('');
 const fams=s.families.map((f,i)=>`<button class="fam-card${r.f.includes(f.key)?' found':''}" data-family="${i}"><span class="fam-vowel" lang="th">${f.vowel}</span><span class="fam-words" lang="th">${f.members.filter(m=>m.word).map(m=>`<b>${spellColour(spellWord(s,m.word))}</b>`).join(' ')}</span><span class="fam-name">${t(...f.name)}</span>${r.f.includes(f.key)?'<span class="fam-check" aria-hidden="true">✓</span>':''}</button>`).join('');
 const blitzCount=r.m.length;
 const blitz=blitzCount?`<button class="blitz-bar" data-go="blitz"><span class="blitz-emo" aria-hidden="true">👾</span><span class="blitz-copy"><strong>${t(`Tame ${blitzCount} tricky word${blitzCount>1?'s':''}!`,`消滅 ${blitzCount} 隻易錯小怪獸！`)}</strong><small lang="th">${r.m.map(n=>spellWord(s,n).th).join(' · ')}</small></span><span class="blitz-go">⚡ ${t('1-min Blitz','1 分鐘閃電戰')} →</span></button>`:'';
 const act=(go,emo,name,sub,note)=>`<button class="spell-act" data-go="${go}"><span class="act-emo" aria-hidden="true">${emo}</span><strong>${name}</strong><small>${sub}</small><span class="act-note">${note}</span></button>`;
 const days=r.days.slice(-5).map(d=>{const [y,m,dd]=d.split('-').map(Number);return new Date(y,m-1,dd).toLocaleDateString(state.lang==='zh'?'zh-TW':'en-GB',{weekday:'short',day:'numeric',month:'short'})});
 return `<div class="spell-menu"><div class="stk-book"><div class="stk-buddy">${spellSprout(unlocked,gold,perfect)}<div class="stk-buddy-copy"><strong>🎁 ${t('Sticker Book','貼紙收集簿')} · ${unlocked}/${s.words.length}</strong><small>${buddyNote}</small></div></div><div class="stk-shelf">${shelf}</div></div>${blitz}<div class="fam-cards">${fams}</div>
 <div class="spell-acts acts-5">${act('family','🔍',t('1 · Patterns','1・找出規律'),t('3 magic rules','3 個魔法公式'),`${r.f.length} / ${s.families.length}`)}${act('catch','⚡',t('2 · Sound catch','2・聽音抓抓樂'),t('Fast card match!','聽音拍卡衝連擊'),`${r.c.length} / ${s.words.length}`)}${act('build','🧩',t('3 · Build it','3・拼拼看'),t('Colour → memory','拆字塊練順序'),`${r.b.length} / ${s.words.length}`)}${act('write','✍️',t('4 · Magic write','4・魔法默寫'),t('Trace · fill · hide','描字→填空→遮布蓋章'),`${r.w.length} / ${s.words.length}`)}${act('test','📝',t('5 · Monday test','5・星期一小考'),t('Blank dictation','真實無提示聽寫'),r.best===undefined?t('Ready?','挑戰看看'):`★ ${r.best} / ${s.words.length}`)}</div>
 <p class="spell-parent"><span aria-hidden="true">📅</span> ${t('Monday test tip: Tap a collected sticker anytime to hear it! Step 2 builds fast word recognition, Steps 4 & 5 train blank-paper spelling without hints.','考前小撇步：點上方貼紙隨時聽發音！先玩「2 抓抓樂」記熟字形，再用「4 魔法默寫」和「5 星期一小考」練空白聽寫。')}${days.length?` <b>${t('Practised:','已練習：')} ${days.join(' · ')}</b>`:''}</p></div>`}

// ---- 1. find the pattern: vowel frame + letter friends + speaking mic
function spellFrame(f,m){const s=currentSpelling(),k=m?f.members.indexOf(m):-1,w=m&&(m.bonus||spellWord(s,m.word)),clip=m&&(m.bonus?`sp${s.id}-bs-${f.key}-${k+1}`:`sp${s.id}-s-${m.word}`);
 const shown=f.frame.map(([ch,type],i)=>({text:ch===''?(m?m.tile:'?'):ch,type,slot:ch==='',drop:!!m&&f.drop===i}));if(m?.front)shown.unshift({text:m.front,type:'x',join:true});
 let p=0;const pieces=w?spellPieces(w):[],own=shown.map(x=>{if(!m||x.drop)return [];const got=[];let acc='';while(p<pieces.length&&acc.length<x.text.length){acc+=pieces[p].ch;got.push(p++)}return got});
 return `<div class="frame${m?' made':''}">${shown.map((x,i)=>{const parts=[...new Set(own[i].flatMap(n=>spellParts(w,n)))],say=[parts.length?`${clip}:${parts.join(',')}`:'',x.type==='v'&&!x.drop?`sp-vowel-${f.key}:*`:''].filter(Boolean).join(' ');return `<span class="piece pc-${x.type}${x.slot?' slot':''}${x.slot&&m?' filled':''}${x.drop?' drop':''}${x.join?' join':''}" lang="th"${say?` data-say="${say}"`:''}>${x.slot||x.join?x.text:spellLabel(x.text)}</span>`}).join('')}</div>`}
function spellResultWord(m){const s=currentSpelling(),w=m.bonus||spellWord(s,m.word);return `<div class="fam-result-wrap"><button class="fam-result" id="fam-result" aria-label="${w.th}, ${t(w.en,w.zh)}">${spellPic(w)}<span class="fam-word" lang="th">${m.bonus?w.th:spellColour(w)}</span><span class="fam-mean">${t(w.en,w.zh)}</span>${m.note?`<span class="fam-note">${t(...m.note)}</span>`:''}</button><div id="spell-mic" class="spell-mic-slot"></div></div>`}
function spellFoundHTML(){const s=currentSpelling(),f=s.families[spell.fam];return f.members.map((x,k)=>spell.found.has(k)?`<button class="mini-word" data-hear="${k}" lang="th" data-say="sp${s.id}-chant-${f.key}:${k}">${(x.bonus||spellWord(s,x.word)).th}</button>`:`<span class="mini-word empty" aria-hidden="true">?</span>`).join('')}
function spellFamilyHTML(){const s=currentSpelling(),f=s.families[spell.fam],m=spell.current===null?null:f.members[spell.current],all=spell.found.size===f.members.length,slotType=f.frame.find(p=>p[0]==='')[1];
 return `<div class="fam-view"><div class="fam-stage"><div class="fam-head"><span class="fam-step">${t(`Pattern ${spell.fam+1} of ${s.families.length}`,`規律 ${spell.fam+1} / ${s.families.length}`)}</span><h2>${t(...f.name)}</h2><button class="vowel-chip small-listen" id="fam-vowel">♫ <span lang="th">${f.vowel}</span></button></div><div class="fam-frame" id="fam-frame">${spellFrame(f,m)}</div><div class="fam-show" id="fam-show">${m?spellResultWord(m):`<p class="fam-ask">${t('Tap a letter friend to put it in the empty place.','點一個子音朋友，放進空格裡變出新單字！')}</p>`}</div></div>
 <div class="fam-side"><p class="fam-label">${t('Letter friends','子音朋友')}</p><div class="fam-bank">${f.members.map((x,k)=>`<button class="tile pc-${slotType}${spell.found.has(k)?' found':''}${x.bonus?' bonus':''}" data-member="${k}" lang="th">${x.tile}${x.bonus?`<small>${t('bonus','加碼')}</small>`:''}</button>`).join('')}</div>
 <p class="fam-label">${t('Words we made','變出來的字')}</p><div class="fam-found" id="fam-found">${spellFoundHTML()}</div>
 <button class="next${all?' ready':' locked'}" id="fam-next" aria-disabled="${!all}">${spell.fam<s.families.length-1?t('Next pattern','下一個規律'):t('Play Sound catch!','去玩聽音抓抓樂！')} →</button></div></div>`}
function spellMountFamMic(k){const s=currentSpelling(),f=s.families[spell.fam],m=f.members[k];if(!m)return;const w=m.bonus||spellWord(s,m.word),clip=m.bonus?`sp${s.id}-b-${f.key}-${k+1}`:`sp${s.id}-w-${m.word}`;spellMountMic(w,clip)}
function spellShow(k){const f=currentSpelling().families[spell.fam],m=f.members[k];if(!m||spell.current===k)return;spell.current=k;$('#fam-frame').innerHTML=spellFrame(f,m);$('#fam-show').innerHTML=spellResultWord(m);$('#fam-result').onclick=()=>spellHear(k);spellMountFamMic(k)}
function spellHear(k,onEnd){const s=currentSpelling(),f=s.families[spell.fam],m=f.members[k];if(!m)return;spellSay(m.bonus?`sp${s.id}-bs-${f.key}-${k+1}`:`sp${s.id}-s-${m.word}`,$('#fam-result'),1,onEnd)}
function spellFamilyTap(k){const s=currentSpelling(),f=s.families[spell.fam],m=f.members[k];if(!m)return;const first=!spell.found.has(k);spell.current=k;spell.found.add(k);
 $('#fam-frame').innerHTML=spellFrame(f,m);$('#fam-show').innerHTML=spellResultWord(m);$('#fam-result').onclick=()=>spellHear(k);spellMountFamMic(k);
 $$('[data-member]').forEach(b=>b.classList.toggle('found',spell.found.has(+b.dataset.member)));$('#fam-found').innerHTML=spellFoundHTML();$$('[data-hear]').forEach(b=>b.onclick=()=>{spellShow(+b.dataset.hear);spellHear(+b.dataset.hear)});
 const all=spell.found.size===f.members.length,next=$('#fam-next');next.classList.toggle('locked',!all);next.classList.toggle('ready',all);next.setAttribute('aria-disabled',String(!all));
 TeacherVoice.effect('yay');
 if(all&&first){spellNote('f',f.key);setHint2(t('You found the pattern! Listen: they all sound the same at the end.','你找到規律了！聽，它們的尾音都一樣喔！'));
  spellHear(k,()=>setTimeout(()=>{if(spell.view==='family'&&currentSpelling().families[spell.fam]===f)spellSay('sp-rhyme',null,1,()=>spellSay(`sp${s.id}-chant-${f.key}`,$('#fam-found')))},300))}
 else spellHear(k)}

// ---- 2. sound catch! (聽音抓抓樂): fast 4-card audio-to-word game that builds sound ↔ meaning ↔ whole-word recognition
function spellCatchChoices(n){const s=currentSpelling(),fam=spellFamilyOf(s,n),same=(fam?fam.members.map(m=>m.word).filter(id=>id&&id!==n):[]);
 const other=s.words.map((_,i)=>i+1).filter(id=>id!==n&&!same.includes(id));
 const pick=[...shuffle(same).slice(0,2),...shuffle(other)].slice(0,3);return shuffle([n,...pick])}
function spellCatchRound(blind){const s=currentSpelling(),deck=shuffle(s.words.map((_,i)=>i+1));
 return {deck,i:0,n:deck[0],choices:spellCatchChoices(deck[0]),wrong:[],solved:false,blind:blind??(spellRec().c.length>=5),requeued:[],hits:0}}
function spellCatchPick(c,id){if(!c||c.solved||c.wrong.includes(id))return 'used';
 if(id===c.n){c.solved=true;c.hits++;return c.wrong.length?'recovered':'first'}
 c.wrong.push(id);if(!c.requeued.includes(c.n)&&c.deck.length<14){c.requeued.push(c.n);c.deck.push(c.n)}return 'wrong'}
function spellCatchAsk(){const c=spell.catch;if(!c||spell.view!=='catch')return;spellSay(`sp${currentSpelling().id}-w-${c.n}`,$('#catch-listen'),1)}
function spellCatchHTML(){const s=currentSpelling(),c=spell.catch,total=c.deck.length;
 return `<div class="catch-view"${c.solved?'':' data-no-caption="1"'}><div class="catch-head"><div class="catch-prompt"><button class="listen catch-speaker" id="catch-listen">🔊 <span>${t('Hear the word','聽老師念')}</span></button><span class="catch-progress">${t(`Card ${c.i+1} of ${total}`,`第 ${c.i+1} / ${total} 題`)}</span></div>
 <div class="write-modes" role="group" aria-label="${t('Card mode','閃卡難度')}"><button data-cmode="pic" class="${c.blind?'':'selected'}" aria-pressed="${!c.blind}">🖼️ ${t('Picture + Word','圖＋字暖身')}</button><button data-cmode="blind" class="${c.blind?'selected':''}" aria-pressed="${c.blind}">🔥 ${t('Thai only!','純泰文挑戰')}</button></div></div>
 <div class="catch-grid">${c.choices.map(id=>{const w=spellWord(s,id),isRight=c.solved&&id===c.n,isUsed=c.wrong.includes(id),showPic=!c.blind||isRight||(c.wrong.length>=1&&id===c.n);
  return `<button class="catch-card${isRight?' correct':''}${isUsed?' used':''}${showPic?' with-pic':' text-only'}" data-catch="${id}" ${isUsed?'disabled':''}>${showPic?spellPic(w,'catch-pic'):`<span class="catch-mystery" aria-hidden="true">✨</span>`}<span class="catch-th" lang="th">${c.blind&&!isRight?w.th:spellColour(w)}</span>${showPic?`<span class="catch-mean">${t(w.en,w.zh)}</span>`:''}</button>`}).join('')}</div>
 <p class="build-feedback" id="catch-feedback" role="status">${c.solved?t('Caught it! ★','抓到了！太快了！★'):t('Tap the card that matches what you hear!','聽聲音，快手拍下對應的卡片！')}</p></div>`}
function spellBindCatch(){const s=currentSpelling(),c=spell.catch;if(!c)return;
 $('#catch-listen').onclick=e=>spellSay(`sp${s.id}-w-${c.n}`,e.currentTarget,1);
 $$('[data-cmode]').forEach(b=>b.onclick=()=>{c.blind=b.dataset.cmode==='blind';$('#spell-body').innerHTML=spellCatchHTML();spellBindCatch()});
 $$('[data-catch]').forEach(b=>b.onclick=()=>{const id=+b.dataset.catch,res=spellCatchPick(c,id);if(res==='used')return;
  if(res==='wrong'){TeacherVoice.effect('oops');spellCombo(false);spellTricky(c.n,true);$('#spell-body').innerHTML=spellCatchHTML();spellBindCatch();
   const btn=$(`[data-catch="${id}"]`);btn?.classList.add('shake');$('#catch-feedback').textContent=t('Oops! Listen again — a picture hint appeared!','差一點！再聽一次，偷看一下小提示！');
   setTimeout(()=>spellCatchAsk(),350);return}
  TeacherVoice.effect('yay');$('#spell-body').innerHTML=spellCatchHTML();spellBindCatch();
  const rightBtn=$(`[data-catch="${id}"]`);spellCombo(true,rightBtn);
  if(res==='first'){spellAward('c',c.n);spellTricky(c.n,false)}else spellNote('days');
  setTimeout(()=>{if(spell.view!=='catch'||spell.catch!==c)return;
   if(c.i>=c.deck.length-1){cheer($('#spell-body'),'yay',t('All caught!','全部抓到了！'));setTimeout(()=>{if(spell.view==='catch')goWords('menu')},1100);return}
   c.i++;c.n=c.deck[c.i];c.choices=spellCatchChoices(c.n);c.wrong=[];c.solved=false;
   $('#spell-body').innerHTML=spellCatchHTML();spellBindCatch();spellCatchAsk()},1150)});
 const next=c.deck[c.i+1];[`sp${s.id}-w-${c.n}`,...next?[`sp${s.id}-w-${next}`]:[]].forEach(TeacherVoice.prefetch)}

// ---- 3. build the word (progressive colour → plain) & tricky monster blitz & 3x fix
function spellRound(mode,order){const s=currentSpelling(),words=order?.length?order.slice():shuffle(s.words.map((w,i)=>i+1));return {mode,order:words,i:0,missed:[],...spellTiles(mode,words[0])}}
function spellTiles(mode,n){const s=currentSpelling(),w=spellWord(s,n),f=spellFamilyOf(s,n),pieces=spellPieces(w);
 const pool=shuffle((s.decoys[f.key]||[]).filter(ch=>!pieces.some(p=>p.ch===ch))).slice(0,mode==='test'?3:2);
 return {n,placed:0,wrong:false,draft:[],checked:false,wrongAttempt:'',strokes:[],tiles:shuffle([...pieces.map(p=>p.ch),...pool].map(ch=>({ch,used:false})))}}
// Pure step (tested): 'ok' places the piece, 'done' completes the word, 'wrong' changes nothing but the mistake flag.
function spellTry(r,k){const pieces=spellPieces(spellWord(currentSpelling(),r.n)),tile=r.tiles[k];if(!tile||tile.used||r.placed>=pieces.length)return 'used';
 if(tile.ch!==pieces[r.placed].ch){r.wrong=true;return 'wrong'}tile.used=true;r.placed++;return r.placed===pieces.length?'done':'ok'}
// Free-form notebook tray for the Monday practice test (no slot boxes revealing length; child can backspace and submit).
function spellTestPut(r,k){const tile=r?.tiles?.[k];if(!tile||tile.used||r.checked)return 'used';tile.used=true;r.draft.push(k);return 'ok'}
function spellTestUndo(r,pos){if(!r||r.checked||!r.draft.length)return 'empty';const k=pos!==undefined?r.draft.splice(pos,1)[0]:r.draft.pop();if(k!==undefined&&r.tiles[k])r.tiles[k].used=false;return 'ok'}
function spellTestCheck(r){if(!r||!r.draft.length)return 'empty';const w=spellWord(currentSpelling(),r.n),p=spellPieces(w),typed=r.draft.map(k=>r.tiles[k].ch).join('');
 r.checked=true;r.placed=p.length;if(typed===w.th)return 'right';r.wrong=true;r.wrongAttempt=typed;if(Array.isArray(r.missed)&&!r.missed.includes(r.n))r.missed.push(r.n);return 'wrong'}
// Why a piece does not fit yet, in terms of the pattern.
function spellWhy(r,k){const w=spellWord(currentSpelling(),r.n),want=spellPieces(w)[r.placed],got=r.tiles[k]?.ch;
 if(got==='ั'&&w.types.includes('f'))return t('No hat here! When an ending letter comes, ◌ั flies away.','這裡沒有小帽子！後面有收尾字母時，◌ั 會飛走。');
 if(want.ch==='เ')return t('เ is written first, even though you hear the letter friend first!','เ 要先寫！雖然先聽到的是子音朋友。');
 if(want.type==='x')return t('First write มะ, then เขือ.','先寫 มะ，再寫 เขือ。');
 if(want.type==='c')return t('Listen to the first sound. Which letter friend is it?','聽聽第一個音，是哪個子音朋友？');
 if(want.type==='f')return t('Now the ending letter.','現在是收尾的字母。');
 if(/[ัิ-ฺ็-๎]/.test(want.ch))return t('Now the little mark that sits on top.','現在是戴在頭上的小符號。');
 return t('Now the part that comes behind.','現在是跟在後面的部分。')}
function spellAsk(){const r=spell.round;if(!r||!spellIsBuild(spell.view))return;spellSay(`sp${currentSpelling().id}-w-${r.n}`,$('#build-listen'),r.mode==='test'?2:1)}
function spellBuildHTML(){const s=currentSpelling(),r=spell.round,w=spellWord(s,r.n),p=spellPieces(w),blitz=r.mode==='blitz',done=r.placed===p.length,total=r.order.length;
 const plain=blitz||spell.hardBuild||(r.mode==='build'&&spellRec().b.includes(r.n)&&!r.wrong),hideCap=(blitz||plain)&&!done;
 const rep=r.order.slice(0,r.i+1).filter(n=>n===r.n).length;
 return `<div class="build-view"${hideCap?' data-no-caption="1"':''}><div class="build-pic">${blitz&&!done?`<div class="monster-card" aria-hidden="true"><span>👾</span><small>${t('Listen & spell to tame me!','聽聲音拼對，就能收服我！')}</small></div>`:`${spellPic(w,'big',`sp${s.id}-w-${r.n}:*`)}<span class="build-mean">${t(w.en,w.zh)}</span>`}<div class="build-sounds"><button class="small-listen" id="build-listen">♫ ${t('Hear the word','聽單字')}</button>${!blitz||done?`<button class="small-listen" id="build-spell">🔤 ${t('Hear it spelled','聽拼讀')}</button>`:''}</div>${done?`<div id="spell-mic" class="spell-mic-slot"></div>`:''}</div>
 <div class="build-work"><div class="build-count"><span>${r.mode==='fix'?t(`${w.th} · time ${rep} of 3`,`${w.th}・第 ${rep} / 3 次`):blitz?`👾 ${t(`Monster ${r.i+1} of ${total}`,`小怪獸 ${r.i+1} / ${total}`)}`:t(`Word ${r.i+1} of ${total}`,`第 ${r.i+1} / ${total} 個字`)}</span>${r.mode==='build'?`<button class="mode-pill" id="build-hard">${plain?`🌟 ${t('No-colour memory','無色記憶挑戰中')}`:`🎨 ${t('Colour hints on','彩色規律輔助')}`}</button>`:''}<span class="words-progress" aria-hidden="true">${r.order.map((x,i)=>`<i class="${i<r.i||i===r.i&&done?'on':''}"></i>`).join('')}</span></div>
 <div class="slots${plain?' plain':''}">${p.map((x,i)=>`<span class="slot-box pc-${x.type}${i<r.placed?' filled':''}${i===r.placed&&!done?' next-slot':''}" lang="th" data-say="sp${s.id}-s-${r.n}:${spellParts(w,i).join(',')}">${i<r.placed?spellLabel(x.ch):''}</span>`).join('')}</div>
 <div class="build-word${done?' done':''}" lang="th">${done?`<span data-say="sp${s.id}-w-${r.n}:*">${spellColour(w)}</span>`:p.slice(0,r.placed).map(x=>x.ch).join('')||'&nbsp;'}</div>
 <div class="tile-bank">${r.tiles.map((x,k)=>`<button class="tile${x.used?' used':''}" data-tile="${k}" lang="th" ${x.used?'disabled':''}>${spellLabel(x.ch)}</button>`).join('')}</div>
 <p class="build-feedback" id="build-feedback" role="status">${done?blitz?t('Monster tamed! ⚡★','成功收服小怪獸！⚡★'):t('You built it! Now say it out loud! ★','拼好了！點左邊麥克風念一次吧！★'):''}</p>
 <button class="next${done?' ready':' locked'}" id="build-next" aria-disabled="${!done}">${r.i<total-1?t('Next word','下一個字'):t('Finish','完成')} →</button></div></div>`}
function spellTile(k,button){const r=spell.round,s=currentSpelling(),res=spellTry(r,k);if(res==='used')return;
 if(res==='wrong'){TeacherVoice.effect('oops');spellCombo(false);spellTricky(r.n,true);button.classList.remove('shake');void button.offsetWidth;button.classList.add('shake');
  const why=spellWhy(r,k);$('#build-feedback').textContent=why;setHint2(why);return}
 $('#spell-body').innerHTML=spellBuildHTML();spellBindBuild();
 if(res==='done'){TeacherVoice.effect('yay');const anchor=$('.build-word');spellCombo(!r.wrong,anchor);cheer(anchor,'yay',r.mode==='blitz'?t('Monster tamed!','收服小怪獸了！'):t('You built it!','拼好了！'));
  if(r.mode==='blitz'){if(!r.wrong)spellTricky(r.n,false);spellAward('b',r.n)}else if(r.mode==='fix'){if(!r.wrong)spellTricky(r.n,false);spellNote('days')}else{if(!r.wrong&&spellRec().b.includes(r.n))spellTricky(r.n,false);spellAward('b',r.n)}
  spellMountMic(spellWord(s,r.n),`sp${s.id}-w-${r.n}`);
  setTimeout(()=>{if(spell.round===r&&r.placed)spellSay(`sp${s.id}-s-${r.n}`,$('#build-spell'))},850)}}

// ---- 4. Monday practice test: true blank dictation (no picture, no meaning, no slot count, no caption leak!)
function spellTestHTML(){const s=currentSpelling(),r=spell.round,w=spellWord(s,r.n),paper=spell.testStyle==='paper',done=r.checked,total=r.order.length;
 const typed=r.draft.map(k=>r.tiles[k].ch).join('');
 return `<div class="build-view test-view"${done?'':' data-no-caption="1"'}><div class="build-pic test-prompt-card">${done?`${spellPic(w,'big',`sp${s.id}-w-${r.n}:*`)}<span class="build-mean">${t(w.en,w.zh)}</span>`:`<div class="dictation-ear" aria-hidden="true">🎧</div><strong class="dictation-ask">${t('Listen & spell on blank paper','聽老師發音・空白默寫')}</strong><small class="dictation-sub">${t('No picture or length hints — just like Monday!','不看圖片、不提示幾格，跟禮拜一考試一樣！')}</small>`}
 <div class="build-sounds"><button class="listen test-listen" id="build-listen">🔊 <span>${t('Hear the word','聽老師念')}</span></button>${done?`<button class="small-listen" id="build-spell">🔤 ${t('Hear it spelled','聽拼讀')}</button>`:''}</div>
 <div class="write-modes test-modes" role="group" aria-label="${t('Test style','考試方式')}"><button data-tstyle="tiles" class="${paper?'':'selected'}" aria-pressed="${!paper}">🧩 ${t('Tile dictation','盲聽排字')}</button><button data-tstyle="paper" class="${paper?'selected':''}" aria-pressed="${paper}">✏️ ${t('Handwriting','白紙手寫')}</button></div></div>
 <div class="build-work"><div class="build-count"><span>📝 ${t(`Question ${r.i+1} of ${total}`,`第 ${r.i+1} / ${total} 題`)}</span><span class="words-progress" aria-hidden="true">${r.order.map((x,i)=>`<i class="${i<r.i||i===r.i&&done?'on':''}"></i>`).join('')}</span></div>
 ${paper?`<div class="write-pad test-pad"><div class="pad-wrap"><canvas id="spell-pad" aria-label="${t('Blank dictation lines','空白聽寫四線格')}"></canvas></div>
  ${done?`<div class="test-compare"><span class="test-ans-label">${t('Correct answer:','正確寫法：')}</span><strong lang="th" data-say="sp${s.id}-w-${r.n}:*">${spellColour(w)}</strong></div>
   <div class="write-tools"><button class="back miss-btn" id="paper-miss">↻ ${t('Missed a bit (practise 3×)','有寫錯／漏寫（加入訂正）')}</button><button class="next ready" id="paper-right">✓ ${t('Every part matches!','每個部分都寫對了！')} →</button></div>`
  :`<div class="write-tools"><button class="back" id="pad-undo">↶ ${t('Undo','復原')}</button><button class="back" id="pad-clear">✕ ${t('Clear','清除')}</button><button class="next ready" id="paper-check">👀 ${t('Reveal & check','掀開對答案')}</button></div>`}</div>`
 :`<div class="test-notebook"><div class="test-line${done?(r.wrong?' wrong':' right'):''}">${!done?r.draft.length?r.draft.map((idx,pos)=>`<button class="draft-chip" data-unput="${pos}" lang="th" title="${t('Tap to remove','點一下拿掉')}">${spellLabel(r.tiles[idx].ch)}</button>`).join('')+`<span class="draft-preview" lang="th">${typed}</span>`:`<span class="draft-placeholder">${t('Tap tiles below in writing order…','照書寫順序點下方字塊排在線上…')}</span>`
  :r.wrong?`<div class="test-diff"><span>${t('Yours:','你拼的：')} <s lang="th">${r.wrongAttempt}</s></span><span>${t('Answer:','正確：')} <b lang="th">${spellColour(w)}</b></span></div>`:`<strong class="test-right-word" lang="th" data-say="sp${s.id}-w-${r.n}:*">${spellColour(w)} ✓</strong>`}</div>
  ${!done?`<div class="test-line-tools"><button class="back" id="test-bksp" ${r.draft.length?'':'disabled'}>⌫ ${t('Backspace','退回一格')}</button><button class="back" id="test-clr" ${r.draft.length?'':'disabled'}>✕ ${t('Clear','重排')}</button><button class="next${r.draft.length?' ready':' locked'}" id="test-submit" aria-disabled="${!r.draft.length}">✓ ${t('Hand in & check','交卷對答案')}</button></div>`:''}</div>
  <div class="tile-bank">${r.tiles.map((x,k)=>`<button class="tile${x.used?' used':''}" data-tile="${k}" lang="th" ${x.used||done?'disabled':''}>${spellLabel(x.ch)}</button>`).join('')}</div>
  <p class="build-feedback" id="build-feedback" role="status">${!done?t('Remember: เ goes in front, and check if the hat ◌ั stays or flies away!','想一想：เ 要寫前面嗎？小帽子 ◌ั 還在嗎？'):r.wrong?t('Good try! Look at the coloured answer — we will practise it 3× after!','沒關係！看清楚彩色正確寫法，考完我們訂正三次就記住了！'):t('Spot on! Ready for Monday! ★','完全正確！禮拜一穩穩的！★')}</p>
  ${done?`<button class="next ready" id="build-next">${r.i<total-1?t('Next question','下一題'):t('See my test score','看小考成績')} →</button>`:''}`}</div></div>`}
function spellNextWord(){const r=spell.round,s=currentSpelling();
 if(r.mode==='test'?(!r.checked):(r.placed<spellPieces(spellWord(s,r.n)).length)){TeacherVoice.effect('oops');setHint2(t('Finish this word first!','先把這題完成喔！'));return}
 if(r.i>=r.order.length-1){
  if(r.mode==='test'){const rec=spellRec(),score=s.words.length-r.missed.length;rec.last=score;rec.best=Math.max(rec.best??0,score);spell.lastTest={missed:r.missed.slice(),score};spellNote('days');goWords('result')}
  else if(r.mode==='fix'){if(spell.lastTest)spell.lastTest.fixed=true;goWords('result')}
  else if(r.mode==='blitz'){cheer($('#spell-body'),'yay',t('Monsters tamed!','特訓完成！'));setTimeout(()=>goWords('menu'),900)}
  else goWords('menu');return}
 stopSound();window.SpeechPractice?.cancel();r.i++;Object.assign(r,spellTiles(r.mode,r.order[r.i]));
 $('#spell-body').innerHTML=r.mode==='test'?spellTestHTML():spellBuildHTML();spellBindBuild();setHint2(spellHint());setTimeout(spellAsk,250)}
function spellBindBuild(){const s=currentSpelling(),r=spell.round;if(!r)return;
 if(r.mode==='test')return spellBindTest();
 $('#build-listen').onclick=e=>spellSay(`sp${s.id}-w-${r.n}`,e.currentTarget,1);
 if($('#build-spell'))$('#build-spell').onclick=e=>spellSay(`sp${s.id}-s-${r.n}`,e.currentTarget);
 if($('#build-hard'))$('#build-hard').onclick=()=>{spell.hardBuild=!spell.hardBuild;$('#spell-body').innerHTML=spellBuildHTML();spellBindBuild()};
 $$('[data-tile]').forEach(b=>b.onclick=()=>spellTile(+b.dataset.tile,b));$('#build-next').onclick=spellNextWord;
 if(r.placed===spellPieces(spellWord(s,r.n)).length)spellMountMic(spellWord(s,r.n),`sp${s.id}-w-${r.n}`);
 const next=r.order[r.i+1];[`sp${s.id}-w-${r.n}`,`sp${s.id}-s-${r.n}`,...next?[`sp${s.id}-w-${next}`]:[]].forEach(TeacherVoice.prefetch)}
function spellBindTest(){const s=currentSpelling(),r=spell.round,on=(id,fn)=>{const el=$('#'+id);if(el)el.onclick=fn};
 on('build-listen',e=>spellSay(`sp${s.id}-w-${r.n}`,e.currentTarget,2));
 on('build-spell',e=>spellSay(`sp${s.id}-s-${r.n}`,e.currentTarget));
 $$('[data-tstyle]').forEach(b=>b.onclick=()=>{if(r.checked)return;spell.testStyle=b.dataset.tstyle;r.draft=[];r.strokes=[];r.tiles.forEach(t=>t.used=false);$('#spell-body').innerHTML=spellTestHTML();spellBindTest()});
 if(spell.testStyle==='paper'){
  spell.write={n:r.n,step:2,checked:r.checked,stamped:false,strokes:r.strokes};spellSetupPad();
  on('pad-undo',()=>{r.strokes.pop();spellDrawPad()});on('pad-clear',()=>{r.strokes=[];spellDrawPad()});
  on('paper-check',()=>{if(!r.strokes.some(x=>x.length>4)){setHint2(t('Write the Thai word on the lines first!','先在四線格上寫出泰文字，再掀開對答案喔！'));return}
   r.checked=true;r.placed=spellPieces(spellWord(s,r.n)).length;$('#spell-body').innerHTML=spellTestHTML();spellBindTest();spellSay(`sp${s.id}-s-${r.n}`)});
  on('paper-right',()=>{TeacherVoice.effect('yay');spellCombo(true,$('#spell-pad'));spellTricky(r.n,false);spellAward('w',r.n);spellNextWord()});
  on('paper-miss',()=>{TeacherVoice.effect('oops');spellCombo(false);if(!r.missed.includes(r.n))r.missed.push(r.n);spellTricky(r.n,true);spellNextWord()});
 }else{
  $$('[data-tile]').forEach(b=>b.onclick=()=>{if(spellTestPut(r,+b.dataset.tile)==='ok'){$('#spell-body').innerHTML=spellTestHTML();spellBindTest()}});
  $$('[data-unput]').forEach(b=>b.onclick=()=>{spellTestUndo(r,+b.dataset.unput);$('#spell-body').innerHTML=spellTestHTML();spellBindTest()});
  on('test-bksp',()=>{spellTestUndo(r);$('#spell-body').innerHTML=spellTestHTML();spellBindTest()});
  on('test-clr',()=>{while(r.draft.length)spellTestUndo(r);$('#spell-body').innerHTML=spellTestHTML();spellBindTest()});
  on('test-submit',()=>{if(!r.draft.length){TeacherVoice.effect('oops');return}const res=spellTestCheck(r);$('#spell-body').innerHTML=spellTestHTML();spellBindTest();
   if(res==='right'){TeacherVoice.effect('yay');spellCombo(true,$('.test-line'));cheer($('.test-line'),'yay',t('Correct!','答對了！'));spellTricky(r.n,false);spellAward('b',r.n)}
   else{TeacherVoice.effect('oops');spellCombo(false);spellTricky(r.n,true)}
   setTimeout(()=>{if(spell.round===r)spellSay(`sp${s.id}-s-${r.n}`,$('#build-spell'))},650)});
  on('build-next',spellNextWord);
 }
 const next=r.order[r.i+1];[`sp${s.id}-w-${r.n}`,`sp${s.id}-s-${r.n}`,...next?[`sp${s.id}-w-${next}`]:[]].forEach(TeacherVoice.prefetch)}
function spellResultHTML(){const s=currentSpelling(),L=spell.lastTest||{missed:[],score:spellRec().last??0},perfect=!L.missed.length;
 return `<div class="result-view"><div class="result-stars" aria-hidden="true">${'★'.repeat(Math.max(1,Math.round(L.score/s.words.length*5)))}</div><h2>${perfect?t('10 / 10! Champion Crown ready for Monday! 👑','10 題全對！戴上皇冠，禮拜一考試沒問題！👑'):L.fixed?t('Great fixing! Ready to try the blank test again?','訂正超棒！要再挑戰一次滿分嗎？'):t(`${L.score} of ${s.words.length} right on blank dictation!`,`空白模擬聽寫答對 ${L.score} / ${s.words.length} 題`)}</h2>
 <div class="result-words">${s.words.map((w,i)=>`<span class="result-word${L.missed.includes(i+1)?' miss':''}" lang="th">${w.th}<i aria-hidden="true">${L.missed.includes(i+1)?'↻':'✓'}</i></span>`).join('')}</div>
 ${!perfect&&!L.fixed?`<p class="result-note">${t('At school, each missed word is corrected three times. Let’s lock them into memory now!','學校規定寫錯的字要訂正三次，現在馬上把它們記牢吧！')}</p>`:''}
 <div class="result-actions">${!perfect&&!L.fixed?`<button class="next ready" id="fix-words">${t('Fix each tricky word 3 times','每個錯字訂正 3 次')} →</button>`:''}<button class="back" id="retest">↻ ${t('Take the test again','再考一次')}</button><button class="back" id="to-menu">${t('Sticker Book','回到單字簿')}</button><button class="back" id="to-hub">🌱 ${t('Home','回首頁看種子')}</button></div></div>`}

// ---- 5. magic 3-step writing: Step 0 Trace & Say → Step 1 Cloze Fill-in → Step 2 Curtain Memory + Star Stamp!
function spellClozeMask(w){return spellPieces(w).map(p=>p.type==='c'||p.type==='x'?`<span class="pc-${p.type}">${p.ch}</span>`:`<span class="cloze-q">?</span>`).join('')}
function spellWriteHTML(){const s=currentSpelling(),W=spell.write,w=spellWord(s,W.n),r=spellRec(),st=W.step||0,showFull=st===0||W.checked,hideCap=st>0&&!W.checked;
 const stepLabels=[[0,'①',t('1 · Trace','1・描字暖手')],[1,'②',t('2 · Fill vowel','2・補寫母音')],[2,'③',t('3 · Curtain test','3・遮布蓋章')]];
 return `<div class="write-view"${hideCap?' data-no-caption="1"':''}><div class="write-chips">${s.words.map((x,i)=>`<button class="mini-word${i+1===W.n?' selected':''}${r.w.includes(i+1)?' done':''}" data-write="${i+1}" lang="th">${x.th}</button>`).join('')}</div>
 <div class="write-main"><div class="write-model">${spellPic(w,'',`sp${s.id}-w-${W.n}:*`)}
  <span class="write-word${showFull?'':st===1?' cloze':' covered'}" lang="th"${showFull?` data-say="sp${s.id}-w-${W.n}:*"`:''}>${showFull?spellColour(w):st===1?spellClozeMask(w):'🙈 ?'}</span>
  ${showFull?`<span class="say-strip" aria-hidden="true">${spellPieces(w).map((x,i)=>`<span class="tile pc-${x.type}" lang="th" data-say="sp${s.id}-s-${W.n}:${spellParts(w,i).join(',')}">${spellLabel(x.ch)}</span>`).join('')}</span>`:`<small class="cloze-tip">${st===1?t('Write the whole word — the vowel is hidden!','把整個字寫出來，把藏起來的母音補回去！'):t('Listen to the word and write it from memory!','聽聲音，在右邊空白格憑記憶寫出整個字！')}</small>`}
  <div class="build-sounds"><button class="small-listen" id="write-word-btn">🔊 ${t('Hear word','聽單字')}</button>${showFull?`<button class="small-listen" id="write-listen">🔤 ${t('Spelled out','聽拼讀')}</button>`:''}</div>
  ${st===0?`<div id="spell-mic" class="spell-mic-slot"></div>`:''}</div>
 <div class="write-pad"><div class="write-steps" role="group" aria-label="${t('3 magic steps','魔法寫字三步驟')}">${stepLabels.map(([idx,num,lbl])=>`<button data-wstep="${idx}" class="wstep${st===idx?' selected':''}${idx<st||r.w.includes(W.n)&&idx<=2?' done':''}" aria-pressed="${st===idx}"><span>${lbl}</span></button>`).join('')}</div>
  <div class="pad-wrap"><canvas id="spell-pad" aria-label="${t('Writing space','寫字區')}"></canvas>${W.stamped?`<div class="stamp-seal" aria-hidden="true">⭐ ${t('Super memory!','記憶滿分！')}</div>`:''}</div>
  <div class="write-tools"><button class="back" id="pad-undo">↶ ${t('Undo','復原')}</button><button class="back" id="pad-clear">✕ ${t('Clear','清除')}</button>
   ${st===0?`<button class="next ready" id="pad-step1">✓ ${t('Traced! Step 2','描好了！下一關')} →</button>`
   :!W.checked?`<button class="next ready" id="pad-check">👀 ${st===1?t('Check my vowel','對對看母音'):t('Lift curtain & check','掀開布簾對答案')}</button>`
   :st===1?`<button class="back" id="pad-again">↻ ${t('Write again','重寫一次')}</button><button class="next ready" id="pad-step2">✓ ${t('Got it! Final curtain','對了！挑戰遮布默寫')} →</button>`
   :`<button class="back" id="pad-again">↻ ${t('Missed a piece, retry','差一點，再寫一次')}</button><button class="next ready stamp-btn" id="pad-stamp">⭐ ${t('All right! Stamp star!','全對！蓋好棒印章！')}</button>`}</div></div></div></div>`}
function spellWriteShow(){window.SpeechPractice?.cancel();$('#spell-body').innerHTML=spellWriteHTML();setHint2(spellHint());spellBindWrite()}
const spellWrote=()=>spell.write.strokes.some(x=>x.length>4);
function spellNeedWriteFirst(){setHint2(t('Write the word on the lines first — it does not need to be perfect!','先在四線格上動手寫寫看，不用寫得很完美喔！'));$('.pad-wrap')?.classList.add('hint-glow');setTimeout(()=>$('.pad-wrap')?.classList.remove('hint-glow'),1500)}
function spellBindWrite(){const s=currentSpelling(),W=spell.write,on=(id,fn)=>{const el=$('#'+id);if(el)el.onclick=fn};
 $$('[data-write]').forEach(b=>b.onclick=()=>{stopSound();Object.assign(W,{n:+b.dataset.write,step:0,checked:false,stamped:false,strokes:[]});spellWriteShow();spellSay(`sp${s.id}-w-${W.n}`)});
 $$('[data-wstep]').forEach(b=>b.onclick=()=>{const step=+b.dataset.wstep;Object.assign(W,{step,checked:false,stamped:false,strokes:[]});spellWriteShow();if(step>0)spellSay(`sp${s.id}-w-${W.n}`)});
 on('write-word-btn',e=>spellSay(`sp${s.id}-w-${W.n}`,e.currentTarget));
 on('write-listen',e=>spellSay(`sp${s.id}-s-${W.n}`,e.currentTarget));
 on('pad-undo',()=>{W.strokes.pop();spellDrawPad()});on('pad-clear',()=>{W.strokes=[];spellDrawPad()});
 on('pad-step1',()=>{if(!spellWrote())return spellNeedWriteFirst();TeacherVoice.effect('yay');Object.assign(W,{step:1,checked:false,stamped:false,strokes:[]});spellWriteShow();spellSay(`sp${s.id}-w-${W.n}`)});
 on('pad-check',()=>{if(!spellWrote())return spellNeedWriteFirst();W.checked=true;spellWriteShow();setHint2(t('Compare with the orange word on top — is every vowel mark & letter there?','比對蓋在上面的橘色字——母音帽子和前後字母都寫對了嗎？'));spellSay(`sp${s.id}-s-${W.n}`)});
 on('pad-step2',()=>{TeacherVoice.effect('yay');Object.assign(W,{step:2,checked:false,stamped:false,strokes:[]});spellWriteShow();spellSay(`sp${s.id}-w-${W.n}`)});
 on('pad-again',()=>{if(W.step===2)spellTricky(W.n,true);spellCombo(false);Object.assign(W,{checked:false,stamped:false,strokes:[]});spellWriteShow();spellSay(`sp${s.id}-w-${W.n}`)});
 on('pad-stamp',()=>{if(W.stamped)return;W.stamped=true;spellChime('stamp');spellAward('w',W.n);spellTricky(W.n,false);spellCombo(true,$('.write-model'));
  $('#spell-body').innerHTML=spellWriteHTML();spellSetupPad();cheer($('.pad-wrap'),'yay',t('Memory star! ★','默寫過關！★'));
  setTimeout(()=>{if(spell.view!=='write'||spell.write!==W)return;const r=spellRec(),next=s.words.findIndex((_,i)=>!r.w.includes(i+1));
   if(next>=0){Object.assign(W,{n:next+1,step:0,checked:false,stamped:false,strokes:[]});spellWriteShow();spellSay(`sp${s.id}-w-${W.n}`)}
   else{setHint2(t('All 10 words written from memory! Ready for the Monday test!','10 個單字都默寫通關了！快去挑戰「星期一小考」！'))}},1150)});
 if((W.step||0)===0)spellMountMic(spellWord(s,W.n),`sp${s.id}-w-${W.n}`);
 spellSetupPad()}
function spellSetupPad(){spellPadObserver?.disconnect();spellPadObserver=null;const canvas=$('#spell-pad');if(!canvas)return;const W=spell.write;
 const resize=()=>{const r=canvas.getBoundingClientRect(),d=devicePixelRatio||1;canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);spellDrawPad()};
 spellPadObserver=new ResizeObserver(resize);spellPadObserver.observe(canvas);resize();let pointer=null,stroke=null;
 const at=e=>{const r=canvas.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))]};
 canvas.onpointerdown=e=>{if(pointer!==null||W.stamped)return;e.preventDefault();pointer=e.pointerId;canvas.setPointerCapture(pointer);stroke=[at(e)];W.strokes.push(stroke);spellDrawPad()};
 canvas.onpointermove=e=>{if(e.pointerId!==pointer||!stroke)return;e.preventDefault();for(const p of (e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]))stroke.push(at(p));spellDrawPad()};
 const end=e=>{if(e.pointerId!==pointer)return;pointer=null;stroke=null};canvas.onpointerup=end;canvas.onpointercancel=end;canvas.onlostpointercapture=end}
// Four-line Thai notebook: step 0 draws full pale word, step 1 draws only the consonant friend at its exact position, step 2 is blank dictation paper.
function spellDrawPad(){const canvas=$('#spell-pad'),W=spell.write;if(!canvas||!W)return;const d=devicePixelRatio||1,w=canvas.width/d,h=canvas.height/d;if(!w||!h)return;const ctx=canvas.getContext('2d');ctx.setTransform(d,0,0,d,0,0);
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#fffdf8';ctx.fillRect(0,0,w,h);const top=h*.38,base=h*.7;
 ctx.lineWidth=1.5;[[h*.16,'#efe6cf',[6,7]],[top,'#ddd2b4',[]],[base,'#c9bd9c',[]],[h*.88,'#efe6cf',[6,7]]].forEach(([y,c,dash])=>{ctx.strokeStyle=c;ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(14,y);ctx.lineTo(w-14,y);ctx.stroke()});ctx.setLineDash([]);
 const wordObj=spellWord(currentSpelling(),W.n),word=wordObj.th;
 ctx.font='500 100px "Noto Sans Thai Looped", Tahoma, sans-serif';const body=(ctx.measureText('น').actualBoundingBoxAscent||55)/100,size=Math.min((base-top)/body,(w*.86)/(ctx.measureText(word).width/100||1));
 ctx.font=`500 ${size}px "Noto Sans Thai Looped", Tahoma, sans-serif`;ctx.textBaseline='alphabetic';
 const fullW=ctx.measureText(word).width,startX=(w-fullW)/2;
 if((W.step||0)===0){ctx.textAlign='center';ctx.fillStyle='#e8dfca';ctx.fillText(word,w/2,base)}
 else if(W.step===1&&!W.checked){const pcs=spellPieces(wordObj),firstC=pcs.findIndex(p=>p.type==='c'),prefix=pcs.slice(0,firstC).map(p=>p.ch).join(''),cons=pcs.filter(p=>p.type==='c').map(p=>p.ch).join('');
  ctx.textAlign='left';if(wordObj.types.startsWith('xx'))ctx.fillStyle='#e2d8ee',ctx.fillText(pcs.filter(p=>p.type==='x').map(p=>p.ch).join(''),startX,base);
  ctx.fillStyle='#d8e6cc';ctx.fillText(cons,startX+ctx.measureText(prefix).width,base);
  ctx.strokeStyle='#ead09c';ctx.lineWidth=2;ctx.setLineDash([6,6]);ctx.strokeRect(Math.max(18,startX-14),h*.14,Math.min(w-36,fullW+28),h*.64);ctx.setLineDash([])}
 ctx.strokeStyle='#5b8d3f';ctx.lineCap=ctx.lineJoin='round';ctx.lineWidth=Math.max(5,h*.028);
 for(const s of W.strokes){ctx.beginPath();s.forEach(([x,y],i)=>i?ctx.lineTo(x*w,y*h):ctx.moveTo(x*w,y*h));if(s.length===1)ctx.lineTo(s[0][0]*w+.1,s[0][1]*h);ctx.stroke()}
 if(W.checked){ctx.globalAlpha=.44;ctx.textAlign='center';ctx.fillStyle='#e0704a';ctx.fillText(word,w/2,base);ctx.globalAlpha=1}}

// ---- wiring, after render() draws the screen
function mountSpell(){const s=currentSpelling(),v=spell.view;
 $('#spell-back').onclick=()=>v==='menu'?(typeof goHub==='function'?goHub():goMap()):goWords('menu');
 $('#spell-hint-button').onclick=e=>{
  if(v==='catch'&&spell.catch){spellCatchAsk();setHint2(spellHint());return}
  spellSay(spellPrompt(),e.currentTarget);setHint2(spellHint());const coach=$('.spell-top .coach');coach?.classList.add('hint-glow');setTimeout(()=>coach?.classList.remove('hint-glow'),1800);
  const r=spell.round;if((v==='build'||v==='fix'||v==='blitz')&&r?.wrong){const want=spellPieces(spellWord(s,r.n))[r.placed];$$('[data-tile]').find(b=>!r.tiles[+b.dataset.tile].used&&r.tiles[+b.dataset.tile].ch===want?.ch)?.classList.add('hint-answer')}};
 if(v==='menu'){
  $$('[data-sticker]').forEach(b=>b.onclick=()=>{const n=+b.dataset.sticker,open=spellStars(n)>0,now=Date.now();
   if(!open){goWords('catch');return}
   const spellOut=spell.lastSticker===n&&now-spell.lastTap<3500;spell.lastSticker=n;spell.lastTap=now;
   spellSay(spellOut?`sp${s.id}-s-${n}`:`sp${s.id}-w-${n}`,b);
   const w=spellWord(s,n);setHint2(`${w.th} (${t(w.en,w.zh)}) — ${spellOut?t('Spelled out!','正在拼讀！'):t('Tap once more to hear it spelled out!','再點一下聽老師拆解拼讀！')}`)});
  $$('[data-family]').forEach(b=>b.onclick=()=>goWords('family',{fam:+b.dataset.family}));
  $$('[data-go]').forEach(b=>b.onclick=()=>{const go=b.dataset.go;goWords(go,go==='family'?{fam:Math.max(0,s.families.findIndex(f=>!spellRec().f.includes(f.key)))}:{})})}
 if(v==='family'){$('#fam-vowel').onclick=e=>spellSay(`sp-vowel-${s.families[spell.fam].key}`,e.currentTarget);$$('[data-member]').forEach(b=>b.onclick=()=>spellFamilyTap(+b.dataset.member));$$('[data-hear]').forEach(b=>b.onclick=()=>{spellShow(+b.dataset.hear);spellHear(+b.dataset.hear)});
  $('#fam-next').onclick=()=>{const f=s.families[spell.fam];if(spell.found.size<f.members.length){TeacherVoice.effect('oops');setHint2(t('Try every letter friend first!','先把每個子音朋友都試一次！'));$$('.fam-bank .tile:not(.found)').forEach(b=>{b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake')});return}
   if(spell.fam<s.families.length-1)goWords('family',{fam:spell.fam+1});else goWords('catch')}}
 if(v==='catch')spellBindCatch();
 if(spellIsBuild(v))spellBindBuild();
 if(v==='result'){const L=spell.lastTest;if(L&&!L.missed.length){TeacherVoice.effect('yay');spellChime('sticker');setTimeout(()=>{if(spell.view!=='result')return;cheer($('.result-stars'),'yay',t('Ready for Monday!','星期一滿分沒問題！'));spellSay('sp-ready')},300)}
  if($('#fix-words'))$('#fix-words').onclick=()=>goWords('fix',{order:L.missed.flatMap(n=>[n,n,n])});$('#retest').onclick=()=>goWords('test');$('#to-menu').onclick=()=>goWords('menu');if($('#to-hub'))$('#to-hub').onclick=()=>typeof goHub==='function'?goHub():goMap()}
 if(v==='write')spellBindWrite()}
