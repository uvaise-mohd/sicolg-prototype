(function(){
const {esc,money,num,pct,ago,when,prod,nameOf,margin,thumb,stockText,can,deny,log,notify,toast,download,modal,closeModal,C,PAL,spark,lineChart,vbars,hbars,legend,ROUTES,A,CH,rng,hash,r2,IMG,H,D}=App;
const ST=window.CAT_STATS;
const DEPTS=['Server, Computer & Printer Parts','Network','Consumer Electronics','POS & Auto-ID','ProAV Solutions','Surveillance & Security','Cables'];
const ui=()=>App.ui();
const q=()=>App.query||new URLSearchParams();
const ruleFor=p=>window.S.rules.find(r=>r.scope==='Department'&&r.match===p.dept);

// ---------------- PRODUCTS ----------------
function filtered(){
  const S=window.S,f=ui().pf||(ui().pf={q:'',dept:'',stock:'',status:'',issue:'',sort:'',page:0});
  const qi=q().get('issue');if(qi!==null&&f._from!==location.hash){f.issue=qi;f.page=0;f._from=location.hash;}
  let list=S.products.filter(p=>{
    if(f.q){const s=f.q.toLowerCase();if(!(nameOf(p).toLowerCase().includes(s)||p.mpn.toLowerCase().includes(s)||p.sku.toLowerCase().includes(s)||String(p.ean).includes(s)||p.brand.toLowerCase().includes(s)))return false;}
    if(f.dept&&p.dept!==f.dept)return false;
    if(f.stock==='uk'&&!(p.uk>0))return false;if(f.stock==='remote'&&!(p.uk<=0&&p.remote>0))return false;if(f.stock==='none'&&(p.uk>0||p.remote>0))return false;
    if(f.status&&p.status!==f.status)return false;
    if(f.issue==='img'&&p.img)return false;if(f.issue==='ean'&&p.ean)return false;if(f.issue==='name'&&!(p.cut&&!p.fullName))return false;if(f.issue==='margin'&&!(margin(p.price,p.cost)<.08))return false;if(f.issue==='locked'&&!(p.lockName||p.lockPrice))return false;
    return true;});
  const s=f.sort;if(s){const [k,dir]=s.split(':');const val=p=>k==='price'?p.price:k==='margin'?margin(p.price,p.cost):k==='stock'?p.uk*1000+p.remote:nameOf(p);list=list.slice().sort((a,b)=>{const x=val(a),y=val(b);return (x>y?1:x<y?-1:0)*(dir==='d'?-1:1);});}
  return {f,list};
}
ROUTES.products=()=>{
  const S=window.S;const {f,list}=filtered();const sel=ui().sel||(ui().sel=new Set());
  const per=25,pages=Math.max(1,Math.ceil(list.length/per));if(f.page>=pages)f.page=0;const rows=list.slice(f.page*per,f.page*per+per);
  const th=(k,l,cls='')=>{const cur=f.sort.startsWith(k+':')?(f.sort.endsWith(':d')?' ↓':' ↑'):'';return `<th class="sort ${cls}" data-action="psort" data-k="${k}" scope="col">${l}${cur}</th>`;};
  return `<div class="ph"><div><h1>Products</h1><p>${num(ST.total)} products · ${ST.brandCount} brands · ${ST.leafN} categories. The ${S.products.length} rows below are real products from sicolg.co.uk; costs are estimated for the demo.</p></div>
   <div class="acts"><a class="btn" href="#/import">Bulk import</a><button class="btn" data-action="pexport">Export</button><a class="btn pri" href="#/product/new">New product</a></div></div>
  <div class="grid g4">
   <a class="card kpi" href="#/products" data-action="pissue" data-v="" style="color:inherit;text-decoration:none"><div class="lab">In UK stock</div><div class="val">${num(ST.uk)}</div><div class="sub">${pct(ST.uk/ST.total)} of the catalogue</div></a>
   <a class="card kpi" href="#" data-action="pissue" data-v="img" style="color:inherit;text-decoration:none"><div class="lab">Missing image</div><div class="val bad">${num(ST.noImg)}</div><div class="sub">${pct(ST.noImg/ST.total)} · show these</div></a>
   <a class="card kpi" href="#" data-action="pissue" data-v="ean" style="color:inherit;text-decoration:none"><div class="lab">Missing EAN</div><div class="val bad">${num(ST.noEan)}</div><div class="sub">${pct(ST.noEan/ST.total)} · blocks Google Shopping</div></a>
   <a class="card kpi" href="#" data-action="pissue" data-v="name" style="color:inherit;text-decoration:none"><div class="lab">Names cut off</div><div class="val warn">${num(ST.cutNames)}</div><div class="sub">end mid-phrase · show these</div></a>
  </div>
  <div class="card mt">
   <div class="filters">
    <input placeholder="Search name, SKU, MPN, EAN or brand" value="${esc(f.q)}" data-input="pq" aria-label="Search products">
    <select data-change="pdept" aria-label="Department"><option value="">All departments</option>${DEPTS.map(d=>`<option ${f.dept===d?'selected':''}>${d}</option>`).join('')}</select>
    <select data-change="pstock" aria-label="Stock"><option value="">Any stock</option><option value="uk" ${f.stock==='uk'?'selected':''}>In UK stock</option><option value="remote" ${f.stock==='remote'?'selected':''}>Supplier only</option><option value="none" ${f.stock==='none'?'selected':''}>No stock</option></select>
    <select data-change="pstatus" aria-label="Status"><option value="">Any status</option><option value="live" ${f.status==='live'?'selected':''}>Live</option><option value="hidden" ${f.status==='hidden'?'selected':''}>Hidden</option><option value="draft" ${f.status==='draft'?'selected':''}>Draft</option></select>
    <select data-change="pissue2" aria-label="Data issues"><option value="">Any data quality</option><option value="img" ${f.issue==='img'?'selected':''}>No image</option><option value="ean" ${f.issue==='ean'?'selected':''}>No EAN</option><option value="name" ${f.issue==='name'?'selected':''}>Name cut off</option>${can('cost')?`<option value="margin" ${f.issue==='margin'?'selected':''}>Margin under 8%</option>`:''}<option value="locked" ${f.issue==='locked'?'selected':''}>Locked fields</option></select>
   </div>
   ${sel.size?`<div class="note info mt" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>${sel.size} selected</b><button class="btn sm" data-action="bulk" data-v="hidden">Hide from site</button><button class="btn sm" data-action="bulk" data-v="live">Make live</button><button class="btn sm" data-action="bulk" data-v="lock">Lock prices</button><button class="btn sm" data-action="bulk" data-v="seo">Write SEO text</button><button class="btn sm" data-action="bulk" data-v="export">Export selection</button><button class="btn sm" data-action="bulk" data-v="clear">Clear</button></div>`:''}
  </div>
  <div class="card p0 mt"><div class="tw"><table class="t" style="min-width:${can('cost')?1060:900}px">
   <thead><tr><th style="width:36px"><input type="checkbox" aria-label="Select all on this page" data-action="selall" ${rows.length&&rows.every(p=>sel.has(p.sku))?'checked':''}></th><th style="width:52px"></th>${th('name','Product')}<th>Department</th>${can('cost')?th('margin','Cost','r'):''}${th('price','Sell ex VAT','r')}${can('cost')?th('margin','Margin','r'):''}${th('stock','Stock')}<th>Status</th></tr></thead>
   <tbody>${rows.map(p=>{const m=margin(p.price,p.cost);return `<tr class="click ${sel.has(p.sku)?'sel':''}" data-action="go" data-href="#/product/${encodeURIComponent(p.sku)}">
    <td data-action="selone" data-sku="${esc(p.sku)}" onclick="event.stopPropagation()"><input type="checkbox" aria-label="Select ${esc(p.mpn)}" ${sel.has(p.sku)?'checked':''} data-action="selone" data-sku="${esc(p.sku)}"></td>
    <td>${thumb(p)}</td>
    <td><div class="pname">${esc(p.brand)} ${esc(nameOf(p))}${p.lockName?'<span class="lock">name locked</span>':''}${p.lockPrice?'<span class="lock">price locked</span>':''}${p.cut&&!p.fullName?' <span class="chip warn">name cut</span>':''}</div><div class="pmeta">${esc(p.sku)} · MPN ${esc(p.mpn)} · ${p.ean?'EAN '+esc(p.ean):'<span class="bad">no EAN</span>'}</div></td>
    <td class="small">${esc(p.dept.replace('Server, Computer & Printer Parts','Server & PC parts'))}<div class="muted xs">${esc(p.leaf)}</div></td>
    ${can('cost')?`<td class="r">${money(p.cost)}</td>`:''}<td class="r"><b>${money(p.price)}</b></td>${can('cost')?`<td class="r ${m<.08?'bad':''}">${pct(m)}</td>`:''}
    <td class="small">${stockText(p)}</td><td>${p.status==='live'?'<span class="chip ok">Live</span>':p.status==='hidden'?'<span class="chip">Hidden</span>':'<span class="chip blue">Draft</span>'}</td></tr>`;}).join('')||`<tr><td colspan="9"><div class="empty">No products match these filters.</div></td></tr>`}</tbody></table></div>
   <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-top:1px solid var(--line);flex-wrap:wrap;gap:8px" class="small muted"><span>${list.length?`${f.page*per+1}–${Math.min(list.length,(f.page+1)*per)} of ${list.length} in this demo`:'0 results'} · live system pages through all ${num(ST.total)}</span><span style="display:flex;gap:6px"><button class="btn sm" data-action="ppage" data-d="-1" ${f.page===0?'disabled':''}>Previous</button><button class="btn sm" data-action="ppage" data-d="1" ${f.page>=pages-1?'disabled':''}>Next</button></span></div></div>`;
};
let tmr;CH.pq=v=>{ui().pf.q=v;ui().pf.page=0;clearTimeout(tmr);tmr=setTimeout(()=>{App.rerender();const i=document.querySelector('[data-input="pq"]');if(i){i.focus();i.setSelectionRange(v.length,v.length);}},220);};
CH.pdept=v=>{ui().pf.dept=v;ui().pf.page=0;App.rerender();};CH.pstock=v=>{ui().pf.stock=v;ui().pf.page=0;App.rerender();};CH.pstatus=v=>{ui().pf.status=v;ui().pf.page=0;App.rerender();};CH.pissue2=v=>{ui().pf.issue=v;ui().pf.page=0;App.rerender();};
A.pissue=d=>{filtered();ui().pf.issue=d.v;ui().pf.page=0;App.rerender();};
A.psort=d=>{const f=ui().pf;f.sort=f.sort===d.k+':a'?d.k+':d':d.k+':a';App.rerender();};
A.ppage=d=>{ui().pf.page+=+d.d;App.rerender();};
A.selone=(d,el,e)=>{e.stopPropagation();const s=ui().sel;s.has(d.sku)?s.delete(d.sku):s.add(d.sku);App.rerender();};
A.selall=(d,el,e)=>{e.stopPropagation();const {f,list}=filtered();const rows=list.slice(f.page*25,f.page*25+25);const s=ui().sel;const all=rows.every(p=>s.has(p.sku));rows.forEach(p=>all?s.delete(p.sku):s.add(p.sku));App.rerender();};
const csvRows=list=>[['SKU','MPN','Brand','Name','Department','Category','Sell ex VAT','UK stock','Supplier stock','EAN','Status'],...list.map(p=>[p.sku,p.mpn,p.brand,nameOf(p),p.dept,p.leaf,p.price,p.uk,p.remote,p.ean,p.status])];
A.pexport=()=>{const {list}=filtered();download('sicolg-products.csv',csvRows(list));toast(`Exported ${list.length} products to sicolg-products.csv`);log(`Exported ${list.length} products to CSV`);};
A.bulk=d=>{const S=window.S,s=ui().sel;const items=S.products.filter(p=>s.has(p.sku));
  if(d.v==='clear'){s.clear();return App.rerender();}
  if(d.v==='export'){download('sicolg-selection.csv',csvRows(items));toast(`Exported ${items.length} products`);return;}
  if(!can('catalogue'))return deny('change products');
  if(d.v==='lock'){if(!can('price'))return deny('lock prices');items.forEach(p=>p.lockPrice=true);log(`Locked prices on ${items.length} products`);}
  else if(d.v==='seo'){items.forEach(p=>p.seo=genSeo(p));log(`Wrote SEO title and description for ${items.length} products`);}
  else {items.forEach(p=>p.status=d.v);log(`Set ${items.length} products to ${d.v}`);}
  App.save();toast(`Updated ${items.length} products`);s.clear();App.rerender();};

// ---------------- PRODUCT EDIT ----------------
function fullNameSuggest(p){let n=p.name.trim().replace(/[,\-]+$/,'').replace(/\s+(for|with|and|of|to|in)$/i,'').trim();const leaf=p.leaf.replace(/s$/,'');return `${p.brand} ${n}${n.toLowerCase().includes(leaf.toLowerCase())?'':' — '+leaf}${p.mpn?' ('+p.mpn+')':''}`;}
function genSeo(p){const nm=p.fullName||fullNameSuggest(p);return {title:(nm.length>58?nm.slice(0,57)+'…':nm)+' | SicolG',desc:`Buy ${p.brand} ${nameOf(p)} (MPN ${p.mpn}) from SicolG. ${p.uk>0?'In UK stock for next-day dispatch.':'Supplied in 2–4 working days.'} Trade pricing ex VAT, free UK delivery over £250.`.slice(0,158),approved:false};}
App.genSeo=genSeo;
const priceHist=p=>{const R=rng(hash(p.sku+'h'));let v=p.price*(1.04+R()*.06);return [...Array(13)].map((_,i)=>{v=i===12?p.price:v*(0.985+R()*.03);return r2(v);});};
ROUTES.product=sku=>{
  const S=window.S;
  if(sku==='new'){return `<div class="crumb"><a href="#/products">Products</a> / New</div><div class="ph"><div><h1>New product</h1><p>Add a product the feeds don't carry, such as an own-brand item or a bundle.</p></div></div>
   <div class="card" style="max-width:760px"><div class="grid g2">
    <label class="f">Brand<input class="inp" id="np_brand" value="SicolG"></label><label class="f">MPN<input class="inp" id="np_mpn" placeholder="Manufacturer part number"></label>
    <label class="f" style="grid-column:1/-1">Product name<input class="inp" id="np_name" placeholder="Full product name"></label>
    <label class="f">Department<select class="sel" id="np_dept">${DEPTS.map(d=>`<option>${d}</option>`).join('')}</select></label><label class="f">Category<input class="inp" id="np_leaf" placeholder="e.g. Video Adapters"></label>
    <label class="f">Cost ex VAT (£)<input class="inp" id="np_cost" type="number" step="0.01" value="10.00"></label><label class="f">Own stock<input class="inp" id="np_uk" type="number" value="0"></label>
    <label class="f">EAN<input class="inp" id="np_ean" placeholder="13 digits"></label><label class="f">Status<select class="sel" id="np_status"><option value="draft">Draft (not on site)</option><option value="live">Live</option></select></label>
   </div><div class="note info mt small">The sell price is set by the department's pricing rule. You can lock a different price after saving.</div>
   <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px"><a class="btn" href="#/products">Cancel</a><button class="btn pri" data-action="createprod">Create product</button></div></div>`;}
  const p=prod(sku);if(!p)return `<div class="note bad">Product ${esc(sku)} isn't in this demo.</div>`;
  const tab=ui().ptab||'general';const m=margin(p.price,p.cost);const rule=ruleFor(p);const hist=priceHist(p);
  const t=(k,l)=>`<button class="${tab===k?'on':''}" data-action="ptab" data-v="${k}" role="tab" aria-selected="${tab===k}">${l}</button>`;
  let body='';
  if(tab==='general')body=`<div class="grid g21"><div class="card"><div class="grid g2">
     <div style="grid-column:1/-1;display:flex;gap:14px;align-items:center">${p.img?`<img src="${IMG}${esc(p.img)}" alt="" style="width:96px;height:96px;object-fit:contain;border:1px solid var(--line);border-radius:10px;background:#fff">`:'<div class="thumb none" style="width:96px;height:96px">no image</div>'}<div class="small muted">${p.img?'Image from the supplier feed · <a href="#" data-action="toastmsg" data-m="In the live system you upload or replace images here.">Replace</a>':'<b class="bad">No image.</b> One of '+num(ST.noImg)+' products without one. <a href="#" data-action="toastmsg" data-m="In the live system you upload an image here, or pull one from another supplier.">Add image</a>'}</div></div>
     <label class="f" style="grid-column:1/-1">Product name ${p.lockName?'<span class="lock">locked · feeds will not overwrite</span>':''}<input class="inp" id="pe_name" value="${esc(p.fullName||p.name)}"></label>
     ${p.cut&&!p.fullName?`<div class="note warn small" style="grid-column:1/-1">The feed cuts this name at ${p.name.length} characters: “${esc(p.name)}”. <a href="#" data-action="suggestname">Suggest a full name</a></div>`:''}
     <label class="f">Brand<input class="inp" value="${esc(p.brand)}" disabled></label><label class="f">Status<select class="sel" id="pe_status"><option value="live" ${p.status==='live'?'selected':''}>Live</option><option value="hidden" ${p.status==='hidden'?'selected':''}>Hidden</option><option value="draft" ${p.status==='draft'?'selected':''}>Draft</option></select></label>
     <label class="f">MPN<input class="inp mono" value="${esc(p.mpn)}" disabled></label><label class="f">EAN<input class="inp mono" id="pe_ean" value="${esc(p.ean)}" placeholder="Missing: add it to list on Google Shopping"></label>
     <label class="f">Department<input class="inp" value="${esc(p.dept)}" disabled></label><label class="f">Category<input class="inp" value="${esc(p.cat)} › ${esc(p.leaf)}" disabled></label>
     <label class="f" style="grid-column:1/-1">Description<textarea class="inp" id="pe_desc" rows="4" placeholder="No description in the feed.">${esc(p.desc)}</textarea></label>
     <div style="grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" data-action="writedesc">Draft a description</button><label class="small" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pe_lockname" ${p.lockName?'checked':''}> Lock name and description against feed updates</label></div>
    </div></div>
    <div style="display:flex;flex-direction:column;gap:16px">${priceCard(p,m,rule,hist)}${stockCard(p)}</div></div>`;
  if(tab==='pricing')body=`<div class="grid g2">${priceCard(p,m,rule,hist,true)}<div class="card"><h2>Trade tiers</h2><table class="t mt"><tbody>
     <tr><td>Retail (website)</td><td class="r"><b>${money(p.price)}</b></td></tr><tr><td>Trade standard (−3%)</td><td class="r">${money(p.price*.97)}</td></tr><tr><td>Reseller gold (−6%)</td><td class="r">${money(p.price*.94)}</td></tr><tr><td>10+ units (−5% extra)</td><td class="r">${money(p.price*.97*.95)}</td></tr><tr><td>Contract · Vale Data Centres</td><td class="r">${money(Math.max(p.cost*1.06,p.price*.9))} <span class="lock">fixed</span></td></tr></tbody></table></div></div>`;
  if(tab==='stock')body=`<div class="grid g2">${stockCard(p,true)}<div class="card"><h2>Stock movements</h2><div class="timeline mt">${(p.moves.length?p.moves:[{at:Date.now()-2*H,text:'Feed sync · supplier stock '+p.remote},{at:Date.now()-26*H,text:'Feed sync · UK stock '+p.uk}]).slice(0,10).map(x=>`<div><b>${when(x.at)}</b><span>${esc(x.text)}</span></div>`).join('')}</div></div></div>`;
  if(tab==='seo'){const s=p.seo||genSeo(p);body=`<div class="grid g2"><div class="card"><h2>Search listing</h2><div style="border:1px solid var(--line);border-radius:10px;padding:14px;margin-top:12px"><div class="xs ok">sicolg.co.uk › ${esc(p.dept.toLowerCase().replace(/[^a-z]+/g,'-'))} › ${esc(p.mpn.toLowerCase())}</div><div style="color:#1a0dab;font-size:17px;margin:4px 0">${esc(s.title)}</div><div class="small muted">${esc(s.desc)}</div></div>
    <label class="f mt">Title (${s.title.length} characters)<input class="inp" id="seo_t" value="${esc(s.title)}"></label><label class="f mt">Description (${s.desc.length} characters)<textarea class="inp" id="seo_d" rows="3">${esc(s.desc)}</textarea></label>
    <div style="display:flex;gap:8px;margin-top:12px"><button class="btn" data-action="seoregen">Redraft</button><button class="btn pri" data-action="seosave">${p.seo&&p.seo.approved?'Saved · update':'Approve and save'}</button></div></div>
    <div class="card"><h2>Google Shopping readiness</h2><table class="t mt"><tbody><tr><td>Price and stock</td><td class="r ok">Ready</td></tr><tr><td>Image</td><td class="r ${p.img?'ok':'bad'}">${p.img?'Ready':'Missing'}</td></tr><tr><td>GTIN (EAN)</td><td class="r ${p.ean?'ok':'bad'}">${p.ean?'Ready':'Missing'}</td></tr><tr><td>Product type</td><td class="r ${p.hasType?'ok':'warn'}">${p.hasType?'Ready':'Missing'}</td></tr><tr><td>Full product name</td><td class="r ${p.cut&&!p.fullName?'warn':'ok'}">${p.cut&&!p.fullName?'Cut off':'Ready'}</td></tr></tbody></table></div></div>`;}
  if(tab==='history'){const h=window.S.audit.filter(a=>a.text.includes(p.sku));body=`<div class="card"><h2>Change history</h2><div class="timeline mt">${h.map(a=>`<div><b>${when(a.at)}</b><span>${esc(a.who)} · ${esc(a.text)}</span></div>`).join('')}<div><b>${when(Date.now()-2*H)}</b><span>System · feed sync updated supplier stock</span></div><div><b>9 Dec 2026</b><span>System · imported from EET file of 4 Dec</span></div></div></div>`;}
  return `<div class="crumb"><a href="#/products">Products</a> / ${esc(p.dept)} / ${esc(p.leaf)}</div>
  <div class="ph"><div><h1>${esc(p.brand)} ${esc(nameOf(p))}</h1><p class="mono">${esc(p.sku)} · MPN ${esc(p.mpn)} · last feed update ${ago(Date.now()-2*H)}</p></div>
   <div class="acts"><a class="btn" href="https://sicolg.co.uk/" target="_blank" rel="noopener">View on site ↗</a><button class="btn" data-action="dupprod">Duplicate</button><button class="btn pri" data-action="saveprod">Save changes</button></div></div>
  <div class="tabs" role="tablist">${t('general','General')}${t('pricing','Pricing')}${t('stock','Stock')}${t('seo','SEO')}${t('history','History')}</div>${body}`;
};
function priceCard(p,m,rule,hist,full){
  return `<div class="card"><div class="hd"><h2>Price</h2>${p.lockPrice?'<span class="lock">price locked</span>':''}</div>
   <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="muted small">Sell price ex VAT</span><span style="font-size:26px;font-weight:700">${money(p.price)}</span></div>
   ${can('cost')?`<div class="grid g3 small mt"><div class="card" style="padding:10px;background:#F9FAFB;border:0">Best cost<br><b>${money(p.cost)}</b></div><div class="card" style="padding:10px;background:#F9FAFB;border:0">Margin<br><b class="${m<.08?'bad':''}">${pct(m)}</b></div><div class="card" style="padding:10px;background:#F9FAFB;border:0">Inc VAT<br><b>${money(p.price*1.2)}</b></div></div>
   <p class="small" style="margin:10px 0 0">${p.lockPrice?'Locked price: rules and feeds leave it alone.':rule?`Set by rule <a href="#/pricing">${esc(rule.match)}: cost + ${rule.markup}%, round to ${rule.round}</a>`:'Default rule'}</p>`:`<p class="small muted">Costs and margins are hidden for your role.</p>`}
   ${full||can('price')?`<div class="grid g2 mt"><label class="f">Override price ex VAT (£)<input class="inp" type="number" step="0.01" id="pe_price" value="${p.price}" ${can('price')?'':'disabled'}></label><label class="f" style="justify-content:flex-end"><span style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="pe_lockprice" ${p.lockPrice?'checked':''} ${can('price')?'':'disabled'}> Lock this price</span></label></div>`:''}
   <div class="small muted mt">Price over 90 days</div>${spark(hist)}</div>`;}
function stockCard(p,full){return `<div class="card"><h2>Stock by source</h2><table class="t mt"><thead><tr><th>Source</th><th class="r">Qty</th><th>Lead time</th></tr></thead><tbody>
  <tr><td>Own warehouse${p.uk>0?' · bin '+String.fromCharCode(65+hash(p.sku)%6)+'-'+(hash(p.sku)%20+1):''}</td><td class="r">${p.uk>500?'500+':p.uk}</td><td>Next day</td></tr><tr><td>EET Europarts</td><td class="r">${p.remote>500?'500+':p.remote}</td><td>2–4 days</td></tr><tr><td>Supplier B</td><td class="r">0</td><td>—</td></tr></tbody></table>
  <p class="small" style="margin:10px 0 0">Site shows: <b>${p.uk>0?`“${p.uk>500?'500+':p.uk} in stock — next-day dispatch”`:p.remote>0?'“Ships in 2–4 working days”':'“Out of stock — ask us to source it”'}</b></p>
  ${full?`<div class="grid g3 mt"><label class="f">Adjust own stock<input class="inp" type="number" id="adj_q" value="1"></label><label class="f">Reason<select class="sel" id="adj_r"><option>Stock take</option><option>Goods in</option><option>Damaged</option><option>Returned to stock</option></select></label><label class="f" style="justify-content:flex-end"><button class="btn" data-action="adjstock">Apply</button></label></div>`:`<button class="btn sm mt" data-action="ptab" data-v="stock">Adjust own stock</button>`}</div>`;}
const curP=()=>prod(decodeURIComponent(location.hash.split('/')[2]||''));
A.ptab=d=>{ui().ptab=d.v;App.rerender();};
A.toastmsg=d=>toast(esc(d.m));
A.suggestname=()=>{const p=curP();const s=fullNameSuggest(p);document.getElementById('pe_name').value=s.replace(p.brand+' ','');toast('Suggested from brand, name, category and MPN. Check it, then save.');};
A.writedesc=()=>{const p=curP();document.getElementById('pe_desc').value=`${p.brand} ${nameOf(p)}, part number ${p.mpn}${p.ean?', EAN '+p.ean:''}. ${p.leaf} for the ${p.dept} range. ${p.uk>0?'Held in UK stock for next-day dispatch when ordered by 4 pm.':'Supplied from our distributor in 2–4 working days.'} Trade pricing available on account.`;toast('Draft written from the product data. Edit it, then save.');};
A.saveprod=()=>{const S=window.S,p=curP();if(!can('catalogue')&&!can('price'))return deny('edit products');const ch=[];
  const g=id=>document.getElementById(id);
  if(g('pe_name')){const nn=g('pe_name').value.trim();if(nn&&nn!==(p.fullName||p.name)){ch.push(`name “${nameOf(p)}” → “${nn}”`);p.fullName=nn;p.lockName=true;}}
  if(g('pe_status')&&g('pe_status').value!==p.status){ch.push(`status ${p.status} → ${g('pe_status').value}`);p.status=g('pe_status').value;}
  if(g('pe_ean')&&g('pe_ean').value.trim()!==String(p.ean)){p.ean=g('pe_ean').value.trim();ch.push('EAN updated');}
  if(g('pe_desc')&&g('pe_desc').value!==p.desc){p.desc=g('pe_desc').value;ch.push('description updated');}
  const nameChanged=ch.some(c=>c.startsWith('name '));
  if(!nameChanged&&g('pe_lockname')&&g('pe_lockname').checked!==p.lockName){p.lockName=g('pe_lockname').checked;ch.push(p.lockName?'name locked':'name unlocked');}
  if(g('pe_price')&&can('price')){const np=r2(+g('pe_price').value);if(np>0&&np!==p.price){if(np<p.cost&&!confirmBelow(np,p))return;ch.push(`price ${money(p.price)} → ${money(np)}`);p.price=np;p.lockPrice=true;}}
  if(g('pe_lockprice')&&can('price')&&g('pe_lockprice').checked!==p.lockPrice){p.lockPrice=g('pe_lockprice').checked;ch.push(p.lockPrice?'price locked':'price unlocked');}
  if(!ch.length)return toast('No changes to save');
  log(`Edited ${p.sku}: ${ch.join(', ')}`);App.save();toast(`Saved ${esc(p.sku)} · ${ch.length} change${ch.length>1?'s':''}`);App.rerender();};
function confirmBelow(np,p){toast(`<b>Blocked:</b> ${money(np)} is below cost ${money(p.cost)}. Never-below-cost is a safety rule.`);return false;}
A.dupprod=()=>{const S=window.S,p=curP();if(!can('catalogue'))return deny('create products');const c=JSON.parse(JSON.stringify(p));c.sku='SG-'+(205000+S.products.length);c.status='draft';c.mpn=p.mpn+'-COPY';c.uk=0;c.remote=0;S.products.unshift(c);log(`Duplicated ${p.sku} as ${c.sku} (draft)`);App.save();toast(`Created draft ${c.sku}`);location.hash='#/product/'+encodeURIComponent(c.sku);};
A.adjstock=()=>{const p=curP();if(!can('orders')&&!can('catalogue'))return deny('adjust stock');const qn=+document.getElementById('adj_q').value,r=document.getElementById('adj_r').value;if(!qn)return;p.uk=Math.max(0,p.uk+qn);p.moves.unshift({at:Date.now(),text:`${r}: ${qn>0?'+':''}${qn} → ${p.uk} in UK stock`});log(`Stock ${p.sku} ${qn>0?'+':''}${qn} (${r})`);App.save();toast(`Own stock now ${p.uk}`);App.rerender();};
A.seoregen=()=>{const p=curP();const s=genSeo(p);s.title=s.title.replace(' | SicolG',' – trade price | SicolG');document.getElementById('seo_t').value=s.title;document.getElementById('seo_d').value=s.desc;};
A.seosave=()=>{const p=curP();p.seo={title:document.getElementById('seo_t').value,desc:document.getElementById('seo_d').value,approved:true};log(`Approved SEO text for ${p.sku}`);App.save();toast('SEO title and description saved');App.rerender();};
A.createprod=()=>{const S=window.S;if(!can('catalogue'))return deny('create products');const g=id=>document.getElementById(id).value.trim();const name=g('np_name');if(!name)return toast('Give the product a name');const dept=g('np_dept');const rule=S.rules.find(r=>r.match===dept);const cost=r2(+g('np_cost'));
  const p={sku:'SG-'+(205000+S.products.length),mpn:g('np_mpn')||'SG-OWN-'+S.products.length,brand:g('np_brand')||'SicolG',name,fullName:'',dept,cat:dept,leaf:g('np_leaf')||'General',price:r2(cost*(1+(rule?rule.markup:20)/100)),cost,uk:+g('np_uk')||0,remote:0,ean:g('np_ean'),img:'',hasType:true,status:g('np_status'),lockName:true,lockPrice:false,cut:false,seo:null,moves:[],desc:''};
  S.products.unshift(p);log(`Created product ${p.sku} “${name}”`);App.save();toast(`Created ${p.sku} at ${money(p.price)} ex VAT`);location.hash='#/product/'+p.sku;};

// ---------------- IMPORT ----------------
ROUTES.import=()=>{
  const S=window.S;const st=ui().imp||(ui().imp={step:1,file:null});
  const steps=['Upload','Map columns','Check','Import','Report'];
  const bar=`<div class="steps" style="grid-template-columns:repeat(5,minmax(0,1fr))">${steps.map((s,i)=>`<div class="s ${i+1<st.step?'done':i+1===st.step?'cur':''}"><i></i><b>${i+1} · ${s}</b></div>`).join('')}</div>`;
  let body='';
  if(st.step===1)body=`<div class="grid g2 mt"><div class="card"><h2>Use a sample supplier file</h2><p class="small muted">A price and stock list in EET's format, matched against the real products in this demo.</p><button class="btn pri mt" data-action="impdemo">Load eet_pricelist_${new Date().toISOString().slice(0,10).replace(/-/g,'')}.xlsx</button></div>
    <div class="card"><h2>Or upload your own CSV</h2><p class="small muted">Any CSV with an SKU or MPN column plus price and/or stock. It's read in your browser only. Try the file from Export.</p><input type="file" accept=".csv,text/csv" data-change="impfile" class="mt" aria-label="Upload CSV"></div></div>
    <div class="card mt"><div class="hd"><h2>Recent imports</h2><button class="btn sm" data-action="pexport">Export catalogue</button></div>${S.imports.length?`<table class="t"><thead><tr><th>When</th><th>File</th><th class="r">Rows</th><th class="r">Updated</th><th class="r">Errors</th></tr></thead><tbody>${S.imports.map(x=>`<tr><td>${when(x.at)}</td><td>${esc(x.file)}</td><td class="r">${num(x.rows)}</td><td class="r">${num(x.updated)}</td><td class="r">${x.errors}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">No imports yet in this demo.</div>'}</div>`;
  if(st.step===2)body=`<div class="card mt"><div class="hd"><div><h2>${esc(st.file.name)}</h2><span class="small muted">${num(st.file.total)} rows · ${st.file.cols.length} columns</span></div><button class="btn sm" data-action="impback">Choose another file</button></div>
    <table class="t"><thead><tr><th>Column in the file</th><th>Example</th><th>Saves to</th></tr></thead><tbody>${st.file.cols.map((c,i)=>`<tr><td><b>${esc(c)}</b></td><td class="mono">${esc(st.file.rows[0]?st.file.rows[0][i]:'')}</td><td><select class="sel" data-change="impmap" data-i="${i}" aria-label="Map ${esc(c)}">${['Ignore','SKU (match key)','MPN (match key)','EAN','Name','Cost price','Sell price (locks price)','Own stock','Supplier stock','Brand'].map(o=>`<option ${st.file.map[i]===o?'selected':''}>${o}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table>
    <div class="note info mt small">Saved as “${esc(st.file.name.split('_')[0])} price list”, so the mapping is reused automatically next time.</div>
    <div style="display:flex;justify-content:flex-end;margin-top:14px"><button class="btn pri" data-action="impcheck">Check rows</button></div></div>`;
  if(st.step===3){const r=st.result;body=`<div class="grid g4 mt"><div class="card kpi"><div class="lab">Will update</div><div class="val ok">${num(r.upd.length+(st.file.extra||0))}</div><div class="sub">price or stock changed</div></div><div class="card kpi"><div class="lab">New products</div><div class="val" style="color:var(--navy)">${num(r.created+(st.file.extraNew||0))}</div><div class="sub">created as drafts</div></div><div class="card kpi"><div class="lab">Unchanged</div><div class="val">${num(r.same+(st.file.extraSame||0))}</div><div class="sub">skipped</div></div><div class="card kpi"><div class="lab">Errors</div><div class="val bad">${r.errors.length}</div><div class="sub">listed below · skipped</div></div></div>
    <div class="card p0 mt"><div class="hd" style="padding:16px 18px 0"><h2>Changes to real products in this demo</h2><span class="small muted">${r.upd.length} rows</span></div><div class="tw"><table class="t"><thead><tr><th>Row</th><th>SKU</th><th>Product</th><th>Field</th><th class="r">Now</th><th class="r">New</th><th>Check</th></tr></thead><tbody>${r.upd.slice(0,40).map(u=>`<tr><td>${u.row}</td><td class="mono">${esc(u.sku)}</td><td class="small">${esc(u.label)}</td><td>${u.field}</td><td class="r">${u.fmt(u.now)}</td><td class="r"><b>${u.fmt(u.val)}</b></td><td>${u.flag?`<span class="chip ${u.flagc}">${u.flag}</span>`:'<span class="chip ok">OK</span>'}</td></tr>`).join('')}</tbody></table></div></div>
    ${r.errors.length?`<div class="card p0 mt"><div class="hd" style="padding:16px 18px 0"><h2>Rows with errors</h2><button class="btn sm" data-action="imperrs">Download error report</button></div><table class="t"><thead><tr><th>Row</th><th>Value</th><th>Problem</th></tr></thead><tbody>${r.errors.map(e=>`<tr><td>${e.row}</td><td class="mono">${esc(e.v)}</td><td class="bad">${esc(e.msg)}</td></tr>`).join('')}</tbody></table></div>`:''}
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button class="btn" data-action="impback">Cancel</button><button class="btn pri" data-action="impgo">Import ${num(r.upd.length+(st.file.extra||0))} changes, skip ${r.errors.length}</button></div>`;}
  if(st.step===4)body=`<div class="card mt"><h2>Importing…</h2><div class="progress mt"><i id="impbar" style="width:5%"></i></div><p class="small muted" id="impmsg">Writing in batches of 1,000 rows</p></div>`;
  if(st.step===5){const r=st.result;body=`<div class="note ok mt"><b>Import finished.</b> ${num(r.upd.length+(st.file.extra||0))} rows updated, ${r.errors.length} skipped. Prices and stock are live on the site, and search has been re-indexed.</div>
    <div class="card mt"><h2>What changed</h2><div class="timeline mt">${r.upd.slice(0,8).map(u=>`<div><b class="mono">${esc(u.sku)}</b><span>${u.field}: ${u.fmt(u.now)} → ${u.fmt(u.val)} · <a href="#/product/${encodeURIComponent(u.sku)}">open</a></span></div>`).join('')}</div>
    <div style="display:flex;gap:8px;margin-top:14px"><button class="btn" data-action="imperrs">Download report</button><button class="btn" data-action="impundo">Roll back this import</button><button class="btn pri" data-action="impback">Import another file</button></div></div>`;}
  return `<div class="ph"><div><h1>Import and export</h1><p>Update thousands of rows from Excel or CSV. Nothing is saved until you confirm, and every import can be rolled back.</p></div><div class="acts"><button class="btn" data-action="tpl">Download template</button><button class="btn" data-action="pexport">Export catalogue</button></div></div>${bar}${body}`;
};
ROUTES.after_import=()=>{const st=ui().imp;if(st&&st.step===4){let w=5;const iv=setInterval(()=>{w+=19;const b=document.getElementById('impbar');if(b)b.style.width=Math.min(100,w)+'%';const m=document.getElementById('impmsg');if(m)m.textContent=`Writing batch ${Math.ceil(w/19)} of 6 · re-indexing search`;if(w>=100){clearInterval(iv);applyImport();}},380);}};
A.tpl=()=>{download('sicolg-import-template.csv',[['SKU','MPN','Name','Cost price','Sell price','Own stock','Supplier stock','EAN','Brand']]);toast('Downloaded the import template');};
A.impdemo=()=>{const S=window.S;const R=rng(Date.now()%1000);const cols=['Item No.','Manufacturer Part','EAN','Description','Cost GBP','Qty','Brand'];
  const rows=S.products.slice(0,60).map((p,i)=>{let cost=p.cost,qty=p.remote;const k=R();if(k<.35)cost=r2(p.cost*(0.96+R()*.08));else if(k<.6)qty=Math.max(0,Math.round(p.remote*(R()*1.6)));if(i===7)cost=r2(p.cost*1.43);if(i===11)qty=0;return [p.sku,p.mpn,p.ean,p.name,cost,qty,p.brand];});
  rows.push(['','','5099206071','Speakerphone','41.20','12','Jabra']);rows.push(['W999999999','NEW-ITEM-1','','New docking station','88.40','40','Lenovo']);rows.push([S.products[20].sku,S.products[20].mpn,S.products[21].ean,'x','12.00','3','x']);
  ui().imp={step:2,file:{name:`eet_pricelist_${new Date().toISOString().slice(0,10).replace(/-/g,'')}.xlsx`,cols,rows,total:48212,map:['SKU (match key)','MPN (match key)','EAN','Name','Cost price','Supplier stock','Brand'],extra:45840,extraNew:1628,extraSame:540}};App.rerender();};
CH.impfile=(v,el)=>{const f=el.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>{const lines=String(rd.result).split(/\r?\n/).filter(Boolean);const parse=l=>{const out=[];let cur='',qq=false;for(const ch of l){if(ch==='"'){qq=!qq;continue;}if(ch===','&&!qq){out.push(cur);cur='';}else cur+=ch;}out.push(cur);return out;};const cols=parse(lines[0]);const rows=lines.slice(1,2001).map(parse);
  const guess=c=>{c=c.toLowerCase();if(c==='sku'||c.includes('item'))return 'SKU (match key)';if(c.includes('mpn')||c.includes('part'))return 'MPN (match key)';if(c.includes('ean'))return 'EAN';if(c.includes('cost'))return 'Cost price';if(c.includes('sell')||c==='price')return 'Sell price (locks price)';if(c.includes('uk')||c.includes('own'))return 'Own stock';if(c.includes('supplier')||c==='qty')return 'Supplier stock';if(c.includes('name')||c.includes('desc'))return 'Name';if(c.includes('brand'))return 'Brand';return 'Ignore';};
  ui().imp={step:2,file:{name:f.name,cols,rows,total:rows.length,map:cols.map(guess),extra:0,extraNew:0,extraSame:0}};App.rerender();};rd.readAsText(f);};
CH.impmap=(v,el)=>{ui().imp.file.map[+el.dataset.i]=v;};
A.impback=()=>{ui().imp={step:1};App.rerender();};
A.impcheck=()=>{const S=window.S,st=ui().imp,F=st.file;const idx=n=>F.map.indexOf(n);const res={upd:[],errors:[],created:0,same:0};const seenEan=new Map(S.products.map(p=>[String(p.ean),p.sku]));
  F.rows.forEach((r,i)=>{const row=i+2;const sku=idx('SKU (match key)')>=0?r[idx('SKU (match key)')]:'';const mpn=idx('MPN (match key)')>=0?r[idx('MPN (match key)')]:'';
    if(!sku&&!mpn){res.errors.push({row,v:r.join(' ').slice(0,30),msg:'No SKU or MPN to match on'});return;}
    const p=S.products.find(x=>(sku&&x.sku===sku)||(mpn&&x.mpn===mpn));
    if(!p){res.created++;return;}
    const e=idx('EAN')>=0?r[idx('EAN')]:'';if(e&&seenEan.has(e)&&seenEan.get(e)!==p.sku){res.errors.push({row,v:e,msg:`EAN already used by ${seenEan.get(e)}`});return;}
    let changed=false;const label=p.brand+' '+nameOf(p);
    const add=(field,now,val,fmt,flag,flagc)=>{res.upd.push({row,sku:p.sku,label,field,now,val,fmt,flag,flagc});changed=true;};
    const cI=idx('Cost price');if(cI>=0&&r[cI]!==''){const v=r2(+r[cI]);if(v>0&&Math.abs(v-p.cost)>.004){const ch=(v-p.cost)/p.cost;add('Cost',p.cost,v,money,Math.abs(ch)>.15?`Cost ${ch>0?'+':''}${Math.round(ch*100)}% · check`:'',Math.abs(ch)>.15?'warn':'');}}
    const sI=idx('Sell price (locks price)');if(sI>=0&&r[sI]!==''){const v=r2(+r[sI]);if(v>0&&Math.abs(v-p.price)>.004){if(v<p.cost){res.errors.push({row,v:money(v),msg:`Below cost ${money(p.cost)}`});return;}add('Sell price',p.price,v,money,'Locks price','blue');}}
    const qI=idx('Supplier stock');if(qI>=0&&r[qI]!==''){const v=Math.round(+r[qI]);if(v!==p.remote)add('Supplier stock',p.remote,v,num,v===0&&p.uk===0?'Now out of stock':'',v===0?'warn':'');}
    const oI=idx('Own stock');if(oI>=0&&r[oI]!==''){const v=Math.round(+r[oI]);if(v!==p.uk)add('UK stock',p.uk,v,num);}
    const nI=idx('Name');if(nI>=0&&r[nI]&&p.lockName&&r[nI]!==p.name){add('Name',0,0,()=>'—','Locked · kept','');res.upd[res.upd.length-1].skip=true;}
    if(!changed)res.same++;});
  st.result=res;st.step=3;App.rerender();};
function applyImport(){const S=window.S,st=ui().imp,r=st.result;st.undo=[];
  r.upd.forEach(u=>{if(u.skip)return;const p=prod(u.sku);const key={'Cost':'cost','Sell price':'price','Supplier stock':'remote','UK stock':'uk'}[u.field];st.undo.push({sku:u.sku,key,val:p[key]});p[key]=u.val;if(key==='price')p.lockPrice=true;p.moves.unshift({at:Date.now(),text:`Import ${st.file.name}: ${u.field} → ${u.fmt(u.val)}`});});
  S.imports.unshift({at:Date.now(),file:st.file.name,rows:st.file.total,updated:r.upd.length+(st.file.extra||0),errors:r.errors.length});
  log(`Imported ${st.file.name} (${num(st.file.total)} rows, ${r.upd.length+(st.file.extra||0)} updated)`);notify(`Import finished: ${st.file.name}`,'#/import');App.save();st.step=5;App.rerender();}
A.impgo=()=>{if(!can('catalogue')&&!can('price'))return deny('import products');ui().imp.step=4;App.rerender();};
A.impundo=()=>{const st=ui().imp;(st.undo||[]).forEach(u=>{prod(u.sku)[u.key]=u.val;});log(`Rolled back import ${st.file.name}`);App.save();toast(`Rolled back ${st.undo.length} changes`);ui().imp={step:1};App.rerender();};
A.imperrs=()=>{const r=ui().imp.result;download('import-report.csv',[['Row','Value','Problem'],...r.errors.map(e=>[e.row,e.v,e.msg]),...r.upd.map(u=>[u.row,u.sku,`${u.field}: ${u.fmt(u.now)} -> ${u.fmt(u.val)}`])]);toast('Downloaded import-report.csv');};

// ---------------- PRICING ----------------
ROUTES.pricing=()=>{
  const S=window.S;const ed=ui().rule||(ui().rule={id:'r3'});const r=S.rules.find(x=>x.id===ed.id)||S.rules[1];
  const mk=ed.mk!=null?ed.mk:r.markup, mn=ed.mn!=null?ed.mn:r.min;
  const scope=S.products.filter(p=>!p.lockPrice&&p.dept===r.match);
  const newPrice=p=>{let v=p.cost*(1+mk/100);if(r.round==='.99')v=Math.floor(v)+.99;else if(r.round==='.95')v=Math.floor(v)+.95;else v=Math.round(v);if(margin(v,p.cost)<mn/100)v=r2(p.cost/(1-mn/100));return r2(Math.max(v,p.cost));};
  const before=scope.reduce((a,p)=>a+margin(p.price,p.cost),0)/(scope.length||1),after=scope.reduce((a,p)=>a+margin(newPrice(p),p.cost),0)/(scope.length||1);
  const avgP=scope.reduce((a,p)=>a+(newPrice(p)-p.price)/p.price,0)/(scope.length||1);
  const big=scope.filter(p=>Math.abs(newPrice(p)-p.price)/p.price>.15).length;
  return `<div class="ph"><div><h1>Pricing rules</h1><p>Sell price = best supplier cost + the most specific rule. Locked prices and contract prices always win.</p></div><div class="acts"><button class="btn pri" data-action="newrule">New rule</button></div></div>
  ${can('cost')?'':'<div class="note warn">Your role can see rules but not costs or margins.</div>'}
  <div class="grid g21 mt"><div class="card p0"><div class="tw"><table class="t" style="min-width:640px"><thead><tr><th>Order</th><th>Applies to</th><th>Match</th><th class="r">Markup</th><th class="r">Min margin</th><th>Round</th><th class="r">Demo products</th></tr></thead><tbody>
   ${S.rules.map((x,i)=>`<tr class="${x.fixed?'':'click'} ${x.id===r.id?'sel':''}" ${x.fixed?'':`data-action="pickrule" data-id="${x.id}"`}><td>${i+1}</td><td>${x.scope}</td><td><b>${esc(x.match)}</b></td><td class="r">${x.markup==null?'—':x.markup+'%'}</td><td class="r">${x.min==null?'—':x.min+'%'}</td><td>${x.round}</td><td class="r">${x.fixed?S.products.filter(p=>p.lockPrice).length:S.products.filter(p=>p.dept===x.match).length}</td></tr>`).join('')}</tbody></table></div>
   <div class="small muted" style="padding:12px 16px;border-top:1px solid var(--line)">Most specific wins: locked product price, then customer contract, then brand, then department, then default.</div></div>
   <div class="card"><h2>Edit rule: ${esc(r.match)}</h2>
    <div class="grid g2 mt"><label class="f">Markup on cost (%)<input class="inp" type="number" value="${mk}" data-input="rmk" ${can('price')?'':'disabled'}></label><label class="f">Minimum margin (%)<input class="inp" type="number" value="${mn}" data-input="rmn" ${can('price')?'':'disabled'}></label></div>
    <div class="note ${big?'warn':'info'} mt"><b>Preview before saving</b><br>${scope.length} demo products in scope (all ${num((window.CAT_STATS.depts[r.match]||0))} in the live catalogue)<br>Average price change ${avgP>=0?'+':''}${pct(avgP)}${can('cost')?` · average margin ${pct(before)} → <b>${pct(after)}</b>`:''}<br>${big?`<b>${big} prices move more than 15%</b> — they'll be held for review`:'No price moves more than 15%'}</div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="btn" data-action="ruleundo">Reset</button><button class="btn pri" data-action="rulesave" ${can('price')?'':'disabled'}>Save and reprice ${scope.length}</button></div></div></div>
  <div class="grid g3 mt"><div class="card"><h3>Trade price lists</h3><p class="small muted">Trade standard −3% · Reseller gold −6% · 10+ units −5% extra · ${window.S.customers.filter(c=>c.type==='Trade').length+204} customers</p></div>
   <div class="card"><h3>Stock shown on the site</h3><p class="small muted">Own stock first, then best supplier stock with lead time · show “500+” above 500 · hide after 30 days at zero</p></div>
   <div class="card"><h3>Safety checks</h3><p class="small muted">Never below cost · hold any run that moves more than 5% of prices · alert on cost jumps over 25%</p></div></div>`;
};
let rt;CH.rmk=v=>{ui().rule.mk=+v;clearTimeout(rt);rt=setTimeout(()=>{App.rerender();focusEnd('[data-input="rmk"]');},300);};
CH.rmn=v=>{ui().rule.mn=+v;clearTimeout(rt);rt=setTimeout(()=>{App.rerender();focusEnd('[data-input="rmn"]');},300);};
function focusEnd(s){const i=document.querySelector(s);if(i){i.focus();}}
A.pickrule=d=>{ui().rule={id:d.id};App.rerender();};
A.ruleundo=()=>{ui().rule={id:ui().rule.id};App.rerender();};
A.rulesave=()=>{if(!can('price'))return deny('change pricing rules');const S=window.S,ed=ui().rule,r=S.rules.find(x=>x.id===ed.id);const mk=ed.mk!=null?ed.mk:r.markup,mn=ed.mn!=null?ed.mn:r.min;
  let n=0;S.products.filter(p=>!p.lockPrice&&p.dept===r.match).forEach(p=>{let v=p.cost*(1+mk/100);if(r.round==='.99')v=Math.floor(v)+.99;else if(r.round==='.95')v=Math.floor(v)+.95;else v=Math.round(v);if(margin(v,p.cost)<mn/100)v=p.cost/(1-mn/100);v=r2(Math.max(v,p.cost));if(v!==p.price){p.price=v;n++;}});
  log(`Rule “${r.match}” markup ${r.markup}% → ${mk}%, min margin ${r.min}% → ${mn}% · ${n} prices updated`);r.markup=mk;r.min=mn;App.save();toast(`Saved. ${n} prices updated and pushed to the site.`);ui().rule={id:r.id};App.rerender();};
A.newrule=()=>{if(!can('price'))return deny('create rules');modal(`<h2>New pricing rule</h2><div class="grid g2 mt"><label class="f">Applies to<select class="sel" id="nr_s"><option>Brand</option><option>Category</option><option>Supplier</option></select></label><label class="f">Match<input class="inp" id="nr_m" placeholder="e.g. Ubiquiti"></label><label class="f">Markup on cost (%)<input class="inp" id="nr_k" type="number" value="18"></label><label class="f">Minimum margin (%)<input class="inp" id="nr_n" type="number" value="10"></label></div><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px"><button class="btn" data-action="closemodal">Cancel</button><button class="btn pri" data-action="addrule">Add rule</button></div>`);};
A.addrule=()=>{const S=window.S;const m=document.getElementById('nr_m').value.trim();if(!m)return toast('Enter what the rule matches');const r={id:'r'+Date.now(),scope:document.getElementById('nr_s').value,match:m,markup:+document.getElementById('nr_k').value,min:+document.getElementById('nr_n').value,round:'.99'};S.rules.splice(1,0,r);log(`Added rule ${r.scope} “${m}” +${r.markup}%`);App.save();closeModal();toast('Rule added above the department rules');App.rerender();};

// ---------------- FEEDS ----------------
ROUTES.feeds=()=>{
  const S=window.S;const run=ui().feedRun||{};
  const tot=S.feedLog.filter(l=>Date.now()-l.at<24*H).reduce((a,l)=>a+l.changed,0);
  return `<div class="ph"><div><h1>Supplier feeds</h1><p>Today the site is rebuilt by hand from one EET file (4 Dec). This replaces that with scheduled, checked syncs.</p></div><div class="acts"><button class="btn" data-action="runall">Run all now</button><button class="btn pri" data-action="addfeed">Add supplier</button></div></div>
  <div class="grid g4"><div class="card kpi"><div class="lab">Products synced</div><div class="val">${num(190110)}</div><div class="sub">from ${S.feeds.length} sources</div></div><div class="card kpi"><div class="lab">Rows changed, last 24 h</div><div class="val">${num(tot)}</div><div class="sub">stock and cost</div></div><div class="card kpi"><div class="lab">Average run time</div><div class="val">4 m 12 s</div><div class="sub">full catalogue 11 min</div></div><div class="card kpi"><div class="lab">Failed runs, 7 days</div><div class="val ${S.feeds.some(f=>f.status==='failed')?'bad':'ok'}">${S.feeds.filter(f=>f.status==='failed').length}</div><div class="sub">${S.feeds.filter(f=>f.status==='failed').map(f=>f.name.split(' ·')[0]).join(', ')||'all healthy'}</div></div></div>
  <div class="grid g2 mt">${S.feeds.map(f=>`<div class="card" ${f.status==='failed'?'style="border-color:#FDA29B"':''}><div class="hd"><h2>${esc(f.name)}</h2>${f.status==='ok'?'<span class="chip ok">OK</span>':f.status==='failed'?'<span class="chip bad">Failed</span>':'<span class="chip warn">Review</span>'}</div>
    <div class="grid g4 small"><div><span class="muted">Method</span><br><b>${f.method}</b></div><div><span class="muted">Schedule</span><br><b>${f.schedule}</b></div><div><span class="muted">Products</span><br><b>${num(f.products)}</b></div><div><span class="muted">Last run</span><br><b>${ago(f.last)}</b> · ${num(f.changed)} changed</div></div>
    <div class="mt">${vbarsMini(f.hist)}</div>
    ${run[f.id]!=null?`<div class="progress mt"><i style="width:${run[f.id]}%"></i></div><p class="small muted">Reading feed · ${run[f.id]}%</p>`:''}
    ${f.status==='failed'?`<div class="note bad small mt">${esc(f.error)}</div>`:''}${f.status==='review'?`<div class="note warn small mt">${f.review} prices moved more than 15% — paused before going live.</div>`:''}
    <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">${f.status==='review'?`<button class="btn pri sm" data-action="feedreview" data-id="${f.id}">Review ${f.review}</button>`:''}<button class="btn sm ${f.status==='failed'?'pri':''}" data-action="runfeed" data-id="${f.id}">${f.status==='failed'?'Retry':'Run now'}</button><button class="btn sm" data-action="feedlog" data-id="${f.id}">Log</button></div></div>`).join('')}</div>
  <div class="card p0 mt"><div class="hd" style="padding:16px 18px 0"><h2>Run log</h2></div><div class="tw"><table class="t"><thead><tr><th>Time</th><th>Feed</th><th class="r">Read</th><th class="r">Changed</th><th class="r">Errors</th><th>Duration</th><th>Result</th></tr></thead><tbody>${S.feedLog.slice(0,10).map(l=>`<tr><td>${when(l.at)}</td><td>${esc(l.feed)}</td><td class="r">${num(l.read)}</td><td class="r">${num(l.changed)}</td><td class="r">${l.errors}</td><td>${l.dur}</td><td>${l.result==='OK'?'<span class="chip ok">OK</span>':l.result==='Failed'?'<span class="chip bad">Failed</span>':'<span class="chip warn">'+l.result+'</span>'}</td></tr>`).join('')}</tbody></table></div></div>`;
};
function vbarsMini(h){const mx=Math.max(...h,1);return `<div style="display:flex;gap:6px;align-items:flex-end;height:46px">${h.map((v,i)=>`<div title="${num(v)} rows" style="flex:1;height:${Math.max(3,v/mx*46)}px;background:${i===h.length-1?'#00407D':'#C5D3E6'};border-radius:3px"></div>`).join('')}</div><div class="xs muted" style="display:flex;justify-content:space-between"><span>5 runs ago</span><span>last run</span></div>`;}
A.runfeed=d=>{if(!can('catalogue'))return deny('run feeds');const S=window.S,f=S.feeds.find(x=>x.id===d.id);const run=ui().feedRun||(ui().feedRun={});if(run[f.id]!=null)return;run[f.id]=0;App.rerender();
  const iv=setInterval(()=>{run[f.id]+=20;if(run[f.id]>=100){clearInterval(iv);delete run[f.id];
    const R=rng(Date.now()%9973);let ch=0;S.products.forEach(p=>{if(R()<.12){const nv=Math.max(0,Math.round(p.remote*(.6+R()*.8)+(R()<.3?5:0)));if(nv!==p.remote){p.moves.unshift({at:Date.now(),text:`${f.name}: supplier stock ${p.remote} → ${nv}`});p.remote=nv;ch++;}}});
    const changed=f.id==='own'?40+ch:Math.round(f.products*.016)+ch;const was=f.status;f.status='ok';f.error='';f.last=Date.now();f.changed=changed;f.hist=[...f.hist.slice(1),changed];if(f.id==='eet-full'&&was==='review'){f.status='review';}
    S.feedLog.unshift({at:Date.now(),feed:f.name,read:f.products,changed,errors:0,dur:f.id==='own'?'3 s':'3 m 41 s',result:f.status==='review'?'Review':'OK'});
    log(`${was==='failed'?'Retried':'Ran'} ${f.name} · ${num(changed)} rows changed`);if(was==='failed')notify(`${f.name} recovered on retry`,'#/feeds');App.save();toast(`${esc(f.name)}: ${num(changed)} rows changed (${ch} in this demo's products)`);}
    if(location.hash.startsWith('#/feeds'))App.rerender();},500);};
A.runall=()=>window.S.feeds.forEach(f=>A.runfeed({id:f.id}));
A.feedlog=d=>{const S=window.S,f=S.feeds.find(x=>x.id===d.id);modal(`<h2>${esc(f.name)} · log</h2><table class="t mt"><thead><tr><th>Time</th><th class="r">Changed</th><th>Result</th></tr></thead><tbody>${S.feedLog.filter(l=>l.feed===f.name).map(l=>`<tr><td>${when(l.at)}</td><td class="r">${num(l.changed)}</td><td>${l.result}</td></tr>`).join('')||'<tr><td colspan="3">No runs yet</td></tr>'}</tbody></table><div style="text-align:right;margin-top:14px"><button class="btn" data-action="closemodal">Close</button></div>`);};
A.feedreview=d=>{const S=window.S;const list=S.products.filter((p,i)=>i%9===0).slice(0,12).map((p,i)=>({p,np:r2(p.price*(i%3===0?1.22:i%3===1?.8:1.31))}));ui().review=list;
  modal(`<h2>412 prices paused for review</h2><p class="small muted">These moved more than 15% in the 02:00 full-catalogue run. Showing 12 real products from this demo.</p><div class="tw"><table class="t mt"><thead><tr><th>Product</th><th class="r">Now</th><th class="r">Feed price</th><th class="r">Change</th></tr></thead><tbody>${list.map(x=>`<tr><td class="small">${esc(x.p.brand)} ${esc(nameOf(x.p))}<div class="pmeta">${esc(x.p.mpn)}</div></td><td class="r">${money(x.p.price)}</td><td class="r"><b>${money(x.np)}</b></td><td class="r ${x.np>x.p.price?'bad':'ok'}">${x.np>x.p.price?'+':''}${Math.round((x.np/x.p.price-1)*100)}%</td></tr>`).join('')}</tbody></table></div><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px"><button class="btn" data-action="closemodal">Decide later</button><button class="btn danger" data-action="reviewdo" data-v="reject">Keep current prices</button><button class="btn pri" data-action="reviewdo" data-v="accept">Accept all 412</button></div>`,true);};
A.reviewdo=d=>{if(!can('price'))return deny('approve price changes');const S=window.S,f=S.feeds.find(x=>x.id==='eet-full');if(d.v==='accept'){ui().review.forEach(x=>{if(!x.p.lockPrice)x.p.price=x.np;});log('Accepted 412 paused price changes from EET full catalogue');toast('412 price changes are now live');}else{log('Rejected 412 paused price changes, kept current prices');toast('Kept current prices; changes discarded');}f.status='ok';f.review=0;App.save();closeModal();App.rerender();};
A.addfeed=()=>modal(`<h2>Add a supplier feed</h2><div class="grid g2 mt"><label class="f">Supplier name<input class="inp" id="nf_n" placeholder="e.g. Westcoast"></label><label class="f">Method<select class="sel" id="nf_m"><option>API</option><option>SFTP · CSV</option><option>FTP · XML</option><option>Emailed CSV</option></select></label><label class="f">Schedule<select class="sel" id="nf_s"><option>Every 2 hours</option><option>Daily 02:00</option><option>Hourly</option></select></label><label class="f">Host or endpoint<input class="inp" placeholder="sftp.supplier.example"></label></div><p class="small muted">Credentials are stored encrypted. Column and category mapping is set on the first run.</p><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="btn" data-action="closemodal">Cancel</button><button class="btn pri" data-action="savefeed">Add feed</button></div>`);
A.savefeed=()=>{const S=window.S;const n=document.getElementById('nf_n').value.trim();if(!n)return toast('Name the supplier');S.feeds.push({id:'f'+Date.now(),name:n+' · stock and cost',method:document.getElementById('nf_m').value,schedule:document.getElementById('nf_s').value,products:0,status:'ok',last:Date.now(),changed:0,hist:[0,0,0,0,0,0]});log(`Added supplier feed ${n}`);App.save();closeModal();toast(`Added ${esc(n)}. Run it to map columns.`);App.rerender();};

// ---------------- SEO ----------------
ROUTES.seo=()=>{
  const S=window.S;const approved=S.products.filter(p=>p.seo&&p.seo.approved).length;const drafted=S.products.filter(p=>p.seo).length;
  const ready=S.products.filter(p=>p.img&&p.ean&&p.price>0).length/S.products.length;
  const cand=S.products.filter(p=>!p.seo).slice(0,1)[0]||S.products[0];const cur=ui().seoP?prod(ui().seoP):cand;const g=App.genSeo(cur);
  const cov=[['Title tag',1],['Product image',1-ST.noImg/ST.total],['EAN / GTIN',1-ST.noEan/ST.total],['Product type',1-ST.noType/ST.total],['Full (uncut) name',1-ST.cutNames/ST.total],['Meta description',drafted/S.products.length],['Long description',S.products.filter(p=>p.desc).length/S.products.length]];
  return `<div class="ph"><div><h1>SEO and content</h1><p>${num(ST.total)} indexable product pages · search titles, schema, sitemaps, Google Merchant feed</p></div><div class="acts"><button class="btn" data-action="sitemap">Submit sitemaps</button><button class="btn pri" data-action="seobulk">Write meta for ${S.products.length-drafted} products</button></div></div>
  <div class="grid g4"><div class="card kpi"><div class="lab">Pages with meta description</div><div class="val">${pct(drafted/S.products.length,0)}</div><div class="sub">${drafted} of ${S.products.length} demo products · ${approved} approved</div></div>
   <div class="card kpi"><div class="lab">Product schema (JSON-LD)</div><div class="val ok">100%</div><div class="sub">price, stock, GTIN, brand</div></div>
   <div class="card kpi"><div class="lab">Sitemap files</div><div class="val">4</div><div class="sub">50,000 URLs each</div></div>
   <div class="card kpi"><div class="lab">Google Shopping ready</div><div class="val">${pct(ready,0)}</div><div class="sub">have image, EAN and price (from the real sample)</div></div></div>
  <div class="grid g2 mt"><div class="card"><div class="hd"><h2>Content coverage</h2><span class="small muted">real figures for all products, demo figures for written content</span></div>${cov.map(([l,v])=>`<div class="hbar"><span>${l}</span><div class="bar ${v<.4?'r':v<.7?'a':'g'}"><i style="width:${(v*100).toFixed(0)}%"></i></div><span class="muted" style="text-align:right;min-width:50px">${pct(v,0)}</span></div>`).join('')}
   <div class="note info mt small">${num(ST.ukNoImg)} products are in UK stock but have no image. Fix those first: they can sell today.</div></div>
   <div class="card"><div class="hd"><h2>Meta writer</h2><button class="btn sm" data-action="seonext">Next product</button></div>
    <div style="display:flex;gap:12px;align-items:center">${App.thumb(cur)}<div><b>${esc(cur.brand)} ${esc(nameOf(cur))}</b><div class="pmeta">${esc(cur.mpn)} · ${esc(cur.leaf)}</div></div></div>
    <label class="f mt">Title (${g.title.length} characters)<input class="inp" id="sg_t" value="${esc(g.title)}"></label><label class="f mt">Description (${g.desc.length} characters)<textarea class="inp" id="sg_d" rows="3">${esc(g.desc)}</textarea></label>
    <p class="xs muted">Drafted from the product's brand, name, MPN, stock and delivery terms. In the live system an AI model writes it in your brand voice, with banned words set in Settings.</p>
    <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" data-action="seonext">Skip</button><button class="btn pri" data-action="seoapprove">Approve</button></div></div></div>`;
};
A.seonext=()=>{const S=window.S;const list=S.products.filter(p=>!p.seo);const i=list.findIndex(p=>p.sku===(ui().seoP||''));ui().seoP=(list[i+1]||list[0]||S.products[0]).sku;App.rerender();};
A.seoapprove=()=>{const S=window.S;const p=ui().seoP?prod(ui().seoP):S.products.filter(p=>!p.seo)[0];p.seo={title:document.getElementById('sg_t').value,desc:document.getElementById('sg_d').value,approved:true};log(`Approved SEO text for ${p.sku}`);App.save();toast('Approved and saved');A.seonext();};
A.seobulk=()=>{if(!can('catalogue'))return deny('write SEO text');const S=window.S;let n=0;S.products.forEach(p=>{if(!p.seo){p.seo=App.genSeo(p);n++;}});log(`Drafted SEO text for ${n} products (awaiting approval)`);App.save();toast(`Drafted titles and descriptions for ${n} products`);App.rerender();};
A.sitemap=()=>{log('Submitted 4 sitemaps to Google Search Console');App.save();toast('4 sitemaps submitted (190,506 URLs)');};
})();
