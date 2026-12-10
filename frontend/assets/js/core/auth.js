/* MarcenWork Etapa 5: login via API; token da sessão apenas nesta aba (uso local). */
(() => {
'use strict';
const API = 'https://marcenwork-backend.onrender.com/api';
const TOKEN = 'mw5_token';
const USER = 'mw5_usuario';
const ACCESS_DENIED = 'mw5_access_denied';
const token = () => sessionStorage.getItem(TOKEN);
const usuario = () => { try {return JSON.parse(sessionStorage.getItem(USER)||'null');}catch{return null;} };
const sairLocal = () => { sessionStorage.removeItem(TOKEN); sessionStorage.removeItem(USER); };
const loginPage = '01-login.html';
const tela = Number(document.body.dataset.mwScreen || 0);
const inicio = u => u?.perfil==='FUNCIONARIO' ? '03-painel-funcionario.html' : '02-painel-administrador.html';
const api = async (path,options={}) => {
  const h = {...(options.headers||{}), 'Content-Type':'application/json'};
  if(token())h.Authorization = 'Bearer '+token();
  const response=await fetch(API+path,{...options,headers:h});
  const content=await response.text();let body;
  try {body=content?JSON.parse(content):null;}catch{body=null;}
  if(!response.ok){if(response.status===401&&path!=='/auth/login'){sairLocal();location.replace(loginPage);}throw Error(body?.erro||body?.detail||body?.message||`HTTP ${response.status}`);}
  return body;
};
async function logout(){const antigo=token();sairLocal();
  try{if(antigo)await fetch(API+'/auth/logout',{method:'POST',headers:{Authorization:'Bearer '+antigo}});}catch{}
  location.replace(loginPage);
}
window.MWAuth = {token,usuario,sairLocal,logout,api,inicio};
if(tela===1){
  if(token()&&usuario()){api('/auth/me').then(u=>location.replace(inicio(u))).catch(()=>sairLocal());}
  const form=document.querySelector('form');
  form?.addEventListener('submit',async event=>{
    event.preventDefault();
    if(!form.reportValidity())return;
    const button=form.querySelector('button[type="submit"]');
    button.disabled=true;
    try{
      const result=await api('/auth/login',{method:'POST',body:JSON.stringify({
        email:document.getElementById('email').value.trim(), senha:document.getElementById('password').value
      })});
      sessionStorage.setItem(TOKEN,result.token);
      sessionStorage.setItem(USER,JSON.stringify(result.usuario));
      document.getElementById('password').value='';
      location.replace(inicio(result.usuario));
    }catch(e){window.MW6.message('Não foi possível entrar',e instanceof TypeError?'Backend indisponível. Verifique a conexão com o sistema.':(e.message||'Não foi possível fazer login.'));button.disabled=false;}
  });
  return;
}
if(!token()||!usuario()){sairLocal();location.replace(loginPage);return;}
const funcionario=usuario().perfil==='FUNCIONARIO';
const somenteConsulta=tela===5&&new URLSearchParams(location.search).get('modo')==='visualizar'&&/^\d+$/.test(new URLSearchParams(location.search).get('id')||'');
if(funcionario && [2,5,7,9,10,12,13,18,21,22].includes(tela) && !somenteConsulta){
  sessionStorage.setItem(ACCESS_DENIED,'Acesso negado: esta tela é restrita ao administrador.');
  location.replace('03-painel-funcionario.html');return;
}
if(tela===3 && usuario().perfil==='ADMINISTRADOR'){location.replace('02-painel-administrador.html');return;}
if(funcionario){
  const buttons=[...document.querySelectorAll('button')];
  const rotulo=b=>b.textContent.replace(/\s+/g,' ').trim();
  const ocultar=b=>{b.hidden=true;b.disabled=true;b.style.setProperty('display','none','important');};
  if(tela===4||tela===11){
    buttons.filter(b=>/^(Editar|Excluir)\b/.test(b.getAttribute('aria-label')||'')).forEach(ocultar);
    buttons.filter(b=>/^(?:\+\s*)?(Novo Cliente|Novo Material)$/i.test(rotulo(b))).forEach(ocultar);
  }
  if(tela===6)buttons.filter(b=>/^(?:\+\s*)?Novo pedido$/i.test(rotulo(b))).forEach(ocultar);
  if(tela===8){
    buttons.filter(b=>/^(?:\+\s*)?(Adicionar Item|Editar Pedido)$/i.test(rotulo(b))||
      /^(Editar|Excluir)\b/.test(b.getAttribute('aria-label')||'')).forEach(ocultar);
  }
  if(tela===17)buttons.filter(b=>/Nova entrega|Cadastrar entrega/i.test(rotulo(b))).forEach(ocultar);
}
const denied=sessionStorage.getItem(ACCESS_DENIED);
if(denied){
  sessionStorage.removeItem(ACCESS_DENIED);
  const message=document.createElement('div');
  message.setAttribute('role','alert');
  message.textContent=denied;
  Object.assign(message.style,{position:'fixed',top:'16px',right:'16px',zIndex:'10000',padding:'12px 16px',
    background:'#fff',color:'#7f1d1d',border:'1px solid #fecaca',borderRadius:'8px',boxShadow:'0 4px 16px #0002'});
  document.body.appendChild(message);
}
// Validar token atual (inclusive após reiniciar o Spring Boot); a API também rejeita tokens expirados.
api('/auth/me').then(u=>sessionStorage.setItem(USER,JSON.stringify(u))).catch(()=>{
  sairLocal();location.replace(loginPage);
});
// Logout em botões e links Sair, antes dos handlers antigos do protótipo.
document.addEventListener('click',event=>{
  const el=event.target.closest('a,button');
  if(el && (el.textContent.trim()==='Sair'||el.querySelector('span:last-child')?.textContent.trim()==='Sair')){
    event.preventDefault();event.stopImmediatePropagation();logout();
  }
},true);
})();
