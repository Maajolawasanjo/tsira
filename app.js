const $=id=>document.getElementById(id);
const PLACES={'Ikeja':[6.6018,3.3515],'Oshodi':[6.555,3.343],'Surulere':[6.5,3.353],'Yaba':[6.5095,3.3711],'CMS, Lagos Island':[6.451,3.39],'Ikoyi':[6.452,3.434],'Victoria Island':[6.431,3.418],'Lekki Phase 1':[6.4478,3.4723]};
const NAMES={low:'Low ground',water:'Close to water',flat:'Flat ground',road:'Road type'};
let D,out,A,B,pick,reporting=false,vehicle='sedan',share='';
const blocked=new Set();
const map=L.map('map',{zoomControl:false,preferCanvas:true}).setView([6.5,3.39],12);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
const layer=L.layerGroup().addTo(map);
const say=t=>$('msg').textContent=t;
const key=(u,v)=>Math.min(u,v)+'-'+Math.max(u,v);
const factors=e=>({low:e[4],water:e[5],flat:e[6],road:e[7]});
function risk(e){
 if(e[8])return 0;
 const f=factors(e);let s=0;for(const k in f)s+=D.weights[k]*f[k]/100;
 return Math.min(1,s*Math.min($('rain').value/30,1.3));
}
function nearest(p){
 let best=0,d=1e9;
 D.nodes.forEach((n,i)=>{const x=(n[0]-p[0])**2+(n[1]-p[1])**2;if(x<d){d=x;best=i}});
 return best;
}
function path(s,t,cost){
 const dist=[],prev=[],heap=[[0,s]];dist[s]=0;
 const push=x=>{let i=heap.push(x)-1;while(i){const p=(i-1)>>1;if(heap[p][0]<=x[0])break;heap[i]=heap[p];i=p}heap[i]=x};
 const pop=()=>{const top=heap[0],x=heap.pop();if(heap.length){let i=0;for(;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=x[0])break;heap[i]=heap[c];i=c}heap[i]=x}return top};
 while(heap.length){
  const [d,u]=pop();if(u===t)break;if(d>dist[u])continue;
  for(const e of out[u]||[]){
   if(blocked.has(key(e[0],e[1])))continue;
   const n=d+cost(e);
   if(dist[e[1]]===undefined||n<dist[e[1]]){dist[e[1]]=n;prev[e[1]]=e;push([n,e[1]])}
  }
 }
 if(!prev[t])return null;
 const r=[];for(let u=t;u!==s;u=prev[u][0])r.unshift(prev[u]);return r;
}
const line=r=>r.flatMap(e=>[D.nodes[e[0]],...e[11],D.nodes[e[1]]]);
function summary(r){
 const high=vehicle==='sedan'?0.5:0.65;let m=0,sec=0,bad=0,peak=0;
 for(const e of r){const k=risk(e);m+=e[2];sec+=e[3];peak=Math.max(peak,k);if(k>=high)bad+=e[2]}
 return {km:m/1000,min:sec/60,bad:bad/1000,peak:Math.round(peak*100)};
}
function draw(fit){
 $('rainText').textContent='Rain: '+$('rain').value+' mm per hour';
 if(!D||!A||!B)return;
 layer.clearLayers();share='';$('list').textContent='';$('stats').textContent='';$('mix').textContent='';
 const s=nearest(A),t=nearest(B);
 if(s===t){$('verdict').textContent='Pick two different places.';return}
 const alpha=vehicle==='sedan'?8:3;
 const fast=path(s,t,e=>e[3]+0.1),safe=path(s,t,e=>(e[3]+0.1)*(1+alpha*risk(e)**2));
 if(!fast||!safe){$('verdict').textContent='No route found. Try other places or clear reports.';return}
 const f=summary(fast),g=summary(safe),avoided=f.bad-g.bad;
 L.polyline(line(safe),{color:'#0F3D2E',weight:9}).addTo(layer);
  [line(safe)[0],line(safe).at(-1)].forEach(p=>L.circleMarker(p,{radius:8,color:'#141414',fillColor:'#fff',fillOpacity:1}).addTo(layer));
 const same=fast.length===safe.length&&fast.every((e,i)=>e===safe[i]);
 if(!same)L.polyline(line(fast),{color:'#d9480f',weight:4,dashArray:'8 8'}).addTo(layer);
 const verdict=same?'At this rain level, the fastest route is also the lower-risk one. Follow the green line.':avoided>0.05?'Take the green route to avoid '+avoided.toFixed(1)+' km of high-risk road.':'The green route has a lower overall risk score.';
 $('verdict').textContent=verdict;
 const stats=[['Extra distance',(g.km-f.km).toFixed(1)+' km'],['Extra time',Math.round(g.min-f.min)+' min'],avoided<-0.05?['Extra high-risk road on green',(-avoided).toFixed(1)+' km']:['High-risk road avoided',Math.max(0,avoided).toFixed(1)+' km'+(f.bad&&avoided>0?' ('+Math.round(100*avoided/f.bad)+'%)':'')],['Worst spot out of 100: fastest / green',f.peak+' / '+g.peak]];
 for(const [a,b] of same?[]:stats){const d=document.createElement('div');d.textContent=a;const x=document.createElement('b');x.textContent=b;d.append(x);$('stats').append(d)}
 const worst={};
 for(const e of fast){const n=D.names[e[9]],k=risk(e);if(k>0.2&&(!worst[n]||k>worst[n].k))worst[n]={k,e}}
 const top=Object.entries(worst).sort((a,b)=>b[1].k-a[1].k).slice(0,3);
 for(const [n,{k,e}] of top){
  const why=Object.entries(factors(e)).sort((a,b)=>b[1]*D.weights[b[0]]-a[1]*D.weights[a[0]])[0][0];
  const li=document.createElement('li');li.textContent=n+': risk '+Math.round(k*100)+', about '+e[10]+' m high. Main factor: '+NAMES[why].toLowerCase()+'.';$('list').append(li);
 }
 if(!top.length)$('list').textContent='None stands out at this rain level.';
 for(const k in NAMES){
  const avg=r=>Math.round(r.reduce((a,e)=>a+e[2]*e[k==='low'?4:k==='water'?5:k==='flat'?6:7],0)/r.reduce((a,e)=>a+e[2],0));
  const p=document.createElement('p');p.textContent=NAMES[k]+' (weight '+Math.round(D.weights[k]*100)+'%): fastest '+avg(fast)+', lower-risk '+avg(safe);$('mix').append(p);
 }
 share='Tsira route check ('+($('from').value||'my start')+' to '+($('to').value||'my destination')+', '+$('rain').value+' mm/hr rain)\n'+verdict+(same?'':'\nExtra: '+stats[0][1]+', '+stats[1][1]+'.')+(top.length?'\nWatch out on the usual way: '+top.map(x=>x[0]).join(', '):'')+'\nModelled estimate, not a safety guarantee.';
 if(fit)map.fitBounds(L.latLngBounds(line(safe).concat(line(fast))),{paddingTopLeft:innerWidth>900?[380,40]:[20,20],paddingBottomRight:innerWidth>900?[320,220]:[20,20]});
}
const inside=p=>D&&p[1]>=D.bbox[0]&&p[0]>=D.bbox[1]&&p[1]<=D.bbox[2]&&p[0]<=D.bbox[3];
function setPoint(which,p,label){
 if(!inside(p)){say("We don't cover this location yet.");return}
 if(which==='A')A=p;else B=p;
 $(which==='A'?'from':'to').value=label;say('');draw(true);
}
function trip(a,b){A=PLACES[a];B=PLACES[b];$('from').value=a;$('to').value=b;draw(true)}
for(const n in PLACES){const o=document.createElement('option');o.value=n;$('areas').append(o)}
for(const [a,b] of [['Yaba','Victoria Island'],['Yaba','Ikoyi'],['Surulere','Victoria Island'],['Ikeja','Lekki Phase 1']]){const x=document.createElement('button');x.textContent=a+' to '+b;x.onclick=()=>trip(a,b);$('trips').append(x)}
$('from').onchange=e=>PLACES[e.target.value]?setPoint('A',PLACES[e.target.value],e.target.value):say('Pick an area from the list, or tap the map.');
$('to').onchange=e=>PLACES[e.target.value]?setPoint('B',PLACES[e.target.value],e.target.value):say('Pick an area from the list, or tap the map.');
$('pickA').onclick=()=>{pick='A';reporting=false;say('Tap the map to set your start.')};
$('pickB').onclick=()=>{pick='B';reporting=false;say('Tap the map to set your destination.')};
$('report').onclick=()=>{reporting=true;pick=null;say('Tap the flooded road. Only you will see this report.')};
$('clear').onclick=()=>{blocked.clear();say('Reports cleared.');draw()};
$('me').onclick=()=>navigator.geolocation.getCurrentPosition(p=>setPoint('A',[p.coords.latitude,p.coords.longitude],'My location'),()=>say('Location not available. Tap the map instead.'));
map.on('click',ev=>{
 const p=[ev.latlng.lat,ev.latlng.lng];
 if(pick){setPoint(pick,p,'Pinned point');pick=null}
 else if(reporting&&D){
  let best,d=1e9;
  for(const e of D.edges)for(const q of line([e])){const x=(q[0]-p[0])**2+(q[1]-p[1])**2;if(x<d){d=x;best=e}}
  if(d>1e-5){say('No road there. Tap closer to a road.');return}
  blocked.add(key(best[0],best[1]));reporting=false;say('Reported: '+D.names[best[9]]+'. Routes now avoid it.');draw();
 }
});
$('rain').oninput=()=>{$('stamp').textContent='Showing a storm scenario.';draw()};
$('live').onclick=async()=>{
 try{
  const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude=6.5&longitude=3.39&hourly=precipitation&forecast_days=2&timeformat=unixtime');
  if(!r.ok)throw 0;
  const h=(await r.json()).hourly,now=Date.now()/1000;
  const peak=Math.max(...h.precipitation.filter((_,i)=>h.time[i]>=now-3600&&h.time[i]<now+86400));
  $('rain').value=Math.min(50,Math.round(peak));draw();
  $('stamp').textContent='Forecast peak for the next 24 hours: '+peak.toFixed(1)+' mm/hr, pulled '+new Date().toLocaleString('en-GB',{timeZone:'Africa/Lagos'})+'.';
 }catch(e){say('The forecast did not load. Use the rain slider.')}
};
for(const v of ['sedan','suv'])$(v).onclick=()=>{vehicle=v;$('sedan').classList.toggle('on',v==='sedan');$('suv').classList.toggle('on',v==='suv');draw()};
$('copy').onclick=()=>share?navigator.clipboard.writeText(share).then(()=>say('Copied. Paste it into WhatsApp.'),()=>say('Copying was blocked.')):say('Choose a trip first.');
$('how').onclick=()=>$('info').showModal();
draw();
fetch('tsira.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{
 D=j;out=[];for(const e of D.edges)(out[e[0]]||=[]).push(e);
 say('');trip('Yaba','Victoria Island');
}).catch(()=>say('The road map did not load. Check that tsira.json sits beside index.html, then reload.'));
