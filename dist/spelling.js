// This week's school words (คำศัพท์ประจำสัปดาห์): the ten words the class teacher sends home each week for the Monday spelling test.
// Words are not drilled one by one: each set is grouped into spelling patterns (word families), the child builds the words from the
// pattern, hears them spelled the way Thai classrooms do (รอ-เอือ-เรือ), builds them from pieces in writing order, writes them from memory,
// and takes a practice test whose missed words are corrected three times, like the teacher asks.
// hl: for each spoken part of say (split at ...), the pieces it lights up (piece numbers from 0, * = the whole word).
// Piece types: c = the letter friend at the start, v = a part of the vowel, f = an ending letter, x = a syllable in front (มะ).
// Needs a native speaker's review, like the rest of the lesson content.
const spellingSets=[{
 id:3,th:'คำศัพท์ชุดที่ 3',en:'Word set 3',zh:'第 3 組單字',teacher:'ครูปาล์ม · G.1/1',
 words:[
  {th:'เรือ',en:'boat',zh:'船',emo:'⛵',img:'assets/letters/35.webp',parts:'เ ร ื อ',types:'vcvv',say:'รอ... เอือ... เรือ',hl:'1 023 *'},
  {th:'เสือ',en:'tiger',zh:'老虎',emo:'🐯',img:'assets/letters/40.webp',parts:'เ ส ื อ',types:'vcvv',say:'สอ... เอือ... เสือ',hl:'1 023 *'},
  {th:'เกลือ',img:'assets/spelling/3-3.webp',en:'salt',zh:'鹽',emo:'🧂',parts:'เ ก ล ื อ',types:'vccvv',say:'กอ... ลอ... เอือ... เกลือ',hl:'1 2 034 *'},
  {th:'มะเขือ',img:'assets/spelling/3-4.webp',en:'eggplant',zh:'茄子',emo:'🍆',parts:'ม ะ เ ข ื อ',types:'xxvcvv',say:'มอ... อะ... มะ... ขอ... เอือ... เขือ... มะเขือ',hl:'0 1 01 3 245 2345 *'},
  {th:'บัว',img:'assets/spelling/3-5.webp',en:'lotus',zh:'蓮花',emo:'🪷',parts:'บ ั ว',types:'cvv',say:'บอ... อัว... บัว',hl:'0 12 *'},
  {th:'วัว',en:'cow',zh:'牛',emo:'🐄',img:'assets/vocab/37-1.webp',parts:'ว ั ว',types:'cvv',say:'วอ... อัว... วัว',hl:'0 12 *'},
  {th:'ตัว',img:'assets/spelling/3-7.webp',en:'body (also: the word for counting animals)',zh:'身體（也是動物的量詞「隻」）',emo:'🧍',parts:'ต ั ว',types:'cvv',say:'ตอ... อัว... ตัว',hl:'0 12 *'},
  {th:'หัว',img:'assets/spelling/3-8.webp',en:'head',zh:'頭',emo:'👦',parts:'ห ั ว',types:'cvv',say:'หอ... อัว... หัว',hl:'0 12 *'},
  {th:'มัว',img:'assets/spelling/3-9.webp',en:'blurry, foggy',zh:'模糊、霧濛濛',emo:'🌫️',parts:'ม ั ว',types:'cvv',say:'มอ... อัว... มัว',hl:'0 12 *'},
  {th:'พวก',img:'assets/spelling/3-10.webp',en:'group (พวกเรา = we)',zh:'一群、們（พวกเรา＝我們）',emo:'👫',parts:'พ ว ก',types:'cvf',say:'พอ... อัว... กอ... พวก',hl:'0 1 2 *'}],
 // Each family shows its vowel frame with one empty place; a tile fills it and the word appears. drop: the piece that leaves once the
 // place is filled (the hat ◌ั when an ending letter arrives). front: a syllable that joins in front afterwards.
 families:[
  {key:'uea',vowel:'เ◌ือ',sound:'เอือ',name:['The เ◌ือ sandwich','เ◌ือ 三明治'],
   rule:['เ goes in front, ◌ือ goes on top and behind. The letter friend is the filling in the middle!','เ 寫在最前面，◌ือ 戴在頭上又跟在後面。子音朋友就是中間的餡料！'],
   frame:[['เ','v'],['','c'],['ื','v'],['อ','v']],
   members:[{tile:'ร',word:1},{tile:'ส',word:2},{tile:'กล',word:3,note:['Two friends can share the middle: ก + ล.','中間也可以坐兩個朋友：ก + ล。']},{tile:'ข',word:4,front:'มะ',note:['เขือ with มะ in front makes มะเขือ.','เขือ 前面加上 มะ，就是 มะเขือ。']}]},
  {key:'ua',vowel:'◌ัว',sound:'อัว',name:['The ◌ัว hat','◌ัว 小帽子'],
   rule:['The letter friend wears a little hat ◌ั, and ว follows behind. Change the friend, and a new word rhymes!','子音朋友戴上小帽子 ◌ั，後面跟著 ว。換一個朋友，就變出押韻的新字！'],
   frame:[['','c'],['ั','v'],['ว','v']],
   members:[{tile:'บ',word:5},{tile:'ว',word:6},{tile:'ต',word:7},{tile:'ห',word:8},{tile:'ม',word:9}]},
  {key:'uak',vowel:'◌ว◌',sound:'อัว',name:['The hat flies away','小帽子飛走了'],
   rule:['When a letter comes at the end, the hat ◌ั flies away: พ + ◌ัว + ก = พวก.','後面有收尾的字母時，小帽子 ◌ั 就會飛走：พ + ◌ัว + ก = พวก。'],
   frame:[['','c'],['ั','v'],['ว','v'],['ก','f']],drop:1,
   members:[{tile:'พ',word:10},{tile:'บ',bonus:{th:'บวก',parts:'บ ว ก',types:'cvf',img:'assets/spelling/3-b1.webp',en:'plus',zh:'加',emo:'➕',say:'บอ... อัว... กอ... บวก',hl:'0 1 2 *'},note:['The same trick: บัว + ก = บวก (plus). Not on the test, just for fun!','一樣的魔法：บัว + ก = บวก（加）。不考，只是好玩！']}]}],
 // Look-alike pieces offered next to the right ones, so the child has to know the pattern rather than just use every tile.
 decoys:{uea:['ี','ึ','แ'],ua:['ิ','อ','ื'],uak:['ั','อ']}
}];
const currentSpelling=()=>spellingSets[spellingSets.length-1];
const spellWord=(set,n)=>set.words[n-1];
const spellPieces=w=>w.parts.split(' ').map((ch,i)=>({ch,type:w.types[i]}));
// Which spoken parts of the spelling-out a piece belongs to (for say-sync.js).
const spellParts=(w,i)=>(w.hl||'').split(' ').map((g,k)=>g==='*'||g.includes(String(i))?k:-1).filter(k=>k>=0);
const spellFamilyOf=(set,n)=>set.families.find(f=>f.members.some(m=>m.word===n));
// Marks above a letter (◌ั ◌ื …) and ะ are shown on a dotted circle, as Thai schoolbooks print them.
const spellLabel=ch=>/[ัิ-ฺ็-๎]/.test(ch)?'◌'+ch:ch;
// Every sound this chapter plays: fixed scripts for netlify/voice-catalog.json (make-voice-catalog.cjs reads this).
function spellingClips(){const clips={};
 for(const set of spellingSets){const p=`sp${set.id}`;
  set.words.forEach((w,i)=>{clips[`${p}-w-${i+1}`]={lang:'th',text:w.th};clips[`${p}-s-${i+1}`]={lang:'th',text:w.say}});
  for(const f of set.families){
   clips[`${p}-chant-${f.key}`]={lang:'th',text:f.members.map(m=>m.bonus?m.bonus.th:set.words[m.word-1].th).join('... ')};
   f.members.forEach((m,k)=>{if(m.bonus){clips[`${p}-b-${f.key}-${k+1}`]={lang:'th',text:m.bonus.th};clips[`${p}-bs-${f.key}-${k+1}`]={lang:'th',text:m.bonus.say}}})}}
 Object.assign(clips,{
  'sp-vowel-uea':{lang:'th',text:'สระเอือ... เอือ'},'sp-vowel-ua':{lang:'th',text:'สระอัว... อัว'},'sp-vowel-uak':{lang:'th',text:'สระอัว... ลดรูป'},
  'sp-intro':{lang:'en',text:'These are your words from school this week! They are not ten different puzzles. They are three little patterns. Let us find them first!'},
  'sp-fam-uea':{lang:'en',text:'Look at this vowel. One part goes in front, and the other part goes on top and behind, like a sandwich. Tap a letter friend to put it in the middle!'},
  'sp-fam-ua':{lang:'en',text:'Here is the little hat vowel. The letter friend wears the hat on top, and the ring letter follows behind. Tap a letter friend to make a word!'},
  'sp-fam-uak':{lang:'en',text:'Here is a magic trick! When a letter comes at the end, the little hat flies away. Tap a letter friend and watch!'},
  'sp-rhyme':{lang:'en',text:'You found them all! They sound the same at the end. Say them with me!'},
  'sp-build':{lang:'en',text:'Listen to the word. Then tap the pieces in writing order to build it. The coloured places show the pattern.'},
  'sp-write':{lang:'en',text:'Look at the word and say it. Trace it first. Then hide it, write it from memory, and check!'},
  'sp-test':{lang:'en',text:'This is just like the Monday test. Listen to each word, then build it. Try your best, and take your time!'},
  'sp-fix':{lang:'en',text:'Let us fix the tricky words. Build each one three times, just like at school.'},
  'sp-ready':{lang:'en',text:'Amazing spelling! You are ready for Monday!'}});
 return clips}
