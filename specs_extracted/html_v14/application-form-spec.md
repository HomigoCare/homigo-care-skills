# HTML v14 — 3-Step Professional Application Preview Form

> Note: Pure client-side preview (no backend, no localStorage persistence, no file upload server).
> **Key rule preserved in PDF v2.0**: 1-minute intro video & Top 3 academic achievements show for **STUDENT ONLY**. Nursing qualification route shows for **NURSING ONLY**.

## Exact Form HTML
```html
<form id="form" novalidate>
<div class="formStep formGrid">
<div class="field"><label for="appPath">Selected pathway *</label><select id="appPath" required></select></div>
<div class="field"><label for="f1">Full name *</label><input id="f1" autocomplete="name" placeholder="Full legal name" required></div>
<div class="field"><label for="f2">Mobile number *</label><input id="f2" type="tel" autocomplete="tel" placeholder="+92 3XX XXXXXXX" required></div>
<div class="field"><label for="f3">Email address *</label><input id="f3" type="email" autocomplete="email" placeholder="name@example.com" required></div>
<div class="field"><label for="f4">City *</label><input id="f4" autocomplete="address-level2" placeholder="Your city" required></div>
<div class="field"><label for="f5">Current status *</label><select id="f5" required><option value="">Select</option><option>Student</option><option>Employed</option><option>Self-employed</option><option>Seeking opportunities</option></select></div></div>
<div class="formStep formGrid">
<div class="field"><label id="qualLabel" for="qual">Qualification *</label><input id="qual" required></div>
<div class="field"><label for="inst">Institution *</label><input id="inst" placeholder="Awarding institution" required></div>
<div class="field"><label id="regLabel" for="reg">Registration / licence</label><input id="reg" placeholder="Body and number, if applicable"></div>
<div class="field"><label for="exp">Years of experience</label><select id="exp"><option>Student / no experience</option><option>Less than 1 year</option><option>1–3 years</option><option>4–6 years</option><option>7+ years</option></select></div>
<div class="field full"><label id="specialLabel" for="spec">Specialty</label><input id="spec" placeholder="Your professional area"></div>
<div class="field full" data-only="nursing"><label for="route">Nursing qualification route</label><select id="route"><option value="">Select</option><option>Diploma in Nursing</option><option>BSN</option><option>Post-RN BSN</option><option>Other recognised nursing qualification</option><option>Nursing student</option></select><span class="hint">Diploma and degree pathways are assessed distinctly. Applicable PNMC verification requirements apply.</span></div>
<div class="field full" data-only="student"><label for="ach">Top three academic achievements *</label><textarea id="ach" data-req placeholder="1.&#10;2.&#10;3."></textarea></div>
<div class="field full"><label for="sum">Professional summary</label><textarea id="sum" placeholder="Your experience, skills and interests, in a few lines"></textarea></div></div>
<div class="formStep formGrid">
<div class="field full"><label for="cv">CV / Resume *</label><input id="cv" type="file" accept=".pdf,.doc,.docx" required><span class="hint">Mandatory for every applicant.</span></div>
<div class="field"><label for="qe">Qualification evidence</label><input id="qe" type="file" accept=".pdf,.jpg,.jpeg,.png"></div>
<div class="field"><label for="re">Registration / licence evidence</label><input id="re" type="file" accept=".pdf,.jpg,.jpeg,.png"></div>
<div class="field full"><label for="other">Experience and other certificates</label><input id="other" type="file" accept=".pdf,.jpg,.jpeg,.png" multiple></div>
<div class="field full"><label for="more">Other supporting documents</label><input id="more" type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" multiple><span class="hint" id="docHint"></span></div>
<div class="field full" data-only="student"><label for="video">Introduction video, about one minute *</label><input id="video" type="file" accept="video/*" data-req><span class="hint">Conversational introduction. Required for students only.</span></div>
<label class="check full"><input type="checkbox" required><span>I confirm that the information provided is accurate and consent to the review of my application. *</span></label></div>
<div class="err" id="err" role="alert"></div>
<div class="formActions"><button type="button" class="btn ghost" id="back">Back</button><button type="submit" class="btn primary" id="next">Continue →</button></div>
</form>
```

## Exact Dynamic Field & Validation Logic (JS)
```js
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

```
