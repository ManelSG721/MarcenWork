/* Navegação da Etapa 5 com extensão pontual para estoque e fornecedores. */
(()=>{'use strict';
 const tela=Number(document.body.dataset.mwScreen),func=window.MWAuth?.usuario()?.perfil==='FUNCIONARIO';
 if(tela===1||tela===24)return;
 const rotas={'Início':func?'03-painel-funcionario.html':'02-painel-administrador.html','Clientes':'04-lista-clientes.html','Pedidos':'06-lista-pedidos.html','Materiais':'11-lista-materiais.html','Produção':func?'14-acompanhamento-producao.html':'13-planejamento-producao.html','Entregas':'17-lista-entregas.html','Relatórios':'20-relatorios.html','Usuários':'21-lista-usuarios.html','Estoque':'23-estoque.html','Fornecedores':'25-fornecedores.html','Sair':'01-login.html'};
 const nome=a=>{const texto=(a.querySelector('span:last-child')?.textContent||a.textContent).trim();return Object.keys(rotas).find(n=>texto===n||texto.endsWith(' '+n))};
 const nav=document.querySelector('body > aside .mw-sidebar-nav');
 if(nav){const materiais=[...nav.querySelectorAll('a')].find(a=>nome(a)==='Materiais');if(materiais){
  let anterior=materiais;
  for(const [label,path] of [['Estoque','M3 7l9-4 9 4v14H3V7zm0 3h18M7 14h4v7m2-7h4v7'],['Fornecedores','M4 21V4h16v17M8 4V2h8v2M8 9h2m4 0h2M8 13h2m4 0h2M8 17h2m4 0h2']]){
   const existente=[...nav.querySelectorAll('a')].find(a=>nome(a)===label);if(existente){anterior=existente;continue;}
   const a=materiais.cloneNode(true);a.className=[...materiais.classList].filter(c=>!['mw-sidebar-active'].includes(c)).join(' ');a.removeAttribute('aria-current');a.removeAttribute('aria-disabled');a.removeAttribute('style');
   a.replaceChildren();const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','mw-menu-icon');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.75');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',path);svg.append(p);const span=document.createElement('span');span.textContent=label;a.append(svg,span);a.href=rotas[label];anterior.after(a);anterior=a;
  }
 }}
 document.querySelectorAll('body > aside a').forEach(a=>{const label=nome(a);if(!label)return;
  if(func&&label==='Usuários'){a.removeAttribute('href');a.setAttribute('aria-disabled','true');a.style.opacity='.5';return;}
  a.href=rotas[label];
  if([23,25].includes(tela)&&a.closest('.mw-sidebar-nav')){const ativo=(tela===23&&label==='Estoque')||(tela===25&&label==='Fornecedores');a.classList.toggle('mw-sidebar-active',ativo);if(ativo)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
 });
})();
