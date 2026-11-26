// Finds when each spoken part of a clip starts (กอ | ไก่, รอ | เอือ | เรือ), so the screen can light the matching letters while the
// voice says them. Parts are the pieces of the script split at "..." and spaces; the starts are found from the pauses in the
// built audio (ffmpeg silencedetect). Writes dist/assets/voice/timings.json: {clip: [start seconds of each part]}.
// Run after tools/build-voice-files.mjs: node tools/voice-timings.mjs
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
const catalog=JSON.parse(fs.readFileSync('netlify/voice-catalog.json','utf8'));
const wanted=/^(letter|word)-\d+$|^sp\d+-(s|bs|chant)-|^sp-vowel-/;
const parts=text=>text.split(/\.\.\.|,|\s+/).map(x=>x.trim()).filter(Boolean).length;
// ffmpeg prints the silence report on stderr.
const report=file=>spawnSync('ffmpeg',['-hide_banner','-i',file,'-af','silencedetect=noise=-38dB:d=0.12','-f','null','-'],{encoding:'utf8'}).stderr||'';
const out={};let even=0;
for(const [id,clip] of Object.entries(catalog)){
 if(!wanted.test(id))continue;const n=parts(clip.text),file=`dist/assets/voice/${id}.mp3`;if(n<2||!fs.existsSync(file))continue;
 const log=report(file),dur=Number(/Duration: (\d+):(\d+):([\d.]+)/.exec(log)?.slice(1).reduce((a,x)=>a*60+Number(x),0))||0;
 let gaps=[],start=null;
 for(const m of log.matchAll(/silence_(start|end): ([\d.]+)/g)){const t=Number(m[2]);if(m[1]==='start')start=t;else if(start!==null){gaps.push([start,t]);start=null}}
 if(start!==null)gaps.push([start,dur]);
 // Touching pauses are one pause.
 gaps=gaps.reduce((a,g)=>{const last=a.at(-1);if(last&&g[0]-last[1]<.03)last[1]=g[1];else a.push([...g]);return a},[]);
 const lead=gaps[0]&&gaps[0][0]<.05?gaps.shift()[1]:0,tail=gaps.at(-1)&&gaps.at(-1)[1]>=dur-.05?gaps.pop()[0]:dur;
 // The longest pauses inside the speech separate the parts.
 const cuts=gaps.slice().sort((a,b)=>(b[1]-b[0])-(a[1]-a[0])).slice(0,n-1).map(g=>g[1]).sort((a,b)=>a-b);
 let starts=[lead,...cuts];
 // Too few pauses (two words said without a break): share out the rest evenly.
 if(starts.length<n){even++;const from=starts.at(-1),step=(tail-from)/(n-starts.length+1);while(starts.length<n)starts.push(from+step*(starts.length-cuts.length))}
 out[id]=starts.map(x=>Math.round(x*100)/100);
}
fs.writeFileSync('dist/assets/voice/timings.json',JSON.stringify(out));
console.log(`${Object.keys(out).length} clips timed, ${even} partly shared out evenly`);
