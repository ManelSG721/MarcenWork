/* Visualização, filtros e impressão dos relatórios operacionais. */
(() => {
'use strict';
const make=(doc,tag,text,cls)=>{const el=doc.createElement(tag);if(text!==undefined)el.textContent=String(text??'—');if(cls)el.className=cls;return el;};
const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();
const iso=v=>{const m=String(v).match(/^(\d{2})\/(\d{2})\/(\d{4})$/);return m?`${m[3]}-${m[2]}-${m[1]}`:'';};
function table(doc,heads,rows){
 const t=make(doc,'table',undefined,'mw-report-table');const h=make(doc,'thead'),hr=make(doc,'tr');
 heads.forEach(v=>{const th=make(doc,'th',v);th.scope='col';hr.append(th);});h.append(hr);t.append(h);
 const b=make(doc,'tbody');rows.forEach(row=>{const tr=make(doc,'tr');row.forEach(v=>tr.append(make(doc,'td',v)));b.append(tr);});
 if(!rows.length){const tr=make(doc,'tr'),td=make(doc,'td','Nenhum registro encontrado.');td.colSpan=heads.length;tr.append(td);b.append(tr);}t.append(b);return t;
}
function summary(rows,opts){
 if(opts.overdue){const counts=['Crítica','Alta','Moderada'].map(v=>`${v}: ${rows.filter(r=>r[opts.priorityIndex]===v).length}`);return [`Pedidos em atraso: ${rows.length}`,...counts];}
 if(opts.summarizeStatus){const m=new Map();rows.forEach(r=>m.set(r[opts.statusIndex],(m.get(r[opts.statusIndex])||0)+1));return [`Total de pedidos: ${rows.length}`,...Array.from(m,([k,v])=>`${k}: ${v}`)];}
 if(Number.isInteger(opts.quantityIndex))return [`Total de etapas: ${rows.reduce((sum,r)=>sum+(Number(r[opts.quantityIndex])||0),0)}`,`Grupos: ${rows.length}`];
 return [`Registros: ${rows.length}`];
}
function printReport(opts,rows,filters,generated,reportError){
 let w;try{w=window.open('','_blank');}catch(_){}
 if(!w){reportError.textContent='O navegador bloqueou a janela de impressão. Permita pop-ups para este endereço e tente novamente.';return;}
 // Only static markup enters the document; all API values are inserted as text.
 try{w.opener=null;const doc=w.document;doc.open();doc.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>MarcenWork — Relatório</title></head><body></body></html>');doc.close();
 const style=make(doc,'style');style.textContent=`@page{size:A4 landscape;margin:13mm}*{box-sizing:border-box}body{margin:0;color:#231f20;font:11pt Arial,sans-serif;background:#fff}header{border-bottom:2px solid #795035;padding-bottom:12px;margin-bottom:15px}h1{font-size:20pt;margin:5px 0}h2{font-size:16pt;margin:5px 0}p{margin:5px 0;line-height:1.4}.meta{color:#4b453f;font-size:10pt}.summary{margin:12px 0;padding:10px;border:1px solid #ccc;display:flex;gap:12px;flex-wrap:wrap;font-size:10pt}table{width:100%;border-collapse:collapse;table-layout:auto;font-size:10pt}thead{display:table-header-group}th,td{border:1px solid #bbb;padding:7px;text-align:left;vertical-align:top;overflow-wrap:anywhere}th{background:#f3efeb;font-weight:700}tr{break-inside:avoid;page-break-inside:avoid}footer{margin-top:12px;color:#666;font-size:9pt}.actions{margin:12px 0}button{font:inherit;padding:8px 12px;margin-right:8px;cursor:pointer}@media screen{body{max-width:1100px;margin:24px auto;padding:20px}}@media print{.actions{display:none!important}body{margin:0}thead{display:table-header-group}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}`;doc.head.append(style);
 doc.title=`MarcenWork — ${opts.title}`;
 const header=make(doc,'header');header.append(make(doc,'h1','MarcenWork'),make(doc,'h2',opts.title),make(doc,'p','Emitido em: '+generated,'meta'),make(doc,'p','Filtros: '+filters,'meta'));doc.body.append(header);
 const actions=make(doc,'div',undefined,'actions'),print=make(doc,'button','Imprimir / salvar PDF'),close=make(doc,'button','Fechar');print.onclick=()=>w.print();close.onclick=()=>w.close();actions.append(print,close);doc.body.append(actions);
 const totals=make(doc,'div',undefined,'summary');summary(rows,opts).forEach(v=>totals.append(make(doc,'span',v)));doc.body.append(totals);
 if(opts.notes)doc.body.append(make(doc,'p',opts.notes,'meta'));doc.body.append(table(doc,opts.heads,rows),make(doc,'footer','Relatório operacional — MarcenWork. Dados consultados no sistema.'));
 w.focus();w.print();
 }catch(e){reportError.textContent='Não foi possível abrir a impressão. Tente novamente.';try{w.close();}catch(_){}}
}
function show(opts){
 const old=document.querySelector('dialog.mw-report-dialog');if(old){old.close();old.remove();}
 const d=make(document,'dialog',undefined,'mw-report-dialog');d.setAttribute('aria-labelledby','mw-report-title');
 const title=make(document,'h2',opts.title);title.id='mw-report-title';d.append(title);
 const generated=new Date().toLocaleString('pt-BR');d.append(make(document,'p','Dados consultados em '+generated,'mw-report-meta'));
 if(opts.notes)d.append(make(document,'p',opts.notes,'mw-report-meta'));
 const filters=make(document,'div',undefined,'mw-report-filters');
 const field=(label,type)=>{const l=make(document,'label',label),i=make(document,'input');i.type=type;l.append(i);filters.append(l);return i;};
 const search=field('Pesquisar registros','search');search.placeholder='Digite para filtrar...';
 let status,priority,from,to;
 if(Number.isInteger(opts.statusIndex)){const l=make(document,'label','Status');status=make(document,'select');const all=make(document,'option','Todos');all.value='';status.append(all);[...new Set(opts.rows.map(r=>r[opts.statusIndex]))].sort().forEach(v=>{const op=make(document,'option',v);op.value=v;status.append(op);});l.append(status);filters.append(l);}
 if(Number.isInteger(opts.priorityIndex)){const l=make(document,'label','Prioridade');priority=make(document,'select');['','Crítica','Alta','Moderada'].forEach(v=>{const op=make(document,'option',v||'Todas');op.value=v;priority.append(op);});l.append(priority);filters.append(l);}
 if(Number.isInteger(opts.dateIndex)){from=field('Período inicial','date');to=field('Período final','date');}
 const reset=make(document,'button','Limpar filtros','mw-report-secondary');reset.type='button';filters.append(reset);d.append(filters);
 const error=make(document,'p',undefined,'mw-report-error');error.setAttribute('role','alert');d.append(error);
 const totals=make(document,'div',undefined,'mw-report-summary');totals.setAttribute('aria-live','polite');const area=make(document,'div',undefined,'mw-report-table-wrap');d.append(totals,area);
 const actions=make(document,'div',undefined,'mw-report-actions');const close=make(document,'button','Fechar','mw-report-secondary'),print=make(document,'button','Imprimir / salvar PDF','mw-report-primary');close.type=print.type='button';actions.append(close,print);d.append(actions);
 let visible=[];
 function render(){error.textContent='';const invalid=from?.value&&to?.value&&from.value>to.value;print.disabled=Boolean(invalid);if(invalid)error.textContent='A data inicial não pode ser posterior à data final.';
 const q=norm(search.value);visible=invalid?[]:opts.rows.filter(row=>{if(q&&!row.some(v=>norm(v).includes(q)))return false;if(status?.value&&row[opts.statusIndex]!==status.value)return false;if(priority?.value&&row[opts.priorityIndex]!==priority.value)return false;if(from?.value||to?.value){const v=iso(row[opts.dateIndex]);if(!v||(from.value&&v<from.value)||(to.value&&v>to.value))return false;}return true;});
 totals.replaceChildren(...summary(visible,opts).map(v=>make(document,'span',v)));area.replaceChildren(table(document,opts.heads,visible));}
 filters.addEventListener('input',render);filters.addEventListener('change',render);reset.onclick=()=>{search.value='';if(status)status.value='';if(priority)priority.value='';if(from)from.value='';if(to)to.value='';render();};
 close.onclick=()=>d.close();d.addEventListener('close',()=>d.remove(),{once:true});
 print.onclick=()=>{const f=[];if(search.value.trim())f.push('Pesquisa: '+search.value.trim());if(status?.value)f.push('Status: '+status.value);if(priority?.value)f.push('Prioridade: '+priority.value);if(from?.value)f.push('De: '+from.value.split('-').reverse().join('/'));if(to?.value)f.push('Até: '+to.value.split('-').reverse().join('/'));printReport(opts,visible,f.join(' | ')||'Nenhum',new Date().toLocaleString('pt-BR'),error);};
 document.body.append(d);render();d.showModal();
}
window.MWReports={show};
})();
