(() => {
'use strict';
const el=(tag,t)=>{const x=document.createElement(tag);if(t!==undefined&&t!==null)x.textContent=String(t);return x;};
const button=(label,fn)=>{const b=el('button',label);b.type='button';b.className='mw6-button';if(fn)b.addEventListener('click',fn);return b;};
let contador=0;
function dialog(title){const d=el('dialog');d.className='mw6-dialog';const h=el('h2',title);h.id='mw6-dialog-title-'+(++contador);d.setAttribute('aria-labelledby',h.id);const body=el('div'),error=el('p');error.setAttribute('role','alert');const footer=el('div');const close=button('Fechar',()=>d.close());footer.append(close);d.append(h,body,error,footer);d.addEventListener('close',()=>d.remove(),{once:true});document.body.append(d);d.showModal();return {d,body,error,footer,close};}
function message(title,text){const m=dialog(title);m.body.append(el('p',text));return m;}
function field(parent,label,type,value='',opts={}){const l=el('label',label),i=el('input');i.type=type;i.value=value??'';Object.assign(i,opts);l.append(i);parent.append(l);return i;}
function table(headers,rows){const t=el('table'),head=el('thead'),hr=el('tr'),body=el('tbody');headers.forEach(h=>hr.append(el('th',h)));head.append(hr);rows.forEach(row=>{const tr=el('tr');row.forEach(v=>{const td=el('td');if(v instanceof Node)td.append(v);else td.textContent=v??'—';tr.append(td);});body.append(tr);});t.append(head,body);return t;}
const num=v=>Number(v??0).toLocaleString('pt-BR',{maximumFractionDigits:3});
const date=v=>v?String(v).slice(0,10).split('-').reverse().join('/'):'—';
const labels={PENDENTE:'Pendente',EM_PRODUCAO:'Em produção',CONCLUIDO:'Pronto para entrega',EM_TRANSPORTE:'Em transporte',ENTREGUE:'Entregue',CANCELADO:'Cancelado',AGENDADA:'Agendada',CANCELADA:'Cancelada',PROBLEMA_NA_ENTREGA:'Problema na entrega',EM_ANDAMENTO:'Em andamento',CONCLUIDA:'Concluída',CORTE:'Corte',MONTAGEM:'Montagem',ACABAMENTO:'Acabamento'};
window.MW6={el,button,dialog,message,field,table,num,date,labels};
})();
