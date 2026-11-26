// Lights up what the teacher voice is saying, part by part: กอ | ไก่ on a letter page, รอ | เอือ | เรือ on the school-word pieces.
// An element joins in with data-say="<clip>:<parts>" (several clips separated by spaces); <parts> is a comma list of part numbers
// or * for the whole clip. When each part starts comes from assets/voice/timings.json (tools/voice-timings.mjs); a clip without
// timings lights its elements for the whole reading. The matching game never uses data-say, so it cannot give the answer away.
let voiceTimings={},sayTimers=[];
fetch('assets/voice/timings.json').then(r=>r.ok?r.json():{}).then(j=>{voiceTimings=j||{}}).catch(()=>{});
function sayTargets(id){const out=[];for(const el of document.querySelectorAll('[data-say]'))for(const token of el.dataset.say.split(' ')){const i=token.lastIndexOf(':');if(token.slice(0,i)===id)out.push([el,token.slice(i+1).split(',')])}return out}
function sayClear(){sayTimers.forEach(clearTimeout);sayTimers=[];for(const el of document.querySelectorAll('.say-on'))el.classList.remove('say-on')}
function sayLight(id,part){for(const el of document.querySelectorAll('.say-on'))el.classList.remove('say-on');for(const [el,parts] of sayTargets(id))if(part===null||parts.includes('*')||parts.includes(String(part)))el.classList.add('say-on')}
document.addEventListener('teacher-voice-state',({detail:{id,phase,duration}})=>{
 if(phase!=='reading'){if(['idle','ended','error'].includes(phase))sayClear();return}
 sayClear();if(!sayTargets(id).length)return;const starts=voiceTimings[id];
 // A little early, so the light arrives with the sound rather than after it.
 if(Array.isArray(starts))starts.forEach((at,k)=>sayTimers.push(setTimeout(()=>sayLight(id,k),Math.max(0,at*1000-60))));else sayLight(id,null);
 if(duration)sayTimers.push(setTimeout(sayClear,duration*1000+80));
});
