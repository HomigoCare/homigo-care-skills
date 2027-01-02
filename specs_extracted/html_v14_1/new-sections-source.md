# New Sections & Upgraded Game Source Extracts (HTML v14-1)

> Base64 WebP payloads omitted here; see source file for exact embedded assets.

## Marquee
```html
<div class="marquee" aria-hidden="true"><div id="mar"></div>
```

## Mobile Dock
```html
<nav class="dock" aria-label="Quick navigation"><a href="#problem"><em>🧩</em>Problem</a><a href="#story"><em>🎮</em>Play</a><a href="#why"><em>💡</em>Why join</a><button data-open="chooser"><em>✨</em>Join</button></nav>
```

## Section: #problem
```html
<section class="problem" id="problem"><div class="wrap">
<div class="center"><div class="kicker">The problem we’re solving</div><h2>Skilled people. Scattered connections.</h2><p class="lead">Flip the switch and watch what changes.</p></div>
<div class="switch"><button data-mode="0" aria-pressed="true">Today</button><button data-mode="1" aria-pressed="false">With HOMIGO CARE</button></div>
<div class="netbox"><canvas id="net" role="img" aria-label="Healthcare professionals shown scattered today and connected in one community"></canvas><div class="netlabel" id="netlabel" aria-live="polite"></div></div>
<div class="pains" id="pains"></div><div class="solve" id="solve" aria-live="polite"></div>
</div></section>
```

## Section: #value
```html
<section class="ripple-sec" id="value"><div class="wrap">
<div class="center"><div class="kicker">Value for healthcare</div><h2>Connect one professional. The effect travels.</h2><p class="lead">Tap each circle, from you outwards.</p></div>
<div class="ripGrid"><div class="rings" id="rings"></div><div class="ripText" id="ripText" aria-live="polite"></div></div>
<p class="center" style="margin-top:18px;font-size:14px;opacity:.8">This is what HOMIGO CARE aims for. These are goals, not measured results.</p>
</div></section>
```

## Section: #why
```html
<section id="why"><div class="wrap">
<div class="center"><div class="kicker">Why join</div><h2>What’s in it for you?</h2><p class="lead">Pick your role.</p></div>
<div class="whyBox"><div class="tabs" id="whyTabs"></div><div class="gets" id="gets"></div>
<div class="compare"><ul><li><b>On your own</b></li><li>○ Peers mostly from your workplace</li><li>○ Advice depends on who you know</li><li>○ Opportunities across many channels</li></ul><ul><li><b>What we’re building</b></li><li>✓ Circles beyond your institution</li><li>✓ Mentorship in your discipline</li><li>✓ One space to discover opportunities</li></ul></div>
<div class="cta" style="justify-content:center"><button class="btn hot" id="whyApply"></button></div></div>
</div></section>
```

## Section: #story (HTML shell)
```html
<section class="story" id="story"><div class="wrap">
<div style="text-align:center"><div class="kicker">Interactive story</div><h2>One week in your shoes</h2><p class="lead" style="margin:auto">Chat, swipe, catch and match. Earn 100 care points and 4 badges.</p></div>
<div class="game"><div class="hud"><div class="trail" id="trail"></div><span class="pts" id="pts">0 pts</span><button id="snd" aria-pressed="false" aria-label="Sound effects">🔇</button></div><div id="scene" aria-live="polite"></div></div>
<p class="note" style="text-align:center">These are challenges HOMIGO CARE aims to address. Not every healthcare worker has the same experience.</p>
</div></section>
```

## JavaScript Source (base64 stripped, reference only)
```js

const LOGO="data:image/webp;base64,[BASE64_OMITTED]",PHOTO="data:image/webp;base64,[BASE64_OMITTED]";
document.documentElement.classList.add('js');
document.querySelectorAll('[data-logo]').forEach(i=>i.src=LOGO);document.querySelectorAll('[data-photo]').forEach(i=>i.src=PHOTO);
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const P={
nursing:{icon:'🩺',tab:'Nurse',name:'Nursing Community',line:'Nurses and nursing students',next:'moving into a nursing specialty',elig:'Diploma-qualified nurses, BSN, Post-RN and other recognised nursing qualification holders, plus eligible nursing students.',docs:['CV / resume','Nursing qualification or diploma evidence','Applicable PNMC registration evidence','Experience letters and relevant specialty certificates, where applicable'],community:['Nursing study circles','Clinical learning exchange','Mentorship and career guidance','Nursing research and event updates'],reg:'PNMC registration, where applicable',qual:'Nursing qualification / diploma',special:'Area of nursing practice / specialty'},
doctor:{icon:'⚕️',tab:'Doctor',name:'Doctors & Medical Community',line:'Medical officers, GPs, specialists',next:'choosing your specialty training',elig:'Medical graduates and qualified practitioners with applicable professional registration and credentials.',docs:['CV / resume','MBBS or recognised medical qualification','Applicable PMDC registration evidence','Specialisation and experience evidence, where applicable'],community:['Medical specialty circles','Case-based learning discussions','Research collaboration','Mentorship and professional events'],reg:'PMDC registration, where applicable',qual:'Medical qualification',special:'Medical specialty / area of practice'},
allied:{icon:'🦴',tab:'Allied',name:'Allied Health Community',line:'Physio, lab, radiology, rehab',next:'building a specialist skill',elig:'Qualified allied health professionals in recognised disciplines such as physiotherapy, medical laboratory technology, radiology and rehabilitation.',docs:['CV / resume','Relevant allied health qualification','Applicable professional registration, if required','Experience and specialty certificates, where applicable'],community:['Discipline-based groups','Interprofessional learning','Research and project collaboration','Training and career opportunities'],reg:'Applicable registration / licence',qual:'Allied health qualification',special:'Allied health discipline'},
student:{icon:'🎓',tab:'Student',name:'Students & Emerging Professionals',line:'Students and early-career learners',next:'finding your first placement',elig:'Eligible students in recognised healthcare education pathways and early-career applicants meeting programme criteria.',docs:['CV / resume','Education / enrolment evidence','Top three academic achievements','One-minute conversational introduction video','Optional: clinical placement letters, logbooks, internship or training certificates'],community:['Student peer circles','Clinical placement and internship information','Mentorship and study support','Research, scholarship and volunteer opportunities'],reg:'Student status / institution',qual:'Programme and current academic level',special:'Discipline / programme'},
pharmacy:{icon:'💊',tab:'Pharmacist',name:'Pharmacy Community',line:'Pharmacists and pharmacy professionals',next:'moving into clinical pharmacy',elig:'Qualified pharmacists and other eligible pharmacy professionals with applicable qualification and registration or licensing evidence.',docs:['CV / resume','Pharmacy qualification','Applicable pharmacist registration / licence','Relevant experience evidence'],community:['Pharmacy practice discussions','Medication safety learning','Professional development','Research and career connections'],reg:'Applicable pharmacist registration / licence',qual:'Pharmacy qualification',special:'Pharmacy practice area'},
support:{icon:'🤝',tab:'Care support',name:'Care & Support Professionals',line:'Care assistants and support roles',next:'growing in your care role',elig:'Applicants with relevant training, experience and competencies for defined non-licensed support roles. These are not licensed clinical professions.',docs:['CV / resume','Relevant training or education evidence','Experience and reference evidence, where applicable','Role-specific certificates'],community:['Care support peer groups','Communication and safety learning','Professional development','Role and career information'],reg:'Relevant training / credential, if applicable',qual:'Relevant education / training',special:'Support role / competency area'}};
const keys=Object.keys(P);let role=null;

function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(t.h);t.h=setTimeout(()=>t.classList.remove('show'),2600)}
function confetti(){if(calm)return;for(let i=0;i<70;i++){const c=document.createElement('i');c.className='confetti';c.style.cssText=`left:${Math.random()*100}vw;background:${['#F5823A','#FFC24B','#3FC1C4','#1B6B63'][i%4]};animation-delay:${Math.random()*.6}s`;document.body.append(c);setTimeout(()=>c.remove(),3200)}}

/* hero network */
const orbit=$('#orbit'),svg=$('svg',orbit);
keys.forEach((k,i)=>{const a=(i*60-90)*Math.PI/180,x=50+37*Math.cos(a),y=50+37*Math.sin(a);
svg.insertAdjacentHTML('beforeend',`<line data-k="${k}" x1="50" y1="50" x2="${x}" y2="${y}"/>`);
const b=document.createElement('button');b.className='node';b.dataset.k=k;b.style.cssText=`left:${x}%;top:${y}%;animation-delay:${-i*.8}s`;b.innerHTML=`<i>${P[k].icon}</i>${P[k].tab}`;b.onclick=()=>setRole(k);orbit.append(b)});
function setRole(k,quiet){role=k;const p=P[k];
$$('.node,#orbit line').forEach(n=>n.classList.toggle('on',n.dataset.k===k));
$$('.node').forEach(n=>n.setAttribute('aria-pressed',n.dataset.k===k));
$$('.path').forEach(n=>n.classList.toggle('on',n.dataset.k===k));
$('#youAre').innerHTML=`<span class="pop"><b>${p.icon} ${p.name}</b><br>The story is now yours.</span><a class="btn hot sm pop" href="#story">Play it →</a>`;
if(step===0)render();if($('#whyTabs').children.length)why(k);if(!quiet)toast('Page set up for: '+p.tab)}

/* story game */
let step=0,picks=[],name='',timer,pts=0,sound=false,ac;
const badges=new Map(),scene=$('#scene');
const R=()=>P[role||'nursing'];
const ICONS=['🌙','☕','🔎','🏥','🏆'];
function beep(f=660,d=.12){if(!sound)return;ac||=new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.setValueAtTime(.08,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}
$('#snd').onclick=e=>{sound=!sound;e.currentTarget.textContent=sound?'🔊':'🔇';e.currentTarget.setAttribute('aria-pressed',sound);beep(880)};
function good(){beep(740);setTimeout(()=>beep(990),90);navigator.vibrate?.(30)}
function progress(){$('#trail').innerHTML=ICONS.map((x,i)=>`${i?`<i class="${step>i?'on':''}"></i>`:''}<span class="${step>i?'on':''} ${step===i+1?'now':''}">${x}</span>`).join('');$('#pts').textContent=pts+' pts'}
function award(n,badge,el){if(badges.has(badge))return;badges.set(badge,n);pts+=n;progress();good();$('#pts').classList.add('bump');const r=(el||$('.game')).getBoundingClientRect(),f=document.createElement('div');f.className='flyup';f.textContent='+'+n;f.style.cssText=`left:${r.left+r.width/2-20}px;top:${Math.max(90,r.top)}px`;document.body.append(f);setTimeout(()=>f.remove(),1000);toast('Badge unlocked: '+badge)}
function put(h){scene.innerHTML=`<div class="scene">${h}</div>`;progress()}
function go(n){clearTimeout(timer);step=n;render();const g=$('.game');if(g.getBoundingClientRect().top<70)g.scrollIntoView({block:'start'})}
function reveal(title,text,label){if($('.reveal',scene))return;$('.scene',scene).insertAdjacentHTML('beforeend',`<div class="reveal"><b>${title}</b><p>${text}</p><button class="btn hot" data-next>${label||'Next moment →'}</button></div>`);const r=$('.reveal',scene);$('[data-next]',r).onclick=()=>go(step+1);r.scrollIntoView({block:'nearest'})}
const art=(c,a)=>`<div class="art ${c}" aria-hidden="true">${a.map(x=>`<span>${x}</span>`).join('')}</div>`;
function render(){
if(step===0){put(`<h3>Choose your character</h3><p>The week changes with your role.</p><div class="team">${keys.map(k=>`<button aria-pressed="${role===k}" data-k="${k}"><em>${P[k].icon}</em>${P[k].tab}</button>`).join('')}</div><div class="cta"><button class="btn primary" id="begin" ${role?'':'disabled'}>Start my week →</button></div>`);
$$('.team button',scene).forEach(b=>b.onclick=()=>{beep(520);setRole(b.dataset.k,true)});$('#begin').onclick=()=>{badges.clear();pts=0;go(1)}}
if(step===1){const l=[['🗣️','Ask whoever is nearby','It helps if the right person happens to be there.'],['📱','Search online at midnight','Plenty of answers, but which can you trust?'],['🤐','Keep it to myself','Many people do, and it can feel lonely.']];
put(`${art('a1',['🌙',R().icon,'💭'])}<div class="kicker">Monday · 11:40 pm</div><h3>A long shift ends with a question on your mind.</h3><p>What do you do?</p><div class="choices">${l.map(c=>`<button class="choice"><em>${c[0]}</em>${c[1]}</button>`).join('')}</div><div id="chat"></div>`);
$$('.choice',scene).forEach((b,i)=>b.onclick=()=>{beep(520);$$('.choice',scene).forEach(x=>x.classList.toggle('picked',x===b));$('#chat').innerHTML=`<p style="margin-top:14px">${l[i][2]} <b>Now try asking a circle:</b></p><div class="row">${['How do you handle tough handovers?','How do you recover after a hard shift?'].map(q=>`<button class="act">${q}</button>`).join('')}</div><div id="msgs"></div>`;
$$('#chat .act').forEach(q=>q.onclick=()=>{$$('#chat .act').forEach(x=>x.disabled=true);const m=$('#msgs');const add=(h,me)=>{m.insertAdjacentHTML('beforeend',`<div class="msg ${me?'me':''}">${h}</div>`);beep(600,.07);m.lastChild.scrollIntoView({block:'nearest'})};add(q.textContent,true);
const hand=q.textContent.includes('handover');setTimeout(()=>add('<b>Sample peer 1</b>'+(hand?'We use one fixed checklist, every time.':'A short debrief with someone who gets it helps me.')),600);setTimeout(()=>add('<b>Sample peer 2</b>'+(hand?'I repeat the key risks back before I leave.':'You’re not the only one. Glad you asked.')),1300);
setTimeout(()=>{award(25,'Peer finder',m);reveal('You’re not alone','Professional circles are being built so you can reach peers beyond your own workplace.')},1900)})})}
if(step===2){const C=[['Forwarded many times','“All courses are the same. Just pick any one.”',false],['Message from a mentor','“Tell me your goal first. Then we’ll check the requirements together.”',true],['Anonymous comment','“Don’t bother. There’s no future in it.”',false]];let i=0,right=0;
put(`${art('a2',['☕','🧭','💬'])}<div class="kicker">Wednesday · tea break</div><h3>You’re thinking about ${R().next}.</h3><p>Swipe right to trust the advice, left to skip it.</p><div class="deck" id="deck"></div><div class="swBtns"><button class="btn ghost" id="no">👈 Skip</button><button class="btn primary" id="yes">Trust 👉</button></div><p class="hint" id="fb" aria-live="polite" style="margin-top:10px">Card 1 of 3</p>`);
const deck=$('#deck');
const deal=()=>{deck.innerHTML=`<div class="swipe pop"><b>${C[i][0]}</b><p>${C[i][1]}</p></div>`;const c=deck.firstChild;let x0=null,dx=0;
c.onpointerdown=e=>{x0=e.clientX;dx=0;c.setPointerCapture(e.pointerId);c.classList.add('drag')};
c.onpointermove=e=>{if(x0===null)return;dx=e.clientX-x0;c.style.transform=`translateX(${dx}px) rotate(${dx/18}deg)`;c.style.borderColor=dx>30?'#1B6B63':dx<-30?'#F5823A':''};
c.onpointerup=c.onpointercancel=()=>{if(x0===null)return;x0=null;c.classList.remove('drag');Math.abs(dx)>80?judge(dx>0):(c.style.transform='',c.style.borderColor='')}};
let busy=false;const judge=t=>{if(busy||i>2)return;busy=true;const ok=t===C[i][2];right+=ok;ok?good():beep(220,.2);const c=deck.firstChild;c.style.transform=`translateX(${t?140:-140}%) rotate(${t?20:-20}deg)`;c.style.opacity=0;$('#fb').textContent=ok?'Good call ✓':C[i][2]?'That one was worth hearing.':'Careful. That isn’t real guidance.';
setTimeout(()=>{i++;busy=false;if(i<3){deal();$('#fb').textContent+=` · Card ${i+1} of 3`}else{deck.style.display='none';$('.swBtns',scene).style.display='none';award(15+right*5,'Smart mentee',$('#fb'));reveal(`${right} of 3 good calls`,'Good guidance should not depend on luck. The mentorship space aims to connect you with experienced people in your discipline.')}},380)};
$('#yes').onclick=()=>judge(true);$('#no').onclick=()=>judge(false);deal()}
if(step===3){const n=[['📌','Internship','on a notice board',4,8],['💬','Scholarship','in a group chat',55,4],['✉️','Training','in an old email',8,40],['📄','Research call','on a poster',56,40],['🗣️','Volunteering','by word of mouth',30,72]];
put(`${art('a3',['📌','🔎','📄'])}<div class="kicker">Friday · catch them</div><h3>Find all 5 opportunities</h3><p>They’re scattered and they keep moving. <b id="secs">0</b>s</p><div class="field2">${n.map((x,i)=>`<button class="bubble" style="left:min(${x[3]}%,calc(100% - 140px));top:${x[4]}%;animation-duration:${2+i*.3}s">${x[0]} ${x[1]}<small>${x[2]}</small></button>`).join('')}</div><div class="tray"></div>`);
let got=0,s=0;const tick=()=>{timer=setTimeout(()=>{s++;const e=$('#secs');if(e){e.textContent=s;tick()}},1000)};tick();
$$('.bubble',scene).forEach((b,i)=>b.onclick=()=>{b.classList.add('got');b.disabled=true;got++;beep(500+got*110);$('.tray',scene).insertAdjacentHTML('beforeend',`<span class="chip">✓ ${n[i][1]}</span>`);if(got===5){clearTimeout(timer);$('.field2',scene).style.display='none';award(25,'Opportunity catcher',$('.tray',scene));reveal(`All caught in ${s} seconds`,'In real life it can take much longer. HOMIGO CARE aims to bring opportunities, requirements and deadlines into one space.')}})}
if(step===4){const N=[['🩹 Care for a pressure sore',0],['💊 Check her medicines',2],['🚶‍♀️ Help her walk again',3],['📋 Plan medical follow-up',1]],T=[['🩺','Nurse'],['⚕️','Doctor'],['💊','Pharmacist'],['🦴','Physio']];let sel=null,done=0;
put(`${art('a4',['🏠','👵','❤️'])}<div class="kicker">Saturday · care team</div><h3>Amina Bibi is going home after a stroke.</h3><p>Tap a need, then tap who leads it. <span class="hint">(Fictional patient.)</span></p><div class="needs">${N.map(x=>`<button aria-pressed="false" data-w="${x[1]}">${x[0]}</button>`).join('')}</div><div class="team" style="grid-template-columns:repeat(4,1fr)">${T.map(x=>`<button><em>${x[0]}</em>${x[1]}</button>`).join('')}</div><p class="hint" id="th" aria-live="polite" style="margin-top:10px">Pick a need to start.</p>`);
const needs=$$('.needs button',scene);
needs.forEach(b=>b.onclick=()=>{if(b.classList.contains('ok'))return;sel=b;needs.forEach(x=>x.setAttribute('aria-pressed',x===b));beep(520);$('#th').textContent='Now pick who leads it.'});
$$('.team button',scene).forEach((b,i)=>b.onclick=()=>{if(!sel){$('#th').textContent='Pick a need first.';return}if(+sel.dataset.w===i){sel.classList.add('ok');sel.setAttribute('aria-pressed',false);sel.textContent+=' · '+T[i][1]+' ✓';sel=null;done++;good();$('#th').textContent=done+' of 4 covered';if(done===4){award(20,'Team builder',b);reveal('Good care takes a team','Real care overlaps even more than this. HOMIGO CARE is being built to give these professions a place to talk to each other.','See my results →')}}else{beep(200,.2);sel.classList.remove('shake');void sel.offsetWidth;sel.classList.add('shake');$('#th').textContent='They may help, but someone else usually leads this. Try again.'}})}
if(step===5)result()}
function result(){const m=['Peers','Mentorship','Opportunities','Teamwork'];
put(`<div class="resultGrid"><div><h3>You made it through the week 🎉</h3><p><b>${pts} care points</b></p><div class="badges">${[...badges.keys()].map((b,i)=>`<span style="animation-delay:${i*.15}s">🏅 ${b}</span>`).join('')}</div><p>What matters most to you? Pick up to two.</p><div class="row">${m.map(x=>`<button class="act" aria-pressed="${picks.includes(x)}">${x}</button>`).join('')}</div><div class="field" style="margin-top:14px"><label for="nm">Your first name (optional)</label><input id="nm" maxlength="22" placeholder="Shows on your card"></div><div class="cta"><button class="btn hot" id="apl">Apply as ${R().tab} →</button><button class="btn ghost" id="save">Save my card</button><button class="btn ghost" id="again">Play again</button></div></div><div><canvas id="card" width="720" height="900" role="img" aria-label="Your community interest card"></canvas></div></div>`);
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
T(pts+' care points · '+badges.size+' badges',595,24,'#FFC24B',700);T('What matters to me',640,24,'#9FCBC0',600);T(picks.join('  ·  ')||'Connecting with my community',695,36,'#F5823A');
T('Because Care Begins at Home.',805,30,'#fff',700);T('Community interest card · not a membership or verification',855,20,'#9FCBC0',500)}

/* values */
const V=[['🔗','Connect','Find peers, professional circles and communities across disciplines.'],['📚','Learn','Share knowledge, use learning resources and connect with mentors.'],['🔍','Discover','Explore opportunities, training and professional development.'],['🌱','Contribute','Join discussions, initiatives and shared improvement.']];
$('#flips').innerHTML=V.map(v=>`<button class="flip rise" aria-pressed="false" aria-label="${v[1]}. ${v[2]}"><span><span class="face"><em>${v[0]}</em><span><strong>${v[1]}</strong><small>Tap to turn ↻</small></span></span><span class="face back">${v[2]}</span></span></button>`).join('');
$$('.flip').forEach(b=>b.onclick=()=>b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true'));
const Q=[['🛡️ Patient privacy','Never share identifiable patient details in community discussions.'],['✅ Credential review','Applications are checked against applicable professional and regulatory requirements.'],['🤲 Respect','Each profession keeps its own identity and requirements. Conversations stay respectful and evidence-informed.'],['📏 Clear role boundaries','Support roles are not represented as licensed clinical professions.']];
$('#promises').innerHTML=Q.map(q=>`<button>${q[0]}</button>`).join('');
$$('#promises button').forEach((b,i)=>b.onclick=()=>sheet(`<h2 id="sheetTitle">${Q[i][0]}</h2><p class="lead">${Q[i][1]}</p><button class="btn primary" data-close>Got it</button>`));

/* pathways & sheets */
$('#paths').innerHTML=keys.map(k=>`<button class="path rise" data-k="${k}"><em>${P[k].icon}</em><span><b>${P[k].name}</b><small>${P[k].line}</small></span><u>→</u></button>`).join('');
$$('.path').forEach(b=>b.onclick=()=>openPath(b.dataset.k));
let lastFocus;
function show(el){if(!$('.sheet.show'))lastFocus=document.activeElement;$$('.sheet').forEach(s=>s.classList.remove('show'));el.classList.add('show');document.body.classList.add('lock');$('.box',el).scrollTop=0;$('.x',el).focus()}
function hide(){$$('.sheet').forEach(s=>s.classList.remove('show'));document.body.classList.remove('lock');lastFocus?.focus({preventScroll:true})}
function sheet(h){$('#sheetBody').innerHTML=h;show($('#sheet'))}
function openPath(k){setRole(k,true);const p=P[k],have=new Set();
sheet(`<div class="kicker">${p.icon} Pathway</div><h2 id="sheetTitle">${p.name}</h2><div class="tabs"><button class="on">Who it’s for</button><button>What to prepare</button><button>What’s inside</button></div><div id="pane"></div><button class="btn primary" id="go" style="width:100%">Start this application →</button>`);
const panes=[()=>`<p class="lead pop">${p.elig}</p>`,()=>`<p class="hint">Tick what you already have.</p><ul class="list">${p.docs.map((d,i)=>`<li><label class="check"><input type="checkbox" data-i="${i}" ${have.has(i)?'checked':''}><span>${d}</span></label></li>`).join('')}</ul><p><b id="ready">${have.size} of ${p.docs.length} ready</b></p>`,()=>`<ul class="list">${p.community.map(d=>`<li class="pop">${d}</li>`).join('')}</ul>`];
const tabs=$$('#sheetBody .tabs button'),pick=i=>{tabs.forEach((t,j)=>t.classList.toggle('on',i===j));$('#pane').innerHTML=panes[i]();$$('#pane input').forEach(c=>c.onchange=()=>{c.checked?have.add(+c.dataset.i):have.delete(+c.dataset.i);$('#ready').textContent=`${have.size} of ${p.docs.length} ready`})};
tabs.forEach((t,i)=>t.onclick=()=>pick(i));pick(0);$('#go').onclick=()=>startApp(k)}
const openers={
chooser:()=>{sheet(`<h2 id="sheetTitle">Which community is yours?</h2><p class="hint">Pick one to see requirements and apply.</p><div class="choices">${keys.map(k=>`<button class="choice" data-k="${k}"><em>${P[k].icon}</em><span>${P[k].name}<br><small class="hint">${P[k].line}</small></span></button>`).join('')}</div>`);$$('#sheetBody .choice').forEach(b=>b.onclick=()=>openPath(b.dataset.k))},
essentials:()=>sheet(`<h2 id="sheetTitle">Before you begin</h2><ul class="list"><li>📄 CV / resume, for everyone</li><li>🎓 Qualification and registration evidence, where applicable</li><li>📁 Experience and certificates, according to role</li><li>🏅 Students: top three academic achievements</li><li>🎥 Students only: one-minute introduction video</li></ul><button class="btn primary" data-close>Got it</button>`),
signin:()=>{sheet(`<h2 id="sheetTitle">Welcome back</h2><p class="hint">Demo only. Live sign-in is not connected, so nothing is needed.</p><button class="btn primary" id="peek">Open the community preview →</button>`);$('#peek').onclick=()=>{hide();$('#inside').scrollIntoView()}}};
document.addEventListener('click',e=>{const o=e.target.closest('[data-open]');if(o)openers[o.dataset.open]();if(e.target.closest('[data-close],.x')||e.target.classList.contains('sheet')&&e.target.id!=='apply')hide();
const b=e.target.closest('.btn');if(b&&!calm){const r=b.getBoundingClientRect(),s=document.createElement('i'),d=Math.max(r.width,r.height);s.className='ripple';s.style.cssText=`width:${d}px;height:${d}px;left:${e.clientX-r.left-d/2}px;top:${e.clientY-r.top-d/2}px`;b.append(s);setTimeout(()=>s.remove(),650)}});
document.addEventListener('keydown',e=>{const s=$('.sheet.show');if(!s)return;if(e.key==='Escape')hide();if(e.key==='Tab'){const f=$$('button,input,select,textarea,a[href]',s).filter(x=>x.offsetParent&&!x.disabled),a=f[0],z=f.at(-1);if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}});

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

/* opportunities */
const O=[['Internship','Early-career healthcare internship'],['Clinical placement','Student clinical placement pathway'],['Volunteer','Community health volunteer initiative'],['Scholarship','Healthcare education scholarship'],['Research','Collaborative clinical research opportunity'],['Job','Healthcare professional role'],['Training','Professional skills workshop']];
const saved=new Set();let kind='All';
function opps(){const l=['All',...O.map(o=>o[0]),'Saved'];
$('#filters').innerHTML=l.map(k=>`<button class="${k===kind?'on':''}" aria-pressed="${k===kind}">${k==='Saved'?`★ Saved (${saved.size})`:k}</button>`).join('');
$$('#filters button').forEach((b,i)=>b.onclick=()=>{kind=l[i];const s=$('#filters').scrollLeft;opps();$('#filters').scrollLeft=s});
const s=O.filter(o=>kind==='All'||kind===o[0]||kind==='Saved'&&saved.has(o[0]));
$('#opps').innerHTML=s.map(o=>`<article class="opp"><span class="tag">${o[0]} · Example</span><h3>${o[1]}</h3><p class="hint">Details to be confirmed</p><div class="row" style="margin-top:auto"><button class="act" data-s="${o[0]}" aria-pressed="${saved.has(o[0])}">${saved.has(o[0])?'★ Saved':'☆ Save'}</button><button class="act" data-open="chooser">Membership →</button></div></article>`).join('')||'<p>Nothing saved yet. Tap ☆ Save on any card.</p>';
$$('#opps [data-s]').forEach(b=>b.onclick=()=>{const k=b.dataset.s;saved.has(k)?saved.delete(k):saved.add(k);const p=$('#opps').scrollLeft;opps();$('#opps').scrollLeft=p})}

/* join steps */
const S=[['Choose','Pick nursing, medicine, allied health, student, pharmacy or care support.'],['Apply','Add your details, education, experience and the documents for your category.'],['Review','Credentials are checked against applicable requirements. You may be asked for more information.'],['Join in','Eligible applicants go through onboarding and get access that matches their membership status.']];
$('#steps').innerHTML=S.map((s,i)=>`<button role="tab"><b>${i+1}</b>${s[0]}</button>`).join('');
const pickStep=i=>{$$('#steps button').forEach((b,j)=>b.setAttribute('aria-selected',i===j));$('#stepText').innerHTML=`<div class="pop">${S[i][1]}</div>`};
$$('#steps button').forEach((b,i)=>b.onclick=()=>pickStep(i));pickStep(0);

/* application */
let fs=0;const form=$('#form'),appPath=$('#appPath'),steps=$$('.formStep');
appPath.innerHTML=keys.map(k=>`<option value="${k}">${P[k].tab}</option>`).join('');
function fields(){const k=appPath.value,p=P[k];$('#formTitle').textContent=p.name;$('#qualLabel').textContent=p.qual+' *';$('#regLabel').textContent=p.reg;$('#specialLabel').textContent=p.special;$('#docHint').textContent='For you: '+p.docs.join(' · ');
$$('[data-only]').forEach(d=>{const on=d.dataset.only===k;d.style.display=on?'':'none';$$('[data-req]',d).forEach(i=>i.required=on)})}
appPath.onchange=()=>{fields();setRole(appPath.value,true)};
function showStep(){steps.forEach((s,i)=>s.classList.toggle('active',i===fs));$$('#fdots i').forEach((d,i)=>d.classList.toggle('on',i<=fs));$('#fstep').textContent=`Step ${fs+1} of 3 · ${['About you','Your background','Your documents'][fs]}`;$('#back').disabled=fs===0;$('#next').textContent=fs===2?'Finish preview':'Continue →';$('#err').textContent='';$('#apply .box').scrollTop=0}
function startApp(k){appPath.value=k;fields();if(!$('#done').hidden){form.reset();appPath.value=k;fields();$('#done').hidden=true;form.hidden=false}if(name&&!$('#f1').value)$('#f1').value=name;fs=0;showStep();show($('#apply'))}
form.onsubmit=e=>{e.preventDefault();const all=$$('input,select,textarea',steps[fs]);all.forEach(f=>f.classList.remove('bad'));const bad=all.filter(f=>!f.checkValidity()||(f.required&&f.type!=='file'&&f.type!=='checkbox'&&!f.value.trim()));
if(bad.length){bad.forEach(f=>f.classList.add('bad'));$('#err').textContent=bad[0].type==='email'&&bad[0].value?'Please check your email address.':bad[0].type==='checkbox'?'Please tick the confirmation box.':`Please complete the highlighted ${bad.length>1?'fields':'field'}.`;bad[0].focus();return}
if(fs<2){fs++;showStep();return}form.hidden=true;$('#done').hidden=false;$('#fstep').textContent='Complete';confetti()};
form.addEventListener('input',e=>e.target.classList.remove('bad'));
$('#back').onclick=()=>{fs--;showStep()};


/* marquee */
$('#mar').innerHTML=('Nurses ✦ Doctors ✦ Pharmacists ✦ Allied health ✦ Students ✦ Care support ✦ ').repeat(6);
/* problem switch + network */
const PAIN=[['🏝️','Isolation','Your network often stops at your own workplace.','Circles where you meet peers beyond your institution.'],['🧭','Guidance','Finding a mentor often depends on personal contacts.','Mentorship and shared learning resources in your discipline.'],['🧩','Opportunities','Placements, jobs and scholarships are announced in different places.','One space to discover them, with eligibility and deadlines.'],['🧱','Silos','Professions work side by side but rarely talk outside work.','Cross-disciplinary discussions and shared projects.']];
$('#pains').innerHTML=PAIN.map(p=>`<button aria-pressed="false"><em>${p[0]}</em>${p[1]}</button>`).join('');
const pickPain=i=>{$$('#pains button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j));$('#solve').innerHTML=`<div><small>Today</small>${PAIN[i][2]}</div><div><small>What we’re building</small>${PAIN[i][3]}</div>`};
$$('#pains button').forEach((b,i)=>b.onclick=()=>pickPain(i));pickPain(0);
let mode=0,mix=0;
const setMode=m=>{mode=m;$$('.switch button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.mode===m));$('#netlabel').textContent=m?'One community: peers, mentors and opportunities within reach':'Each person on their own island'};
$$('.switch button').forEach(b=>b.onclick=()=>setMode(+b.dataset.mode));setMode(0);
function canvasLoop(cv,frame){let on=false,raf,w,h;const x=cv.getContext('2d');const run=t=>{const r=devicePixelRatio||1,W=cv.clientWidth,H=cv.clientHeight;if(W!==w||H!==h){w=W;h=H;cv.width=W*r;cv.height=H*r}x.setTransform(r,0,0,r,0,0);x.clearRect(0,0,W,H);frame(x,W,H,calm?0:t/1000);if(on&&!calm)raf=requestAnimationFrame(run)};new IntersectionObserver(es=>{on=es[0].isIntersecting;cancelAnimationFrame(raf);if(on)raf=requestAnimationFrame(run)}).observe(cv);return()=>requestAnimationFrame(run)}
const dots=[...Array(18)].map((_,i)=>({sx:.07+((i*.618+.13)%1)*.86,sy:.08+((i*i*.137+i*.29)%1)*.68,ring:i<6?0:1,a:i<6?i/6*6.283-1.57:(i-6)/12*6.283-1.3,icon:P[keys[i%6]].icon}));
const redraw=canvasLoop($('#net'),(x,W,H,t)=>{mix=calm?mode:mix+(mode-mix)*.06;const cx=W/2,cy=H*.43,m=mix;
const pos=dots.map((d,i)=>{const rx=d.ring?Math.min(W*.43,270):Math.min(W*.22,130),ry=d.ring?H*.33:H*.18,a=d.a+t*.08*(d.ring?1:-1),fx=d.sx*W+Math.sin(t*.7+i)*9,fy=d.sy*H+Math.cos(t*.6+i*2)*9;return[fx+(cx+Math.cos(a)*rx-fx)*m,fy+(cy+Math.sin(a)*ry-fy)*m]});
x.lineWidth=1.5;x.strokeStyle=`rgba(255,194,75,${m*.55})`;pos.forEach((p,i)=>{const q=i<6?[cx,cy]:pos[(i-6)>>1];x.beginPath();x.moveTo(...p);x.lineTo(...q);x.stroke();if(m>.5){const k=(t*.5+i*.13)%1;x.fillStyle='#fff';x.beginPath();x.arc(p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k,2.5,0,7);x.fill()}});
x.textAlign='center';x.textBaseline='middle';pos.forEach((p,i)=>{x.fillStyle=m>.5?'#fff':'#ffffff22';x.beginPath();x.arc(...p,17,0,7);x.fill();x.fillStyle='#fff';x.font='18px sans-serif';x.fillText(dots[i].icon,p[0],p[1]+1)});
if(m>.05){x.globalAlpha=m;x.fillStyle='#fff';x.beginPath();x.arc(cx,cy,34,0,7);x.fill();if(logoImg.complete)x.drawImage(logoImg,cx-24,cy-24,48,48);x.globalAlpha=1}});
$$('.switch button').forEach(b=>b.addEventListener('click',redraw));
new IntersectionObserver((es,o)=>{if(es[0].isIntersecting){o.disconnect();setTimeout(()=>{if(!mode&&!$('.switch').dataset.used){setMode(1);redraw()}},2600)}},{threshold:.6}).observe($('#net'));
$$('.switch button').forEach(b=>b.addEventListener('click',()=>{b.parentNode.dataset.used=1}));
/* hero sky */
canvasLoop($('#sky'),(x,W,H,t)=>{const p=[...Array(W<600?22:48)].map((_,i)=>[((i*.618+Math.sin(t*.1+i)*.03)%1)*W,((i*.377+Math.cos(t*.12+i*2)*.04+1)%1)*H]);p.forEach((a,i)=>{x.fillStyle='#ffffff80';x.beginPath();x.arc(...a,1.8,0,7);x.fill();p.slice(i+1).forEach(b=>{const d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(d<120){x.strokeStyle=`rgba(255,255,255,${(1-d/120)*.25})`;x.beginPath();x.moveTo(...a);x.lineTo(...b);x.stroke()}})})});
/* ripple */
const RIP=[['🏥','The system','Students get clearer routes into their professions, credentials are reviewed, and knowledge can move between institutions.'],['❤️','Patients','Better care begins with connected professionals who keep learning and keep patient privacy first.'],['🤝','Your team','Professions that understand each other’s roles can coordinate more easily.'],['🙋','You','Peers to ask, mentors to learn from and opportunities you can actually find.']];
$('#rings').innerHTML=RIP.map((r,i)=>`<button style="width:${100-i*23}%;aspect-ratio:1">${r[1]}</button>`).join('');
const pickRing=i=>{$$('#rings button').forEach((b,j)=>{b.setAttribute('aria-pressed',i===j);b.classList.toggle('lit',j>i)});$('#ripText').innerHTML=`<div class="pop"><em>${RIP[i][0]}</em><h3>${RIP[i][1]}</h3><p class="lead">${RIP[i][2]}</p>${i?`<button class="btn primary sm" id="ripNext">Next ring →</button>`:`<a class="btn hot sm" href="#why">So why join? →</a>`}</div>`;const n=$('#ripNext');if(n)n.onclick=()=>pickRing(i-1)};
$$('#rings button').forEach((b,i)=>b.onclick=()=>pickRing(i));pickRing(3);
/* why join */
function why(k){const p=P[k];$('#whyTabs').innerHTML=keys.map(j=>`<button class="${j===k?'on':''}" aria-pressed="${j===k}" data-k="${j}">${P[j].icon} ${P[j].tab}</button>`).join('');
$$('#whyTabs button').forEach(b=>b.onclick=()=>{const l=$('#whyTabs').scrollLeft;setRole(b.dataset.k,true);$('#whyTabs').scrollLeft=l});
$('#gets').innerHTML=p.community.map((c,i)=>`<div style="animation-delay:${i*90}ms"><em>${['👥','📚','🎓','🚀'][i]}</em>${c}</div>`).join('');
const a=$('#whyApply');a.textContent=`Join as ${p.tab} →`;a.onclick=()=>openPath(k)}
why('nursing');
/* tilt */
if(!calm&&matchMedia('(hover:hover)').matches)$$('.path').forEach(c=>{c.onpointermove=e=>{const r=c.getBoundingClientRect();c.style.transform=`perspective(700px) rotateY(${((e.clientX-r.left)/r.width-.5)*9}deg) rotateX(${-((e.clientY-r.top)/r.height-.5)*9}deg) translateY(-4px)`};c.onpointerleave=()=>c.style.transform=''});
/* share, scroll */
$('#share').onclick=async()=>{const d={title:'HOMIGO CARE',text:'A professional community for healthcare people in Pakistan. Try the short story:',url:location.href.split('#')[0]};if(!/^https?:/.test(d.url)){toast('Sharing works once the site is online');return}try{if(navigator.share)await navigator.share(d);else{await navigator.clipboard.writeText(d.url);toast('Link copied')}}catch(e){if(e.name!=='AbortError')toast('Copy the link from your address bar')}};
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.1});
render();app();opps();appPath.value='nursing';fields();
$$('.rise').forEach(e=>io.observe(e));
const secs=$$('section[id]');
function onScroll(){const h=document.documentElement;$('#bar').style.transform=`scaleX(${scrollY/Math.max(1,h.scrollHeight-innerHeight)})`;let c='';secs.forEach(s=>{if(s.getBoundingClientRect().top<innerHeight*.4)c=s.id});$$('.links a,.dock a').forEach(a=>a.classList.toggle('on',a.hash==='#'+c))}
addEventListener('scroll',onScroll,{passive:true});onScroll();

```
