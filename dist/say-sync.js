// Shows what the teacher voice is saying, part by part, so a child (and a grown-up who does not read Thai) can tell a word from its
// spelling-out or a vowel's name from its sound:
// 1. a caption at the top of the screen lists the parts of the clip with what each part is (กอ "letter", ไก่ "chicken";
//    รอ "letter", เอือ "vowel", เรือ "whole word"); the part being said jumps and turns honey, parts already said fade;
// 2. elements with data-say="<clip>:<parts>" (several clips separated by spaces; <parts> is a comma list of part numbers or * for the
//    whole clip) light up while their part is said.
// When each part starts comes from assets/voice/timings.json (tools/voice-timings.mjs); a clip without timings shows its first part
// for the whole reading. Nothing is shown in the matching game: the caption would give the answer away.
let voiceTimings={},sayTimers=[],sayHide=null,sayClips=null;
fetch('assets/voice/timings.json').then(r=>r.ok?r.json():{}).then(j=>{voiceTimings=j||{}}).catch(()=>{});
const sayT=pair=>typeof t==='function'?t(...pair):pair[0];
const sayWords=text=>text.split(/\.\.\.|,|\s+/).map(x=>x.trim()).filter(Boolean);
// The school word whose clip this is (its spelling-out or the word itself), with the set's bonus words.
function sayWordOf(test){if(typeof spellingSets==='undefined')return null;for(const set of spellingSets){for(const w of set.words)if(test(w))return w;for(const f of set.families)for(const m of f.members)if(m.bonus&&test(m.bonus))return m.bonus}return null}
// What each spoken part is: a letter (consonant), a vowel, an ending letter, a syllable put together, or the whole word.
function sayPartKind(w,group){if(group==='*')return ['whole word','整個字'];const p=spellPieces(w),idx=[...group].map(Number);
 const consonant=i=>p[i].type==='c'||p[i].type==='f'||p[i].type==='x'&&/[ก-ฮ]/.test(p[i].ch)&&p[i].ch!=='อ';
 if(idx.some(consonant)&&!idx.every(consonant))return ['put together','拼起來'];if(idx.every(consonant))return p[idx[0]].type==='f'?['ending letter','尾音']:['letter','子音'];return ['vowel','母音']}
function sayCaption(id){let m;
 if(typeof letters!=='undefined'&&(m=/^letter-(\d+)$/.exec(id))){const l=letters[m[1]-1];return {kind:['Letter name','字母名稱'],parts:[{th:l.char+'อ',label:['the letter','字母']},{th:l.word,label:[l.en,l.zh]}]}}
 if(typeof letters!=='undefined'&&(m=/^word-(\d+)$/.exec(id))){const l=letters[m[1]-1],p={th:l.word,label:[l.en,l.zh]};return {kind:['Picture word','圖片的字'],parts:[p,p]}}
 if(typeof vocab==='object'&&(m=/^vocab-(\d+)-(\d)$/.exec(id))){const v=vocab[m[1]]?.[m[2]-1];return v?{kind:['Word','單字'],parts:[{th:v[0],label:[v[1],v[2]]}]}:null}
 if(typeof spellingClips!=='function')return null;sayClips??=spellingClips();const c=sayClips[id];if(!c||c.lang!=='th')return null;const said=sayWords(c.text);
 if(/^sp-vowel-/.test(id))return {kind:['Vowel','母音'],parts:said.map((th,i)=>({th,label:i===0?['vowel name','母音的名字']:th==='ลดรูป'?['short form: the hat ◌ั goes','省略寫法：小帽子 ◌ั 不見了']:['vowel sound','母音的聲音']}))};
 if(/^sp\d+-chant-/.test(id))return {kind:['Rhyme','押韻口訣'],parts:said.map(th=>({th,label:null}))};
 if(/^sp\d+-(w|b)-/.test(id)){const w=sayWordOf(x=>x.th===c.text);return {kind:['Word','單字'],parts:[{th:c.text,label:w?[w.en,w.zh]:null}]}}
 if(/^sp\d+-(s|bs)-/.test(id)){const w=sayWordOf(x=>x.say===c.text),groups=w?.hl?.split(' ')||[];return {kind:['Spelling out','拼讀'],parts:said.map((th,k)=>({th,label:w&&groups[k]?sayPartKind(w,groups[k]):null}))}}
 return null}
function sayBox(){let box=document.getElementById('say-caption');if(!box){box=document.createElement('div');box.id='say-caption';box.setAttribute('aria-hidden','true');document.body.append(box)}return box}
function sayShowCaption(id){const cap=sayCaption(id);if(!cap||document.querySelector('.answers,[data-no-caption]')){document.getElementById('say-caption')?.classList.remove('show');return}clearTimeout(sayHide);const box=sayBox();
 box.innerHTML=`<span class="cap-kind">${sayT(cap.kind)}</span>${cap.parts.map((p,k)=>`${k?'<span class="cap-arrow">→</span>':''}<span class="cap-part" data-k="${k}"><b lang="th">${p.th}</b>${p.label?`<small>${sayT(p.label)}</small>`:''}</span>`).join('')}`;
 box.classList.add('show')}
function sayCaptionPart(k){const box=document.getElementById('say-caption');if(!box)return;box.querySelectorAll('.cap-part').forEach(el=>{const i=+el.dataset.k;el.classList.toggle('now',i===k);el.classList.toggle('done',i<k)})}
function sayTargets(id){const out=[];for(const el of document.querySelectorAll('[data-say]'))for(const token of el.dataset.say.split(' ')){const i=token.lastIndexOf(':');if(token.slice(0,i)===id)out.push([el,token.slice(i+1).split(',')])}return out}
function sayClear(){sayTimers.forEach(clearTimeout);sayTimers=[];for(const el of document.querySelectorAll('.say-on'))el.classList.remove('say-on');
 // Kept up through the short breath between two readings of a letter name, then slides away.
 clearTimeout(sayHide);sayHide=setTimeout(()=>document.getElementById('say-caption')?.classList.remove('show'),900)}
function sayLight(id,part){for(const el of document.querySelectorAll('.say-on'))el.classList.remove('say-on');for(const [el,parts] of sayTargets(id))if(part===null||parts.includes('*')||parts.includes(String(part)))el.classList.add('say-on');sayCaptionPart(part??0)}
document.addEventListener('teacher-voice-state',({detail:{id,phase,duration}})=>{
 if(phase!=='reading'){if(['idle','ended','error'].includes(phase))sayClear();return}
 sayClear();sayShowCaption(id);const starts=voiceTimings[id];
 // A little early, so the light arrives with the sound rather than after it.
 if(Array.isArray(starts))starts.forEach((at,k)=>sayTimers.push(setTimeout(()=>sayLight(id,k),Math.max(0,at*1000-60))));else sayLight(id,null);
 if(duration)sayTimers.push(setTimeout(sayClear,duration*1000+80));
});
