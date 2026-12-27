const sample='vendor,invoice,amount\n'+['Northline','Cedar Supply','Atlas Print'].flatMap((v,j)=>[100,104,98,102,99,101,105,97,103,100,102, j===0?895:104].map((a,i)=>[v,j+'-'+(j===1&&i===11?1:i),a*(j+1)].join(','))).join('\n')
function ingest(s){
 const [h,...lines]=s.trim().split(/\r?\n/)
 if(h!=='vendor,invoice,amount'||!lines.length||lines.length>5000)throw Error('Expected vendor,invoice,amount and 1–5000 rows.')
 return lines.map((l,i)=>{
 const [v,id,a,...extra]=l.split(',').map(x=>x.trim())
 if(extra.length||!v||!id||l.includes('"')||!/^\d{1,9}(\.\d{1,2})?$/.test(a)||+a<=0)throw Error('Check row '+(i+2)+' • Three unquoted fields and a positive USD amount required.')
 return {v,id,c:Math.round(a*100),row:i+2}
 })
}
const money=c=>(c/100).toLocaleString('en-US',{style:'currency',currency:'USD'})
function investigate(rows){
 const seen=new Map(),groups=new Map(),flags=[],history=[]
 let skipped=0
 for(const r of rows){
 const k=JSON.stringify([r.v.toLowerCase(),r.id.toLowerCase()])
 if(seen.has(k)){
 const prev=seen.get(k)
 flags.push({...r,why:'Repeated invoice',proof:'Same vendor and invoice as row '+prev.row+' ('+money(prev.c)+').',action:'Compare both records with the original invoice and payment log.'})
 continue}
 seen.set(k,r)
 const vendor=r.v.toLowerCase()
 if(!groups.has(vendor)) groups.set(vendor,[])
 const g=groups.get(vendor)
 if(g.length>=6){
 // One-dimensional k-nearest-neighbor novelty model, trained on prior invoices
 const nearest=g.map(x=>[Math.abs(x.c-r.c),x]).sort((a,b)=>a[0]-b[0]).slice(0,3)
 const score=nearest.reduce((s,x)=>s+x[0],0)/3
 const mid=g.map(x=>x.c).sort((a,b)=>a-b)[Math.floor(g.length/2)]
 const cutoff=Math.max(500,mid*.5)
 if(score>cutoff){
 flags.push({...r,why:'Unusual amount',proof:'Nearest rows '+nearest.map(x=>x[1].row+' ('+money(x[1].c)+')').join(', ')+'. Mean gap '+money(score)+' exceeds '+money(cutoff)+'.',action:'Check quantity and unit price against the purchase order.'})
 continue}
 }else skipped++
 g.push(r)
 }
 return {flags,skipped,vendors:groups.size}
}
function add(parent,tag,value){
 const el=document.createElement(tag);el.textContent=value;parent.append(el);return el
}
let report
function analyze(s,label){
 metrics.replaceChildren();cases.replaceChildren();trace.replaceChildren();save.disabled=true
 try{
 const rows=ingest(s),{flags,skipped,vendors}=investigate(rows)
 report={label,rows:rows.length,skipped,vendors,flags}
 statusText.textContent=label+' • Analysis complete'
 for(const [key,value] of [['ROWS',rows.length],['REVIEW',flags.length],['FLAGGED VALUE',money(flags.reduce((s,x)=>s+x.c,0))]]){
 const box=add(metrics,'article','');add(box,'small',key);add(box,'strong',value)}
 add(trace,'small','EXECUTION LOG')
 for(const line of [rows.length+' rows validated',vendors+' vendor histories built',skipped+' baseline rows excluded from amount scoring',flags.length+' cases routed to review']){
 add(trace,'p','✓ '+line)}
 if(!flags.length)add(cases,'p','No flags. Vendors need six prior unique invoices for amount scoring.')
 for(const f of flags){
 const card=add(cases,'details','');card.open=true
 add(card,'summary',f.why+' · '+f.v+' · '+money(f.c))
 add(card,'small','ROW '+f.row+' / INVOICE '+f.id)
 add(card,'p',f.proof);add(card,'b',f.action)
 const btn=add(card,'button','Mark reviewed')
 btn.style.display='block';btn.style.marginTop='14px'
 btn.onclick=()=>{f.reviewed=!f.reviewed;btn.textContent=f.reviewed?'Reviewed ✓ · Undo':'Mark reviewed'}
 }
 save.disabled=false
 }catch(e){statusText.textContent=e.message;trace.textContent='Stopped before scoring'}
}
run.onclick=()=>analyze(sample,'Synthetic sample')
file.onchange=async()=>{const f=file.files[0];if(f)analyze(f.size>500000?'':await f.text(),f.name);file.value=''}
save.onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));a.download='review.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
