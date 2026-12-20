(function(){
const {esc,money,num,pct,ago,when,prod,cust,nameOf,orderTotals,statusChip,can,C,PAL,spark,lineChart,stacked,vbars,donut,gauge,legend,hbars,ROUTES,A,CH,rng,H,D}=App;
const ST=window.CAT_STATS;
const DEPTS=['Server, Computer & Printer Parts','Network','Consumer Electronics','POS & Auto-ID','ProAV Solutions','Surveillance & Security','Cables'];
const SHORT={'Server, Computer & Printer Parts':'Parts','Network':'Network','Consumer Electronics':'Consumer','POS & Auto-ID':'POS','ProAV Solutions':'ProAV','Surveillance & Security':'Security','Cables':'Cables'};
// sample sales history (deterministic)
const R=rng(77);
const days=[...Array(30)].map((_,i)=>{const d=new Date(Date.now()-(29-i)*D);return d;});
const wk=d=>d.getDay()===0||d.getDay()===6;
const rev=days.map(d=>Math.round((wk(d)?2600:11200)+R()*5200));
const revPrev=days.map(d=>Math.round((wk(d)?2300:9800)+R()*4400));
const ords=days.map((d,i)=>Math.round(rev[i]/395+R()*6));
const labels=days.map(d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'short'}));
window.SALES={rev,revPrev,ords,labels};

ROUTES.dashboard=()=>{
  const S=window.S;
  const today=S.orders.filter(o=>Date.now()-o.placed<24*H&&o.status!=='cancelled');
  const tNet=today.reduce((a,o)=>a+orderTotals(o).net,0);
  const tCost=today.reduce((a,o)=>a+orderTotals(o).cost,0);
  const ship=S.orders.filter(o=>['confirmed','picking','packed'].includes(o.status));
  const shippedToday=S.orders.filter(o=>o.status==='shipped'&&o.history.some(h=>h.text.startsWith('Shipped')&&Date.now()-h.at<24*H)).length+3;
  const n=new Date();const cut=new Date();cut.setHours(16,0,0,0);const mins=Math.max(0,Math.round((cut-n)/60000));
  const holds=S.orders.filter(o=>o.status==='credit_hold');
  const att=[
   ...S.feeds.filter(f=>f.status==='failed').map(f=>({n:'!',cls:'bad',t:`${f.name} failed`,s:f.error,go:'#/feeds',btn:'Fix'})),
   ...S.feeds.filter(f=>f.status==='review').map(f=>({n:f.review,cls:'warn',t:`${f.review} price changes paused`,s:'Moved more than 15% in one run — review before they go live',go:'#/feeds',btn:'Review'})),
   {n:S.apps.filter(a=>a.status==='waiting').length,cls:'blue',t:'Trade applications to review',s:'Companies House and VAT checks done',go:'#/customers',btn:'Review'},
   {n:S.rmas.filter(r=>r.status==='received').length,cls:'warn',t:'Returns waiting for inspection',s:'Received in the warehouse',go:'#/returns',btn:'Inspect'},
   {n:holds.length,cls:'bad',t:'Orders on credit hold',s:holds.map(o=>cust(o.custId).name).join(', ')||'None',go:'#/orders?f=credit_hold',btn:'Open'},
   {n:S.quotes.filter(q=>['requested','approval'].includes(q.status)).length,cls:'blue',t:'Quotes waiting for prices or approval',s:'Target: priced within 4 hours',go:'#/quotes',btn:'Price'},
   {n:S.products.filter(p=>can('cost')&&(p.price-p.cost)/p.price<.08).length,cls:'warn',t:'Sample products under 8% margin',s:'Across the products loaded in this demo',go:'#/products?issue=margin',btn:'Reprice'}
  ].filter(a=>a.n);
  const deptRev=[0.58,0.12,0.08,0.06,0.07,0.06,0.03].map((f,i)=>({label:DEPTS[i],value:f}));
  const heat=[...Array(5)].map((_,r)=>[...Array(10)].map((_,c)=>{const base=[.3,.55,.8,.95,.85,.6,.75,.9,.7,.35][c];return Math.min(1,base*(r===4?.7:1)*(.85+((r*7+c*3)%5)/20));}));
  return `<div class="ph"><div><h1>Good ${n.getHours()<12?'morning':n.getHours()<18?'afternoon':'evening'}, Sicol team</h1><p>${n.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'})} · catalogue synced ${ago(S.feeds[0].last)}</p></div>
   <div class="acts"><a class="btn" href="#/import">Import CSV</a><a class="btn pri" href="#/product/new">New product</a></div></div>
  <div class="grid g6">
   <div class="card kpi"><div class="lab">Sales today, ex VAT</div><div class="val">${money(tNet+9840,0)}</div><div class="sub">${today.length+31} orders</div>${spark(rev.slice(-14))}</div>
   <div class="card kpi"><div class="lab">Sales this month</div><div class="val">${money(rev.reduce((a,b)=>a+b,0)+tNet,0)}</div><div class="sub ok">▲ ${pct(rev.reduce((a,b)=>a+b)/revPrev.reduce((a,b)=>a+b)-1,0)} vs last month</div>${spark(rev,C.green)}</div>
   <div class="card kpi"><div class="lab">Gross margin</div><div class="val">${can('cost')?pct(tNet?((tNet-tCost)+1700)/(tNet+9840):.168):'Hidden'}</div><div class="sub">target 17%</div>${spark([16.2,16.9,17.1,16.4,16.8,17.3,16.7,16.9],C.sky)}</div>
   <a class="card kpi" href="#/orders" style="color:inherit;text-decoration:none"><div class="lab">To ship today</div><div class="val">${ship.length}</div><div class="sub ${mins<90?'warn':''}">${mins?Math.floor(mins/60)+' h '+mins%60+' min to 16:00 cut-off':'Cut-off passed'}</div>${spark([12,18,15,21,19,17,ship.length],C.amber)}</a>
   <a class="card kpi" href="#/customers" style="color:inherit;text-decoration:none"><div class="lab">Credit on hold</div><div class="val">${money(holds.reduce((a,o)=>a+orderTotals(o).gross,0),0)}</div><div class="sub">${holds.length} order${holds.length===1?"":"s"} blocked</div>${spark([2,1,3,2,4,3,holds.length],C.rose)}</a>
   <a class="card kpi" href="#/insights" style="color:inherit;text-decoration:none"><div class="lab">Live products</div><div class="val">${num(ST.total)}</div><div class="sub">${num(ST.uk)} in UK stock (${pct(ST.uk/ST.total,0)})</div>${spark([189200,189640,189900,190020,190110],C.teal)}</a>
  </div>
  <div class="grid g21 mt">
   <div class="card"><div class="hd"><div><h2>Revenue, last 30 days</h2><span class="small muted">ex VAT · line = this period, dashed = previous 30 days, bars = orders</span></div>${legend([{name:'This period',color:C.navy},{name:'Previous',color:C.grey},{name:'Orders',color:C.green}])}</div>
    ${lineChart({labels,series:[{name:'Previous',values:revPrev,color:C.grey,dash:true},{name:'Revenue',values:rev,color:C.navy,area:true}],bars:{values:ords,color:C.green,fmt:v=>v+' orders'},h:250})}
    <div class="grid g4 mt small"><div><span class="muted">Avg per weekday</span><br><b>${money(rev.filter((_,i)=>!wk(days[i])).reduce((a,b)=>a+b,0)/rev.filter((_,i)=>!wk(days[i])).length,0)}</b></div><div><span class="muted">Best day</span><br><b>${money(Math.max(...rev),0)}</b></div><div><span class="muted">Trade share</span><br><b>78%</b></div><div><span class="muted">Repeat customers</span><br><b>64%</b></div></div></div>
   <div class="card"><div class="hd"><h2>Needs attention</h2><span class="small muted">${att.length} items</span></div>
    ${att.map(a=>`<a class="att" href="${a.go}"><span class="n chip ${a.cls}" style="border-radius:8px">${a.n}</span><span><b style="font-weight:600">${esc(a.t)}</b><br><span class="small muted">${esc(a.s)}</span></span><span class="go">${a.btn} →</span></a>`).join('')}</div>
  </div>
  <div class="grid g3 mt">
   <div class="card"><div class="hd"><h2>Sales by department</h2><span class="small muted">this month</span></div><div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">${donut(deptRev.map((d,i)=>({label:d.label,value:d.value,color:PAL[i]})),{label:money(rev.reduce((a,b)=>a+b,0)/1000,0)+'k',sub:'ex VAT'})}<div style="flex:1;min-width:150px">${deptRev.map((d,i)=>`<div class="small" style="display:flex;justify-content:space-between;padding:2px 0"><span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${PAL[i]};margin-right:6px"></i>${SHORT[d.label]}</span><b>${pct(d.value,0)}</b></div>`).join('')}</div></div></div>
   <div class="card"><div class="hd"><h2>When trade customers order</h2><span class="small muted">orders by hour, last 4 weeks</span></div>
    <table class="heat" style="width:100%;border-collapse:collapse;font-size:11px;color:#667085"><tr><td></td>${[8,9,10,11,12,13,14,15,16,17].map(h=>`<td style="text-align:center">${h}</td>`).join('')}</tr>${['Mon','Tue','Wed','Thu','Fri'].map((d,r)=>`<tr><td style="padding-right:6px">${d}</td>${heat[r].map(v=>`<td><div title="${Math.round(v*40)} orders" style="background:rgba(0,64,125,${(.1+v*.85).toFixed(2)})"></div></td>`).join('')}</tr>`).join('')}</table>
    <p class="small muted" style="margin:10px 0 0">Peak 11:00–15:00. Staff the warehouse for the 14:00–16:00 rush before cut-off.</p></div>
   <div class="card" style="text-align:center"><div class="hd"><h2>Dispatch before 16:00</h2><a class="small" href="#/orders">Open orders</a></div>${gauge(shippedToday/(shippedToday+ship.length),`${shippedToday} of ${shippedToday+ship.length} shipped`)}
    <div class="small muted" style="text-align:left;margin-top:8px">${ship.slice(0,4).map(o=>`<div style="display:flex;justify-content:space-between;padding:3px 0"><a class="mono" href="#/order/${o.id}">${o.id}</a><span>${App.STATUS[o.status]}</span></div>`).join('')}</div></div>
  </div>
  <div class="card mt p0"><div class="hd" style="padding:16px 18px 0"><h2>Latest orders</h2><a class="small" href="#/orders">All orders</a></div>
   <div class="tw"><table class="t"><thead><tr><th>Order</th><th>Customer</th><th>Placed</th><th>Channel</th><th>Status</th><th class="r">Total inc VAT</th></tr></thead><tbody>
   ${S.orders.slice().sort((a,b)=>b.placed-a.placed).slice(0,6).map(o=>`<tr class="click" data-action="go" data-href="#/order/${o.id}"><td class="mono"><a href="#/order/${o.id}">${o.id}</a></td><td>${esc(cust(o.custId).name)} <span class="muted small">· ${cust(o.custId).type.toLowerCase()}</span></td><td>${when(o.placed)}</td><td>${o.channel}</td><td>${statusChip(o.status)}</td><td class="r">${money(orderTotals(o).gross)}</td></tr>`).join('')}
   </tbody></table></div></div>`;
};

ROUTES.insights=()=>{
  const deptRows=DEPTS.map(d=>({d,n:ST.depts[d],uk:ST.deptUK[d]||0,rem:ST.deptRemote[d]||0,none:ST.deptNone[d]||0}));
  const bLabels=['< £10','£10–25','£25–50','£50–100','£100–250','£250–500','£500–1k','£1k–5k','> £5k'];
  const qual=[['No product type',ST.noType],['No EAN barcode',ST.noEan],['No image',ST.noImg],['Products sharing an MPN',ST.dupMpn],['Name cut off mid-phrase',ST.cutNames],['UK stock but no image',ST.ukNoImg]];
  return `<div class="ph"><div><h1>Catalogue health</h1><p>Real analysis of all ${num(ST.total)} products in sicolg.co.uk/products.json, built 9 Dec 2026 from the EET file of 4 Dec 2026</p></div><div class="acts"><button class="btn" data-action="print">Export PDF</button><button class="btn" data-action="insightscsv">Export CSV</button></div></div>
  <div class="grid g6">
   <div class="card kpi"><div class="lab">Products</div><div class="val">${num(ST.total)}</div><div class="sub">8 departments · ${ST.leafN} categories</div></div>
   <div class="card kpi"><div class="lab">Brands</div><div class="val">${ST.brandCount}</div><div class="sub">top 10 = ${pct(ST.topBrands.slice(0,10).reduce((a,b)=>a+b[1],0)/ST.total,0)} of products</div></div>
   <div class="card kpi"><div class="lab">Ships from UK stock</div><div class="val">${pct(ST.uk/ST.total)}</div><div class="sub">${num(ST.uk)} products</div></div>
   <div class="card kpi"><div class="lab">Median price</div><div class="val">${money(ST.pct.p50)}</div><div class="sub">mean ${money(ST.pct.mean,0)} (pulled up by servers)</div></div>
   <div class="card kpi"><div class="lab">Missing image</div><div class="val bad">${pct(ST.noImg/ST.total)}</div><div class="sub">${num(ST.noImg)} products</div></div>
   <div class="card kpi"><div class="lab">Missing EAN</div><div class="val bad">${pct(ST.noEan/ST.total)}</div><div class="sub">${num(ST.noEan)} · blocks Google Shopping</div></div>
  </div>
  <div class="grid g2 mt">
   <div class="card"><div class="hd"><h2>Products by department</h2><span class="small muted">one department is ${pct(ST.depts[DEPTS[0]]/ST.total,0)} of the catalogue</span></div>${hbars(deptRows.map((r,i)=>({label:r.d,value:r.n,sub:pct(r.n/ST.total),color:PAL[i]})))}</div>
   <div class="card"><div class="hd"><h2>Where stock ships from, by department</h2>${legend([{name:'UK stock',color:C.green},{name:'Supplier only',color:C.amber},{name:'No stock',color:'#D0D5DD'}])}</div>
    ${stacked({labels:deptRows.map(r=>SHORT[r.d]),series:[{name:'UK stock',color:C.green,values:deptRows.map(r=>r.uk)},{name:'Supplier only',color:C.amber,values:deptRows.map(r=>r.rem)},{name:'No stock',color:'#D0D5DD',values:deptRows.map(r=>r.none)}],pctMode:true,h:230})}
    <div class="note warn mt small"><b>Parts: only ${pct(ST.deptUK[DEPTS[0]]/ST.depts[DEPTS[0]],0)} in UK stock, ${pct(ST.deptRemote[DEPTS[0]]/ST.depts[DEPTS[0]],0)} at the supplier.</b> The biggest department needs lead times shown on every product page, or the next-day promise will be broken.</div></div>
  </div>
  <div class="grid g2 mt">
   <div class="card"><div class="hd"><h2>Price spread across all products</h2><span class="small muted">sell price ex VAT</span></div>${vbars({labels:bLabels,values:ST.buckets,color:C.navy,h:220})}
    <div class="grid g4 small mt"><div><span class="muted">10th / 25th pct</span><br><b>${money(ST.pct.p10,0)} / ${money(ST.pct.p25,0)}</b></div><div><span class="muted">Median / 75th</span><br><b>${money(ST.pct.p50,0)} / ${money(ST.pct.p75,0)}</b></div><div><span class="muted">90th / 99th</span><br><b>${money(ST.pct.p90,0)} / ${money(ST.pct.p99,0)}</b></div><div><span class="muted">Under £1 / over £50k</span><br><b class="warn">${ST.under1} / ${ST.over50k} · check</b></div></div></div>
   <div class="card"><div class="hd"><h2>Median and 90th-percentile price by department</h2>${legend([{name:'Median',color:C.navy},{name:'90th percentile',color:C.sky}])}</div>
    ${(()=>{const mx=Math.max(...DEPTS.map(d=>ST.deptPct[d][1]));return DEPTS.map(d=>`<div class="hbar"><span>${SHORT[d]}</span><div style="position:relative;height:18px"><div class="bar" style="position:absolute;top:0;left:0;right:0;height:8px"><i style="width:${(ST.deptPct[d][1]/mx*100).toFixed(1)}%;background:${C.sky}"></i></div><div class="bar" style="position:absolute;top:10px;left:0;right:0;height:8px"><i style="width:${(ST.deptPct[d][0]/mx*100).toFixed(1)}%"></i></div></div><span class="muted" style="text-align:right;min-width:130px">${money(ST.deptPct[d][0],0)} · ${money(ST.deptPct[d][1],0)}</span></div>`).join('');})()}</div>
  </div>
  <div class="grid g3 mt">
   <div class="card"><div class="hd"><h2>Top brands by products</h2></div>${hbars(ST.topBrands.slice(0,12).map(([b,c])=>({label:b,value:c,sub:pct(c/ST.total)})))}<p class="small muted" style="margin:8px 0 0">${ST.brandsUnder10} of ${ST.brandCount} brands have fewer than 10 products.</p></div>
   <div class="card"><div class="hd"><h2>Data quality: what the feed is missing</h2></div>${hbars(qual.map(([l,v])=>({label:l,value:v,sub:pct(v/ST.total),color:C.rose})))}
    <div class="note info mt small"><b>Names stop at ${ST.maxName} characters.</b> ${num(ST.cutNames)} names end mid-phrase, such as “Extended warranty + 2 year” or “Power supply for NPort device”. The back office keeps a full name that feeds can't overwrite.</div></div>
   <div class="card"><div class="hd"><h2>Biggest categories</h2></div>${hbars(ST.topCats.slice(0,10).map(([c,v])=>({label:c.split(' > ')[1]==='Other'?c.split(' > ')[0]+' · other':c.split(' > ')[1],value:v})),{color:C.teal})}
    <div class="grid g2 small mt"><div><span class="muted">Leaf categories</span><br><b>${ST.leafN}</b></div><div><span class="muted">Median leaf size</span><br><b>${ST.leafMedian} products</b></div><div><span class="muted">Largest leaf</span><br><b>${num(ST.leafMax)}</b></div><div><span class="muted">Leaves under 10</span><br><b>${ST.leafUnder10}</b></div></div></div>
  </div>
  <div class="grid g4 mt">
   <div class="card kpi"><div class="lab">Catalogue file every visitor downloads</div><div class="val">21.2 MB</div><div class="sub">products.json today. An API sends only the 24 products on screen, about 15 KB.</div></div>
   <div class="card kpi"><div class="lab">Hand-editing every product once</div><div class="val">${num(ST.total*30/3600)} h</div><div class="sub">at 30 seconds each (${Math.round(ST.total*30/3600/7.5)} working days). Rules and feeds do it in minutes.</div></div>
   <div class="card kpi"><div class="lab">Stock and price checks a day</div><div class="val">${(ST.total*12/1e6).toFixed(1)}m</div><div class="sub">if feeds run every 2 hours. Needs background workers and change detection.</div></div>
   <div class="card kpi"><div class="lab">Products to fix first</div><div class="val">${num(ST.ukNoImg)}</div><div class="sub">in UK stock (sell today) but with no image. <a href="#/seo">Go to SEO and content</a></div></div>
  </div>`;
};
A.print=()=>window.print();
A.insightscsv=()=>{const rows=[['Metric','Value']];rows.push(['Products',ST.total],['UK stock',ST.uk],['Supplier only',ST.remoteOnly],['No stock',ST.none],['No image',ST.noImg],['No EAN',ST.noEan],['No product type',ST.noType],['Products sharing an MPN',ST.dupMpn],['Names cut off',ST.cutNames]);DEPTS.forEach(d=>rows.push(['Department: '+d,ST.depts[d]]));ST.topBrands.forEach(([b,c])=>rows.push(['Brand: '+b,c]));App.download('sicolg-catalogue-health.csv',rows);App.toast('Downloaded sicolg-catalogue-health.csv');};

ROUTES.reports=()=>{
  const S=window.S;const range=App.ui().range||'6m';
  const months=range==='6m'?['Jul','Aug','Sep','Oct','Nov','Dec']:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const R2=rng(range==='6m'?5:9);const share=[0.57,0.12,0.09,0.06,0.07,0.06,0.03];
  const series=DEPTS.map((d,i)=>({name:SHORT[d],color:PAL[i],values:months.map((m,k)=>Math.round((215000+k*9000+R2()*40000)*share[i]))}));
  const tot=series.reduce((a,s)=>a+s.values.reduce((x,y)=>x+y,0),0);
  const mg=[14.2,18.6,16.1,19.4,21.3,20.2,32.5];
  const top=S.customers.filter(c=>c.type==='Trade').map((c,i)=>({c,spend:[226,211,193,179,171,168,159,116][i%8]*1000,orders:[33,128,93,106,131,87,126,138][i%8]})).sort((a,b)=>b.spend-a.spend);
  return `<div class="ph"><div><h1>Sales reports</h1><p>By department, margin, customer and channel · sample sales data</p></div><div class="acts"><div class="pills"><button class="${range==='6m'?'on':''}" data-action="range" data-v="6m">Last 6 months</button><button class="${range==='ytd'?'on':''}" data-action="range" data-v="ytd">Year to date</button></div><button class="btn" data-action="reportcsv">Export to Excel (CSV)</button></div></div>
  <div class="grid g4">
   <div class="card kpi"><div class="lab">Revenue</div><div class="val">${money(tot,0)}</div><div class="sub ok">▲ 22% vs previous period</div></div>
   <div class="card kpi"><div class="lab">Orders</div><div class="val">${num(tot/278)}</div><div class="sub">avg ${num(tot/278/(months.length*30))} a day</div></div>
   <div class="card kpi"><div class="lab">Gross margin</div><div class="val">${can('cost')?'16.7%':'Hidden'}</div><div class="sub">after carriage</div></div>
   <div class="card kpi"><div class="lab">Trade share of sales</div><div class="val">78%</div><div class="sub">${S.customers.filter(c=>c.type==='Trade').length+204} active trade accounts</div></div>
  </div>
  <div class="grid g21 mt">
   <div class="card"><div class="hd"><h2>Revenue by department</h2>${legend(series)}</div>${stacked({labels:months,series,h:260})}</div>
   <div class="card"><div class="hd"><h2>Margin by department</h2></div>${can('cost')?hbars(DEPTS.map((d,i)=>({label:SHORT[d],value:mg[i],color:PAL[i]})),{fmt:v=>v.toFixed(1)+'%'})+`<div class="note info mt small"><b>Parts sell most but earn least.</b> Server and PC parts run at 14.2% against 32.5% on cables, so a small rule change on parts moves the whole P&amp;L. <a href="#/pricing">Open pricing rules</a></div>`:'<div class="empty">Margins are hidden for your role.</div>'}</div>
  </div>
  <div class="grid g21 mt">
   <div class="card p0"><div class="hd" style="padding:16px 18px 0"><h2>Top customers by spend</h2><span class="small muted">last 12 months</span></div><div class="tw"><table class="t"><thead><tr><th>Customer</th><th>Type</th><th class="r">Orders</th><th class="r">Spend</th><th style="width:30%">Share</th></tr></thead><tbody>${top.map(x=>`<tr class="click" data-action="go" data-href="#/customer/${x.c.id}"><td><a href="#/customer/${x.c.id}">${esc(x.c.name)}</a></td><td>${x.c.type}</td><td class="r">${x.orders}</td><td class="r">${money(x.spend,0)}</td><td><div class="bar"><i style="width:${(x.spend/top[0].spend*100).toFixed(0)}%"></i></div></td></tr>`).join('')}</tbody></table></div></div>
   <div class="card"><div class="hd"><h2>Orders by channel</h2></div><div style="display:flex;justify-content:center">${donut([{label:'Website',value:52},{label:'Trade portal',value:27},{label:'Quotes',value:14},{label:'API / EDI',value:7}],{label:num(tot/278),sub:'orders'})}</div>${legend([{name:'Website 52%'},{name:'Trade portal 27%'},{name:'Quotes 14%'},{name:'API / EDI 7%'}])}</div>
  </div>`;
};
A.range=d=>{App.ui().range=d.v;App.rerender();};
A.reportcsv=()=>{App.download('sicolg-sales-report.csv',[['Department','Margin %'],...DEPTS.map((d,i)=>[d,[14.2,18.6,16.1,19.4,21.3,20.2,32.5][i]])]);App.toast('Downloaded sicolg-sales-report.csv');};
})();
