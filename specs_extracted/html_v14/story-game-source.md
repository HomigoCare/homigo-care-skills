# HTML v14 Story Game ("One week in your shoes")

Exact source logic from `HOMIGO_CARE_interactive_v14_24c827e2.html`:

```js
/* story game */
let step=0,picks=[],name='',timer;
const scene=$('#scene');
const R=()=>P[role||'nursing'];
function progress(){$$('#dots i').forEach((d,i)=>d.classList.toggle('on',i<step));$('#count').textContent=step===0?'Start':step<5?`Moment ${step} of 4`:'Your card'}
function put(h){scene.innerHTML=`<div class="scene">${h}</div>`;progress()}
function go(n){clearTimeout(timer);step=n;render();const g=$('.game');if(g.getBoundingClientRect().top<70)g.scrollIntoView({block:'start'})}
function reveal(title,text,label){if($('.reveal',scene))return;$('.scene',scene).insertAdjacentHTML('beforeend',`<div class="reveal"><b>${title}</b><p>${text}</p><button class="btn hot" data-next>${label||'Next moment →'}</button></div>`);const r=$('.reveal',scene);$('[data-next]',r).onclick=()=>go(step+1);r.scrollIntoView({block:'nearest'})}
function choices(list,title,text){$$('.choice',scene).forEach((b,i)=>b.onclick=()=>{$$('.choice',scene).forEach(x=>x.classList.toggle('picked',x===b));if($('.reveal',scene))$('.reveal',scene).remove();reveal(title,list[i][2]+' '+text)})}
const opts=l=>`<div class="choices">${l.map(c=>`<button class="choice"><em>${c[0]}</em>${c[1]}</button>`).join('')}</div>`;
function render(){
if(step===0){put(`<h3>Who are you playing as?</h3><p>Pick your role. The story changes with it.</p><div class="team">${keys.map(k=>`<button aria-pressed="${role===k}" data-k="${k}"><em>${P[k].icon}</em>${P[k].tab}</button>`).join('')}</div><div class="cta"><button class="btn primary" id="begin" ${role?'':'disabled'}>Start the story →</button></div>`);
$$('.team button',scene).forEach(b=>b.onclick=()=>setRole(b.dataset.k,true));$('#begin').onclick=()=>go(1)}
if(step===1){const l=[['🗣️','Ask whoever is nearby','Helpful, if the right person happens to be there.'],['📱','Search online at midnight','Lots of answers, but which ones can you trust?'],['🤐','Keep it to myself','Many people do. It can feel lonely.']];
put(`<div class="kicker">Monday · 11:40 pm</div><h3>A long day ends with a question only a fellow ${R().tab.toLowerCase()} would understand.</h3><p>What do you do?</p>${opts(l)}`);choices(l,'With HOMIGO CARE','Professional circles are being built so you can meet peers beyond your own workplace.')}
if(step===2){const l=[['👤','Ask a senior I know','Great if you have one. Not everyone does.'],['💬','Scroll through group chats','Advice gets buried fast.'],['⏳','Wait and see','Time passes and the question stays.']];
put(`<div class="kicker">Wednesday · tea break</div><h3>You’re thinking about ${R().next}.</h3><p>Where do you get advice?</p>${opts(l)}`);choices(l,'With HOMIGO CARE','The mentorship space aims to connect you with experienced people in your discipline.')}
if(step===3){const n=[['📌','Internship','on a notice board',4,8],['💬','Scholarship','in a group chat',55,4],['✉️','Training','in an old email',8,40],['📄','Research call','on a poster',56,40],['🗣️','Volunteering','by word of mouth',30,72]];
put(`<div class="kicker">Friday · mini game</div><h3>Catch all 5 opportunities</h3><p>They’re scattered. Tap each one. <b id="secs">0</b> seconds so far.</p><div class="field2">${n.map((x,i)=>`<button class="bubble" style="left:min(${x[3]}%,calc(100% - 140px));top:${x[4]}%;animation-delay:${-i}s">${x[0]} ${x[1]}<small>${x[2]}</small></button>`).join('')}</div><div class="tray"></div>`);
let got=0,s=0;const tick=()=>{timer=setTimeout(()=>{s++;const e=$('#secs');if(e){e.textContent=s;tick()}},1000)};tick();
$$('.bubble',scene).forEach((b,i)=>b.onclick=()=>{b.classList.add('got');b.disabled=true;got++;$('.tray',scene).insertAdjacentHTML('beforeend',`<span class="chip">✓ ${n[i][1]}</span>`);if(got===5){clearTimeout(timer);$('.field2',scene).style.display='none';reveal(`All caught in ${s} seconds`,'In real life this can take weeks of checking. HOMIGO CARE aims to bring opportunities, requirements and deadlines into one space.')}})}
if(step===4){const t=[['🩺','Nurse'],['⚕️','Doctor'],['💊','Pharmacist'],['🦴','Physio'],['🔬','Lab'],['🤝','Care support']];
put(`<div class="kicker">Saturday · teamwork</div><h3>A patient is going home. Build the care team.</h3><p>Tap at least three professions.</p><div class="team">${t.map(x=>`<button aria-pressed="false"><em>${x[0]}</em>${x[1]}</button>`).join('')}</div><div class="meter"><i></i></div><p class="hint" id="teamHint">0 on the team</p>`);
$$('.team button',scene).forEach(b=>b.onclick=()=>{b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');const c=$$('.team [aria-pressed=true]',scene).length;$('.meter i',scene).style.width=c/6*100+'%';$('#teamHint').textContent=c+' on the team'+(c>=3?' · nice work':'');if(c>=3)reveal('Good care takes a team','These professions don’t always get a place to talk. HOMIGO CARE is being built to give them one.','See my card →')})}
if(step===5)result()}
function result(){const m=['Peers','Mentorship','Opportunities','Teamwork'];
put(`<div class="resultGrid"><div><h3>You made it through the week 🎉</h3><p>What matters most to you? Pick up to two.</p><div class="row">${m.map(x=>`<button class="act" aria-pressed="${picks.includes(x)}">${x}</button>`).join('')}</div><div class="field" style="margin-top:14px"><label for="nm">Your first name (optional)</label><input id="nm" maxlength="22" placeholder="Shows on your card"></div><div class="cta"><button class="btn hot" id="apl">Apply as ${R().tab} →</button><button class="btn ghost" id="save">Save my card</button><button class="btn ghost" id="again">Play again</button></div></div><div><canvas id="card" width="720" height="900" role="img" aria-label="Your community interest card"></canvas></div></div>`);
$('#nm').value=name;$('#nm').oninput=e=>{name=e.target.value;draw()};
$$('.act',scene).forEach(b=>b.onclick=()=>{const v=b.textContent;if(picks.includes(v))picks=picks.filter(x=>x!==v);else{picks.push(v);if(picks.length>2)picks.shift()}$$('.act',scene).forEach(x=>x.setAttribute('aria-pressed',picks.includes(x.textContent)));draw()});
$('#apl').onclick=()=>startApp(role||'nursing');$('#again').onclick=()=>{picks=[];go(0)};
$('#save').onclick=()=>$('#card').toBlob(async b=>{const f=new File([b],'homigo-care-card.png',{type:'image/png'});if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch(e){}}else{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=f.name;a.click();toast('Card saved')}});
draw();confetti()}
const logoImg=new Image();logoImg.src=LOGO;logoImg.onload=()=>{if($('#card'))draw()};
function draw(){const c=$('#card');if(!c)return;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,720,900);g.addColorStop(0,'#082F2B');g.addColorStop(1,'#1B6B63');x.fillStyle=g;x.fillRect(0,0,720,900);
x.textAlign='center';x.fillStyle='#fff';x.beginPath();x.arc(360,200,125,0,7);x.fill();if(logoImg.complete)x.drawImage(logoImg,272,112,176,176);
const T=(t,y,s,col,w=800)=>{x.fillStyle=col;x.font=`${w} ${s}px Manrope, sans-serif`;x.fillText(t,360,y,650)};
T('HOMIGO CARE',390,30,'#FFC24B');T(name.trim()||'I’m in your corner',485,58,'#fff');T(R().name,545,30,'#D5EBE5',600);
T('What matters to me',640,24,'#9FCBC0',600);T(picks.join('  ·  ')||'Connecting with my community',695,36,'#F5823A');
T('Because Care Begins at Home.',805,30,'#fff',700);T('Community interest card · not a membership or verification',855,20,'#9FCBC0',500)}

```
