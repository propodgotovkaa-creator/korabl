'use strict';

// Local axes: +z points toward the bow, +y toward the sky.
function dolphin(X,Y,Z,yaw=0,tilt=0,phase=time*4){
  const pose=transform(X,Y,Z,yaw,Math.sin(phase*.46)*.045,tilt);
  const T=([x,y,z])=>pose([x,y+.30*Math.pow(Math.max(0,-z/1.85),1.5)*Math.sin(phase+z*.42),z]);
  // Cross-sections run from the caudal peduncle to the tip of the rostrum.
  const profile=[[-1.82,.04,.07,.01],[-1.48,.11,.15,.02],[-1.02,.23,.27,.00],[-.44,.38,.43,.05],[.19,.43,.47,.08],[.66,.39,.42,.11],[.96,.29,.30,.12],[1.11,.23,.16,.05],[1.40,.16,.095,.035],[1.57,.045,.055,.045]];
  const rows=profile.map(([z,w,h,y])=>Array.from({length:12},(_,j)=>{
    const a=j*Math.PI/6;return T([Math.cos(a)*w,y+Math.sin(a)*h,z])
  }));
  const palette=['#4895aa','#4c9aae','#65a7b6','#559bb0','#458ca3','#35768f','#397991','#89babb','#c3d9cf','#e1e6cf','#a6c8c4','#568c9a'];
  for(let i=1;i<rows.length;i++)for(let j=0;j<12;j++){
    const k=(j+1)%12;
    poly([rows[i-1][j],rows[i-1][k],rows[i][k],rows[i][j]],palette[j]);
  }
  function fin(outline,ridge,colors){
    outline.forEach((p,i)=>poly([T(p),T(outline[(i+1)%outline.length]),T(ridge)],colors[i%colors.length]));
  }
  fin([[-.065,.43,.20],[-.03,.78,-.02],[0,1.00,-.40],[.025,.69,-.32],[.055,.38,-.72]],[-.02,.59,-.14],['#5598ac','#5394a8','#3a748e','#367189','#407e98']);
  for(const s of [-1,1]){
    fin([[s*.32,-.05,.39],[s*.66,-.16,.09],[s*.95,-.32,-.39],[s*.71,-.31,-.34],[s*.37,-.23,-.13]],[s*.58,-.17,-.04],['#487f96','#497f95','#396c85','#356980','#4a8495']);
    fin([[0,.05,-1.49],[s*.40,.075,-1.60],[s*.83,.04,-1.87],[s*.91,.07,-2.09],[s*.47,.04,-1.97],[0,.005,-1.88]],[s*.28,.13,-1.75],['#6096a1','#5b909c','#417789','#396e84','#41798c','#508394']);
    // Each eye follows the sloping cheek plane.
    const eye=(radius,color,offset)=>{
      const pts=Array.from({length:10},(_,i)=>{
        const a=i*Math.PI/5,d=Math.cos(a)*radius;
        return T([s*(.327-d*.33+offset),.145+Math.sin(a)*radius,.845+d]);
      });poly(pts,color,'',0,-.045);
    };
    eye(.061,'#153c4c',.003);eye(.014,'#fff1d4',.006);
  }
}

const glacierGeometry=new Map();
function ice(X,Y,Z,size,variant=0,seed=1){
  const kind=((Math.trunc(variant)%5)+5)%5;
  const key=kind+'-'+Math.floor(seed*1000);
  let mesh=glacierGeometry.get(key);
  if(!mesh){
    mesh=[];let state=(Math.floor(seed*77571)^28374429)>>>0;
    const random=()=>{state=(1664525*state+1013904223)>>>0;return state/4294967296};
    const light=['#8ddcde','#b0e6e2','#d1efe6'],mid=['#72c5d6','#69bcd0','#84d0d6'],shade=['#4d99bd','#559fc5','#428bb4'];
    const piece=(cx,cz,w,d,h,top,lean)=>{
      const sides=7,angle=random()*.8;
      const rim=Array.from({length:sides},(_,i)=>{
        const a=angle+2*Math.PI*(i+.15*random())/sides;
        return [Math.cos(a)*(.87+.24*random()),Math.sin(a)*(.85+.27*random())];
      });
      const levels=[[-.32,.88,0],[.10,1,0],[.46,.85,.20],[.92,top,.82],[1,top*.72,1]];
      const rows=levels.map(([y,r,l],j)=>rim.map(([ax,az])=>[
        cx+w*(ax*r+lean*l),h*(y+(j>1?.10*(random()-.5):0)),cz+d*(az*r+.12*l)
      ]));
      for(let j=1;j<rows.length;j++)for(let i=0;i<sides;i++){
        const k=(i+1)%sides;
        const face=(rim[i][0]+rim[k][0])*.45-(rim[i][1]+rim[k][1])*.22;
        const palette=j===4?['#e4f5e9','#c8ede4','#d9f4e9']:j===1?['#52bdc9','#68d3d6','#4da9c2']:face>.34?light:face<-.31?shade:mid;
        const a=rows[j-1][i],b=rows[j-1][k],c=rows[j][k],e=rows[j][i];
        mesh.push([[a,b,e],palette[Math.floor(random()*3)]],[[b,c,e],palette[Math.floor(random()*3)]]);
        if(j===2 && i%3===0){
          const between=(p,q,t)=>p.map((v,j)=>v+(q[j]-v)*t);
          mesh.push([[between(a,e,.13),between(a,e,.86),between(b,e,.89)],'rgba(197,249,246,.38)']);
        }
      }
      mesh.push([rows[4],'#f0f7e8']);
    };
    if(kind===0)piece(0,0,.98,.9,1.96,.13,.29);
    if(kind===1)piece(0,0,1.38,.93,.72,.64,.08);
    if(kind===2)piece(0,0,1,.75,.35,.79,-.04);
    if(kind===3){piece(-.23,0,.77,.72,1.30,.57,-.21);piece(.56,.07,.51,.50,.77,.31,.24)}
    if(kind===4){piece(-.51,.13,.72,.65,1.45,.18,-.14);piece(.36,.12,.82,.77,1.96,.14,.23);piece(.83,-.21,.41,.45,.73,.29,.16)}
    if(glacierGeometry.size>220)glacierGeometry.clear();
    glacierGeometry.set(key,mesh)
  }
  for(const [vertices,color] of mesh)poly(vertices.map(([a,b,c])=>[X+a*size,Y+b*size,Z+c*size]),color);
}

function lighthouse(X,Z){
  ice(X,0,Z,6.4,1,28);ice(X-5.5,0,Z+1.5,2.1,4,6);ice(X+4.8,0,Z-1.8,2.5,2,21);
  const T=transform(X,4.9,Z);
  rings(T,[[0,1.58,1.58],[.45,1.55,1.55],[.58,1.12,1.12],[2,1.01,1.01],[3.06,.94,.94],[4.28,.84,.84],[5.11,.80,.80],[5.27,1.12,1.12],[5.47,1.12,1.12]],
    [['#b5cace','#79959e'],['#e9dcc8','#a5a99e'],['#fff1d5','#c4c8b9'],['#dc6746','#ac493e'],['#f8e7c7','#b5bdaf'],['#e36b48','#a44838'],['#f4cb76','#b68757'],['#354f59','#273f48']],10);
  rings(T,[[5.47,.78,.78],[6.46,.78,.78],[6.53,1.04,1.04],[7.18,.12,.12],[7.42,.05,.05]],
    [['#ffda78','#f6b958'],['#3f6470','#34525e'],['#d45743','#963c3a'],['#e3ae57','#ab7d44']],8);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;const u=.78*Math.cos(a),v=.78*Math.sin(a);spar(T,[u,5.47,v],[u,6.49,v],.046,'#395961')}
  poly([[-.32,0,-1.16],[.32,0,-1.16],[.32,1,-1.11],[0,1.18,-1.11],[-.32,1,-1.11]].map(T),'#446571');
}
function cabin(T){
  // A squat pilot house leaves a walkway around both sides.
  const walls=[[-.67,.94,-1.91],[.67,.94,-1.91],[.67,.94,-.69],[-.67,.94,-.69]];
  const roof=walls.map(([a,b,c])=>[a*.89,1.85,c]);
  for(let i=0;i<4;i++){const j=(i+1)%4;poly([walls[i],walls[j],roof[j],roof[i]].map(T),['#e4b766','#d8954b','#dfad62','#bb803f'][i],'#805539',.65)}
  for(const side of [-1,1]){
    const a=side<0?-.49:.09,b=a+.4;
    poly([[a,1.33,-1.92],[b,1.33,-1.92],[b,1.71,-1.92],[a,1.71,-1.92]].map(T),'#284f5e','#946e46',.8,-.10);
    poly([[side*.652,1.34,-1.69],[side*.652,1.34,-.85],[side*.62,1.72,-.85],[side*.62,1.72,-1.69]].map(T),'#426e7a','#996843',.8,-.05);
  }
  const corners=[[-.78,-2.04],[.78,-2.04],[.78,-.56],[-.78,-.56]];
  for(let i=0;i<4;i++){const [a,b]=corners[i],[c,d]=corners[(i+1)%4];poly([[a,1.8,b],[c,1.8,d],[c,1.94,d],[a,1.94,b]].map(T),'#a03e38','#754136',.65)}
  poly(corners.map(([a,b])=>T([a,1.94,b])),'#e96545','#a04a3a',.65);
  // Faceted torus, lacquered bands alternate around the ring.
  const hoop=(i,j)=>{const a=i*Math.PI/8,b=j*Math.PI/3,r=.31+.081*Math.cos(b);return T([r*Math.cos(a),1.51+r*Math.sin(a),-2.005+.081*Math.sin(b)])};
  for(let i=0;i<16;i++)for(let j=0;j<6;j++)poly([hoop(i,j),hoop(i+1,j),hoop(i+1,j+1),hoop(i,j+1)],i%4<2?(j<3?'#d69965':'#f6e7bc'):(j<3?'#a83d35':'#e0573c'),'',0,-.15);
}
