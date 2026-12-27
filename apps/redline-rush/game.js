const $=id=>document.getElementById(id),ctx=$('c').getContext('2d'),modes=['Endless','Career','Time trial','Rival duel','Two-way','Free drive','Pursuit'],routes=['Sunset Bay','Neon City','Alpine Pass','Canyon Run','Emerald Hills'],names=['Kaze S','Vector GT','Comet R','Pulse RS','Ion X','Apex V12','Tempest','Nova LM'],paints=['#ff3925','#ffae16','#00c9e3','#934aff','#e9f2ff','#6ee54b','#f14487','#435269']
let save=JSON.parse(localStorage.rrush||'null')||{cash:0,car:0,owned:[0],tune:{},paint:{},best:{},level:1,route:0},mode=0,state='home',keys={},g,ac,osc,gain,muted=false
function sync(){localStorage.rrush=JSON.stringify(save);$('cash').textContent='CR  '+save.cash.toLocaleString();$('mode').innerHTML='<small>'+routes[save.route].toUpperCase()+' · MODE</small>'+modes[mode].toUpperCase()+ (mode===1?' '+save.level:'');$('record').textContent='BEST  /  '+((save.best[mode]||0)/1000).toFixed(2)+' KM'}
function audio(){if(!ac&&window.AudioContext){ac=new AudioContext();osc=ac.createOscillator();gain=ac.createGain();gain.gain.value=0;osc.type='sawtooth';let low=ac.createBiquadFilter();low.frequency.value=470;osc.connect(low);low.connect(gain).connect(ac.destination);osc.start()}ac?.resume();$('sound').innerHTML='<svg viewBox="0 0 24 24"><path d="M3 9H7L12 4V20L7 15H3Z '+(muted?'M16 9L22 15M16 15L22 9':'M15 8Q19 12 15 16M18 5Q25 12 18 19')+'"/></svg>'}
$('sound').onclick=()=>{muted=!muted;audio()}
$('sound').innerHTML='<svg viewBox="0 0 24 24"><path d="M3 9H7L12 4V20L7 15H3Z M15 8Q19 12 15 16M18 5Q25 12 18 19"/></svg>'
function cycle(n){mode=(mode+n+7)%7;sync()}
function dialog(title,html){$('modal').hidden=false;$('box').innerHTML='<h2>'+title+'</h2>'+html}
function menu(){$('c').style.visibility='';state='home';$('home').hidden=false;$('modal').hidden=$('hud').hidden=true;sync()}
function btn(t,action,on=false){return '<button class="'+(on?'active':'')+'" onclick="'+action+'">'+t+'</button>'}
function goal(){return ['Go as far as possible with three lives.','Stage '+save.level+' / 100 · Reach '+(650+save.level*45)+' m in '+(27+save.level*.86).toFixed(1)+' seconds.','Travel as far as possible in 60 seconds. Each close pass adds 2 seconds.','Beat the gold car to 2 km.','Left lanes carry oncoming traffic. Survive as long as possible.','Practice with unlimited lives. End the drive from pause.','Catch the gold car before it escapes in 45 seconds.'][mode]}
function choose(){dialog('RACE SETUP',modes.map((m,i)=>btn(m,'mode='+i+';sync();choose()',mode===i)).join('')+'<p>'+goal()+'</p><small>ROUTE</small>'+routes.map((m,i)=>btn(m,'save.route='+i+';sync();choose()',save.route===i)).join('')+'<button class=play onclick="menu()">DONE</button>')}
function help(){dialog('HOW TO PLAY','<p>Acceleration is automatic. Hold ← / → or A / D to steer, ↓ or S to brake, and Space to boost. Press P or Esc to pause. On mobile hold the road controls.</p><p>Slip past traffic at close range to refill boost and earn bonus credits. Crashes cost speed and a life. Tap the mode name to change routes.</p><small>'+modes[mode]+'</small><p>'+goal()+'</p>'+btn('BACK','menu()'))}
const tune=i=>save.tune[i]||0,topSpeed=i=>(i<5?300:315+(i-5)*15)+tune(i)*5,color=i=>paints[save.paint[i]??i]
function garage(i=save.car){
let own=save.owned.includes(i),price=i<5?0:i*400,fee=200*(tune(i)+1)
dialog('GARAGE &nbsp; <em>CR '+save.cash+'</em>','<div class=selector>'+btn('‹','garage('+(i+7)%8+')')+'<center style="flex:1">'+names[i]+'</center>'+btn('›','garage('+(i+1)%8+')')+'</div><canvas id=carpic width=400 height=180 style="position:static;height:auto"></canvas><small>'+(i<5?'FREE · ':'')+topSpeed(i)+' KM/H · ENGINE '+tune(i)+'/5</small>'+(own?paints.map((p,n)=>'<button aria-label="Paint '+n+'" style="padding:14px;background:'+p+';border:2px solid '+(p===color(i)?'white':'transparent')+'" onclick="save.paint['+i+']='+n+';sync();garage('+i+')"></button>').join('')+'<br>'+(tune(i)<5?btn('Upgrade · '+fee+' CR','purchase('+i+','+fee+',true)'):'MAX ENGINE')+btn(i===save.car?'Equipped':'Equip','save.car='+i+';menu()',i===save.car):btn(price?'Unlock · '+price+' CR':'Claim free · 0 CR','purchase('+i+','+price+')'))+'<p id=notice></p>'+btn('BACK','menu()'))
if(window.motor&&motor.show(i))return
car($('carpic').getContext('2d'),200,166,285,color(i),i)
}
function purchase(i,cost,up){if(save.cash<cost){$('notice').textContent='Earn '+(cost-save.cash)+' more credits in a race.';return}save.cash-=cost;if(up)save.tune[i]=tune(i)+1;else{save.owned.push(i);save.car=i}sync();garage(i)}
function start(){audio();keys={};state='run';$('home').hidden=$('modal').hidden=true;$('hud').hidden=false
g={x:2.5,v:0,d:0,hp:3,t:0,steer:0,inv:0,boost:100,cars:[],next:245,bonus:0,rival:mode===6?230:0,msg:goal(),until:3.2};if(window.motor)motor.reset();$('msg').style.fontSize='clamp(16px,2.2vw,30px)'}
function pause(){if(state==='run'){state='paused';keys={};dialog('PAUSED','<p>'+goal()+'</p>'+btn('Resume','resume()')+btn('Restart','start()')+btn('End run','finish(false)')+btn(muted?'Sound on':'Mute','muted=!muted;audio();resume()'))}else if(state==='paused')resume()}
function resume(){state='run';$('modal').hidden=true}
function finish(win){state='end';let earned=Math.floor(g.d/8)+g.bonus+(win?150:0);save.cash+=earned;save.best[mode]=Math.max(save.best[mode]||0,g.d);let final=mode===1&&save.level===100;if(win&&mode===1&&!final)save.level++;sync();dialog(win?(final?'CAREER COMPLETE':'VICTORY'):'RUN COMPLETE','<small>'+modes[mode]+' / '+routes[save.route]+'</small><p>'+(g.d/1000).toFixed(2)+' km &nbsp; · &nbsp; '+g.t.toFixed(1)+' s &nbsp; · &nbsp; <em>+'+earned+' CR</em></p>'+btn('Menu','menu()')+btn(win&&mode===1&&!final?'Next stage':'Race again','start()'))}
onkeydown=e=>{if(!e.repeat&&['Escape','KeyP'].includes(e.code))pause();if(state==='run'){keys[e.code]=true;if(e.code==='Space')e.preventDefault()}else if(e.code==='Enter'&&state==='home'&&$('modal').hidden)start()}
onkeyup=e=>keys[e.code]=false;onblur=()=>{if(state==='run')pause()}
document.querySelectorAll('[data-k]').forEach(b=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.k]=true};b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>keys[b.dataset.k]=false})
function tick(dt){
g.t+=dt;g.inv-=dt;g.boosting=keys.Space&&g.boost>0;g.brake=keys.ArrowDown||keys.KeyS
let target=g.brake?32:topSpeed(save.car)+(g.boosting?75:0)
g.v+=Math.max(-dt*145,Math.min(target-g.v,dt*(g.boosting?110:65-g.v*.115+tune(save.car)*3)))
g.boost=Math.max(0,Math.min(100,g.boost+dt*(g.boosting?-30:2)))
g.dir=!!(keys.ArrowRight||keys.KeyD)-!!(keys.ArrowLeft||keys.KeyA)
g.steer+=(g.dir-g.steer)*(1-Math.exp(-dt*12))
g.x=Math.min(3.7,Math.max(.3,g.x+g.steer*dt*3.35))
g.d+=g.v*dt/3.6
while(g.next<g.d+480){let lane=Math.floor(Math.random()*4),count=Math.random()<.32?2:1
for(let j=0;j<count;j++){let l=(lane+j*2)%4;g.cars.push({x:l+.5,z:g.next,v:mode===4&&l<2?-19:17+Math.random()*9,i:Math.floor(Math.random()*8)})}
g.next+=46+Math.random()*46}
for(let a of g.cars){a.z+=a.v*dt;let z=a.z-g.d,dx=Math.abs(g.x-a.x)
if(Math.abs(z)<4&&dx<.53&&g.inv<=0&&!a.hit){a.hit=true;g.v*=.38;g.inv=1.6;if(mode!==5)g.hp--;g.msg='IMPACT';g.until=g.t+.8}
if(z<-4&&!a.passed){a.passed=true;if(!a.hit&&dx<.92&&g.inv<=0){g.boost=Math.min(100,g.boost+20);g.bonus+=20;g.msg='CLOSE PASS +20 CR';g.until=g.t+1}}}
g.cars=g.cars.filter(a=>a.z>g.d-14)
g.rival+=dt*(mode===6?65:Math.min(74,g.t*15))
let limit=[0,27+.86*save.level,60+g.bonus/10,0,0,0,45][mode]
let win=(mode===1&&g.d>=650+save.level*45)||(mode===3&&g.d>=2000&&g.d>=g.rival)||(mode===6&&g.d>=g.rival)
if(win||g.hp<=0||(limit&&g.t>=limit)||(mode===3&&g.rival>=2000))return finish(win)
$('stats').innerHTML='<strong>'+Math.floor(g.v)+'</strong> KM/H &nbsp; '+(g.d/1000).toFixed(2)+' KM &nbsp; <em>'+(mode===5?'∞':'♥'.repeat(g.hp))+'</em><br>BOOST '+Math.round(g.boost)+'% '+(limit?' · '+Math.ceil(limit-g.t)+'s':'')+([3,6].includes(mode)?' · '+Math.round(Math.abs(g.rival-g.d))+' m '+(g.d<g.rival?'behind':'ahead'):'')+(mode===1?' · '+Math.ceil(650+45*save.level-g.d)+' m left':'')
$('fuel').style.width=g.boost+'%';$('msg').textContent=g.t<g.until?g.msg:''
}
function poly(c,col,...points){c.fillStyle=col;c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);c.closePath();c.fill()}
function rect(c,col,...p){c.fillStyle=col;c.fillRect(...p)}
const skyPhoto=new Image();skyPhoto.src='sky.jpg'
function car(c,x,y,w,col,i,front=false,player=false){
if(window.motor&&w>20)return motor.software(c,x,y,w,i,col,front,player)
c.save();c.translate(x,y);c.scale(w/200,w/200);let dark='#09111e'
c.fillStyle='#02102199';c.beginPath();c.ellipse(0,-6,115,13,0,0,7);c.fill()
if(player&&g.boosting)for(let s of [-1,1])poly(c,'#4ffcff',s*64,-14,s*54,36+Math.random()*22,s*44,-14)
for(let s of [-1,1]){rect(c,dark,s*78-17,-48,34,48);rect(c,col,s*94-10,-69,20,8)}
let h=93+(i%3)*7,b=55+(i%4)*4
poly(c,col,-96,-14,-100,-58,-84,-68,-b,-h,b,-h,84,-68,100,-58,96,-14)
poly(c,dark,-77,-65,-b+4,-h+5,b-4,-h+5,77,-65)
poly(c,'#487189',-70,-68,-b+7,-h+7,35,-h+7,-14,-68)
poly(c,'#ffffff72',-98,-57,-73,-64,76,-64,96,-57)
poly(c,'#0005',-99,-53,99,-53,96,-16,74,-9,-74,-9,-96,-16)
poly(c,dark,-97,-51,97,-51,90,-32,-90,-32)
for(let s of [-1,1]){c.save();c.scale(s,1);c.shadowBlur=w>100?10:0;c.shadowColor=front?'white':'red';poly(c,front?'#ffffea':player&&g.brake?'#fff0c4':'#ff2631',29,-46,91,-48,85,-37,40,-37);c.restore()}
poly(c,dark,-89,-20,89,-20,78,-6,-78,-6)
rect(c,'#ebd9a9',-17,-35,34,12);rect(c,dark,-12,-31,24,4)
for(let s of [-1,1]){rect(c,'#a1b2bd',s*57-10,-17,20,8);rect(c,dark,s*57-8,-16,16,6)}
if(i%2===0&&!front){rect(c,dark,-64,-75,6,18);rect(c,dark,58,-75,6,18);rect(c,dark,-95,-80,190,8);rect(c,col,-95,-80,190,2)}
c.restore()}
let W,H
function draw(){
if(window.motor&&motor.drive())return
let c=ctx,w=innerWidth,h=innerHeight;if(w!==W||h!==H){W=$('c').width=w;H=$('c').height=h}
let r=save.route,Y=h*.365,F=Math.min(w*.62,h*.69),sky=c.createLinearGradient(0,0,0,Y),night=r===1
sky.addColorStop(0,['#046082','#09092e','#387cc7','#ae5350','#168ac4'][r]);sky.addColorStop(1,['#ffac74','#b63a94','#e6ffff','#ffcf7b','#ffefd2'][r]);rect(c,sky,0,0,w,Y+1)
c.fillStyle=night?'#f5caff':'#ffe097';c.beginPath();c.arc(w*.69,Y*.62,h*.095,0,7);c.fill()
for(let i=-1;i<34;i++){let x=i*w/32,t=(1+Math.sin(i*478.8))*.5
if(r<2){let bh=(.02+t*(night?.19:.085))*h;rect(c,night?'#221e48':'#35516a',x,Y-bh,w/30,bh+1);for(let j=8;j<bh;j+=10)rect(c,night?'#fe9dce':'#faaf88',x+3,Y-bh+j,w/60,2)}
else{let d=h*(.07+t*.2);poly(c,['','','#6989a4','#ab4934','#237370'][r],x-d,Y,x,Y-d,x+d,Y);if(r===2)poly(c,'white',x-d*.28,Y-d*.72,x,Y-d,x+d*.28,Y-d*.72,x,Y-d*.81)}}
if(skyPhoto.naturalWidth&&r===0){rect(c,'#526075',0,Y,w,h);c.drawImage(skyPhoto,0,0,w,Y*1.4)}
if(r!==0||!skyPhoto.naturalWidth)rect(c,['#236d77','#151730','#e1f1ff','#e99351','#61a94b'][r],0,Y,w,h)
let X=w*.5+(g.inv>1.35?Math.random()*8:0),scale=z=>F/(z+9),base=z=>Y+h*3.85/(z+9),start=Math.floor(g.d/4)*4-g.d
for(let j=90;j>=-1;j--){let z=start+j*4,k=Math.round((z+g.d)/4),a=scale(z),b=scale(z+4)
function strip(l,u,col){poly(c,col,X+(l-g.x)*a*4,base(z)+1,X+(u-g.x)*a*4,base(z)+1,X+(u-g.x)*b*4,base(z+4),X+(l-g.x)*b*4,base(z+4))}
strip(-.19,4.19,k%2===0?'#323946':'#353c49')
for(let l of [-.18,4.06])strip(l,l+.12,k%2===0?'#f05539':'#f4eece')
for(let l=0;l<=4;l++)if(l===0||l===4||k%3===0||mode===4&&l===2)strip(l-.017,l+.017,mode===4&&l===2?'#ffc032':'#ebebdb')
}
for(let l of [-.22,4.22]){
let x=X+(l-g.x)*F*4/4
for(let q of [0,.45])poly(c,'#a3a2a2',X,Y,x,Y+h*.9625-(q+.19)*F/4,x,Y+h*.9625-q*F/4)}
let objects=g.cars.map(a=>({...a,z:a.z-g.d}))
if([3,6].includes(mode))objects.push({x:1.5,z:g.rival-g.d,i:1,gold:true})
for(let z=20-g.d%20;z<400;z+=20)for(let x of [-.48,4.48])objects.push({x,z,tree:true})
for(let a of objects.sort((a,b)=>b.z-a.z)){if(a.z< -5)continue
let s=scale(a.z),x=X+(a.x-g.x)*4*s,y=base(a.z)
if(a.tree){
rect(c,night?'#0ff':'#503f43',x-s*.15,y-s*7,s*.3,s*7)
if(r===0){for(let i=0;i<8;i++){let dx=Math.cos(i*.8)*3,dy=Math.sin(i*.8)*1.7;poly(c,'#073944',x,y-s*6,x+s*dx,y+s*(dy-6),x+s*dx*.65,y+s*(dy-7.1))}}
else if(r===1||r===3){rect(c,night?'#ef46be':'#f64324',x-s*.9,y-s*7,s*1.8,2*s);rect(c,'white',x-s*.7,y-s*6.2,1.4*s,.35*s)}
else for(let j=0;j<3;j++)poly(c,j===2&&r===2?'white':'#14473d',x-2*s,y-s*(1+j*2),x,y-s*(5+j*2),x+2*s,y-s*(1+j*2))
}else{car(c,x,y,2.25*s,a.gold?'#ffd900':paints[a.i],a.i,a.v<0);if(a.gold){c.fillStyle='gold';c.textAlign='center';c.font='bold 16px Arial';c.fillText('▼',x,y-s*1.6-8)}}}
c.globalAlpha=g.inv>0&&Math.floor(g.t*10)%2?.45:1
car(c,X,base(0),scale(0)*2.63,color(save.car),save.car,false,true);c.globalAlpha=1
if(g.inv>1.4)rect(c,'#ff321537',0,0,w,h)
}
let last=performance.now()
function loop(t){let dt=Math.min(.25,(t-last)/1000);last=t;if(state==='run'){while(dt>0&&state==='run'){tick(Math.min(.04,dt));dt-=.04}draw();if(osc)osc.frequency.value=54+g.v*.35+(g.v%52)*1.3}if(gain)gain.gain.value=state==='run'&&!muted?.018:0;requestAnimationFrame(loop)}
sync();requestAnimationFrame(loop)
