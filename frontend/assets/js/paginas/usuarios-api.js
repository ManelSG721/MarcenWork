/* Telas 21/22 integradas à API: sem dados fictícios ou senhas locais. */
(async()=>{
'use strict';
const {api,run,aviso}=window.MW;
const tela=Number(document.body.dataset.mwScreen||0);
if(![21,22].includes(tela))return;
if(window.MWAuth?.usuario()?.perfil!=='ADMINISTRADOR')return;
const go=(target)=>window.location.assign(target);
const footer=document.querySelector('[data-purpose="users-table-card"] footer');
const error=e=>aviso(e.message||String(e),true);
const nomePerfil=v=>v==='ADMINISTRADOR'?'Administrador':'Funcionário';
if(tela===21){
 const tbody=document.querySelector('table tbody');const template=tbody?.querySelector('tr')?.cloneNode(true);if(template)template.hidden=false;
 const search=document.getElementById('search-user'),perfil=document.getElementById('filter-profile'),situacao=document.getElementById('filter-status');
 if(!tbody||!template)return;
 tbody.replaceChildren(); // nunca mostrar a tabela fictícia enquanto a API carrega
 let usuarios;
 try{usuarios=await api('/usuarios');}catch(e){error(e);return;}
 const render=()=>{
  const q=(search?.value||'').trim().toLowerCase();
  const rp=perfil?.value, rs=situacao?.value;
  const list=usuarios.filter(u=>(u.nome+' '+u.email).toLowerCase().includes(q) &&
   (rp==='todos'||!rp||u.perfil===(rp==='administrador'?'ADMINISTRADOR':'FUNCIONARIO')) &&
   (rs==='todas'||!rs||(u.ativo?'ativo':'inativo')===rs));
  tbody.replaceChildren();
  for(const u of list){
    const tr=template.cloneNode(true);const cells=tr.querySelectorAll('td');
    cells[0].textContent='#'+String(u.idUsuario).padStart(3,'0');cells[1].textContent=u.nome;cells[2].textContent=u.email;
    const perfilBadge=cells[3].querySelector('span');if(perfilBadge)perfilBadge.textContent=nomePerfil(u.perfil);
    const ativoBadge=cells[4].querySelector('span');if(ativoBadge){ativoBadge.textContent=u.ativo?'Ativo':'Inativo';
      ativoBadge.style.backgroundColor=u.ativo?'#e9f7ed':'#f3f4f6';ativoBadge.style.color=u.ativo?'#2e7d32':'#6b7280';}
    const buttons=cells[5].querySelectorAll('button');
    if(buttons[0]){buttons[0].textContent='Editar';buttons[0].onclick=()=>go('22-cadastro-edicao-usuario.html?id='+u.idUsuario);}
    if(buttons[1]){buttons[1].textContent=u.ativo?'Inativar':'Ativar';buttons[1].onclick=async()=>{
      if(!await window.MWModals.confirmar({titulo:u.ativo?'Inativar usuário':'Ativar usuário',mensagem:'Confirma a alteração de situação?',detalhes:u.nome,confirmar:u.ativo?'Inativar':'Ativar',danger:u.ativo}))return;
      try{const updated=await api('/usuarios/'+u.idUsuario+'/ativo',{method:'PATCH',body:{ativo:!u.ativo}});
        usuarios=usuarios.map(row=>row.idUsuario===u.idUsuario?updated:row);render();}
      catch(e){error(e);}
    };}
    tbody.appendChild(tr);
  }
  if(!list.length){const row=document.createElement('tr'),cell=document.createElement('td');
    cell.colSpan=6;cell.textContent='Nenhum usuário encontrado no PostgreSQL.';cell.style.padding='22px';cell.style.textAlign='center';row.append(cell);tbody.append(row);}
  if(footer)footer.textContent=`Mostrando ${list.length} de ${usuarios.length} registros`;
 };
 [search,perfil,situacao].forEach(el=>el?.addEventListener(el===search?'input':'change',render));
 document.querySelectorAll('button').forEach(button=>{
  if(button.textContent.includes('Novo usuário'))button.onclick=()=>go('22-cadastro-edicao-usuario.html');
 });
 render();
}
if(tela===22){
 const params=new URLSearchParams(location.search),id=params.get('id');
 const nome=document.getElementById('nome'),email=document.getElementById('email'),senha=document.getElementById('senha'),perfil=document.getElementById('perfil'),ativo=document.getElementById('situacao');
 if(!nome||!email||!senha||!perfil||!ativo)return;
 if(id){try{
  const u=await api('/usuarios/'+id);nome.value=u.nome;email.value=u.email;
  perfil.value=u.perfil==='ADMINISTRADOR'?'admin':'funcionario';ativo.value=u.ativo?'ativo':'inativo';
  const title=document.querySelector('h1');if(title)title.textContent='Editar usuário';
 }catch(e){error(e);return;}}
 senha.value='';senha.autocomplete='new-password';
 const save=async()=>{
  if(!nome.value.trim()||!email.validity.valid||!email.value.trim())return aviso('Informe nome e e-mail válidos.',true);
  const body={nome:nome.value.trim(),email:email.value.trim(),senha:senha.value||null,
    perfil:perfil.value==='admin'?'ADMINISTRADOR':'FUNCIONARIO',ativo:ativo.value==='ativo'};
  if(!id&&(!senha.value||senha.value.length<12))return aviso('A senha inicial deve ter pelo menos 12 caracteres.',true);
  try{await api(id?'/usuarios/'+id:'/usuarios',{method:id?'PUT':'POST',body});senha.value='';go('21-lista-usuarios.html');}
  catch(e){error(e);}
 };
 document.querySelectorAll('button').forEach(button=>{
  const t=button.textContent.trim();
  if(t==='Salvar')button.addEventListener('click',save);
  if(t==='Cancelar')button.addEventListener('click',()=>go('21-lista-usuarios.html'));
 });
 document.querySelectorAll('a').forEach(a=>{if(a.textContent.trim()==='Voltar')a.href='21-lista-usuarios.html';});
}
})();
