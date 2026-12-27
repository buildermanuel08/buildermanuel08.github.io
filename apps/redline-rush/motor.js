window.motor=(()=>{
const T=window.THREE;if(!T)return null
let renderer
try{renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})}catch{renderer=null}
let cv=renderer?.domElement||document.createElement("canvas");cv.id='world';$('c').after(cv);cv.hidden=true
let sky=document.createElement('div');cv.before(sky);sky.style.cssText='position:absolute;inset:0;background:url(sky.jpg) center top/100% 57% no-repeat #7195aa';sky.hidden=true
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.1,600),light=new T.DirectionalLight(0xffe7c8,2.3),hemi=new T.HemisphereLight(0xe2f1ff,0xac907c,1.55)
light.position.set(-6,10,-8);scene.add(light,hemi)
const texture=(w,h,fn)=>{let el=document.createElement('canvas');el.width=w;el.height=h;fn(el.getContext('2d'));let tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;return tex}
const env=texture(512,256,c=>{let gr=c.createLinearGradient(0,0,0,256);[ [0,'#326397'],[.38,'#dceeff'],[.48,'#fff5d1'],[.5,'#223144'],[.73,'#788193'],[1,'#10171e'] ].forEach(([p,v])=>gr.addColorStop(p,v));c.fillStyle=gr;c.fillRect(0,0,512,256);for(let i=0;i<32;i++)rect(c,'#203142',i*17,126-12*Math.sin(i*77),8,16);rect(c,'#fff',140,78,130,13);rect(c,'#fff',400,99,50,8)})
env.mapping=T.EquirectangularReflectionMapping
const mat=(color,shine=0)=>new T.MeshPhongMaterial({color,shininess:70,specular:shine?0x888888:0x111111,envMap:shine?env:null,reflectivity:shine,combine:T.MixOperation,side:T.DoubleSide}),flat=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide})
const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry(),tire=new T.CylinderGeometry(1,1,1,20),black=mat(0x101118),metal=mat(0x85919a,.45),glass=mat(0x061629,.42),rubber=mat(0x151619),red=flat(0xff1825),white=flat(0xfff9db)
function mesh(parent,geo,m,x,y,z,w=1,h=1,d=1){let o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o}
function box(p,m,...a){return mesh(p,cube,m,...a)}
const shadow=new T.MeshBasicMaterial({map:texture(128,128,c=>{let q=c.createRadialGradient(64,64,20,64,64,64);q.addColorStop(0,'#000e');q.addColorStop(.67,'#0009');q.addColorStop(1,'#0000');rect(c,q,0,0,128,128)}),transparent:true,depthWrite:false})
const plate=flat(0xffffff);plate.map=texture(256,64,c=>{rect(c,'#ffdc69',0,0,256,64);c.fillStyle='#131c24';c.font='bold 48px Arial';c.textAlign='center';c.fillText('RR  300',128,50)})
function shell(p,m,sections){
let verts=[],idx=[]
sections.forEach(([z,w,y,b],i)=>{
let k=verts.length/3
for(let [x,h] of [[-.91,0],[-1,.32],[-1,.78],[-.9,.95],[-.68,1],[.68,1],[.9,.95],[1,.78],[1,.32],[.91,0]])verts.push(x*w,b+(y-b)*h,z)
if(i)for(let j=k;j<k+9;j++)idx.push(j-10,j,j+1,j+1,j-9,j-10)
if(!i||i===sections.length-1)for(let j=k+1;j<k+9;j++)idx.push(k,j,j+1)
})
let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(idx);geo.computeVertexNormals();mesh(p,geo,m,0,0,0)
}
function vehicle(i,col,hero=false){
let p=new T.Group(),paint=mat(col,.25),height=[1.32,1.43,1.21,1.49,1.28,1.31,1.25,1.18][i],back=[1.48,1.18,1.7,1.91,1.54,1.65,1.4,1.77][i]
p.userData={paint,wheels:[],lights:[],flames:[]}
mesh(p,plane,shadow,0,.025,0,3.65,6.9).rotation.x=-Math.PI/2
shell(p,paint,[[-2.24,.86,.64,.19],[-1.91,.98,.8,.16],[-1.42,1,.91,.16],[-.78,.95,.9,.17],[.25,.955,.88,.17],[1.28,1.025,.99,.16],[1.92,1.01,.97,.2],[2.18,.96,.9,.27]])
shell(p,glass,[[-1.15,.86,.92,.84],[-.35,.72,height,.87],[.28,.735,height+.035,.86],[back*.52,.73,height-.02,.89],[back,.86,.99,.9]])
shell(p,paint,[[-.37,.68,height+.018,height-.012],[.27,.715,height+.06,height],[back*.52,.695,height+.006,height-.04]])
box(p,black,0,.655,2.195,1.84,.245,.04);box(p,black,0,.286,2.18,1.78,.22,.09)
box(p,black,0,.38,-2.24,1.58,.24,.04)
if(hero){box(p,plate,0,.46,2.212,.42,.106,.025);box(p,metal,0,.72,2.223,.105,.035,.02)
for(let j=-3;j<=3;j++)box(p,black,j*.15,.21,2.2,.028,.15,.24)}
for(let side of [-1,1]){
box(p,black,side*.95,.18,0,.115,.115,2.5)
box(p,paint,side*1.025,1,-.58,.21,.095,.18)
box(p,white,side*.62,.586,-2.25,.43,.065,.04)
for(let z of [-1.42,1.39]){
let hub=new T.Group();hub.position.set(side*.9,.355,z);p.add(hub);p.userData.wheels.push(hub)
mesh(hub,tire,rubber,0,0,0,.365,.315,.365).rotation.z=Math.PI/2
mesh(hub,tire,metal,side*.16,0,0,.26,.014,.26).rotation.z=Math.PI/2
if(hero){mesh(hub,tire,black,side*.175,0,0,.225,.015,.225).rotation.z=Math.PI/2
for(let j=0;j<5;j++)box(hub,metal,side*.19,0,0,.025,.04,.46).rotation.x=j*Math.PI/5}
}
for(let j=0;j<(i%3===0?2:1);j++){
let lamp=box(p,red,side*(.59+j*.035),.71-j*.086,2.222,.59-j*.085,i%3===0?.043:.09,.023);lamp.rotation.z=side*(i%2?.125:.045);p.userData.lights.push(lamp)}
if(hero){let exhaust=mesh(p,tire,metal,side*.68,.278,2.24,.093,.14,.093);exhaust.rotation.x=Math.PI/2
mesh(p,tire,black,side*.68,.278,2.316,.073,.01,.073).rotation.x=Math.PI/2
let flame=mesh(p,new T.ConeGeometry(.09,.85,10),flat(0x51eaff),side*.68,.28,2.71);flame.rotation.x=Math.PI/2;flame.visible=false;p.userData.flames.push(flame)}
if(i%2===0)box(p,black,side*.68,1.066,1.94,.05,.24,.16)
}
if(i%2===0)box(p,black,0,1.2,1.94,2.14,.065,.27)
if(i===1||i===4)box(p,red,0,.71,2.22,1.53,.025,.02)
return p
}
let track=new T.Group();scene.add(track)
const asphalt=texture(1024,1024,c=>{
let im=c.createImageData(1024,1024)
for(let i=0;i<im.data.length;i+=4){let x=(i/4)%1024,y=Math.floor(i/4096),t=63+Math.random()*30-14*Math.pow(Math.sin((x-56)*Math.PI/228),12)+3*Math.sin(x*91)+2*Math.sin(y*78)
im.data.set([t,t+3,t+8,255],i)}
c.putImageData(im,0,0)
for(let x of [52,972]){rect(c,'#f9efd9',x-4,0,8,1024);rect(c,'#97999b',x<500?0:987,0,37,1024)}
for(let x of [284,512,740])for(let y of [0,512])rect(c,'#eeeae0',x-4,y,8,190)
for(let i=0;i<2600;i++)rect(c,'#15192935',Math.random()*1024,Math.random()*1024,1+Math.random()*2,Math.random()*15)
})
asphalt.wrapT=T.RepeatWrapping;asphalt.repeat.y=24;asphalt.anisotropy=Math.min(8,renderer?.capabilities.getMaxAnisotropy()||1)
let roadmat=new T.MeshLambertMaterial({map:asphalt}),groundmat=mat(0x476d83)
mesh(track,plane,roadmat,0,0,-196,18,432).rotation.x=-Math.PI/2
mesh(track,plane,groundmat,0,-1.1,-190,1200,580).rotation.x=-Math.PI/2
let divider=box(track,flat(0xffbd3d),0,.012,-196,.12,.01,432)
let scenery=new T.Group();track.add(scenery)
let dummy=new T.Object3D()
function batch(geo,m,items,parent=scenery){
let o=new T.InstancedMesh(geo,m,items.length)
items.forEach(([x,y,z,a,b,d,rx=0,ry=0,rz=0],i)=>{dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(a,b,d);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)})
parent.add(o);return o}
let rails=[],poles=[],arms=[],bulbs=[],posts=[],reflectors=[],trunks=[],leaves=[],pines=[],buildings=[],windows=[],rocks=[]
for(let s of [-1,1]){
for(let y of [.39,.68])rails.push([s*8.86,y,-196,.17,.19,432])
for(let z=40;z>-400;z-=4){
posts.push([s*8.95,.13,z,.18,1.44,.2])
if(z%8===0)reflectors.push([s*8.75,.705,z,.13,.13,.08])
if(z%40===0){
poles.push([s*9.24,4,z,.15,9,.15]);arms.push([s*7.99,8.44,z,2.7,.12,.15,0,0,-s*.12]);bulbs.push([s*6.81,8.5,z,.88,.075,.28])
let x=s*13,h=8+2*Math.cos(z*5),tz=z-14
trunks.push([x,h/2-1,tz,.24,h,.24])
for(let j=0;j<11;j++){let a=j*2.4
for(let k=0;k<3;k++){let l=.7+k*1.23
leaves.push([x+Math.sin(a)*l,h-1+.39*k-.45*k*k+.65*Math.sin(j*9),tz+Math.cos(a)*l,.42-k*.09,.115,1.1,.73*k-.52,a,0])}}
for(let j=0;j<5;j++){let px=s*(12+j%2*4),pz=z-j*8;for(let k=0;k<3;k++)pines.push([px,1+2*k,pz,3-k*.6,6,3-k*.6])}
for(let j=0;j<2;j++){let by=17+13*Math.sin(z*27+j*5+s),bz=z-j*20
buildings.push([s*24,by/2-1,bz,15,by,17])
for(let l=1;l<by-1;l+=2)windows.push([s*16.46,l,bz,.08,.4,12])
rocks.push([s*28,0,bz,15,by*.8+3,17,0,z*.41,.12])}
}}}
batch(cube,metal,rails,track);batch(cube,metal,posts);batch(cube,flat(0xffcc66),reflectors);batch(cube,metal,poles);batch(cube,metal,arms);batch(cube,white,bulbs)
let palms=[batch(tire,mat(0x553931),trunks),batch(new T.SphereGeometry(1,5,4),mat(0x195332),leaves)]
let woods=batch(new T.ConeGeometry(1,1,7),mat(0x154b36),pines),city=[batch(cube,mat(0x122239),buildings),batch(cube,flat(0x67cdfc),windows)],cliffs=batch(new T.DodecahedronGeometry(1),mat(0xaa5430),rocks)
let cars=[],heroes=[],hero,garageMode=false,camX=0
const bright=flat(0xffaba0)
function select(i){if(hero)hero.visible=false
if(!heroes[i]){heroes[i]=vehicle(i,color(i),true);scene.add(heroes[i])}
hero=heroes[i];hero.visible=true;hero.userData.paint.color.set(color(i));hero.rotation.set(0,0,0);hero.position.set(0,0,0)
hero.userData.lights.forEach(o=>o.material=red);hero.userData.flames.forEach(o=>o.visible=false)}
function setup(){
let r=save.route
sky.style.filter=['none','brightness(.29) hue-rotate(205deg) saturate(1.9)','saturate(.45) brightness(1.23)','sepia(.45)','hue-rotate(15deg)'][r]
scene.fog=new T.FogExp2([0xf2c2a0,0x253458,0xd9e5ea,0xf3b77d,0xb2d5dc][r],.008)
light.intensity=r===1?.85:2.2;hemi.intensity=r===1?.75:1.65
groundmat.color.set([0x56829b,0x111426,0xffffff,0xba7348,0x45863f][r])
palms.forEach(o=>o.visible=r===0);woods.visible=r===2||r===4;cliffs.visible=r===3;city.forEach(o=>o.visible=r===1);divider.visible=mode===4
camX=(g.x-2)*4;select(save.car);garageMode=false;track.visible=true
}
function resize(w,h){if(cv.width!==w||cv.height!==h)renderer.setSize(w,h,false);cam.aspect=w/h}
function software(c,x,y,width,i,col,front=false,player=false,preview=false){
if(!heroes[i]){heroes[i]=vehicle(i,col,true);scene.add(heroes[i])}
let p=heroes[i];p.userData.paint.color.set(col);p.userData.lights.forEach(o=>o.material=player&&g.brake?bright:red)
let angle=preview?.69:(player?g.steer*.18:Math.atan((x-c.canvas.width/2)/c.canvas.height)*.68)+(front?Math.PI:0)
p.rotation.set(0,angle,0);p.updateMatrixWorld(true)
let b=Math.min(440,Math.max(24,Math.ceil(width*1.84))),h=Math.ceil(b*.64)
let out=document.createElement('canvas');out.width=b;out.height=h
let oc=out.getContext('2d'),im=oc.createImageData(b,h),buf=new Uint32Array(im.data.buffer),depth=new Float32Array(b*h)
let tilt=preview?.32:player?.31:.16,si=Math.sin(tilt),co=Math.cos(tilt)
p.traverse(o=>{
if(!o.isMesh||!o.visible||o.material===shadow)return
let pos=o.geometry.attributes.position,ix=o.geometry.index.array,points=[],v=new T.Vector3()
for(let j=0;j<pos.count;j++){v.fromBufferAttribute(pos,j).applyMatrix4(o.matrixWorld)
let z=v.z*co+v.y*si,k=b*1.6/(9-z)
points.push([b*.5+v.x*k,h*.63+(v.z*si-v.y*co)*k,z])}
let base=o.material.color.getHex()
for(let j=0;j<ix.length;j+=3){
let [ax,ay,az]=points[ix[j]],[bx,by,bz]=points[ix[j+1]],[cx,cy,cz]=points[ix[j+2]]
let dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay,det=dx*ey-dy*ex
if(Math.abs(det)<.001)continue
let n=(dx*(cz-az)-ex*(bz-az))*b*.2/det
let light=o.material.isMeshBasicMaterial?1:.72+.49*n/Math.hypot(1,n)
let tint=o.material===glass?24:o.material===p.userData.paint?Math.max(0,light-.92)*130:0
let ch=a=>Math.min(255,(a&255)*light+tint)|0
let rgb=0xff000000|ch(base<<0)<<16|ch(base>>8)<<8|ch(base>>16)
for(let yy=Math.max(0,Math.floor(Math.min(ay,by,cy)));yy<=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)));yy++){
for(let xx=Math.max(0,Math.floor(Math.min(ax,bx,cx)));xx<=Math.min(b-1,Math.ceil(Math.max(ax,bx,cx)));xx++){
let u=((xx-ax)*ey-(yy-ay)*ex)/det,vv=((yy-ay)*dx-(xx-ax)*dy)/det
if(u<0||vv<0||u+vv>1)continue
let z=az+u*(bz-az)+vv*(cz-az)+5,l=yy*b+xx
if(z>depth[l]){depth[l]=z;buf[l]=rgb}
}}
}})
oc.putImageData(im,0,0)
c.save();c.fillStyle='#0009';c.beginPath();c.ellipse(x,y-width*.035,width*.55,width*.114,0,0,7);c.fill()
c.drawImage(out,x-width*1.19,y-width*1.165,width*2.38,width*2.07*h/b)
if(player&&g.boosting)for(let s of [-1,1])poly(c,'#67edff',x+width*.32*s,y-width*.12,x+width*.38*s,y-width*.12,x+width*.39*s,y+width*.19)
c.restore()
}
function show(i){
if(!renderer){software($('carpic').getContext('2d'),200,167,192,i,color(i),false,false,true);return true}
garageMode=true;select(i);cv.hidden=sky.hidden=true;track.visible=false;cars.forEach(o=>o.visible=false)
scene.fog=null;light.intensity=2.3;hemi.intensity=2.2;resize(800,360)
cam.fov=34;cam.position.set(4,2.3,5);cam.lookAt(0,.7,0);cam.updateProjectionMatrix()
renderer.render(scene,cam)
let c=$('carpic').getContext('2d'),gr=c.createLinearGradient(0,0,0,180);gr.addColorStop(0,'#12233c');gr.addColorStop(.6,'#71859a');gr.addColorStop(1,'#182736');rect(c,gr,0,0,400,180);c.drawImage(cv,0,0,400,180);return true}
function drive(){
if(!renderer||renderer.getContext().isContextLost()){cv.hidden=sky.hidden=true;return false}
cv.hidden=sky.hidden=false
let a=Math.min(1,Math.sqrt(1800000/(innerWidth*innerHeight)));resize(Math.round(innerWidth*a),Math.round(innerHeight*a))
let x=(g.x-2)*4
hero.position.x=x;hero.rotation.y=-g.steer*.135;hero.rotation.z=-g.steer*.038;hero.rotation.x=g.brake?-.032:0
hero.userData.wheels.forEach(o=>o.rotation.x=-g.d/.355)
hero.userData.lights.forEach(o=>o.material=g.brake?bright:red)
hero.userData.flames.forEach(o=>o.visible=g.boosting)
hero.visible=g.inv<=0||Math.floor(g.t*9)%2===0
asphalt.offset.y=(g.d%18)/18;scenery.position.z=g.d%40
let visible=g.cars.filter(a=>a.z-g.d<245&&a.z-g.d> -7)
if([3,6].includes(mode)&&g.rival>g.d-7)visible.push({x:1.5,z:g.rival,i:1,gold:true})
visible.forEach((a,j)=>{if(!cars[j]){cars[j]=vehicle(j%5,paints[a.i]);scene.add(cars[j])}
let o=cars[j];o.visible=true;o.userData.paint.color.set(a.gold?'#ffbc03':paints[a.i]);o.position.set((a.x-2)*4,0,g.d-a.z);o.rotation.y=a.v<0?Math.PI:0})
for(let j=visible.length;j<cars.length;j++)cars[j].visible=false
camX+=(x-camX)*.21
let shake=g.inv>1.33?.13:0,portrait=Math.max(0,1-cam.aspect)
cam.fov=55+g.v*.025+portrait*16+(g.boosting?4:0);cam.updateProjectionMatrix()
cam.position.set(camX+(Math.random()-.5)*shake,3.02+Math.random()*shake,7.15+portrait*1.5)
cam.lookAt(x*.8,1.1,-14);cam.rotateZ(-g.steer*.015)
renderer.render(scene,cam);return true}
return {drive,reset:setup,show,software}
})()
