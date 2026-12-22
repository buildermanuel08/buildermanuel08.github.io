'use strict';
const C=BP,$=id=>document.getElementById(id),clone=x=>JSON.parse(JSON.stringify(x)),LS='BiblePresenter.v3.';
const def={theme:'regular',bg:'royal',font:'Noto Sans Tamil',textColor:'#ffffff',refColor:'#ffffff',size:52,sizeMode:'px',align:'center',left:7,top:8,width:86,height:84,transition:'fade',duration:400,allowReducedMotion:false,slots:[''],englishEdition:''};
const transitionNames=Object.freeze({cut:'Cut',fade:'Fade',geometric:'Geometric',glitch:'Glitch',slide:'Slide',wipe:'Wipe',zoom:'Zoom',rise:'Rise'});
const BUILD='github-bibles-4';
const reducedMotion=()=>typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const normalizeDuration=value=>Math.min(3000,Math.max(100,Math.round((Number(value)||400)/50)*50));
const themeNames={regular:'Regular',english:'English Regular',dual:'Dual Language',chroma:'Regular Chroma',diagonal:'Straight Divided Chroma Key',frame:'Frame Chroma Key'};
const builtins={};
const publicEditionOrder=['ta1957','web','asv','hi1911'];
const primaryEditionOrder=['ta','ta1957','niv','esv','web','asv','hi','hi1911'];
const publicEditionIds=new Set(publicEditionOrder);
function editionIDs(){return Object.keys(editions).sort((a,b)=>{const x=primaryEditionOrder.indexOf(a),y=primaryEditionOrder.indexOf(b);return (x<0?99:x)-(y<0?99:y)})}
// Versioned manifest is included in the app so a stale or failed manifest request cannot hide a language.
const PUBLIC_SPECS=[{"id":"ta1957","language":"Tamil","name":"Old Version (1957)","source":"The Free Bible Foundation; historical 1871 Union Version, 1957 printing","chunks":31,"entries":31102,"chapters":1189,"blank":0},{"id":"web","language":"English","name":"World English Bible (WEB)","source":"eBible.org; public domain","entries":31103,"chapters":1189,"blank":5,"chunks":20},{"id":"hi1911","language":"Hindi","name":"Hindi Holy Bible (1911)","source":"HenryJFoster/public-domain-bible-translations; source-labeled 1911","chunks":25,"entries":31121,"chapters":1189,"blank":0},{"id":"asv","language":"English","name":"American Standard Version (ASV)","source":"American Standard Version (1901)","chunks":10,"entries":31102,"chapters":1189,"blank":0}];
const PUBLIC_CACHE='bible-presenter-public-v4';
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function checkPublicEdition(spec,books){
 const report=C.validate(books);
 if(report.issues.length||report.chapters!==spec.chapters||report.count!==spec.entries)throw Error(spec.name+' failed structural validation');
 return {meta:{...spec,blank:report.blanks},books};
}
async function fetchBiblePart(spec,index){
 const path='data/'+spec.id+'-'+String(index).padStart(2,'0')+'.json?v=4';
 let last;
 for(let attempt=0;attempt<3;attempt++){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),25000);
  try{
   const response=await fetch(path,{signal:controller.signal,cache:attempt?'reload':'default'});
   if(!response.ok)throw Error('HTTP '+response.status);
   const part=await response.json();
   if(!Array.isArray(part)||!part.length)throw Error('Empty or invalid Bible chunk');
   return part;
  }catch(e){last=e}finally{clearTimeout(timer)}
  if(attempt<2)await delay(300*(attempt+1));
 }
 throw Error(spec.name+' part '+(index+1)+' could not load: '+last?.message);
}
async function loadPublicBibles(){
 let cache=null;try{if('caches' in window)cache=await caches.open(PUBLIC_CACHE)}catch(e){console.warn('Bible cache unavailable',e)}
 const errors=[];
 // Tamil first, then English and Hindi; at most six requests at any moment.
 for(const spec of PUBLIC_SPECS){
  if(editions[spec.id])continue;
  let cached=null,key=new URL('data/validated-v4/'+spec.id+'.json',location.href).href;
  try{if(cache){const hit=await cache.match(key);if(hit)cached=checkPublicEdition(spec,await hit.json())}}catch(e){console.warn('Refreshing invalid Bible cache',e);try{await cache?.delete(key)}catch{}}
  if(cached){editions[spec.id]=cached;editionsMeta[spec.id]=cached.meta;continue}
  try{
   const parts=new Array(spec.chunks);let done=0;
   msg('Loading '+spec.language+' · '+spec.name+' (0/'+spec.chunks+')…');
   for(let start=0;start<spec.chunks;start+=6){
    const batch=await Promise.allSettled(Array.from({length:Math.min(6,spec.chunks-start)},(_,offset)=>fetchBiblePart(spec,start+offset).then(part=>{parts[start+offset]=part;done++;msg('Loading '+spec.language+' · '+spec.name+' ('+done+'/'+spec.chunks+')…')})));
    const failed=batch.find(r=>r.status==='rejected');if(failed)throw failed.reason;
   }
   const edition=checkPublicEdition(spec,parts.flat());
   editions[spec.id]=edition;editionsMeta[spec.id]=edition.meta;
   if(cache)try{await cache.put(key,new Response(JSON.stringify(edition.books),{headers:{'Content-Type':'application/json'}}))}catch(e){console.warn('Bible cache could not be saved',e)}
  }catch(e){errors.push(spec.language+' · '+spec.name);console.error(e)}
 }
 return errors;
}
function publicBibleStatus(errors=[]){
 const langs=new Set(Object.values(editionsMeta).map(m=>m.language));
 $('retryBibles').hidden=!errors.length;
 msg((langs.size?langs.size+' languages · '+Object.keys(editions).length+' Bible editions':'No Bible editions loaded')+(errors.length?' · Download incomplete: '+errors.join(', ')+'. Retry missing Bibles.':''),!!errors.length);
}
async function retryMissingBibles(){
 const button=$('retryBibles');button.disabled=true;
 try{
  const errors=await loadPublicBibles();
  if(!editions[active]&&editionIDs().length){active=editionIDs()[0];settings.slots=[active];normalizeLanguageTheme();save();browse(42,1)}
  updateEditionList();syncSettings();
  if(PUBLIC_SPECS.every(spec=>editions[spec.id]))write('multilingualRollout',true);
  publicBibleStatus(errors);
 }catch(e){console.error(e);publicBibleStatus(PUBLIC_SPECS.filter(spec=>!editions[spec.id]).map(spec=>spec.language+' · '+spec.name))}
 finally{button.disabled=false}
}
const gradient={
royal:['Royal Velvet','#4A00E0','#8E2DE2'], burgundy:['Burgundy Wine','#870000','#190A05'], sapphire:['Midnight Sapphire','#071B52','#315FCB'], emerald:['Emerald Silk','#003D32','#168C72'], crimson:['Crimson Ember','#380512','#C52339'], amethyst:['Amethyst Glow','#241048','#9C40BB'], ocean:['Deep Ocean','#03283B','#087EA4'], rosewood:['Rosewood','#3E0E28','#A42C62'], copper:['Copper Dusk','#36130C','#B6572B'], indigo:['Indigo Night','#110A42','#5046C4'], teal:['Teal Lagoon','#00383E','#159D9B'], plum:['Plum Majesty','#250B2B','#762F82'], ruby:['Ruby Noir','#17080D','#9D153E'], cobalt:['Cobalt Dream','#071B60','#185DD8'], forest:['Forest Jewel','#071F18','#358154'], flame:['Violet Flame','#320068','#AF28D9'], gold:['Golden Espresso','#20130A','#9B7029'], cherry:['Cherry Velvet','#3D0520','#C02B5C'], midnight:['Arctic Navy','#06182E','#24758B'], scarlet:['Sunset Garnet','#4B0915','#D46235'], violet:['Violet Sunset','#210549','#810ac5']};
const fontChoices=['auto','Noto Sans Tamil','Noto Serif Tamil','Georgia','Catamaran','Mukta Malar','Hind Madurai','Arima','Latha','Vijaya','Nirmala UI','Arial','custom'];
const bookAbbr="Gen|Exo|Lev|Num|Deut|Josh|Jdg|Ruth|1 Sam|2 Sam|1 Kgs|2 Kgs|1 Chr|2 Chr|Ezra|Neh|Est|Job|Ps|Prov|Eccl|Song|Isa|Jer|Lam|Ezek|Dan|Hos|Joel|Amos|Obad|Jonah|Mic|Nah|Hab|Zeph|Hag|Zech|Mal|Matt|Mk|Lk|Jhn|Acts|Rom|1 Cor|2 Cor|Gal|Eph|Phil|Col|1 Thess|2 Thess|1 Tim|2 Tim|Titus|Phlm|Heb|Jas|1 Pet|2 Pet|1 Jhn|2 Jhn|3 Jhn|Jude|Rev".split('|');
const themeDescriptions={regular:'Default verse text · larger bold reference',english:'English verse and reference',dual:'Tamil on top · English below',chroma:'Original green camera area · reference above verse',diagonal:'Diagonal white divider · green camera area on the left',frame:'Framed green camera window · verse on the right'};

let editions={},media={},editionsMeta={...builtins},db,settings=read('settings',def),edits=read('edits',{}),templates=read('templates',{}),active=read('active',''),selected=null,rows=[],live=read('live',null),draft=[],enterToken=null,popup=null,seq=0,renderSeq=new WeakMap(),customFontLoaded=false,ready=false;
function read(k,f){try{return JSON.parse(localStorage.getItem(LS+k))??clone(f)}catch{return clone(f)}}
function write(k,v){try{localStorage.setItem(LS+k,JSON.stringify(v));return true}catch(e){console.warn('Storage unavailable',e);return false}}
function save(){write('settings',settings);write('edits',edits);write('templates',templates);write('active',active)}
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function options(node,items,val){node.replaceChildren(...items.map(([v,t])=>{let o=el('option','',t);o.value=v;return o}));if(items.some(a=>a[0]===String(val)))node.value=String(val)}
function msg(t,error=false){$('message').textContent=t;$('message').classList.toggle('error',error)}
function editionName(id){return labelMeta(id)}
function labelMeta(id){const m=editionsMeta[id];return m?m.language+' · '+m.name:'Edition unavailable'}
function loadDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open('BiblePresenter.local',1);req.onupgradeneeded=()=>{let a=req.result;for(let k of ['editions','media','fonts'])a.createObjectStore(k)};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
function dbGetAll(store){return new Promise((resolve,reject)=>{let r=db.transaction(store).objectStore(store).getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
function dbGet(store,key){return new Promise((resolve,reject)=>{let r=db.transaction(store).objectStore(store).get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
function dbPut(store,key,val){return new Promise((resolve,reject)=>{let t=db.transaction(store,'readwrite');t.objectStore(store).put(val,key);t.oncomplete=resolve;t.onerror=()=>reject(t.error)})}
async function fontLoad(){if(!db)return;try{let f=await dbGet('fonts','custom');if(f){let face=new FontFace('PresenterCustom',await f.arrayBuffer());await face.load();document.fonts.add(face);customFontLoaded=true}}catch(e){console.warn(e)}}
let bc;try{bc=new BroadcastChannel('BiblePresenter.output.v3')}catch{}
function notifyLive(state){live=state;write('live',state);bc?.postMessage({type:'live',state});try{popup?.postMessage({type:'live',state},location.origin)}catch{}updateLiveStatus()}
function updateLiveStatus(){if(!$('liveRef'))return;$('liveRef').textContent=live?.blocks?.length?(live.blocks[0].reference||live.anchorRef):'Background only';$('liveDot').style.background=live?.blocks?.length?'#a8d91c':'#c8badb';$('connection').textContent=popup&&!popup.closed?'Output window open':'Local edits & templates saved';if(!document.body.classList.contains('output'))markRows()}
function safeSettings(s){let a={...def,...(s&&typeof s==='object'?s:{})};a.theme=themeNames[a.theme]?a.theme:'regular';a.bg=typeof a.bg==='string'?a.bg:'royal';a.font=fontChoices.includes(a.font)?a.font:'Noto Sans Tamil';a.textColor=/^#[0-9a-f]{6}$/i.test(a.textColor)?a.textColor:'#ffffff';a.refColor=/^#[0-9a-f]{6}$/i.test(a.refColor)?a.refColor:'#ffffff';a.size=Math.min(120,Math.max(20,Number(s?.sizeMode==='px'||!s?.size?s?.size:(s.size*52/100))||52));a.sizeMode='px';a.align=['center','left','right'].includes(a.align)?a.align:'center';for(let k of ['left','top','width','height'])a[k]=Math.min(100,Math.max(k==='width'||k==='height'?10:0,Number(a[k])||0));a.transition=Object.prototype.hasOwnProperty.call(transitionNames,a.transition)?a.transition:'fade';a.duration=normalizeDuration(a.duration);a.allowReducedMotion=a.allowReducedMotion===true;a.slots=Array.isArray(a.slots)?a.slots.filter(x=>typeof x==='string').slice(0,3):[''];if(!a.slots.length)a.slots=[''];return a}
settings=safeSettings(settings);
function bgGradient(id){return gradient[id]||null}
function gradientNode(id){let d=el('div','motion-gradient'+(id==='violet'?' violet-sunset':''));let g=gradient[id];if(g){d.style.setProperty('--start',g[1]);d.style.setProperty('--end',g[2])}return d}
function getMedia(id){return media[id]}
async function mediaRecord(id){if(media[id])return media[id];if(db){let item=await dbGet('media',id);if(item){media[id]=item;return item}}return null}
function isChroma(th){return ['chroma','diagonal','frame'].includes(th)}
function slideBlocks(anchor=selected,source=active){if(!anchor)return [];return settings.slots.map(id=>{
 let edition=editions[id],m=editionsMeta[id],refs=C.mapped(source,id,anchor),items=refs.map(r=>{let orig=C.get(edition,r),k=C.key(id,r);return {r,orig,text:Object.prototype.hasOwnProperty.call(edits,k)?edits[k]:orig,key:k}});
 let language=m?.language??'English';let first=refs[0],last=refs[refs.length-1],reference=C.ref(first,language)+(refs.length>1?'–'+last.v:'')+(language==='English'&&m?.name?' · '+m.name:'');
 let available=items.some(x=>x.text&&x.text.trim());let text=items.map(x=>x.text?.trim()?x.text:'[Verse unavailable in this edition]').join(' ');
 return {id,language,version:m?.name??'Missing edition',reference,text,available,items};
})}
function snap(clear=false,anchor=selected,source=active){let r=anchor?{b:anchor.b,c:anchor.c,v:anchor.v}:null,blocks=clear?[]:slideBlocks(r,source);return {settings:clone(settings),blocks:blocks.map(({items,...b})=>b),anchor:r,anchorEdition:source,anchorRef:r?C.ref(r,editionsMeta[source]?.language)+' · '+labelMeta(source):'',nonce:Date.now()+'-'+(++seq)}}
// Formatting and language choices apply to the previously presented reference, never the merely previewed reference.
function refreshLivePresentation(){if(!live?.blocks?.length){notifyLive(snap(true));return}let old=live,next=snap(false,old.anchor,old.anchorEdition);next.blocks=next.blocks.map(b=>old.blocks.find(x=>x.id===b.id&&x.reference===b.reference)||b);notifyLive(next)}
function refreshPresentation(){save();preview();refreshLivePresentation()}
// A single primary Bible version drives the library and the first slide block.
function switchActive(id){if(!editions[id])return false;let previous=active,old=selected,ref=old?C.mapped(previous,id,old)[0]:{b:42,c:1,v:1};active=id;enterToken=null;updateEditionList();browse(ref.b,ref.c,false);if(rows.length)select(rows.find(x=>x.v===ref.v)||rows[0]);else{selected=null;preview()}return true}
function normalizeLanguageTheme(){if(settings.theme==='english'&&(settings.slots.length!==1||editionsMeta[settings.slots[0]]?.language!=='English')){settings.theme='regular';settings.font='Noto Sans Tamil'}if(settings.theme==='dual'&&settings.slots.length===1){settings.theme='regular';settings.font='Noto Sans Tamil'}}
function applySlots(ids,changeLibrary=true){settings.slots=[...new Set(ids.filter(id=>editions[id]))].slice(0,3);if(!settings.slots.length)settings.slots=[editions[active]?active:Object.keys(editions)[0]||''];let english=settings.slots.find(x=>editionsMeta[x]?.language==='English');if(english)settings.englishEdition=english;normalizeLanguageTheme();if(changeLibrary&&editions[settings.slots[0]])switchActive(settings.slots[0]);syncSettings();refreshPresentation()}
function boxBounds(s){let left=s.left,top=s.top,w=s.width,h=s.height;if(isChroma(s.theme)){left=Math.max(54,left);w=Math.min(w,98-left)}else w=Math.min(w,100-left);h=Math.min(h,100-top);return {left,top,w:Math.max(1,w),h:Math.max(1,h)}}
function makeStage(stage){if(stage.querySelector('.background'))return;stage.append(el('div','background'),el('div','camera'),el('div','cameraFade'),el('div','verses'));new ResizeObserver(()=>fit(stage)).observe(stage);document.fonts?.ready.then(()=>fit(stage));document.fonts?.addEventListener('loadingdone',()=>fit(stage))}
function fontFor(s,b){if(s.font==='custom'&&customFontLoaded)return 'PresenterCustom, sans-serif';if(b.language==='English'&&s.slots.length>1)return 'Georgia, "Times New Roman", serif';if(b.language==='Hindi')return '"Noto Sans Devanagari", "Nirmala UI", sans-serif';if(s.font!=='auto'&&s.font!=='custom')return '"'+s.font+'", "Noto Sans Tamil", sans-serif';if(b.language==='Tamil')return '"Noto Sans Tamil", "Noto Sans Tamil", sans-serif';return 'system-ui,sans-serif'}
// CSS keyframes work in both the main browser and separate output (including older browsers).
// Restart on every presentation, cancel cleanly on rapid changes, and never animate media/chroma.
function stopTextTransition(stage){
 const running=stage._textTransition;if(!running)return;
 stage._textTransition=null;
 clearTimeout(running.timer);
 running.layer.removeEventListener('animationend',running.finish);
 running.layer.style.removeProperty('animation');
 running.layer.style.removeProperty('-webkit-animation');
 running.layer.style.removeProperty('z-index');
 running.outgoing?.remove();
}
function canAnimateText(effect,allowReducedMotion){
 return effect!=='cut'&&Object.prototype.hasOwnProperty.call(transitionNames,effect)&&(!reducedMotion()||allowReducedMotion);
}
function sameSlideText(a,b){
 return !!a&&!!b&&a.length===b.length&&a.every((old,i)=>old.id===b[i].id&&old.reference===b[i].reference&&old.text===b[i].text);
}
function playTextTransition(stage,layer,outgoing,effect,duration){
 const name='bp-enter-'+effect,exitName='bp-exit-'+effect;
 const easing=effect==='glitch'?'linear':'cubic-bezier(.2,.65,.25,1)';
 const animation=key=>key+' '+duration+'ms '+easing+' both';
 const running={layer,outgoing,timer:null,finish:null};stage._textTransition=running;
 running.finish=e=>{if(e.target===layer&&e.animationName===name&&stage._textTransition===running)stopTextTransition(stage)};
 layer.addEventListener('animationend',running.finish);
 if(outgoing){
  outgoing.classList.add('transition-outgoing');outgoing.setAttribute('aria-hidden','true');
  outgoing.style.removeProperty('animation');outgoing.style.removeProperty('-webkit-animation');
  stage.append(outgoing);
  outgoing.style.animation=animation(exitName);
 }
 layer.style.zIndex='4';
 // The reflow separates cancellation and re-application, even for repeated effect previews.
 void layer.offsetWidth;
 layer.style.animation=animation(name);
 running.timer=setTimeout(()=>{if(stage._textTransition===running)stopTextTransition(stage)},duration+150);
}
async function render(stage,state,animate=false,sample=false){if(!state)state={settings,blocks:[]};let s=safeSettings(state.settings);makeStage(stage);let bg=stage.querySelector('.background'),ca=stage.querySelector('.camera'),cf=stage.querySelector('.cameraFade'),layer=stage.querySelector('.verses');
 stopTextTransition(stage);layer.classList.remove('fade');
 const animateText=animate&&state.blocks?.length&&canAnimateText(s.transition,s.allowReducedMotion),outgoing=animateText&&!sample&&layer.childElementCount&&!sameSlideText(stage._state?.blocks,state.blocks)?layer.cloneNode(true):null;
 stage.classList.toggle('transparent',s.bg==='transparent');
 if(stage.dataset.bg!==s.bg){stage.dataset.bg=s.bg;let id=s.bg,token=(renderSeq.get(stage)||0)+1;renderSeq.set(stage,token);let old=bg.dataset.url;if(old)URL.revokeObjectURL(old);delete bg.dataset.url;bg.replaceChildren();let g=bgGradient(id);if(g){bg.append(gradientNode(id))}else if(id!=='black'&&id!=='transparent'){mediaRecord(id).then(m=>{if(renderSeq.get(stage)!==token)return;if(m){let url=URL.createObjectURL(m.blob);bg.dataset.url=url;let e=el(m.type.startsWith('video/')?'video':'img',id==='serve'?'motion':'');e.src=url;if(e.tagName==='VIDEO'){e.autoplay=true;e.loop=true;e.muted=true;e.playsInline=true;e.play().catch(()=>{})}else e.alt='';bg.append(e)}else if(id==='serve'){let d=el('img','motion');d.src='assets/serve-god-motion.webp';d.alt='';bg.append(d)}}).catch(console.warn)}}
 let chroma=isChroma(s.theme);ca.hidden=cf.hidden=!chroma;ca.className='camera '+s.theme;cf.className='cameraFade '+s.theme;
 let bnd=boxBounds(s);Object.assign(layer.style,{left:bnd.left+'%',top:bnd.top+'%',width:bnd.w+'%',height:bnd.h+'%',right:'auto',bottom:'auto',textAlign:s.align});
 layer.classList.toggle('chroma-verses',chroma);layer.replaceChildren();for(let b of state.blocks||[]){let block=el('div','verseBlock'),v=el('div','verseText'+(chroma?' chromaText':'')+(!b.available?' missingText':''),b.text),r=el('div','verseReference'+(chroma?' chromaRef':''),b.reference);block.style.fontFamily=fontFor(s,b);v.style.color=s.textColor;r.style.color=chroma?(s.refColor==='#ffffff'?'#ffdb60':s.refColor):s.refColor;if(chroma){r.style.fontFamily=b.language==='Hindi'?'"Catamaran", "Noto Sans Devanagari", sans-serif':'Catamaran, "Noto Sans Tamil", sans-serif';block.append(r,v)}else block.append(v,r);layer.append(block)}stage._state={settings:s,blocks:state.blocks||[]};fit(stage);if(animateText)playTextTransition(stage,layer,outgoing,s.transition,s.duration);}
function fit(stage){let state=stage._state;if(!state)return;let s=state.settings,layer=stage.querySelector('.verses'),w=stage.clientWidth;if(!w||!layer.clientHeight||!state.blocks.length)return;let chroma=isChroma(s.theme),count=state.blocks.length;let max=w*(s.size/1280)*(count===1?1:count===2?.78:.65);
 const blocks=[...layer.children];const apply=n=>{for(let block of blocks){let v=block.querySelector('.verseText'),r=block.querySelector('.verseReference');v.style.fontSize=n+'px';let refSize=n*(chroma?2.25:.8);r.style.fontSize=refSize+'px';if(chroma){for(let i=0;i<30&&r.scrollWidth>block.clientWidth;i++){refSize*=.96;r.style.fontSize=refSize+'px'}}}return layer.scrollHeight<=layer.clientHeight+1&&layer.scrollWidth<=layer.clientWidth+1&&blocks.every(b=>b.scrollWidth<=b.clientWidth+1)};
 layer.style.justifyContent='flex-start';let lo=2,hi=Math.max(2,max);for(let i=0;i<13;i++){let mid=(lo+hi)/2;if(apply(mid))lo=mid;else hi=mid}apply(lo);layer.style.justifyContent='center';}
function preview(animate=false){if(!selected){$('previewTransition').disabled=true;$('previewRef').textContent='Select a verse';render($('previewStage'),{settings,blocks:[]});$('present').disabled=true;return}$('previewRef').textContent=C.ref(selected,editionsMeta[active]?.language)+' · '+labelMeta(active);$('present').disabled=false;$('previewTransition').disabled=false;render($('previewStage'),snap(),animate);let warning=[];for(let id of settings.slots){if(id===active||!editions[id])continue;let a=editions[active]?.books[selected.b]?.[selected.c-1]?.length,b=editions[id]?.books[selected.b]?.[selected.c-1]?.length;if(a!==b&&!(selected.b===63&&selected.c===1))warning.push(labelMeta(id)+' chapter numbering differs')}let e=$('versification');e.hidden=!warning.length;e.textContent=warning.length?'Check matching passage: '+warning.join('; ')+'. Explicit verse references shown; not a verified cross-edition mapping.':'';updateEditor();markRows()}
function markRows(){for(let e of $('results').children){if(!e.dataset.ref)continue;let k=e.dataset.ref;e.classList.toggle('selected',selected&&k===C.key(active,selected));e.classList.toggle('live',!!(live?.blocks?.length&&live.anchor&&C.mapped(live.anchorEdition,active,live.anchor).some(r=>k===C.key(active,r))))}}
function revealSelection(){let c=document.querySelector('.center'),e=$('results').querySelector('.selected');if(e&&c){let r=e.getBoundingClientRect(),t=c.getBoundingClientRect();if(r.top<t.top+65||r.bottom>t.bottom)c.scrollTop+=r.top-t.top-65}}
function select(r){selected={b:r.b,c:r.c,v:r.v};enterToken=null;preview(true)}
function showRows(list,title){rows=list;$('resultTitle').textContent=title;$('resultCount').textContent=' · '+list.length+' '+(list.length===1?'verse slide':'verse slides');let container=$('results');container.replaceChildren();if(!list.length){container.append(el('div','empty','No matching verses.'));return}let frag=document.createDocumentFragment();for(let r of list){let text=r.text?.trim()||'Verse unavailable',chars=Array.from(text);let btn=el('button','verse-card'),n=el('span','number',title==='Text search'?C.en[r.b]+' '+r.c+':'+r.v:r.c+':'+r.v),t=el('span','verse-snippet'+(r.text?.trim()?'':' missing'),r.text?.trim()?chars.slice(0,120).join('')+'…':text);btn.dataset.ref=C.key(active,r);btn.append(n,t);btn.addEventListener('click',()=>select(r));btn.addEventListener('dblclick',()=>{select(r);present()});frag.append(btn)}container.append(frag);markRows()}
function browse(b=0,c=1,pick=true){let ed=editions[active];if(!ed){showRows([],'Verses');return};options($('book'),C.en.map((n,i)=>[String(i),(C.names[ed.meta.language]??C.en)[i]+' · '+bookAbbr[i]]),b);renderBooks(b);let book=ed.books[b];if(!book?.length)return;options($('chapter'),book.map((v,i)=>[String(i+1),'Chapter '+(i+1)]),c);let l=C.chapter(ed,b,c);showRows(l,(C.names[ed.meta.language]||C.en)[b]+' '+c);if(pick&&l.length)select(l[0]);}
function renderBooks(current){let ed=editions[active];if(!ed)return;let list=$('booklist');list.replaceChildren(...C.en.map((n,i)=>{let b=el('button',i===current?'active':'',(C.names[ed.meta.language]||C.en)[i]+' · '+bookAbbr[i]);b.onclick=()=>{enterToken=null;browse(i,1);document.querySelector('.center').scrollTop=0};return b}))}
function findSearch(){let q=$('query').value.trim();if(!q){browse(Number($('book').value),Number($('chapter').value));return}let p=C.parse(q);if(p){if(p.invalid){msg('Book not recognized. Try a full book name or abbreviation.',true);return null}let ch=C.chapter(editions[active],p.b,p.c);if(!ch.length){msg('Chapter not found in this edition.',true);return null}let r=p.v===null?ch[0]:ch.find(x=>x.v===p.v);if(!r){msg('Verse number not found in this edition.',true);return null}browse(p.b,p.c,false);select(r);revealSelection();msg(C.ref(r,editionsMeta[active].language)+' · Press Enter again to present');return r}let needle=q.normalize('NFC').toLocaleLowerCase(),res=[];let ed=editions[active];for(let b=0;b<ed.books.length&&res.length<250;b++)for(let c=0;c<ed.books[b].length&&res.length<250;c++)for(let [v,t] of ed.books[b][c])if(t.normalize('NFC').toLocaleLowerCase().includes(needle)){res.push({b,c:c+1,v,text:t});if(res.length>=250)break}showRows(res,'Text search');if(res.length){select(res[0]);msg(res.length+(res.length===250?'+':'')+' matches · Press Enter again to present preview');return res[0]}msg('No matching text in this edition.',true);return null}
function present(){if(!selected)return;notifyLive({...snap(),action:'present'});msg('Sent to live output · '+transitionNames[settings.transition]+(settings.transition==='cut'?'':' · '+settings.duration+' ms'))}
function move(delta){if(!selected)return;let i=rows.findIndex(r=>r.b===selected.b&&r.c===selected.c&&r.v===selected.v),n=rows[i+delta];if(!n){let b=selected.b,c=selected.c+delta;if(c<1){b--;if(b<0)return;c=editions[active].books[b].length}if(c>editions[active].books[b].length){b++;if(b>=66)return;c=1}browse(b,c,false);n=delta>0?rows[0]:rows.at(-1)}if(n){select(n);revealSelection()}}
function updateEditionList(){
 const ids=editionIDs(),has=ids.length>0;
 options($('edition'),has?ids.map(id=>[id,editionName(id)]):[['','Import a Bible edition first']],active);
 let nodes=ids.map(id=>{let m=editionsMeta[id],e=el('div','editionRow');e.append(el('strong','',m.language+' · '+m.name),el('span','',publicEditionIds.has(id)?'Built in · public domain':'Ready · local'));return e});
 $('editionsList').replaceChildren(...nodes);
 for(let k of ['edition','query','book','chapter','mode','apply','previous','next'])$(k).disabled=!has;
 for(let o of $('mode').options)o.disabled=Number(o.value)>Math.max(1,ids.length);
}
function slotsUI(){
 const ids=editionIDs(),n=Math.min(3,ids.length,Number($('mode').value)||1);
 if(!n){$('positions').replaceChildren(el('p','muted','Import a Bible JSON to enable slide languages.'));return}
 draft=[...new Set(draft.filter(id=>ids.includes(id)))].slice(0,n);
 if(!draft.length&&ids.includes(active))draft.push(active);
 for(let lang of ['Tamil','English','Hindi'])if(draft.length<n&&!draft.some(id=>editionsMeta[id]?.language===lang)){let id=ids.find(id=>editionsMeta[id]?.language===lang);if(id)draft.push(id)}
 for(let id of ids)if(draft.length<n&&!draft.includes(id))draft.push(id);
 const items=[];
 for(let i=0;i<n;i++){let id=draft[i],m=editionsMeta[id],langs=[...new Set(ids.map(id=>editionsMeta[id].language))],a=el('div','position'),sl=el('select'),sv=el('select');
 sl.setAttribute('aria-label','Language '+(i+1));sv.setAttribute('aria-label','Bible version '+(i+1));
 options(sl,langs.map(x=>[x,x]),m.language);
 let update=()=>{let list=ids.filter(id=>editionsMeta[id].language===sl.value);options(sv,list.map(id=>[id,editionsMeta[id].name]),draft[i]);draft[i]=sv.value};
 update();sl.onchange=update;sv.onchange=()=>draft[i]=sv.value;a.append(sl,sv);items.push(a)}
 $('positions').replaceChildren(...items)
}
function themeUI(){let frag=document.createDocumentFragment();for(let [id,name] of Object.entries(themeNames)){let b=el('button','tile'+(settings.theme===id?' active':''));b.append(el('span','',name),el('small','',themeDescriptions[id]));b.disabled=!ready;b.onclick=()=>setTheme(id);frag.append(b)}$('themes').replaceChildren(frag)}
function setTheme(id){if(id==='english'&&!Object.values(editionsMeta).some(m=>m.language==='English')){msg('Import an English Bible to use this theme.',true);$('languagePanel').open=$('importPanel').open=true;return}if(id==='dual'&&!['Tamil','English'].every(lang=>Object.values(editionsMeta).some(m=>m.language===lang))){msg('Import Tamil and English Bible editions to use this theme.',true);$('languagePanel').open=$('importPanel').open=true;return}settings.theme=id;settings.font=id==='english'?'Georgia':'Noto Sans Tamil';settings.align='center';settings.top=8;settings.height=84;settings.size=52;let english=settings.slots.find(x=>editionsMeta[x]?.language==='English')||editionIDs().find(x=>editionsMeta[x].language==='English'), tamil=editionIDs().find(x=>editionsMeta[x].language==='Tamil');if(isChroma(id)){settings.size=38;settings.left=54;settings.width=44;settings.top=6;settings.height=85;settings.refColor='#ffdb60'}else{settings.left=7;settings.width=86;settings.refColor='#ffffff'}let slots=id==='english'?[english]:id==='dual'?[tamil,english]:[active];applySlots(slots);msg(themeNames[settings.theme]+' applied to preview and output.')}

function mediaUI(){let transparent=$('transparentBg');transparent.classList.toggle('active',settings.bg==='transparent');transparent.onclick=()=>{settings.bg='transparent';mediaUI();refreshPresentation()};let arr=[['serve','Serve God · Motion'],...Object.entries(gradient).map(([id,g])=>[id,g[0]]),['black','Black'],...Object.values(media).filter(m=>m.id!=='serve').map(m=>[m.id,m.name])];let frag=document.createDocumentFragment();for(let [id,name] of arr){let b=el('button','tile'+(settings.bg===id?' active':'')),t=el('div','thumb');b.title=name;b.setAttribute('aria-label',name);if(gradient[id])t.append(gradientNode(id));else if(id==='transparent')t.style.backgroundImage='repeating-conic-gradient(#667785 0% 25%,#354454 0% 50%)';else if(media[id]){let m=media[id],e=el(m.type.startsWith('video/')?'video':'img');e.src=URL.createObjectURL(m.blob);e.onload=()=>URL.revokeObjectURL(e.src);e.onloadeddata=()=>URL.revokeObjectURL(e.src);e.muted=true;t.append(e)}else if(id==='serve'){let e=el('img');e.src='assets/serve-god-motion.webp';e.alt='';t.append(e)}else t.style.background='#000';b.append(t,el('span','caption',name));b.onclick=()=>{settings.bg=id;mediaUI();refreshPresentation()};frag.append(b)}$('media').replaceChildren(frag)}
function updateEditor(){let blocks=slideBlocks(),prev=$('editSelect').value,items=[];for(let b of blocks)for(let i of b.items)items.push([i.key,labelMeta(b.id)+' · '+C.ref(i.r,b.language)]);options($('editSelect'),items,prev);$('editSelectLabel').hidden=items.length<=1;loadEdit()}
function loadEdit(){let id=$('editSelect').value,item=slideBlocks().flatMap(x=>x.items).find(x=>x.key===id);$('editText').value=item?.text??'';$('saveEdit').disabled=!item;$('restoreEdit').disabled=!item}
function syncTransitionUI(){
 const cut=settings.transition==='cut',name=transitionNames[settings.transition];
 $('transition').value=settings.transition;$('duration').value=String(settings.duration);$('durationMs').value=String(settings.duration);
 $('duration').disabled=$('durationMs').disabled=cut;
 $('duration').setAttribute('aria-valuetext',settings.duration+' milliseconds');
 $('transitionStatus').textContent=name+(cut?' · Instant':' · '+(settings.duration/1000).toFixed(2).replace(/0$/,'').replace(/\.0$/,'')+' s');
 const reduced=reducedMotion(),blocked=reduced&&!settings.allowReducedMotion&&!cut;
 $('motionPreference').hidden=!reduced;$('allowReducedMotion').checked=settings.allowReducedMotion;
 $('transitionNote').textContent=blocked?'Device Reduce Motion is enabled; text uses Cut unless you enable animation for this app.':'Effects play when you select a verse and when you present it.';
 $('previewTransition').disabled=!selected;
 if(blocked)$('transitionStatus').textContent=name+' · Motion off';
}
function sampleTransition(){if(selected)render($('previewStage'),snap(),true,true)}
function setTransition(effect,duration,sample=false){settings=safeSettings({...settings,transition:effect,duration});save();syncTransitionUI();if(sample)sampleTransition()}
function toggleTransition(open){
 $('transitionPanel').hidden=!open;$('transitionToggle').setAttribute('aria-expanded',String(open));
 if(open)syncTransitionUI();
}
function syncSettings(){for(let k of ['font','textColor','refColor','size','align','left','top','width','height'])$(k).value=settings[k];syncTransitionUI();$('mode').value=String(settings.slots.length);draft=[...settings.slots];slotsUI();themeUI();mediaUI();options($('templates'),[['','Full screen'],...Object.keys(templates).map(t=>[t,t])],'')}
function download(name,data){let u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=el('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
async function initOperator(){
 makeStage($('previewStage'));msg('Loading Tamil, English and Hindi Bibles…');let publicErrors=[];const publicLoad=loadPublicBibles().then(e=>{publicErrors=e}).catch(e=>{publicErrors=['Built-in editions'];console.error(e)});try{db=await loadDB();for(let x of await dbGetAll('editions')){editions[x.meta.id]=x;editionsMeta[x.meta.id]=x.meta}for(let x of await dbGetAll('media'))media[x.id]=x;await fontLoad()}catch(e){msg('Browser storage unavailable. Imports may not persist.',true)}
 await publicLoad;updateEditionList();syncSettings();render($('previewStage'),{settings,blocks:[]});
 // Preserve imported editions and settings. Switch old WEB-only installations to the new Tamil default once.
 if(!read('multilingualRollout',false)&&!editions.ta&&editions.ta1957&&(active===''||active==='web')&&settings.slots.every(id=>!id||id==='web')){active='ta1957';settings.slots=[active];settings.englishEdition='web';}
 if(!editions[active])active=editionIDs()[0]||'';
 settings.slots=settings.slots.filter(id=>editions[id]);if(!settings.slots.length)settings.slots=[active];else active=settings.slots[0];
 if(editions.ta1957&&editions.hi1911&&editions.web&&editions.asv)write('multilingualRollout',true);
 normalizeLanguageTheme();ready=true;for(let k of ['clear','openOutput','transitionToggle'])$(k).disabled=false;
 save();updateEditionList();syncSettings();
 if(editions[active]){browse(42,1)}
 else{$('languagePanel').open=$('importPanel').open=true;$('results').replaceChildren(el('div','empty','No Bible downloaded yet. Retry missing Bibles or import a Bible version.'))}
 $('retryBibles').onclick=retryMissingBibles;publicBibleStatus(publicErrors);
 updateLiveStatus();
 $('edition').onchange=()=>{let id=$('edition').value,slots=[...settings.slots],i=slots.indexOf(id);if(i>0)[slots[0],slots[i]]=[slots[i],slots[0]];else slots[0]=id;applySlots(slots);msg('Bible version applied: '+labelMeta(active))};
 $('book').onchange=()=>{enterToken=null;browse(Number($('book').value),1)};$('chapter').onchange=()=>{enterToken=null;browse(Number($('book').value),Number($('chapter').value))};
 $('query').oninput=()=>enterToken=null;$('searchForm').onsubmit=e=>{e.preventDefault();if(!editions[active])return;let q=$('query').value.trim(),signature=q+'|'+active+'|'+(selected?C.key(active,selected):'');if(enterToken===signature&&selected){present();enterToken=null;return}let r=findSearch();if(r)enterToken=q+'|'+active+'|'+C.key(active,selected)};
 $('previous').onclick=()=>move(-1);$('next').onclick=()=>move(1);$('present').onclick=present;$('clear').onclick=()=>{notifyLive(snap(true));msg('Live verse cleared; selected background retained.');};
 $('openOutput').onclick=()=>{popup=window.open(location.pathname+'?output=1&build='+BUILD,'BiblePresenterOutput','popup,width=1280,height=720');if(!popup){msg('Allow pop-ups to open the live output window.',true);return}if(!live)notifyLive(snap(true));popup.focus();updateLiveStatus()};
 document.addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA','BUTTON'].includes(document.activeElement?.tagName)||document.activeElement?.isContentEditable||e.ctrlKey||e.altKey||e.metaKey)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}});
 $('mode').onchange=slotsUI;$('apply').onclick=()=>{applySlots(draft);msg('Slide languages applied to preview and output.')};
 for(let k of ['font','textColor','refColor','size','align','left','top','width','height'])$(k).oninput=()=>{settings=safeSettings({...settings,[k]:$(k).value});refreshPresentation()};
 $('transitionToggle').onclick=()=>toggleTransition($('transitionPanel').hidden);
 $('transition').onchange=()=>setTransition($('transition').value,settings.duration,true);
 $('duration').oninput=()=>setTransition(settings.transition,$('duration').value);
 $('duration').onchange=()=>setTransition(settings.transition,$('duration').value,true);
 $('durationMs').onchange=()=>setTransition(settings.transition,$('durationMs').value,true);
 $('previewTransition').onclick=sampleTransition;
 $('allowReducedMotion').onchange=()=>{settings.allowReducedMotion=$('allowReducedMotion').checked;save();syncTransitionUI();sampleTransition()};
 if(typeof window.matchMedia==='function'){const motionQuery=window.matchMedia('(prefers-reduced-motion: reduce)');const change=()=>{syncTransitionUI();if(reducedMotion()&&!settings.allowReducedMotion)stopTextTransition($('previewStage'))};if(motionQuery.addEventListener)motionQuery.addEventListener('change',change);else if(motionQuery.addListener)motionQuery.addListener(change)}

 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('transitionPanel').hidden){toggleTransition(false);$('transitionToggle').focus()}});

 $('editSelect').onchange=loadEdit;$('saveEdit').onclick=()=>{let id=$('editSelect').value;if(id){edits[id]=$('editText').value;save();preview();$('editInfo').textContent='Local edit saved; live slide unchanged.'}};$('restoreEdit').onclick=()=>{delete edits[$('editSelect').value];save();preview();$('editInfo').textContent='Original supplied verse restored on preview.'};
 async function uploadMedia(file,serve){if(!file||!db)return;try{let id=serve?'serve':'media-'+crypto.randomUUID(),m={id,name:serve?'Serve God · Motion':file.name,type:file.type,blob:file};await dbPut('media',id,m);media[id]=m;delete $('previewStage').dataset.bg;settings.bg=id;save();$('mediaInfo').textContent='Saved locally: '+m.name;mediaUI();refreshPresentation()}catch(e){$('mediaInfo').textContent='Could not save media: '+e.message}}
 $('mediaFile').onchange=e=>uploadMedia(e.target.files[0],false);$('serveFile').onchange=e=>uploadMedia(e.target.files[0],true);$('fontFile').onchange=async e=>{if(!e.target.files[0]||!db)return;try{let f=e.target.files[0];let face=new FontFace('PresenterCustom',await f.arrayBuffer());await face.load();await dbPut('fonts','custom',f);document.fonts.add(face);customFontLoaded=true;settings.font='custom';$('font').value='custom';refreshPresentation();msg('Custom Unicode font loaded.')}catch(err){msg('Font could not be loaded.',true)}};
 $('saveTemplate').onclick=()=>{let n=$('templateName').value.trim();if(!n){msg('Enter a template name.',true);return}templates[n]=clone(settings);save();options($('templates'),[['','Choose a template'],...Object.keys(templates).map(t=>[t,t])],n);msg('Template saved: '+n)};
 $('loadTemplate').onclick=()=>{let t=templates[$('templates').value]||(!$('templates').value?{...def,bg:settings.bg,slots:settings.slots}:null);if(t){settings=safeSettings(t);applySlots(settings.slots)}};
 $('exportSettings').onclick=()=>download('Bible-Presenter-settings.json',{schema:3,settings,edits,templates});
 $('settingsFile').onchange=async e=>{try{let d=JSON.parse(await e.target.files[0].text());if(d.schema!==3||!d.settings||typeof d.edits!=='object'||typeof d.templates!=='object')throw Error('Unsupported backup');settings=safeSettings(d.settings);edits=Object.fromEntries(Object.entries(d.edits).filter(([k,v])=>typeof v==='string'));templates=Object.fromEntries(Object.entries(d.templates).map(([k,v])=>[k,safeSettings(v)]));applySlots(settings.slots);msg('Settings imported. Re-import media and additional Bibles if missing.')}catch(err){msg('Backup import failed: '+err.message,true)}};
 

 $('restoreBibles').disabled=!db;
 $('restoreBibles').onclick=async()=>{const b=$('restoreBibles'),status=$('restoreStatus');b.disabled=true;status.textContent='Checking the backup locally…';
 try{if(!db)throw Error('Browser storage unavailable.');let items=await BPRestore.readBackup($('restoreFile').files[0]);
  await new Promise((resolve,reject)=>{const tx=db.transaction('editions','readwrite'),store=tx.objectStore('editions');for(const x of items)store.put(x,x.meta.id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Storage transaction aborted'));});
  for(const x of items){editions[x.meta.id]=x;editionsMeta[x.meta.id]=x.meta}
  active='ta';settings.englishEdition='niv';updateEditionList();applySlots(['ta']);browse(42,1);$('restoreFile').value='';status.textContent='All four original editions restored and saved on this device.';msg('Restored Tamil BSI, Hindi BSI, NIV and ESV.');$('restorePanel').open=false;
 }catch(e){status.textContent='Restore failed: '+e.message}finally{b.disabled=!db}};
 $('importBible').onclick=async()=>{let report=$('importReport');try{let f=$('importBibleFile').files[0],m=$('manifestFile').files[0],name=$('importName').value.trim();if(!f||!db)throw Error('Choose a JSON file and enable browser storage.');let raw=JSON.parse(await f.text()),manifest=m?JSON.parse(await m.text()):null;name=name||String(raw?.meta?.name||'').trim();if(!name)throw Error('Enter the Bible version name.');let lang=['Tamil','English','Hindi','Other'].includes(raw?.meta?.language)?raw.meta.language:$('importLanguage').value;let {books,report:r}=C.normalizeImport(raw,manifest);report.textContent=r.count+' entries · '+r.chapters+' chapters · '+r.blanks+' blank entries\n'+(r.issues.length?r.issues.slice(0,50).join('\n'):'No structural issues found.');if(r.issues.some(x=>/malformed|duplicate|out of order|missing chapters|empty chapter/.test(x)))throw Error('Resolve malformed or duplicate entries before import.');if(r.issues.length&&!confirm('This file has numbering gaps. Preserve the explicit references and import?'))return;let original=String(raw?.meta?.id||''),reserved={ta:'Tamil',hi:'Hindi',niv:'English',esv:'English'},id=reserved[original]===lang?original:'local-'+crypto.randomUUID(),meta={id,language:lang,name,entries:r.count,chapters:r.chapters,blank:r.blanks},x={meta,books};await dbPut('editions',id,x);editions[id]=x;editionsMeta[id]=meta;updateEditionList();applySlots([id]);$('importName').value='';$('importBibleFile').value='';$('manifestFile').value='';msg('Imported '+name+' · stored only in this browser')}catch(e){report.textContent+=(report.textContent?'\n':'')+'Import stopped: '+e.message}};
 $('importGuide').onclick=()=>download('Bible-Presenter-import-format.json',{instructions:['66 ordered canonical book slots. Chapters in order. Use explicitly numbered [verseNumber, verseText] pairs.','Alternatively use named books with chapters and verse objects {verse,text}.','For verse-string-only arrays provide separate numbering manifest with same 66-book chapter structure and explicit verse number arrays verified for your edition.'],example:{books:[[[[1,'Your supplied verse text']]]]}});
}
async function initOutput(){document.body.classList.add('output');$('output').hidden=false;makeStage($('liveStage'));try{db=await loadDB();await fontLoad()}catch{}let stage=$('liveStage'),receiveVersion=0,lastState=null,seen=new Set();async function receive(state,initial=false){
 if(!state||!state.settings||state.nonce&&seen.has(state.nonce))return;
 if(state.nonce){seen.add(state.nonce);if(seen.size>128)seen.delete(seen.values().next().value)}
 const version=++receiveVersion;
 if(state.settings.font==='custom'&&!customFontLoaded)await fontLoad();
 if(version!==receiveVersion)return;
 $('output').classList.toggle('transparent',state.settings.bg==='transparent');document.body.classList.toggle('transparent',state.settings.bg==='transparent');
 const changed=!!lastState&&!!state.blocks?.length&&!sameSlideText(lastState.blocks,state.blocks);
 const animate=state.action==='present'||(!initial&&!state.action&&changed);
 lastState=state;render(stage,state,animate);
}receive(read('live',{settings:def,blocks:[]}),true);bc?.addEventListener('message',e=>{if(e.data?.type==='live')receive(e.data.state)});window.addEventListener('storage',e=>{if(e.key===LS+'live'&&e.newValue)try{receive(JSON.parse(e.newValue))}catch{}});window.addEventListener('message',e=>{if(e.origin===location.origin&&e.data?.type==='live')receive(e.data.state)});$('fullscreen').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('output').requestFullscreen().catch(()=>{});window.addEventListener('keydown',e=>{if(e.key==='f'||e.key==='F')$('fullscreen').click()});}
AppAccess.ready.then(()=>{if(new URLSearchParams(location.search).has('output'))initOutput();else initOperator();});
