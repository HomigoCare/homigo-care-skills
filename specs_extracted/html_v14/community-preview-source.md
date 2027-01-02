# HTML v14 Community Preview ("Step inside the community")

Exact posts, circles, mentorship, events, resources, profile markup:

```js
/* community preview */
const posts=[['HB','Hamda B. · Nursing','Clinical learning circle','What resources have helped you strengthen your clinical handover communication?'],['AR','Ali R. · Allied health','Interprofessional exchange','Looking for students interested in a small evidence-based practice project. What topics are you exploring?'],['SM','Dr. S. M. · Medical','Professional development','Keep discussions respectful and evidence-informed. Never share identifiable patient details.']];
const state={};
const toggle=(id,off,on)=>`<button class="act" data-t="${id}" data-off="${off}" data-on="${on}" aria-pressed="${!!state[id]}">${state[id]?on:off}</button>`;
const cards=(l,off,on,pre)=>l.map((x,i)=>`<div class="item" style="animation-delay:${i*70}ms"><h3>${x[0]}</h3><p>${x[1]}</p>${off?toggle(pre+i,off,on):''}</div>`).join('');
const views={
'Feed':()=>posts.map((p,i)=>`<div class="item" style="animation-delay:${i*80}ms"><div class="who"><span class="av">${p[0]}</span><span><b>${p[1]}</b><small>${p[2]} · sample post</small></span></div><p>${p[3]}</p><div class="row">${toggle('like'+i,'♡ Appreciate','♥ Appreciated')}<button class="act" data-reply="${i}">💬 Reply</button></div><div class="replies">${(state['r'+i]||[]).map(()=>'<div class="item"></div>').join('')}</div></div>`).join(''),
'Circles':()=>cards([['Nursing Study Circle','Peer learning, clinical education and student support.'],['Medical Professionals Forum','Professional exchange, specialty interests and research.'],['Allied Health Network','Interprofessional collaboration and development.'],['Emerging Professionals Hub','Mentorship, placements, scholarships and peer support.']],'+ Join circle','✓ Joined (preview)','c'),
'Mentorship':()=>cards([['Clinical practice','Connect early-career professionals with experienced mentors in their discipline.'],['Academic and research','Support for research skills, academic writing and projects.'],['Career development','Talk about pathways, specialisation, interviews and planning.']],'I’m interested','✓ Noted (preview)','m'),
'Events':()=>cards([['Professional communication in healthcare','Sample workshop. Date and venue are not live.'],['Introduction to evidence-informed practice','Sample webinar. Details to be confirmed.']],'Remind me','✓ Marked (preview)','e'),
'Resources':()=>cards([['Clinical learning','Learning guides and professional development materials.'],['Research toolkit','Research methods, academic writing and collaboration.'],['Career toolkit','CV development, interview preparation and planning.'],['Professional standards','Ethics, conduct, patient privacy and safe communication.']]),
'My profile':()=>`<div class="item"><div class="who"><span class="av">${R().icon}</span><span><b></b><small>${R().name} · example profile</small></span></div><p>A profile can show your qualifications, skills, experience, interests and contributions. You would control who sees it, under platform policy.</p><button class="btn primary sm" data-open="chooser">Choose my pathway</button></div>`};
let tab='Feed';
function app(){$('#app').innerHTML=views[tab]();
$$('#app .replies').forEach((box,i)=>$$('.item',box).forEach((d,j)=>d.textContent='You: '+state['r'+i][j]));
if(tab==='My profile')$('#app .who b').textContent=name.trim()||'Your name here';
$$('#app [data-t]').forEach(b=>b.onclick=()=>{const k=b.dataset.t;state[k]=!state[k];b.textContent=state[k]?b.dataset.on:b.dataset.off;b.setAttribute('aria-pressed',state[k])});
$$('#app [data-reply]').forEach(b=>b.onclick=()=>{const i=b.dataset.reply;sheet(`<h2 id="sheetTitle">Write a reply</h2><p class="hint">Preview only. It stays on your screen and is not posted.</p><textarea id="rt" aria-label="Your reply"></textarea><button class="btn primary" id="send" style="margin-top:12px">Add reply</button>`);$('#send').onclick=()=>{const v=$('#rt').value.trim();if(!v){toast('Write something first');return}(state['r'+i]||=[]).push(v);hide();app();toast('Reply added to the preview')}})
$('#appTabs').innerHTML=Object.keys(views).map(t=>`<button role="tab" aria-selected="${t===tab}">${t}</button>`).join('');
$$('#appTabs button').forEach((b,i)=>b.onclick=()=>{tab=Object.keys(views)[i];const l=$('#appTabs').scrollLeft;app();$('#appTabs').scrollLeft=l})}

```
