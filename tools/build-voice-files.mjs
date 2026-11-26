// Builds the teacher voice as static files (dist/assets/voice/<clip>.mp3), so the site needs no voice server and works on any
// static host (GitHub Pages). Clips the Netlify site has already generated are downloaded from it (cache hits, no new cost);
// clips it does not know yet are generated here through OpenRouter with the same model, voice and instructions (voice-core.mjs).
// Run: node tools/build-voice-files.mjs   (needs ffmpeg; OPENROUTER_API_KEY in the environment or in C:\Users\admin\Documents\.env)
// Existing files are kept; delete one to rebuild it.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {generateVoice} from '../netlify/voice-core.mjs';
const catalog=JSON.parse(fs.readFileSync('netlify/voice-catalog.json','utf8'));
const out='dist/assets/voice',work='output/voice-wav',site='https://thai-sprout-learning.netlify.app';
fs.mkdirSync(out,{recursive:true});fs.mkdirSync(work,{recursive:true});
function key(){if(process.env.OPENROUTER_API_KEY)return process.env.OPENROUTER_API_KEY.trim();
 const env=path.join(process.env.USERPROFILE||'','Documents','.env');if(!fs.existsSync(env))return '';
 return (fs.readFileSync(env,'utf8').match(/^\s*OPENROUTER_API_KEY\s*=\s*['"]?([^'"\r\n]+)/m)||[])[1]||''}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let downloaded=0,generated=0,kept=0,failed=[];
for(const [id,clip] of Object.entries(catalog)){
 const mp3=path.join(out,`${id}.mp3`),wav=path.join(work,`${id}.wav`);if(fs.existsSync(mp3)){kept++;continue}
 try{
  if(!fs.existsSync(wav)){
   let audio=null;
   // The site allows 24 voice requests a minute, so downloads are spaced out.
   if(!id.startsWith('sp')){const r=await fetch(`${site}/api/voice?clip=${encodeURIComponent(id)}&v=5`);await sleep(2700);if(r.ok&&r.headers.get('content-type')?.startsWith('audio/')){audio=Buffer.from(await r.arrayBuffer());downloaded++}}
   if(!audio){const k=key();if(!k)throw new Error('no OPENROUTER_API_KEY');audio=await generateVoice(clip,k);generated++}
   fs.writeFileSync(wav,audio)}
  // Mono 64 kb/s MP3 keeps the voice clear at a fraction of the WAV size; every browser decodes it.
  execFileSync('ffmpeg',['-v','error','-y','-i',wav,'-ac','1','-ar','24000','-c:a','libmp3lame','-b:a','64k',mp3]);
  process.stdout.write('.');
 }catch(e){failed.push(`${id}: ${e.message}`);process.stdout.write('x')}
}
console.log(`\n${downloaded} downloaded, ${generated} generated, ${kept} kept, ${failed.length} failed`);if(failed.length){console.log(failed.join('\n'));process.exitCode=1}
