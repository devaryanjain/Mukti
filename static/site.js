const $ = s=>document.querySelector(s), modal=$('dialog'), panel=$('#panel')
let hi=localStorage.lang==='hi'
const t=(en,h)=>hi?h:en
const labels={Lalitpur:'ललितपुर',Mahroni:'महरौनी',Talbehat:'तालबेहट',submitted:'दर्ज हुआ',review:'समीक्षाधीन',verified:'सत्यापित',assigned:'कार्य सौंपा गया',active:'जारी है',completed:'पूरा हुआ',cancelled:'रद्द हुआ',service:'सेवा',location:'शाखा',phone:'फ़ोन',normal:'सामान्य',urgent:'तत्काल',urgency:'प्राथमिकता'}
const translate=k=>hi&&Object.hasOwn(labels,k)?labels[k]:k
const statusOf=k=>hi?translate(k):({review:'under review',active:'in progress'}[k]||k)
$('#close').ariaLabel=t('Close','बंद करें')
document.title=t('Mukti • Community services','मुक्ति • सामुदायिक सेवाएँ')
const services={
 rath:['Mukti Rath','मुक्ति रथ','Request free funeral transportation.','निःशुल्क अंतिम यात्रा वाहन का अनुरोध करें।','M2 17V6h13v11H8m7-8h4l3 5v3h-2M7 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0m13 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0'],
 freezer:['Freezer support','फ्रीज़र सेवा','Ask for preservation equipment.','संरक्षण उपकरण के लिए अनुरोध करें।','M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 11l4-2-1-4m15 8-4 2 1 4'],
 rites:['Last rites','अंतिम संस्कार','Seek dignified assistance with the relevant authorities.','संबंधित अधिकारियों के साथ सम्मानपूर्वक सहायता लें।','M3 14h18q-2 8-9 8t-9-8M12 2q-7 10 0 10t0-10'],
 blood:['Blood assistance','रक्त सहायता','Connect with a donor coordinator. Blood banks must verify eligibility.','रक्तदाता समन्वयक से जुड़ें। पात्रता की जाँच ब्लड बैंक करेगा।','M12 2Q5 11 5 15a7 7 0 0 0 14 0Q19 11 12 2M9 15q0 3 3 3'],
 plantation:['Tree planting','वृक्षारोपण','Get involved in local planting initiatives.','स्थानीय वृक्षारोपण में शामिल हों।','M12 22V12Q11 3 22 3q0 9-10 9m0 5Q12 7 2 7q0 10 10 10'],
 help:['Community support','सामुदायिक सहायता','Describe another community need.','समुदाय की अन्य ज़रूरत बताएँ।','M12 21L3 12C-2 5 7 0 12 7c5-7 14-2 9 5Z']
}
const nameOf=k=>services[k]?.[+hi]||translate(k)
const icon=k=>'<span class="icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="'+services[k][4]+'"/></svg></span>'
const link=(hash,label,cls='')=>'<a class="'+cls+'" href="#'+hash+'">'+label+'</a>'
const scene='<svg viewBox="0 0 550 390" aria-hidden="true"><use href="#scene"/></svg>'
const ask=t('Request help','सहायता लें'), chat=t('Ask Mukti','मुक्ति से पूछें'), track=t('Track request','स्थिति देखें'), join=t('Volunteer','स्वयंसेवक'), about=t('About','परिचय'), contact=t('Contact','संपर्क')
const demo=t('Student demo · Use fictional details only. No live dispatch.','छात्र डेमो · काल्पनिक जानकारी दें। वास्तविक सेवा उपलब्ध नहीं है।')
const intro=t('Mukti Sanstha is reported to have started in Lalitpur on 10 October 2010. Its mission is to support neighbours through bereavement, blood needs and community service.','प्राप्त जानकारी के अनुसार मुक्ति संस्था की शुरुआत ललितपुर में 10 अक्टूबर 2010 को हुई। इसका उद्देश्य शोक, रक्त की ज़रूरत और सामुदायिक सेवा में पड़ोसियों की मदद करना है।')
$('header').innerHTML=link('main','<svg viewBox="0 0 42 42"><rect width="42" height="42" rx="13" fill="#09665a"/><circle cx="21" cy="11" r="4" fill="#ffc275"/><path fill="#fff" d="M7 15q14 2 13 18Q8 31 7 15M35 15q-14 2-13 18 12-2 13-18"/></svg>Mukti','brand')+
 '<nav>'+link('services',t('Services','सेवाएँ'))+link('about',about)+link('volunteer',join)+link('contact',contact)+'</nav><div class="row"><button class="secondary" id="lang">'+t('हिन्दी','English')+'</button>'+link('track',track,'btn')+'</div>'
document.documentElement.lang=hi?'hi':'en'
$('#lang').onclick=()=>{localStorage.lang=hi?'en':'hi';location.reload()}
$('main').innerHTML=`
<section class="hero"><div><small>● &nbsp; ${t('Lalitpur • Uttar Pradesh','ललितपुर • उत्तर प्रदेश')}</small>
<h1>${t('Community care,<br><span>close to home.</span>','अपनों का साथ,<br><span>आपके पास।</span>')}</h1>
<p>${t('Find funeral transport, blood assistance and local volunteers through Mukti Sanstha. Tell us what you need in Hindi, English or Hinglish.','मुक्ति संस्था से अंतिम यात्रा वाहन, रक्त सहायता और स्थानीय स्वयंसेवक खोजें। हिंदी, अंग्रेज़ी या हिंग्लिश में अपनी ज़रूरत बताएँ।')}</p>
<div class="actions">${link('request',ask+' &nbsp; →','btn')}${link('chat',chat,'btn secondary')}</div>
<p class="demo">${demo}</p></div>${scene}</section>
<section class="block" id="services"><small>${t('Our services','हमारी सेवाएँ')}</small><h2>${t('How can we help?','हम कैसे मदद कर सकते हैं?')}</h2>
<div class="grid">${Object.keys(services).map(k=>link(k,'<b>↗</b>'+icon(k)+'<h3>'+nameOf(k)+'</h3>'+services[k][2+Number(hi)],'card')).join('')}</div></section>
<section class="block" id="about"><h2>${about} · Mukti Sanstha</h2><p>${intro}</p>
<div class="actions">${link('volunteer',join,'btn')}${link('donor',t('Register as donor','रक्तदाता बनें'),'btn secondary')}${link('member',t('Membership','सदस्यता'),'btn secondary')}</div></section>
<section id="contact" class="block"><div class="grid"><div><h3>${contact}</h3><p>${t('Official contacts are unverified. Explore the demo request form.','आधिकारिक संपर्क सत्यापित नहीं हैं। डेमो फ़ॉर्म देखें।')}</p>${link('request',ask+' →')}</div><div><h3>${t('Demo branches & impact','डेमो शाखाएँ और प्रभाव')}</h3><p id="impact">…</p></div><figure>${scene}<figcaption>${t('Gallery · Concept illustration of Mukti Rath','गैलरी · मुक्ति रथ का काल्पनिक चित्र')}</figcaption></figure></div></section>`
$('footer').innerHTML='Mukti · Dev Aryan Jain · VIT Vellore <a href="/admin">'+t('Staff sign in','स्टाफ लॉगिन')+' →</a>'
async function api(path,data){
 const res=await fetch('/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
 const body=await res.json()
 if(!res.ok){
  if(res.status===404&&path==='track')throw Error(t('Tracking code not found. Check the code and try again.','ट्रैकिंग कोड नहीं मिला। कोड जाँचकर फिर कोशिश करें।'))
  if(res.status===429)throw Error(t('Try again in a minute.','एक मिनट बाद फिर कोशिश करें।'))
  throw Error(!hi&&typeof body.detail==='string'?body.detail:t('Check your details','विवरण जाँचें'))
 }
 return body
}
let locations=[]
function addLocations(form){
 const menu=form?.elements.location
 if(menu)for(const name of locations)if(!Array.from(menu.options).some(o=>o.value===name))menu.add(new Option(name,name))
}
api('impact').then(d=>{
 locations=d.branches
 addLocations(document.querySelector('dialog form'))
 $('#impact').textContent=locations.map(translate).join(' · ')+' — '+t('Completed requests','पूरे अनुरोध')+' '+d.completed
}).catch(()=>$('#impact').textContent=t('Unavailable','अनुपलब्ध'))

const field=(title,name,attrs='maxlength="60"')=>'<label>'+title+'<input required name="'+name+'" '+attrs+'></label>'
const select=(title,name,values,optional=false)=>'<label>'+title+'<select name="'+name+'" '+(optional?'':'required')+'><option value="">—</option>'+values.map(v=>'<option value="'+v+'">'+nameOf(v)+'</option>').join('')+'</select></label>'
const details=select(t('Nearest branch','निकटतम शाखा'),'location',['Lalitpur','Mahroni','Talbehat'])+field(t('Phone','फ़ोन'),'phone','type="tel" pattern="[0-9]{10}" placeholder="9876543210"')
const blood=(optional)=>select(t('Blood group','रक्त समूह'),'blood_group',['A+','A-','B+','B-','AB+','AB-','O+','O-'],optional)
const consent=name=>'<label><input type="checkbox" required name="'+name+'"> '+t('I confirm the details and consent to their storage for coordination.','मैं जानकारी की पुष्टि और समन्वय हेतु संग्रह की सहमति देता हूँ।')+'</label>'
const send=t('Submit','भेजें')
function show(title,content,action,callback){
 panel.innerHTML='<h2 id="title">'+title+'</h2><p>'+demo+'</p><form>'+content+(action?'<button>'+action+'</button>':'')+'<p role="alert"></p><output></output></form>'
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
 const form=panel.querySelector('form')
 addLocations(form)
 panel.querySelector('h2').tabIndex=-1
 panel.querySelector('h2').focus({preventScroll:true})
 form.onsubmit=async e=>{
  e.preventDefault()
  const btn=form.querySelector('button'),err=form.querySelector('[role=alert]'),out=form.querySelector('output:last-child')
  err.textContent=out.textContent=''
  btn.disabled=true
  btn.textContent=t('Please wait…','कृपया प्रतीक्षा करें…')
  form.setAttribute('aria-busy','true')
  try{await callback(Object.fromEntries(new FormData(form)),out,form)}
  catch(error){err.textContent=error instanceof TypeError?t('Connection lost. Please try again.','कनेक्शन टूट गया। फिर कोशिश करें।'):error.message}
  finally{
   form.removeAttribute('aria-busy')
   btn.disabled=false;btn.textContent=action
   if(form.isConnected&&modal.open&&(err.textContent||out.textContent))(err.textContent?err:out).scrollIntoView({block:'nearest'})
  }
 }
 return form
}
function review(text,d,k){
 const f=show(t('Review your request','अनुरोध जाँचें'),'<output></output>'+select(t('Service','सेवा'),'service',Object.keys(services))+details+blood(true)+consent('confirmed'),send,async(data,out,form)=>{
  if(!data.blood_group)delete data.blood_group
  const r=await api('requests',{...data,text,confirmed:true})
  if(form.isConnected&&modal.open){
   const receipt=show(t('Save your private tracking code','अपना गोपनीय ट्रैकिंग कोड सहेजें'),link('track',track+' →'))
   receipt.querySelector('output').textContent=statusOf(r.status)+'\n'+r.token
   receipt.querySelector('a').onclick=()=>{nextToken=r.token}
  }
 })
 const checks=[...new Set([...(d.missing||[]),...(d.review||[])])]
 f.querySelector('output').textContent=[d.mode,d.summary,t('Suggested priority: ','सुझाई गई प्राथमिकता: ')+translate(d.urgency),checks.length?t('Check: ','जाँचें: ')+checks.map(translate).join(', '):''].filter(Boolean).join('\n')
 for(const key of ['phone','location','service'])f.elements[key].value=d[key]||''
 if(k)f.elements.service.value=k
 function toggleBlood(){
  const field=f.elements.blood_group
  field.disabled=field.parentElement.hidden=f.elements.service.value!=='blood'
 }
 f.elements.service.onchange=toggleBlood
 toggleBlood()
}
const kinds={volunteer:join,member:t('Membership interest · No payments','सदस्यता रुचि · कोई भुगतान नहीं'),donor:t('Donor registration','रक्तदाता पंजीकरण')}
let nextToken=''
function route(){
 const k=location.hash.slice(1)
 if(Object.hasOwn(services,k))show(nameOf(k),icon(k)+'<p>'+services[k][2+Number(hi)]+'</p>'+link('request/'+k,ask,'btn')+(k==='blood'?link('donor',kinds.donor,'btn secondary'):''))
 else if(k==='request'||(k.startsWith('request/')&&Object.hasOwn(services,k.slice(8)))||k==='chat'){
  const bot=k==='chat'
  show(bot?chat:ask,'<label>'+ (bot?t('Ask about services without personal details','निजी जानकारी के बिना सेवाओं के बारे में पूछें'):t('Describe the need and location','ज़रूरत और स्थान बताएँ'))+'<textarea name="text" rows="4" required minlength="3" maxlength="500" placeholder="Lalitpur mein Mukti Rath chahiye"></textarea></label>',bot?send:t('Review details','विवरण जाँचें'),async(data,out,form)=>{
    const d=await api(bot?'chat':'intake',data)
    if(bot)out.textContent=[d.mode,d.answer,...d.sources].join('\n')
    else if(form.isConnected&&modal.open)review(data.text,d,k.slice(8))
  })
 }else if(k==='track')show(track,field(t('Private tracking code','गोपनीय ट्रैकिंग कोड'),'token','maxlength="160"'),track,async(data,out)=>{
   const r=await api('track',data)
   out.textContent=[nameOf(r.service)+' · '+translate(r.location),statusOf(r.status),...r.history.map(h=>h.created+' UTC · '+statusOf(h.status))].join('\n')
 })
 else if(Object.hasOwn(kinds,k))show(kinds[k],field(t('Name','नाम'),'name')+details+(k==='donor'?blood(false):'')+consent('consent'),send,async(data,out,form)=>{
   await api('register',{...data,kind:k,consent:true})
   form.reset()
   out.textContent=t('Registration received for review.','पंजीकरण समीक्षा के लिए प्राप्त हुआ।')
 })
 else if(modal.open)modal.close()
 if(k==='track')panel.querySelector('[name=token]').value=nextToken
 nextToken=''
}
$('#close').onclick=()=>modal.close()
modal.onclose=()=>{if(!modal.open&&!['#services','#contact','#main','#about'].includes(location.hash))history.replaceState(null,'',location.pathname)}
window.addEventListener('hashchange',route)
route()
