/* MarcenWork — acesso à API REST local autenticada na Etapa 5.
   Iniciar o backend no localhost:8080 e abrir as telas via Live Server (porta 5500). */
(() => {
 'use strict';
 const base = 'https://marcenwork-backend.onrender.com/api';
 const api = async (path, config = {}) => {
   let response;
   try {
     const opt={cache:"no-store",...config};
     if (opt.body !== undefined && typeof opt.body !== 'string') {
       opt.headers={...(opt.headers||{}),'Content-Type':'application/json'};
       opt.body=JSON.stringify(opt.body);
     }
     const sessao=window.MWAuth?.token();
     if(sessao)opt.headers={...(opt.headers||{}),Authorization:'Bearer '+sessao};
     response=await fetch(base+path, opt);
   } catch (_) { throw Error('Não foi possível acessar a API. Verifique o backend (porta 8080) e o Live Server (porta 5500).'); }
   if(response.status===401){window.MWAuth?.sairLocal();window.location.replace('01-login.html');throw Error('Sessão expirada. Faça login novamente.');}
   if (response.status===204)return null;
   let content;const raw=await response.text();
   try{content=JSON.parse(raw);}catch(_){content=raw;}
   if(!response.ok)throw Error(content?.erro||content?.detail||content?.message||`Erro HTTP ${response.status}`);
   return content;
 };
 const byId = id => document.getElementById(id);
 const params = new URLSearchParams(location.search);
 const go = (file, q='') => location.assign(file+q);
 const date = x => x ? String(x).slice(0,10).split('-').reverse().join('/') : '—';
 const hojeISO = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
 const limiteData = () => {const d=new Date();const ano=d.getFullYear()+5;const mes=d.getMonth();const dia=Math.min(d.getDate(),new Date(ano,mes+1,0).getDate());return `${ano}-${String(mes+1).padStart(2,'0')}-${String(dia).padStart(2,'0')}`;};
 const dataValida = (v,min='2000-01-01',max=limiteData()) => {
   if(!/^\d{4}-\d{2}-\d{2}$/.test(v||'')||v<min||v>max)return false;
   const [a,m,d]=v.split('-').map(Number), dt=new Date(a,m-1,d);
   return dt.getFullYear()===a&&dt.getMonth()===m-1&&dt.getDate()===d;
 };
 const cpfValido = v => {v=String(v||'').trim();if(!v)return true;if(!/^(?:[0-9]{11}|[0-9]{3}\.[0-9]{3}\.[0-9]{3}-[0-9]{2})$/.test(v))return false;const n=v.replace(/\D/g,'');if(new Set(n).size===1)return false;for(let p=9;p<=10;p++){let s=0;for(let i=0;i<p;i++)s+=Number(n[i])*(p+1-i);const d=s*10%11;if((d===10?0:d)!==Number(n[p]))return false;}return true;};
 const telefoneValido = v => {v=String(v||'').trim();if(!v)return true;if(!/^\+?[0-9() .-]+$/.test(v))return false;let n=v.replace(/\D/g,'');if(n.length===12||n.length===13){if(!n.startsWith('55'))return false;n=n.slice(2);}if(v.startsWith('+')&&!v.startsWith('+55'))return false;return /^[1-9][0-9](?:[2-5][0-9]{7}|9[0-9]{8})$/.test(n)&&new Set(n.slice(2)).size>1;};
 const iso = x => {
   const m=String(x||'').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
   if(!m)throw Error('Data inválida. Use dd/mm/aaaa.');
   const d=new Date(+m[3],+m[2]-1,+m[1]);
   if(d.getFullYear()!==+m[3]||d.getMonth()!==+m[2]-1||d.getDate()!==+m[1])throw Error('A data informada não existe.');
   const v=`${m[3]}-${m[2]}-${m[1]}`;if(!dataValida(v))throw Error("Data fora do intervalo permitido (2000 até cinco anos no futuro).");return v;
 };
 const text=(el,value)=>{if(el)el.textContent=value??'';};
 const click=(label,cb)=>[...document.querySelectorAll('button')].filter(b=>b.textContent.trim().toLocaleLowerCase('pt-BR')===label.toLocaleLowerCase('pt-BR')).forEach(b=>b.addEventListener('click',cb));
 const aviso=(message,error=false)=>{
   let e=byId('mw-api-message');if(!e){e=document.createElement('div');e.id='mw-api-message';e.setAttribute('role','status');
     Object.assign(e.style,{position:'fixed',bottom:'18px',right:'18px',maxWidth:'440px',zIndex:'9999',padding:'13px 16px',background:'#fff',border:'1px solid #bcaa9d',borderRadius:'9px',font:'14px Arial',boxShadow:'0 3px 14px #0002',color:'#3f3026'});document.body.appendChild(e);}
   e.style.borderColor=error?'#b91c1c':'#bcaa9d';e.textContent=message;
 };
 const fail=e=>{console.error('[MarcenWork API]',e);aviso(e?.message||String(e),true);};
 const run=async fn=>{try{return await fn();}catch(e){fail(e);return null;}};
 const statusPedido={PENDENTE:'Pendente',EM_PRODUCAO:'Em produção',CONCLUIDO:'Concluído — pronto para entrega',EM_TRANSPORTE:'Em transporte',ENTREGUE:'Entregue',CANCELADO:'Cancelado'};
 const statusEtapa={PENDENTE:'Pendente',EM_ANDAMENTO:'Em andamento',CONCLUIDA:'Concluída'};
 const statusEntrega={PENDENTE:'Pendente',AGENDADA:'Agendada',EM_TRANSPORTE:'Em transporte',ENTREGUE:'Entregue',CANCELADA:'Cancelada',PROBLEMA_NA_ENTREGA:'Problema na entrega'};
 const badge=(cell,label)=>{if(!cell)return;const span=cell.querySelector('span');text(span||cell,label);};
 const td=(v,cl='px-5 py-3')=>{const x=document.createElement('td');x.className=cl;x.textContent=v??'—';return x;};
 const empty=(tbody,msg,col=5)=>{tbody.replaceChildren();const tr=document.createElement('tr');const c=td(msg,'py-6 px-5 text-center text-gray-500');c.colSpan=col;tr.append(c);tbody.append(tr);};
 const area=(heading='Selecione um registro')=>{const main=document.querySelector('main');if(!main)return null;
   const el=document.createElement('div');el.className='mw-api-context';el.style.cssText='background:#fff;border:1px solid #e8e1db;border-radius:9px;padding:12px 16px;margin:0 0 17px;color:#513d2e;font:14px Arial';el.textContent=heading;main.prepend(el);return el;};
 const btn=(title,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=title;b.style.cssText='background:var(--mw-brown, #7c4e2d);color:white;border:none;border-radius:6px;padding:6px 11px;margin:2px;cursor:pointer;font-size:12px';b.addEventListener('click',fn);return b;};
 const currentUserId=window.MWAuth?.usuario()?.idUsuario || null;
 window.MW={hojeISO,limiteData,dataValida,cpfValido,telefoneValido,api,byId,params,go,date,iso,text,click,aviso,fail,run,statusPedido,statusEtapa,statusEntrega,badge,td,empty,area,btn,currentUserId};
})();
