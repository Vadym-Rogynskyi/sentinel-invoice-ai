#!/bin/sh
cd "$(dirname "$0")"
{ sed '/^function add/,$d' engine.js
cat <<'JS'
const rows=ingest(require('fs').readFileSync('sample.csv','utf8'))
const result=investigate(rows)
console.log(rows.length+' invoices scanned  /  '+result.vendors+' vendors  /  '+result.skipped+' baseline rows')
if(result.flags.length!==2)throw Error()
for(const f of result.flags) console.log([f.why+'   /   '+f.v+'   /   '+money(f.c),'Row '+f.row+'   •   Invoice '+f.id,f.proof,f.action].join('\n'))
try{ingest('vendor,invoice,amount\nShop,11,invalid')}catch(e){console.log(e.message)}
JS
} | node
