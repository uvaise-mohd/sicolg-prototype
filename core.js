/* SicolG back office: core (state, helpers, charts, layout, router) */
(function(){
const KEY='sicolg-proto-v2';
const IMG='https://product-images.eetgroup.com/images/1400px_jpg/';
const H=3600e3, D=24*H;
const NOW=Date.now();
// deterministic pseudo-random
function rng(seed){let s=seed>>>0||1;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function hash(str){let h=2166136261;for(const c of String(str)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
const DEPT_MARKUP={'Server, Computer & Printer Parts':.16,'Network':.18,'Consumer Electronics':.17,'POS & Auto-ID':.19,'ProAV Solutions':.2,'Surveillance & Security':.19,'Cables':.3};

function seed(){
  const P=window.CAT_PRODUCTS.map(r=>{
    const [sku,mpn,brand,name,dept,cat,leaf,price,uk,remote,ean,img,hasType]=r;
    const R=rng(hash(sku));
    const m=(DEPT_MARKUP[dept]||.18)*(0.55+R()*0.9);
    const cost=Math.round(price/(1+m)*100)/100;
    const cut=/\b(for|with|and|of|to|in|-|,)$/i.test(name.trim())||name.trim().endsWith(',')||name.trim().endsWith('-');
    return {sku,mpn,brand,name,fullName:'',dept,cat,leaf,price,cost,uk,remote,ean,img,hasType:!!hasType,status:'live',lockName:false,lockPrice:false,cut,seo:null,moves:[],desc:''};
  });
  const cust=[
   ['C3100','Northgate IT Ltd','Trade','30 days',20000,6240,0,'Priya S.',2025,['Sam Reid','Buyer','sam.reid@northgate.example','07700 900123'],'Leeds LS10 1AB'],
   ['C3101','Kestrel Networks','Trade','30 days',25000,11840,0,'Priya S.',2021,['Ali Khan','IT manager','ali@kestrel.example','07700 900201'],'Bristol BS1 4DJ'],
   ['C3102','Brightwell Schools Trust','Trade','30 days',15000,4120,0,'James P.',2022,['Helen Moss','Business manager','h.moss@brightwell.example','0117 496 0102'],'Bath BA1 1SU'],
   ['C3103','Harbour AV Services','Trade','30 days',8000,7980,2300,'James P.',2020,['Dan Ortiz','Director','dan@harbourav.example','07700 900303'],'Southampton SO14 2AQ'],
   ['C3104','Orbit Office Supplies','Trade','30 days',12000,3050,0,'Ayesha R.',2023,['Mia Chen','Purchasing','buying@orbit.example','0161 496 0104'],'Manchester M1 2HF'],
   ['C3105','Vale Data Centres','Trade','30 days',50000,18400,0,'Priya S.',2024,['Tom Hale','Ops lead','tom@valedc.example','029 2018 0105'],'Cardiff CF10 1EP'],
   ['C3106','Riverside Clinics Group','Trade','30 days',20000,9120,0,'Ayesha R.',2021,['Grace Lee','IT','it@riverside.example','0113 496 0106'],'York YO1 7HH'],
   ['C3107','Pinnacle Resellers','Trade','Card',0,0,0,'James P.',2024,['Raj Patel','Owner','raj@pinnacle.example','07700 900407'],'Leicester LE1 5YA'],
   ['C3108','M. Okafor','Retail','Card',0,0,0,'—',2026,['Michael Okafor','—','m.okafor@mail.example','07700 900508'],'London SE1 9SG'],
   ['C3109','J. Patel','Retail','Card',0,0,0,'—',2025,['Jay Patel','—','jay.p@mail.example','07700 900609'],'Slough SL1 1XW']
  ].map(c=>({id:c[0],name:c[1],type:c[2],terms:c[3],limit:c[4],used:c[5],overdue:c[6],manager:c[7],since:c[8],contacts:[{name:c[9][0],role:c[9][1],email:c[9][2],phone:c[9][3],canOrder:'Any amount',primary:true},...(c[2]==='Trade'?[{name:'Accounts team',role:'Accounts',email:'accounts@'+c[9][2].split('@')[1],phone:'',canOrder:'Invoices only'}]:[])],town:c[10],hold:c[6]>0,priceList:c[2]==='Trade'?'Trade standard (−3%)':'Retail',paidOrders:c[2]==='Trade'?12+(hash(c[0])%60):3}));
  const pick=(i)=>P[(i*37)%P.length];
  const statuses=['picking','confirmed','awaiting_supplier','packed','shipped','delivered','credit_hold','picking','shipped','delivered','confirmed','delivered','shipped','delivered','delivered','delivered','delivered','delivered'];
  const chans=['Web','Trade portal','Quote','API','Web','Trade portal'];
  const orders=statuses.map((st,i)=>{
    const R=rng(900+i);
    const c=cust[i===6?3:(i%7)];
    const n=1+Math.floor(R()*4);const lines=[];
    for(let k=0;k<n;k++){const p=pick(i*5+k+3);const qty=1+Math.floor(R()*(p.price<50?40:p.price<300?8:3));lines.push({sku:p.sku,qty,price:c.type==='Trade'?r2(p.price*.97):p.price,cost:p.cost});}
    const placed=NOW-(i<7?(i*1.4+.3)*H:(i-5)*D*0.8);
    return {id:'SO-'+(104260-i),custId:c.id,contact:c.contacts[0].name,placed,channel:chans[i%6],payment:c.type==='Trade'?'account':'card',status:st,lines,po:c.type==='Trade'?'PO-'+(7700+i*7):'',tracking:['shipped','delivered'].includes(st)?'JD0002'+(39000000+i*7193):'',invoice:['shipped','delivered'].includes(st)?'INV-'+(58200-i):'',history:[{at:placed,text:'Order placed via '+chans[i%6]}]};
  });
  const q=(id,c,title,lines,status,exp)=>({id,custId:c,title,lines:lines.map(([i,qty,pct])=>{const p=pick(i);return {sku:p.sku,qty,cost:p.cost,price:r2(p.cost*(1+pct))};}),status,created:NOW-2*D,expires:NOW+exp*D,orderId:null});
  const quotes=[q('Q-2291','C3105','Server room refresh',[[11,6,.09],[40,24,.12],[71,12,.1]],'approval',7),q('Q-2290','C3102','Meeting rooms, 6 sites',[[95,6,.2],[101,12,.22],[140,6,.18]],'sent',14),q('Q-2289','C3101','Campus Wi-Fi upgrade',[[52,20,.17],[61,40,.19]],'accepted',0),q('Q-2288','C3104','Label printers, 14 stores',[[160,14,.21],[171,28,.23]],'draft',14),q('Q-2287','C3106','Camera refresh',[[205,9,.2],[214,3,.24]],'requested',14)];
  const rmas=[
   {id:'RMA-2041',orderId:'SO-104246',custId:'C3101',sku:orders[14].lines[0].sku,qty:1,reason:'Faulty',note:'Ports stopped working after firmware update. Photos attached.',status:'received',resolution:'',created:NOW-2*D},
   {id:'RMA-2040',orderId:'SO-104248',custId:'C3108',sku:orders[12].lines[0].sku,qty:1,reason:'Not needed',note:'Ordered the wrong length.',status:'requested',resolution:'',created:NOW-4*H},
   {id:'RMA-2038',orderId:'SO-104243',custId:'C3104',sku:orders[17].lines[0].sku,qty:1,reason:'Wrong item',note:'Received a different model.',status:'approved',resolution:'',created:NOW-D},
   {id:'RMA-2035',orderId:'SO-104245',custId:'C3102',sku:orders[15].lines[0].sku,qty:2,reason:'Faulty',note:'',status:'resolved',resolution:'Refund',created:NOW-6*D}];
  const feeds=[
   {id:'eet-stock',name:'EET Europarts · stock and cost',method:'API',schedule:'Every 2 hours',products:171920,status:'ok',last:NOW-21*60e3,changed:2814,hist:[2410,2977,2660,3120,2710,2814]},
   {id:'eet-full',name:'EET Europarts · full catalogue',method:'SFTP · CSV',schedule:'Daily 02:00',products:190110,status:'review',last:NOW-12*H,changed:412,hist:[96,140,210,88,160,412],review:412},
   {id:'sup-b',name:'Supplier B · full catalogue',method:'FTP · XML',schedule:'Daily 06:00',products:18190,status:'failed',last:NOW-8*H,changed:0,hist:[1820,1640,1905,1710,1802,0],error:'File stock_full.xml not found on FTP'},
   {id:'own',name:'Own warehouse · stock',method:'Internal',schedule:'Real time',products:2140,status:'ok',last:NOW-4*60e3,changed:61,hist:[44,70,38,52,49,61]}];
  const feedLog=[
   {at:NOW-4*60e3,feed:'Own warehouse · stock',read:2140,changed:61,errors:0,dur:'3 s',result:'OK'},
   {at:NOW-21*60e3,feed:'EET Europarts · stock and cost',read:171920,changed:2814,errors:0,dur:'3 m 58 s',result:'OK'},
   {at:NOW-2*H-21*60e3,feed:'EET Europarts · stock and cost',read:171920,changed:2710,errors:4,dur:'4 m 06 s',result:'OK'},
   {at:NOW-8*H,feed:'Supplier B · full catalogue',read:0,changed:0,errors:1,dur:'2 s',result:'Failed'},
   {at:NOW-12*H,feed:'EET Europarts · full catalogue',read:190110,changed:412,errors:0,dur:'11 m 02 s',result:'Review'}];
  const rules=[
   {id:'r1',scope:'Product',match:'Locked prices',markup:null,min:null,round:'—',fixed:true},
   {id:'r2',scope:'Department',match:'Cables',markup:30,min:15,round:'.99'},
   {id:'r3',scope:'Department',match:'Network',markup:18,min:10,round:'.95'},
   {id:'r4',scope:'Department',match:'ProAV Solutions',markup:20,min:10,round:'.99'},
   {id:'r5',scope:'Department',match:'Surveillance & Security',markup:19,min:10,round:'.99'},
   {id:'r6',scope:'Department',match:'POS & Auto-ID',markup:19,min:10,round:'.99'},
   {id:'r7',scope:'Department',match:'Consumer Electronics',markup:17,min:8,round:'.99'},
   {id:'r8',scope:'Department',match:'Server, Computer & Printer Parts',markup:16,min:8,round:'.00'}];
  const apps=[
   {id:'A1',name:'Ridgeway Computers Ltd',ch:'12841092',chStatus:'Active · 9 years',vat:true,spend:'£5–10k a month',contact:'Lewis Grant',status:'waiting'},
   {id:'A2',name:'Folkestone Tech Hub',ch:'14550218',chStatus:'Active · 2 years',vat:true,spend:'£1–5k a month',contact:'Nina Shah',status:'waiting'},
   {id:'A3',name:'Quantum Prints',ch:'—',chStatus:'Not found',vat:false,spend:'Not given',contact:'Unknown',status:'waiting'}];
  const users=[
   {name:'Sicol Admin',email:'admin@sicolg.co.uk',role:'Owner',last:'Now',twofa:true},
   {name:'Priya S.',email:'priya@sicolg.co.uk',role:'Sales',last:'12 min ago',twofa:true},
   {name:'James P.',email:'james@sicolg.co.uk',role:'Pricing',last:'1 h ago',twofa:true},
   {name:'Ayesha R.',email:'ayesha@sicolg.co.uk',role:'Accounts',last:'Today',twofa:true},
   {name:'Dan W.',email:'warehouse@sicolg.co.uk',role:'Warehouse',last:'Today',twofa:false},
   {name:'Sarah K.',email:'sarah@sicolg.co.uk',role:'Catalogue',last:'Yesterday',twofa:true}];
  const audit=[
   {at:NOW-4*60e3,who:'System',text:'Own warehouse stock sync · 61 rows changed'},
   {at:NOW-21*60e3,who:'System',text:'EET stock and cost sync · 2,814 rows changed'},
   {at:NOW-50*60e3,who:'James P.',text:'Rule “Network” markup 16% → 18%'},
   {at:NOW-2*H,who:'Ayesha R.',text:'Credit limit for Kestrel Networks £20,000 → £25,000'},
   {at:NOW-3*H,who:'Sarah K.',text:'Locked product name on '+P[3].sku},
   {at:NOW-5*H,who:'Owner',text:'Refund £86.88 on RMA-2035'}];
  const notes=[
   {at:NOW-8*H,text:'Supplier B feed failed: file missing on FTP',link:'#/feeds',read:false},
   {at:NOW-12*H,text:'412 price changes paused for review (moved more than 15%)',link:'#/feeds',read:false},
   {at:NOW-2*H,text:'3 trade applications waiting for approval',link:'#/customers',read:false},
   {at:NOW-4*H,text:'New return request RMA-2040 from M. Okafor',link:'#/returns',read:true}];
  return {v:2,role:'Owner',products:P,customers:cust,orders,quotes,rmas,feeds,feedLog,rules,apps,users,audit,notes,imports:[],integrations:{stripe:true,carriers:true,xero:true,email:true,search:true,ch:true,resell:true,merchant:false,webhooks:true},seq:{order:104261,quote:2292,rma:2042,inv:58201}};
}
function r2(n){return Math.round(n*100)/100;}
let S;
try{S=JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){S=null;}
if(!S||S.v!==2)S=seed();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
function reset(){try{localStorage.removeItem(KEY);}catch(e){}S=seed();window.S=S;save();ui={};go(location.hash||'#/dashboard',true);toast('Demo data reset');}

// ---------- helpers ----------
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=(n,dp=2)=>(n<0?'−':'')+'£'+Math.abs(n).toLocaleString('en-GB',{minimumFractionDigits:dp,maximumFractionDigits:dp});
const num=n=>Math.round(n).toLocaleString('en-GB');
const pct=(n,dp=1)=>(n*100).toFixed(dp)+'%';
const ago=t=>{const s=(Date.now()-t)/1000;if(s<60)return'just now';if(s<3600)return Math.floor(s/60)+' min ago';if(s<86400)return Math.floor(s/3600)+' h ago';const d=Math.floor(s/86400);return d===1?'yesterday':d+' days ago';};
const when=t=>{const d=new Date(t),n=new Date();const hm=d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});if(d.toDateString()===n.toDateString())return'Today '+hm;const y=new Date(n-D);if(d.toDateString()===y.toDateString())return'Yesterday '+hm;return d.toLocaleDateString('en-GB',{day:'numeric',month:'short'})+' '+hm;};
const dateS=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const prod=sku=>S.products.find(p=>p.sku===sku);
const cust=id=>S.customers.find(c=>c.id===id);
const order=id=>S.orders.find(o=>o.id===id);
const nameOf=p=>p?(p.fullName||p.name):'(removed)';
const margin=(price,cost)=>price>0?(price-cost)/price:0;
const orderTotals=o=>{const net=o.lines.reduce((a,l)=>a+l.price*l.qty,0);const cost=o.lines.reduce((a,l)=>a+l.cost*l.qty,0);const ship=net>=250||net===0?0:9.95;const vat=(net+ship)*.2;return {net,cost,ship,vat,gross:net+ship+vat,margin:net?(net-cost)/net:0};};
const thumb=p=>p&&p.img?`<img class="thumb" loading="lazy" src="${IMG}${esc(p.img)}" alt="" onerror="this.outerHTML='<div class=&quot;thumb none&quot;>no image</div>'">`:'<div class="thumb none">no image</div>';
const stockText=p=>p.uk>0?`<span class="ok">${p.uk>500?'500+':p.uk} in UK stock</span>`:p.remote>0?`<span class="warn">${p.remote>500?'500+':p.remote} at supplier · 2–4 days</span>`:'<span class="bad">No stock</span>';
const STATUS={pending:'Pending payment',credit_hold:'Credit hold',confirmed:'Confirmed',awaiting_supplier:'Awaiting supplier',picking:'Picking',packed:'Packed',shipped:'Shipped',delivered:'Delivered',cancelled:'Cancelled'};
const statusChip=s=>{const c={credit_hold:'bad',cancelled:'',confirmed:'blue',awaiting_supplier:'warn',picking:'blue',packed:'blue',shipped:'grn',delivered:'ok',pending:'warn'}[s]||'';return `<span class="chip ${c}">${STATUS[s]||s}</span>`;};
const PERMS={
 'Owner':{cost:1,price:1,refund:1,credit:1,approve:1,catalogue:1,orders:1,keys:1},
 'Catalogue':{cost:1,catalogue:1,orders:0},
 'Pricing':{cost:1,price:1,approve:1,catalogue:1},
 'Sales':{orders:1},
 'Warehouse':{orders:1},
 'Accounts':{cost:1,refund:1,credit:1,orders:1}};
const can=k=>!!(PERMS[S.role]||{})[k];
function deny(what){toast(`Your role (${S.role}) can't ${what}. Switch “View as” to Owner to try it.`);return false;}
function log(text,undo){S.audit.unshift({at:Date.now(),who:S.role==='Owner'?'Sicol Admin':S.role+' user',text,undo:undo||null});save();}
function notify(text,link){S.notes.unshift({at:Date.now(),text,link,read:false});save();}
function toast(html,ms=3800){const t=document.createElement('div');t.className='toast';t.innerHTML=html;document.getElementById('toasts').appendChild(t);setTimeout(()=>t.remove(),ms);}
function download(name,rows){const csv=rows.map(r=>r.map(v=>{v=String(v==null?'':v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}).join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=name;document.body.appendChild(a);a.click();a.remove();}
function modal(html,wide){const m=document.getElementById('modal');m.innerHTML=`<div class="box ${wide?'wide':''}" role="dialog" aria-modal="true">${html}</div>`;m.classList.add('on');const f=m.querySelector('input,select,textarea,button');if(f)f.focus();}
function closeModal(){const m=document.getElementById('modal');m.classList.remove('on');m.innerHTML='';}

// ---------- charts (plain SVG) ----------
const C={navy:'#00407D',green:'#95AA21',sky:'#5B8DEF',teal:'#1E9E8F',amber:'#F79009',rose:'#D6457A',grey:'#98A2B3',purple:'#7A5AF8'};
const PAL=[C.navy,C.green,C.sky,C.teal,C.amber,C.rose,C.purple,C.grey];
function niceMax(v){if(v<=0)return 1;const p=Math.pow(10,Math.floor(Math.log10(v)));const n=v/p;return (n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10)*p;}
const kfmt=v=>v>=1e6?(v/1e6).toFixed(1)+'m':v>=1e3?(v/1e3).toFixed(v>=1e4?0:1)+'k':String(Math.round(v));
function spark(vals,color=C.navy){const w=200,h=30,mx=Math.max(...vals),mn=Math.min(...vals);const xs=i=>i*(w/(vals.length-1)),ys=v=>h-3-(v-mn)/((mx-mn)||1)*(h-6);const d=vals.map((v,i)=>(i?'L':'M')+xs(i).toFixed(1)+' '+ys(v).toFixed(1)).join('');return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="none" stroke="${color}" stroke-width="1.8" vector-effect="non-scaling-stroke"/></svg>`;}
function lineChart({labels,series,bars,h=240,yfmt=v=>'£'+kfmt(v),every=5}){
  const w=760,pl=44,pr=10,pt=10,pb=26,iw=w-pl-pr,ih=h-pt-pb;
  const all=[...series.flatMap(s=>s.values),...(bars?bars.values:[])];const mx=niceMax(Math.max(...all));
  const x=i=>pl+i*(iw/(labels.length-1||1)),y=v=>pt+ih-v/mx*ih;
  let g='';for(let k=0;k<=4;k++){const v=mx*k/4;g+=`<line x1="${pl}" x2="${w-pr}" y1="${y(v)}" y2="${y(v)}" stroke="#EAECF0"/><text x="${pl-6}" y="${y(v)+4}" text-anchor="end">${yfmt(v)}</text>`;}
  let b='';if(bars){const bw=Math.max(3,iw/labels.length*.55);const bmx=niceMax(Math.max(...bars.values));bars.values.forEach((v,i)=>{const bh=v/bmx*ih*.6;b+=`<rect x="${x(i)-bw/2}" y="${pt+ih-bh}" width="${bw}" height="${bh}" rx="2" fill="${bars.color||C.green}" opacity=".55"><title>${labels[i]}: ${bars.fmt?bars.fmt(v):v}</title></rect>`;});}
  let l='';series.forEach(s=>{const d=s.values.map((v,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(v).toFixed(1)).join('');if(s.area)l+=`<path d="${d}L${x(s.values.length-1)} ${pt+ih}L${pl} ${pt+ih}Z" fill="${s.color}" opacity=".08"/>`;l+=`<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.dash?1.5:2.2}" ${s.dash?'stroke-dasharray="5 4"':''}/>`;s.values.forEach((v,i)=>{l+=`<circle cx="${x(i)}" cy="${y(v)}" r="7" fill="transparent"><title>${labels[i]} · ${s.name}: ${yfmt(v)}</title></circle>`;});});
  let xl='';labels.forEach((t,i)=>{if(i%every===0||i===labels.length-1)xl+=`<text x="${x(i)}" y="${h-6}" text-anchor="middle">${esc(t)}</text>`;});
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="chart">${g}${b}${l}${xl}</svg>`;}
function stacked({labels,series,h=240,yfmt=v=>'£'+kfmt(v),pctMode=false}){
  const w=760,pl=46,pr=10,pt=10,pb=26,iw=w-pl-pr,ih=h-pt-pb;
  const tot=labels.map((_,i)=>series.reduce((a,s)=>a+s.values[i],0));const mx=pctMode?1:niceMax(Math.max(...tot));
  const bw=iw/labels.length*.6;let out='';
  for(let k=0;k<=4;k++){const v=mx*k/4;const yy=pt+ih-ih*k/4;out+=`<line x1="${pl}" x2="${w-pr}" y1="${yy}" y2="${yy}" stroke="#EAECF0"/><text x="${pl-6}" y="${yy+4}" text-anchor="end">${pctMode?Math.round(v*100)+'%':yfmt(v)}</text>`;}
  labels.forEach((lab,i)=>{let acc=0;const cx=pl+iw/labels.length*(i+.5);series.forEach(s=>{const v=pctMode?s.values[i]/(tot[i]||1):s.values[i];const hh=v/mx*ih;out+=`<rect x="${cx-bw/2}" y="${pt+ih-acc-hh}" width="${bw}" height="${Math.max(0,hh-1)}" fill="${s.color}"><title>${esc(lab)} · ${esc(s.name)}: ${pctMode?Math.round(v*100)+'%':yfmt(s.values[i])}</title></rect>`;acc+=hh;});out+=`<text x="${cx}" y="${h-6}" text-anchor="middle">${esc(lab)}</text>`;});
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="stacked bar chart">${out}</svg>`;}
function vbars({labels,values,h=220,color=C.navy,fmt=kfmt}){
  const w=760,pl=46,pr=10,pt=14,pb=26,iw=w-pl-pr,ih=h-pt-pb;const mx=niceMax(Math.max(...values));const bw=iw/labels.length*.62;let out='';
  for(let k=0;k<=4;k++){const yy=pt+ih-ih*k/4;out+=`<line x1="${pl}" x2="${w-pr}" y1="${yy}" y2="${yy}" stroke="#EAECF0"/><text x="${pl-6}" y="${yy+4}" text-anchor="end">${fmt(mx*k/4)}</text>`;}
  values.forEach((v,i)=>{const cx=pl+iw/labels.length*(i+.5);const hh=v/mx*ih;out+=`<rect x="${cx-bw/2}" y="${pt+ih-hh}" width="${bw}" height="${hh}" rx="3" fill="${Array.isArray(color)?color[i]:color}"><title>${esc(labels[i])}: ${num(v)}</title></rect><text x="${cx}" y="${pt+ih-hh-4}" text-anchor="middle" style="fill:#344054;font-weight:600">${fmt(v)}</text><text x="${cx}" y="${h-6}" text-anchor="middle">${esc(labels[i])}</text>`;});
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="bar chart">${out}</svg>`;}
function donut(items,{size=170,label='',sub=''}={}){const tot=items.reduce((a,b)=>a+b.value,0)||1;let a0=-Math.PI/2,out='';const r=size/2-10,cx=size/2,cy=size/2;
  items.forEach((it,i)=>{const a1=a0+it.value/tot*Math.PI*2;const large=a1-a0>Math.PI?1:0;const p=(a)=>[cx+r*Math.cos(a),cy+r*Math.sin(a)];const [x0,y0]=p(a0),[x1,y1]=p(a1);out+=`<path d="M${x0} ${y0}A${r} ${r} 0 ${large} 1 ${x1} ${y1}" fill="none" stroke="${it.color||PAL[i%8]}" stroke-width="22"><title>${esc(it.label)}: ${pct(it.value/tot)}</title></path>`;a0=a1;});
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="donut chart">${out}<text x="${cx}" y="${cy}" text-anchor="middle" style="font:700 18px Inter;fill:#111827">${esc(label)}</text><text x="${cx}" y="${cy+18}" text-anchor="middle" style="font:12px Inter;fill:#667085">${esc(sub)}</text></svg>`;}
function gauge(v,label){const r=70,cx=90,cy=86;const a=Math.PI*(1-Math.min(1,v));const x=cx+r*Math.cos(a),y=cy-r*Math.sin(a);return `<svg viewBox="0 0 180 104" width="200" role="img" aria-label="${esc(label)}"><path d="M20 86A70 70 0 0 1 160 86" fill="none" stroke="#EAECF0" stroke-width="16" stroke-linecap="round"/><path d="M20 86A70 70 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}" fill="none" stroke="${C.green}" stroke-width="16" stroke-linecap="round"/><text x="90" y="80" text-anchor="middle" style="font:700 24px Inter;fill:#111827">${Math.round(v*100)}%</text><text x="90" y="100" text-anchor="middle" style="font:11.5px Inter;fill:#667085">${esc(label)}</text></svg>`;}
const legend=items=>`<div class="legend">${items.map((s,i)=>`<span><i style="background:${s.color||PAL[i%8]}"></i>${esc(s.name||s.label)}</span>`).join('')}</div>`;
const hbars=(items,{color=C.navy,fmt=num}={})=>{const mx=Math.max(...items.map(i=>i.value));return items.map(i=>`<div class="hbar"><span title="${esc(i.label)}" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(i.label)}</span><div class="bar"><i style="width:${(i.value/mx*100).toFixed(1)}%;background:${i.color||color}"></i></div><span class="muted" style="text-align:right;min-width:90px">${fmt(i.value)}${i.sub?' · '+i.sub:''}</span></div>`).join('');};

// ---------- layout ----------
const ICON={
 dash:'<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>',
 ins:'<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
 rep:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
 box:'<path d="M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8"/>',
 imp:'<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
 tag:'<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
 feed:'<path d="M4 4a16 16 0 0 1 16 16M4 11a9 9 0 0 1 9 9"/><circle cx="5" cy="19" r="1.5"/>',
 seo:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/>',
 ord:'<path d="M6 2l-2 4v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6l-2-4zM4 6h16M16 10a4 4 0 0 1-8 0"/>',
 quo:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
 ret:'<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
 cus:'<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a6 6 0 0 0-4-5.6"/>',
 int:'<path d="M9 7V3M15 7V3M7 7h10v5a5 5 0 0 1-10 0zM12 17v4"/>',
 usr:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
 por:'<path d="M3 9l1-5h16l1 5M4 9v11h16V9M3 9h18M9 20v-6h6v6"/>',
 bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>',
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>'};
const ico=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
function navCounts(){return {
  orders:S.orders.filter(o=>['confirmed','picking','packed','awaiting_supplier','credit_hold'].includes(o.status)).length,
  quotes:S.quotes.filter(q=>['requested','approval','draft'].includes(q.status)).length,
  returns:S.rmas.filter(r=>!['resolved','rejected'].includes(r.status)).length,
  customers:S.apps.filter(a=>a.status==='waiting').length,
  feeds:S.feeds.filter(f=>f.status!=='ok').length};}
function renderSide(route){
  const n=navCounts();
  const item=(r,label,ic,cnt,alert)=>`<a class="nav ${route===r?'on':''}" href="#/${r}">${ico(ic)}<span>${label}</span>${cnt?`<span class="cnt ${alert?'alert':''}">${cnt}</span>`:''}</a>`;
  document.getElementById('side').innerHTML=`<div class="brand"><img src="logo.png" alt="Sicol"><span>Back office</span></div>
  <div class="grp">Overview</div>${item('dashboard','Dashboard','dash')}${item('insights','Catalogue health','ins')}${item('reports','Sales reports','rep')}
  <div class="grp">Catalogue</div>${item('products','Products','box','190k')}${item('import','Import and export','imp')}${item('pricing','Pricing rules','tag')}${item('feeds','Supplier feeds','feed',n.feeds,n.feeds)}${item('seo','SEO and content','seo')}
  <div class="grp">Sales</div>${item('orders','Orders','ord',n.orders)}${item('quotes','Quotes','quo',n.quotes)}${item('returns','Returns / RMA','ret',n.returns)}${item('customers','Customers','cus',n.customers,n.customers)}
  <div class="grp">System</div>${item('integrations','Plugins','int')}${item('users','Users and audit log','usr')}${item('portal','Trade portal (customer view)','por')}
  <div class="foot">Working prototype · real catalogue, sample orders<br>Data saved in this browser</div>`;}
function renderTop(){
  const unread=S.notes.filter(n=>!n.read).length;
  document.getElementById('top').innerHTML=`<button class="iconbtn" id="menuBtn" data-action="menu" aria-label="Open menu">${ico('menu')}</button>
  <div class="search">${ico('search')}<input id="q" placeholder="Search products, MPN, EAN, orders, customers" autocomplete="off" aria-label="Search"><kbd>/</kbd><div id="sres" role="listbox"></div></div>
  <div class="sp"></div>
  <label class="rolewrap small muted" style="display:flex;align-items:center;gap:6px">View as <select data-change="role" aria-label="View as role">${Object.keys(PERMS).map(r=>`<option ${r===S.role?'selected':''}>${r}</option>`).join('')}</select></label>
  <div style="position:relative"><button class="iconbtn" data-action="notif" aria-label="Notifications">${ico('bell')}${unread?`<span class="dot">${unread}</span>`:''}</button><div id="notif"></div></div>`;}
let ui={};window.ui=ui;
const ROUTES={};
function go(h,replace){if(replace)history.replaceState(null,'',h);else if(location.hash!==h){location.hash=h;return;}render();}
function render(){
  const full=location.hash.replace(/^#\/?/,'')||'dashboard';const [h,qs]=full.split('?');window.App.query=new URLSearchParams(qs||'');const [route,arg]=h.split('/');
  const fn=ROUTES[route]||ROUTES.dashboard;
  renderSide(['product'].includes(route)?'products':route==='order'?'orders':route==='quote'?'quotes':route==='customer'?'customers':route);
  renderTop();
  document.getElementById('side').classList.remove('open');
  let html;try{html=fn(arg?decodeURIComponent(arg):undefined);}catch(e){console.error(e);html=`<div class="note bad">Something went wrong on this screen: ${esc(e.message)}</div>`;}
  document.getElementById('view').innerHTML=html;
  document.title=(document.querySelector('#view h1')?.textContent||'Back office')+' · SicolG prototype';
  if(ui._scroll!==false)window.scrollTo(0,0);ui._scroll=true;
  if(ROUTES['after_'+route])ROUTES['after_'+route](arg);
}
function rerender(){ui._scroll=false;render();}
// actions
const A={};const CH={};
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-action]');
  if(!el){if(!e.target.closest('#notif')&&!e.target.closest('[data-action="notif"]')){const n=document.getElementById('notif');if(n)n.style.display='none';}if(!e.target.closest('.search')){const r=document.getElementById('sres');if(r)r.style.display='none';}if(e.target.id==='modal')closeModal();return;}
  const fn=A[el.dataset.action];if(fn){e.preventDefault();fn(el.dataset,el,e);}
});
document.addEventListener('change',e=>{const el=e.target.closest('[data-change]');if(el&&CH[el.dataset.change])CH[el.dataset.change](el.value,el,e);});
document.addEventListener('input',e=>{const el=e.target.closest('[data-input]');if(el&&CH[el.dataset.input])CH[el.dataset.input](el.value,el,e);if(e.target.id==='q')searchNow(e.target.value);});
document.addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();document.getElementById('q')?.focus();}if(e.key==='Escape'){closeModal();const r=document.getElementById('sres');if(r)r.style.display='none';}
  if(e.target.id==='q'&&e.key==='Enter'){const a=document.querySelector('#sres a');if(a){location.hash=a.getAttribute('href');document.getElementById('sres').style.display='none';}}});
function searchNow(q){const box=document.getElementById('sres');q=q.trim().toLowerCase();if(q.length<2){box.style.display='none';return;}
  const res=[];
  S.products.forEach(p=>{if(res.length<8&&(p.mpn.toLowerCase().includes(q)||p.sku.toLowerCase().includes(q)||String(p.ean).includes(q)||nameOf(p).toLowerCase().includes(q)||p.brand.toLowerCase().includes(q)))res.push(`<a href="#/product/${encodeURIComponent(p.sku)}"><span class="kind">Product</span><span><b>${esc(p.brand)} ${esc(nameOf(p))}</b><br><span class="mono muted">${esc(p.mpn)} · ${money(p.price)}</span></span></a>`);});
  S.orders.forEach(o=>{const c=cust(o.custId);if(o.id.toLowerCase().includes(q)||c.name.toLowerCase().includes(q)||(o.po||'').toLowerCase().includes(q))res.push(`<a href="#/order/${o.id}"><span class="kind">Order</span><span><b>${o.id}</b> · ${esc(c.name)}<br><span class="muted small">${STATUS[o.status]} · ${money(orderTotals(o).gross)}</span></span></a>`);});
  S.customers.forEach(c=>{if(c.name.toLowerCase().includes(q)||c.contacts.some(x=>x.name.toLowerCase().includes(q)))res.push(`<a href="#/customer/${c.id}"><span class="kind">Customer</span><span><b>${esc(c.name)}</b><br><span class="muted small">${c.type} · ${esc(c.town)}</span></span></a>`);});
  S.quotes.forEach(x=>{if(x.id.toLowerCase().includes(q)||x.title.toLowerCase().includes(q))res.push(`<a href="#/quote/${x.id}"><span class="kind">Quote</span><span><b>${x.id}</b> · ${esc(x.title)}</span></a>`);});
  box.innerHTML=res.slice(0,14).join('')||`<div class="empty">No matches in the demo data for “${esc(q)}”. The live system searches all 190,110 products.</div>`;box.style.display='block';}
A.menu=()=>document.getElementById('side').classList.toggle('open');
A.notif=()=>{const n=document.getElementById('notif');if(n.style.display==='block'){n.style.display='none';return;}n.innerHTML=`<div style="padding:12px 14px;display:flex;justify-content:space-between;border-bottom:1px solid var(--line)"><b>Notifications</b><a href="#" data-action="readall" class="small">Mark all read</a></div>`+(S.notes.slice(0,15).map((x,i)=>`<a href="${x.link}" class="${x.read?'':'unread'}" data-action="opennote" data-i="${i}">${esc(x.text)}<br><span class="xs muted">${ago(x.at)}</span></a>`).join('')||'<div class="empty">Nothing new</div>');n.style.display='block';};
A.readall=()=>{S.notes.forEach(n=>n.read=true);save();rerender();};
A.opennote=(d)=>{const n=S.notes[+d.i];n.read=true;save();location.hash=n.link;document.getElementById('notif').style.display='none';rerender();};
A.reset=()=>{modal(`<h2>Reset the demo?</h2><p class="muted">This puts all orders, quotes, returns, prices and settings back to the starting sample data in this browser.</p><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px"><button class="btn" data-action="closemodal">Cancel</button><button class="btn pri" data-action="doreset">Reset demo</button></div>`);};
A.doreset=()=>{closeModal();reset();};
A.closemodal=()=>closeModal();
A.go=(d)=>{location.hash=d.href;};
CH.role=v=>{S.role=v;save();toast(`Now viewing as <b>${esc(v)}</b>. ${PERMS[v].cost?'':'Costs and margins are hidden for this role.'}`);rerender();};
window.addEventListener('hashchange',render);
window.App={S:()=>S,save,reset,esc,money,num,pct,ago,when,dateS,prod,cust,order,nameOf,margin,orderTotals,thumb,stockText,statusChip,STATUS,can,deny,log,notify,toast,download,modal,closeModal,C,PAL,spark,lineChart,stacked,vbars,donut,gauge,legend,hbars,ROUTES,A,CH,ui:()=>ui,render,rerender,go,r2,rng,hash,ico,IMG,NOW,H,D};
Object.defineProperty(window,'S',{get:()=>S,configurable:true});
})();
