'use strict';
// Vertices are stored in world space: x across the channel, y up, z north.
const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d');
const $=s=>document.querySelector(s), sin=Math.sin, cos=Math.cos, TAU=Math.PI*2;
let seed=487;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
let W,H,f, horizon,time=0, x=0,z=0,heading=0,camX=0,camZ=-13,camYaw=0,camY=5.8,pitch=.19,speed=4,mark=0,paused=false,finished=false,notice=0,last=performance.now();
let faces=[],keys=new Set(),wake=[],spray=[],wakeClock=0;
const ink='#214754', gold='#ffce55', ivory='#ffedbc';
function point(p){const dx=p[0]-camX,dz=p[2]-camZ,dy=p[1]-camY,a=dx*cos(camYaw)-dz*sin(camYaw),b=dz*cos(camYaw)+dx*sin(camYaw);return [a,dy*cos(pitch)+b*sin(pitch),b*cos(pitch)-dy*sin(pitch)]}
function poly(vertices,color,line='',width=1,layer=0){
 // Clip solids to the waterline so submerged ice and fins disappear progressively.
 if(vertices.some(p=>p[1]<-.035)){
   const visible=[];
   vertices.forEach((p,i)=>{const q=vertices[(i+1)%vertices.length];
     if(p[1]>=-.035)visible.push(p);
     if((p[1]<-.035)!==(q[1]<-.035)){const k=(-.035-p[1])/(q[1]-p[1]);visible.push(p.map((v,j)=>v+k*(q[j]-v)))}
   });vertices=visible;if(vertices.length<3)return;
 }
 let pts=vertices.map(point);
 if(pts.every(p=>p[2]<.5))return;
 if(pts.some(p=>p[2]<.5)){let clip=[];pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length];if(p[2]>=.5)clip.push(p);if((q[2]<.5)!==(p[2]<.5)){const a=(.5-p[2])/(q[2]-p[2]);clip.push(p.map((v,j)=>v+a*(q[j]-v)))}});pts=clip}
 const screen=pts.map(p=>[W/2+p[0]*f/p[2],H*.5-p[1]*f/p[2]]);
 if(screen.every(p=>p[0]<-5)||screen.every(p=>p[0]>W+5)||screen.every(p=>p[1]<-5)||screen.every(p=>p[1]>H+5))return;
 faces.push({s:screen,c:color,l:line,w:width,d:pts.reduce((s,p)=>s+p[2],0)/pts.length+layer})
}
function flush(){faces.sort((a,b)=>b.d-a.d);for(const o of faces){ctx.beginPath();o.s.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();ctx.fillStyle=o.c;ctx.fill();if(o.l){ctx.lineJoin='round';ctx.lineWidth=o.w;ctx.strokeStyle=o.l;ctx.stroke()}}faces=[]}
function transform(X,Y,Z,yaw=0,roll=0,tilt=0){return ([a,b,c])=>{let h=b*cos(tilt)-c*sin(tilt),v=c*cos(tilt)+b*sin(tilt),u=a*cos(roll)-h*sin(roll);return [X+u*cos(yaw)+v*sin(yaw),Y+a*sin(roll)+h*cos(roll),Z+v*cos(yaw)-u*sin(yaw)]}}
function rings(T,rows,colors,n=8,edge=''){let prev;rows.forEach(([y,rx,rz,dx=0,dz=0],j)=>{const row=Array.from({length:n},(_,i)=>T([dx+rx*cos(i*TAU/n),y,dz+rz*sin(i*TAU/n)]));if(prev)row.forEach((v,i)=>{let k=(i+1)%n;poly([prev[i],prev[k],row[k],v],colors[(j-1)%colors.length][cos((i+.5)*TAU/n+.6)>.25?0:1],edge,.75)});if(j===rows.length-1)poly(row,colors[colors.length-1][0],edge,.8);prev=row})}
function spar(T,a,b,r,col){let axis=b.map((v,i)=>v-a[i]),len=Math.hypot(...axis),u=Math.hypot(axis[0],axis[2])>.01?[axis[2],0,-axis[0]]:[1,0,0];let m=Math.hypot(...u);u=u.map(v=>v/m);const v=[axis[1]*u[2]-axis[2]*u[1],axis[2]*u[0]-axis[0]*u[2],axis[0]*u[1]-axis[1]*u[0]].map(v=>v/len);
 const row=p=>Array.from({length:5},(_,i)=>T(p.map((n,j)=>n+r*(u[j]*cos(i*TAU/5)+v[j]*sin(i*TAU/5)))));const A=row(a),B=row(b);A.forEach((p,i)=>poly([p,A[(i+1)%5],B[(i+1)%5],B[i]],col))}
const swell=(a,b)=>.075*sin(b*.7+time*1.7)+.06*cos(a*.9+b*.27+time);
function boat(){
 const T=transform(x,swell(x,z)+.08,z,heading,.075*sin(time*1.5)-.14*turn+.12*hits*sin(time*14),.028*cos(time*1.4));
 const stations=[[-2.9,.72,.92],[-2,1.25,.9],[0,1.38,.94],[1.75,1.03,1.16],[3.25,.095,1.78]];
 const bands=[[.08,-.28],[.74,.12],[.97,.46],[1,.64],[1,.91],[1.04,1]];
 for(const side of [-1,1])for(let j=1;j<bands.length;j++)for(let i=1;i<stations.length;i++){
 const V=(i,j)=>{const [d,w,h]=stations[i],[k,y]=bands[j];return T([side*w*k,h*y,d])};
 poly([V(i-1,j-1),V(i,j-1),V(i,j),V(i-1,j)],(side<0?['#872e37','#bc3437','#f6b83e','#df493b','#ffdb68']:['#ad3736','#ef503a','#ffd05c','#f66640','#ffe181'])[j-1],ink,.85)}
 const stern=(j,s)=>T([s*.72*bands[j][0],.92*bands[j][1],-2.9]);
 for(let j=1;j<bands.length;j++)poly([stern(j-1,-1),stern(j-1,1),stern(j,1),stern(j,-1)],['#832d37','#bd3b3c',gold,'#e4543c',gold][j-1],ink,1);
 for(let i=1;i<stations.length;i++){let [za,wa,ha]=stations[i-1],[zb,wb,hb]=stations[i];for(let k=0;k<6;k++){const p=(w,h,d,n)=>T([(n/3-1)*w*.98,h,d]);poly([p(wa,ha,za,k),p(wa,ha,za,k+1),p(wb,hb,zb,k+1),p(wb,hb,zb,k)],['#d49a50','#edb766','#ddaa5e'][k%3],'#80513c',.7)}}
 spar(T,[0,.9,.55],[0,5.8,.55],.105,'#744431');
 const sail=(u,v)=>T([(u-.5)*(3.65-.78*v)+.12*v,1.68+3.63*v+.20*u,.44+(u-.5)*1.7+.76*sin(Math.PI*u)*sin(Math.PI*(v*.8+.1))]);
 for(let j=0;j<8;j++)for(let i=0;i<8;i++){const p=(a,b)=>sail(a/8,b/8);let color=j===0||j===7?'#c64934':i===0||i===7?'#edbb64':['#fff0c9','#ffe6b0','#f4d79e'][Math.floor(i/3)];poly([p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)],color,color,.5)}
 // A four-pointed pilot star sewn into the canvas.
 const star=[];for(let i=0;i<8;i++){let a=i*Math.PI/4,r=i%2?.08:.245;star.push(sail(.5+r*sin(a),.5+r*cos(a)))}poly(star.map(p=>[p[0],p[1],p[2]-.12]),'#237785','',0,-1);
 for(const v of [0,1])spar(p=>p,sail(-.035,v),sail(1.035,v),.065,'#683f30');
 for(const side of [-1,1])spar(T,[side*1.16,.96,-1.7],[0,5.54,.55],.018,'#514b40');
 poly([[0,5.77,.55],[-.73,5.87,.42],[-1.39,5.61+.1*sin(time*5),.24],[-.74,5.52,.38],[0,5.45,.55]].map(T),'#e4513a',ink,.9);
 spar(T,[-.82,1.16,-1.76],[.82,1.16,-1.76],.15,'#a66540');
 cabin(T);
}
const mod=(n,m)=>(n%m+m)%m;
const strokes=Array.from({length:530},()=>[rand()*155,rand()*105,.4+rand()*1.8,rand()*TAU]);
const ridges=Array.from({length:24},(_,i)=>[(i%2?1:-1)*(32+rand()*85),rand()*205,4+rand()*8,i%5,i+248]);
const clouds=Array.from({length:28},()=>[(rand()-.5)*520,12+rand()*24,85+rand()*110,2+rand()*3,rand()*TAU]);
function ellipse(X,Z,rx,rz,c,y=.015){poly(Array.from({length:16},(_,i)=>[X+rx*cos(i*TAU/16),y,Z+rz*sin(i*TAU/16)]),c)}
function ripple(X,Z,r,age){for(let j=0;j<3;j++){const a=j*2.1+age*.4;let v=[];for(let i=0;i<=6;i++){let p=a+i*.23;v.push([X+r*cos(p),.1,Z+r*sin(p)])}for(let i=6;i>=0;i--){let p=a+i*.23;v.push([X+(r-.09)*cos(p),.1,Z+(r-.09)*sin(p)])}poly(v,'#bbeeed')}}
function sky(){const g=ctx.createLinearGradient(0,0,0,H*.48);g.addColorStop(0,'#429cc6');g.addColorStop(.83,'#a7dfe7');g.addColorStop(1,'#e6efd8');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 const sun=point([camX+48,camY+31,camZ+120]);const sx=W/2+f*sun[0]/sun[2],sy=H/2-f*sun[1]/sun[2];ctx.beginPath();ctx.arc(sx,sy,f*.028,0,TAU);ctx.fillStyle='#fff4bd';ctx.fill();
 clouds.forEach(([a,b,c,r,k])=>{const X=camX+mod(a+time*.6+260,520)-260,Z=camZ+c;for(let i=-1;i<=1;i++){let h=r*(i===0?1:.67);rings(transform(X+i*r*2.15,b+sin(k+i)*.6,Z+i*.5),[[-h*.55,r*2,r],[0,r*2.35,r],[h,r*1.1,r*.63],[h*1.13,r*.55,r*.32]],[['#d6e9e6','#c4e1e3'],['#fff7db','#f2f3df'],['#fffbe5','#fff5d9']],7)}});flush();
 horizon=H/2-f*Math.tan(pitch);const sea=ctx.createLinearGradient(0,horizon,0,H);sea.addColorStop(0,'#47b5c9');sea.addColorStop(.16,'#1387bc');sea.addColorStop(.58,'#087ab5');sea.addColorStop(1,'#075f9b');ctx.fillStyle=sea;ctx.fillRect(0,horizon,W,H-horizon)}
function water(){for(const [u,v,r,k] of strokes){const a=camX+mod(u-camX+77.5,155)-77.5,b=camZ+mod(v-camZ,105);let t=time*.8+k+b*.16,q=r*(1+.25*sin(t));let c=sin(k*11)>.68?'#e5faf1':sin(k*19)>.1?'#67d5dd':'#249dc4';
 const Y=.045+.035*cos(t);poly([[a-q,Y,b],[a-q*.32,Y,b+.16],[a+q*.34,Y,b+.11*sin(t)],[a+q,Y,b+.23],[a+q*.32,Y,b+.17+.13*sin(t)],[a-q*.42,Y,b+.32]],c)}
 // Narrow reflected sunlight broken up by the moving wave faces.
 for(let i=0;i<75;i++){const b=12+mod(i*1.37+time*.24,95),k=i*83.21;
 const X=camX+b*.4+sin(k)*(.7+b*.075),Z=camZ+b,q=(.12+.42*(.5+.5*sin(k+time*1.6)))*b/38;
 poly([[X-q,.07,Z],[X,.07,Z+.11],[X+q,.07,Z],[X+.15*q,.07,Z-.09]],'#a5e2df')}
 wake.forEach(p=>{const a=p.age,q=.12+a*.14,X=p.x+p.side*(a*.69+.10*sin(p.z*2)),Z=p.z;
 poly([[X-p.side*q,.086,Z+.55],[X+p.side*q*.34,.086,Z+.23],[X+p.side*q,.086,Z-.43],[X,.086,Z-.18],[X-p.side*q*.6,.086,Z-.34]],a<.8?'#e4f7df':'#73d6da')});flush()}
let mode='menu',elapsed=0,round=0,read=0,wordList=[],customMode=false,hits=0,turn=0,joyX=0,joyY=0,iceTimer=0,meetAt=17,obstacles=[],flights=[],fed=new Set(),muted=false,approachSpeed=0,encX=0,encZ=0,endingZ=0;
function burst(X,Y,Z,n=18){for(let i=0;i<n;i++)spray.push({x:X,y:Y,z:Z,vx:(rand()-.5)*4,vy:1.5+rand()*3,vz:(rand()-.5)*4,age:0,size:.04+rand()*.075})}
const fishColors = [
 ['#ef7544','#ffc15b','#ffe8ad','#a74439'],
 ['#27afab','#82d29b','#d8f1cc','#187380'],
 ['#9382d5','#f49795','#f6dbdd','#585396']
];
function fishModel(X,Y,Z,s,index){const [body,fin,belly,shade]=fishColors[index];const T=transform(X,Y,Z,.95,0,.3);rings(T,[[-.19*s,.08*s,.12*s],[0,.17*s,.43*s],[.16*s,.08*s,.2*s]],[[body,shade],[belly,body]],7);poly([[-.05,0,-.28],[0,.2,-.56],[0,-.18,-.55]].map(p=>T(p.map(v=>v*s))),fin)}
function scene(){sky();water();
 ridges.forEach(([a,b,r,v,k])=>{const Z=camZ+mod(b-camZ+12,205)-12;ice(a,-.4,Z,r,v,k)});
 if(mode==='menu'){ice(-11,-.4,20,4.1,4,21);ice(10,-.3,16,4.2,0,41);ice(-6,-.4,34,2.1,3,74)}
 for(const o of obstacles){const rise=clamp(o.age/2.4,0,1),y=-o.r*3*(1-rise);ellipse(o.x,o.z,o.r*1.4,o.r*.85,'#117da9');ice(o.x,y-.12,o.z,o.r,o.v,o.seed);if(o.age<3)ripple(o.x,o.z,o.r*.75+o.age*.72,o.age)}
 if(mode==='ending'||mode==='won')lighthouse(encX,endingZ)
 // Distant gulls bank in staggered formation.
 for(let i=0;i<5;i++){const a=camX+sin(time*.105+i*.27)*22-9,b=camZ+36+i*2,y=6+i*.55+sin(time*.45+i)*.55,w=sin(time*3.4+i)*.23;for(const side of [-1,1])poly([[a,y,b],[a+side*.62,y+.23,b-.1],[a+side*1.18,y+w,b+.05],[a+side*.51,y+.11,b+.16]],'#4b747e')}
 ellipse(x,z,1.65,3.42,'#066397');boat();
 if(mode==='menu'){const a=time*.95;dolphin(x-4,Math.max(-1.4,1.45*sin(a)),z+1+cos(a)*1.3,.7,.55*cos(a),a)}
 if(['approach','feed','depart'].includes(mode)){let d=dolphinPos();dolphin(d[0],d[1],d[2],heading+.2,mode==='feed'?(.06-.30*catchMotion()):-.45*cos(elapsed*2),time*2)}
 if(mode==='ending'||mode==='won')for(let i=0;i<5;i++){const a=time*1.6-i*1.05;dolphin(x+(i%2?1:-1)*(3.4+i*.48),.24+1.0*sin(a),z+2+i*1.24,.1,.42*cos(a),a)}
 for(const p of spray){const r=p.size;poly([[p.x-r,p.y,p.z],[p.x,p.y+r*2,p.z],[p.x+r,p.y,p.z],[p.x,p.y-r,p.z]],'#f3ffdf')}
 for(const p of flights){const a=Math.min(1,p.age/.75),d=dolphinPos();fishModel(p.s[0]*(1-a)+d[0]*a,p.s[1]*(1-a)+(d[1]+.5)*a+2*sin(Math.PI*a),p.s[2]*(1-a)+(d[2]+.7)*a,1.3,p.index)}
 flush()}
function catchMotion(){return flights.reduce((v,p)=>Math.max(v,Math.max(0,(p.age-.38)/.37)),0)}
function dolphinPos(){let side=round%2?-1:1;
 if(mode==='depart')side=(round-1)%2?-1:1;
 const t=elapsed;
 if(mode==='approach'){let u=clamp(t/3.3,0,1);return [x+side*(3.1+3*(1-u)), -.85*(1-u)+2.05*sin(Math.PI*u)+.28*u,z+1.35+4*(1-u)]}
 if(mode==='depart')return [x+side*(3.1+t*1.25),.28+1.7*sin(Math.PI*t/2.5)-t*.18,z+1.35+t];
 return [x+side*3.1,.27+.12*sin(time*2)+.32*catchMotion(),z+1.35]}
function setMode(next){mode=next;elapsed=0;$('#menu').hidden=next!=='menu';$('#feeding').hidden=next!=='feed';$('#helm').hidden=!['sail','ending'].includes(next);$('#counts').hidden=next==='menu';$('#pause').hidden=next==='menu'||next==='won';$('#home').hidden=next==='menu'||next==='won';sound.setReading(next==='feed'||next==='approach')}
function counters(){$('#dcount').textContent=round+'/5';$('#wcount').textContent=read+'/15';$('#round').textContent=round===5?'Курс на маяк':'Встреча '+(round+1)+' из 5';$('.track').innerHTML=Array.from({length:5},(_,i)=>'<i class="'+(i<round?'done':'')+'"></i>').join('')}
function words(){if(customMode)return customWords();let words=BANK[$('#kind').selectedIndex].filter(w=>$('#kind').selectedIndex>=6||$('#second').checked||!/[яёюеи]/i.test(w));for(let i=words.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[words[i],words[j]]=[words[j],words[i]]}return words.slice(0,15)}
function reset(){x=z=heading=camYaw=turn=round=read=hits=iceTimer=wakeClock=0;camX=-1.2;camZ=-13;camY=5.8;pitch=.19;wake=[];spray=[];obstacles=[];flights=[];keys.clear();release();speed=4;meetAt=15+Math.random()*5;paused=false;fed.clear();sound.setPaused(false);counters()}
function start(){sound.start();wordList=words();reset();setMode('sail')}
function menu(){if($('dialog').open)$('dialog').close();reset();setMode('menu')}
function makeObstacle(){const side=Math.random()<.5?-1:1;obstacles.push({x:clamp(x+side*(1.3+rand()*6),-21,21),z:z+24+rand()*6,r:1.45+rand()*1.45,age:0,v:Math.floor(rand()*5),seed:Math.floor(rand()*999),touched:false});const o=obstacles.at(-1);burst(o.x,.07,o.z,17);sound.effect('ice')}
function openFeed(){setMode('feed');speed=0;fed.clear();const box=$('#fish');box.replaceChildren();wordList.slice(round*3,round*3+3).forEach((word,i)=>{
 const row=document.createElement('div');
 row.className='feeding-row';
 const label=document.createElement('span');
 label.className='reading-word';
 label.textContent=word;
 const b=document.createElement('button');
 b.setAttribute('aria-label','Покормить дельфина — '+word);
 ['--body','--fin','--belly','--shade'].forEach((key,k)=>b.style.setProperty(key,fishColors[i][k]));
 b.append($('#fishArt').content.cloneNode(true));
 row.append(label,b);
 b.onclick=()=>{if(paused||mode!=='feed'||fed.has(i))return;fed.add(i);b.disabled=true;
 const rect=b.getBoundingClientRect(),sx=(rect.left+rect.width/2-W/2)/f,sy=(H/2-rect.top-rect.height/2)/f,depth=8,h=(sy*cos(pitch)-sin(pitch))*depth,forward=(cos(pitch)+sy*sin(pitch))*depth;
 flights.push({age:0,index:i,s:[camX+sx*depth*cos(camYaw)+forward*sin(camYaw),camY+h,camZ+forward*cos(camYaw)-sx*depth*sin(camYaw)]})};box.append(row)})}
function modal(title,msg,actions){$('#modalTitle').textContent=title;$('#modalText').textContent=msg;let box=$('#modalActions');box.replaceChildren();for(const [label,fn] of actions){let b=document.createElement('button');b.textContent=label;b.onclick=()=>{$('dialog').close();fn()};box.append(b)}$('dialog').showModal()}
function pause(){if(mode==='menu'||mode==='won'||paused)return;paused=true;keys.clear();release();sound.setPaused(true);modal('Пауза','',[['Продолжить',resume]])}
function resume(){paused=false;sound.setPaused(false)}
function win(){setMode('won');modal('Ты — настоящий капитан!','Накормлено дельфинов: 5 из 5. Прочитано слов: 15 из 15.',[['Играть ещё раз',start],['Выбрать другие слова',()=>{menu();(customMode?$('#list'):$('#kind')).focus()}],['Главное меню',()=>{showCustom(false);menu()}]])}
function tick(dt){
 if(paused)return;time+=dt;elapsed+=dt;hits=Math.max(0,hits-dt);sound.update(dt);
 if(mode==='sail'){
 const axis=joyX+Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));turn+=(clamp(axis,-1,1)-turn)*(1-Math.exp(-7*dt));heading=clamp(heading+turn*1.45*dt,-1.05,1.05);
 let throttle=Number(keys.has('ArrowUp')||keys.has('KeyW'))-Number(keys.has('ArrowDown')||keys.has('KeyS'))-joyY;
 speed+=((hits>0?1.25:4.1+clamp(throttle,-1,1)*1.3)-speed)*(1-Math.exp(-3*dt));
 iceTimer-=dt;if(iceTimer<=0){makeObstacle();iceTimer=5.3+rand()*2}if(elapsed>=meetAt){approachSpeed=speed;setMode('approach');sound.effect('dolphin')}
 }else if(mode==='approach'){speed=approachSpeed*Math.max(0,1-elapsed/3.3);if(elapsed>=3.3)openFeed()}
 else if(mode==='depart'){speed=Math.min(4,elapsed*1.6);if(elapsed>2.5){if(round===5){encX=x;endingZ=z+34;setMode('ending')}else{meetAt=15+rand()*5;iceTimer=2;setMode('sail')}}}
 else if(mode==='ending'){speed=3.4;heading*=Math.exp(-2*dt);if(elapsed>=6){speed=0;win()}}
 if(['sail','approach','depart','ending'].includes(mode)){x=clamp(x+sin(heading)*speed*dt,-22,22);z+=cos(heading)*speed*dt;wakeClock+=dt*speed;if(wakeClock>.44){wakeClock=0;for(const side of [-1,1])wake.push({x:x-2.25*sin(heading)+side*.65*cos(heading),z:z-2.25*cos(heading)-side*.65*sin(heading),age:0,side});if(rand()<.4)burst(x+sin(heading)*2,.06,z+cos(heading)*2,2)}}
 if(mode!=='feed'){for(const o of obstacles){o.age+=dt;if(mode==='sail'&&!o.touched&&o.age>2&&Math.hypot(x-o.x,(z-o.z)*.78)<o.r+.75){o.touched=true;hits=1.35;burst(x,.55,z+1,28);sound.effect('hit')}}obstacles=obstacles.filter(o=>o.z>z-19)}
 wake.forEach(p=>p.age+=dt);wake=wake.filter(p=>p.age<3.3);spray.forEach(p=>{p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=7*dt});spray=spray.filter(p=>p.y>-.05&&p.age<1.7);
 for(const p of flights){p.age+=dt;if(p.age>=.75){const d=dolphinPos();burst(d[0],.45,d[2],12);sound.effect('feed');read++;counters()}}flights=flights.filter(p=>p.age<.75);
 if(mode==='feed'&&fed.size===3&&!flights.length){round++;counters();sound.effect('dolphin');setMode('depart')}
 const menuView=mode==='menu',close=['feed','approach','depart'].includes(mode),cy=menuView?-.35:heading*.78,mix=1-Math.exp(-2.5*dt);camYaw+=(cy-camYaw)*mix;
 const dist=menuView?13.5:close?11.3:13.8,offset=menuView?(W>730?-4:0):-.85;
 camX+=(x-sin(camYaw)*dist+cos(camYaw)*offset-camX)*mix;camZ+=(z-cos(camYaw)*dist-sin(camYaw)*offset-camZ)*mix;camY+=((menuView?4.7:close?5.1:5.65)+.10*sin(time*.9)-camY)*mix;pitch+=((menuView?.135:.19)-pitch)*mix
}
function release(){joyX=joyY=0;$('#stick i').style.transform='translate(0,0)'}
const stick=$('#stick');function steer(e){const r=stick.getBoundingClientRect(),rx=e.clientX-r.left-r.width/2,ry=e.clientY-r.top-r.height/2,m=Math.max(r.width*.31,Math.hypot(rx,ry));joyX=rx/m;joyY=ry/m;$('#stick i').style.transform='translate('+joyX*r.width*.31+'px,'+joyY*r.width*.31+'px)'}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);steer(e)};stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))steer(e)};stick.onlostpointercapture=release;
function customWords(){return $('#list').value.split(/[,\n]/).map(w=>w.trim()).filter(Boolean)}
function showCustom(value){customMode=value;$('#setting').hidden=value;$('#own').hidden=!value;if(value)$('#list').focus()}
TYPES.forEach((t,i)=>$('#kind').add(new Option((i+1)+'. '+t,i)));$('#kind').onchange=()=>$('#filterRow').hidden=$('#kind').selectedIndex>=6;
$('#custom').onclick=()=>showCustom(true);$('#back').onclick=()=>showCustom(false);$('#list').oninput=()=>{let n=customWords().length;$('#total').textContent=n+'/15';$('#launch').disabled=n!==15};
for(const form of [$('#setting'),$('#own')])form.onsubmit=e=>{e.preventDefault();if(!customMode||customWords().length===15)start()};
$('#pause').onclick=pause;$('#home').onclick=()=>{paused=true;release();keys.clear();sound.setPaused(true);modal('Вернуться в меню?','Текущее плавание будет завершено.',[['Продолжить плавание',resume],['Главное меню',menu]])};
$('dialog').oncancel=e=>{e.preventDefault();if(paused){$('dialog').close();resume()}};
$('#sound').onclick=()=>{sound.start();muted=!muted;sound.setMuted(muted);$('#sound').textContent=muted?'Звук выкл.':'Звук вкл.';$('#sound').setAttribute('aria-pressed',String(!muted))};
onkeydown=e=>{if(mode==='menu'||mode==='won')return;if(e.code==='Escape'){if(!paused){e.preventDefault();pause()}return}if(!paused&&['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowRight','ArrowDown'].includes(e.code)){e.preventDefault();keys.add(e.code)}};onkeyup=e=>keys.delete(e.code);onblur=()=>{keys.clear();release();if(!document.hidden)pause()};document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function resize(){W=innerWidth;H=innerHeight;const d=Math.min(devicePixelRatio||1,1.65);canvas.width=W*d;canvas.height=H*d;ctx.setTransform(d,0,0,d,0,0);f=Math.min(H*.99,W*.99)}onresize=resize;resize();menu();
function frame(now){const dt=Math.min(.08,(now-last)/1000);last=now;tick(dt);scene();requestAnimationFrame(frame)}requestAnimationFrame(frame);
