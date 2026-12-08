/* Instala apenas janelas de frontend na versão ATUAL do MarcenWork (Etapa 5).
   Execute com Node 18+: node INSTALAR_MODAIS_FRONTEND.js
   Não edita backend, PostgreSQL, autenticação nem os módulos já atualizados pelo Copilot.
   Valida todos os pontos de integração antes de gravar qualquer arquivo. */
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const ROOT=process.cwd();
const SITE=path.join(ROOT,'frontend','site');
const src=path.join(SITE,'assets','js','paginas','api-integracao.js');
const scriptBase=path.dirname(__filename);
const newCss=path.join(scriptBase,'frontend','site','assets','css','mw-modais.css');
const newJs=path.join(scriptBase,'frontend','site','assets','js','core','mw-modais.js');
function required(ok,msg){if(!ok)throw Error(msg);}
function replaceExactly(text,needle,replacement,reason){
  const i=text.indexOf(needle);required(i>=0,'Ponto de integração não encontrado: '+reason+'. A instalação foi interrompida sem modificar o projeto.');
  required(text.indexOf(needle,i+needle.length)<0,'Ponto duplicado: '+reason);return text.replace(needle,replacement);
}
function replaceBetween(text,start,end,replacement,name){
  const a=text.indexOf(start), b=text.indexOf(end,a+start.length);
  required(a>=0&&b>a,'Trecho não encontrado para '+name+'. Nenhuma alteração foi aplicada.');
  return text.slice(0,a)+replacement+'\n '+text.slice(b);
}
function pathSite(name){return path.join(SITE,name);}
function insertAsset(text, needle, replacement, label){
  required(text.includes(needle),'Referência ao script da API ausente na tela '+label);
  return replaceExactly(text,needle,replacement+'\n'+needle,label);
}
function main(){
  required(fs.existsSync(src),'Abra o terminal na pasta MarcenWork_Projeto_Reorganizado (contendo frontend e backend).');
  required(fs.existsSync(newCss)&&fs.existsSync(newJs),'Arquivos de modais não encontrados. Extraia o ZIP completo na pasta do projeto.');
  let original=fs.readFileSync(src,'utf8');
  required(!original.includes('window.MWModals.estimativa('),'As janelas já parecem estar instaladas. Não repetir a aplicação.');
  let code=original;
  code=replaceBetween(code,
    "click('Gerar estimativa',()=>run(async()=>{",
    "click('Salvar',()=>aviso(",
    `click('Gerar estimativa',()=>run(()=>window.MWModals.estimativa({
   api,itemId,item,medidas,materiais,records,
   onSaved:async()=>{records=await api('/itens/'+itemId+'/materiais');render();aviso('Estimativa registrada no PostgreSQL.');}
 })));`, 'Tela 10: estimativa com janela');

  const stageStart="const actions=td('');actions.append(btn(e.status==='CONCLUIDA'?'Histórico':'Atualizar',()=>go(e.status==='CONCLUIDA'?";
  const stageEnd="tr.append(actions);tbody.append(tr);";
  const pos=code.indexOf(stageStart);required(pos>=0,'Ação da etapa na Tela 14 não encontrada.');
  const end=code.indexOf(stageEnd,pos);required(end>pos,'Fim da ação da Tela 14 não encontrado.');
  code=code.slice(0,pos)+`const actions=td('');
     actions.append(btn(e.status==='CONCLUIDA'?'Histórico':'Atualizar',()=>{
       if(e.status==='CONCLUIDA')return go('16-historico-producao.html','?itemId='+itemId);
       return run(()=>window.MWModals.atualizarEtapa({api,etapa:e,item,onSaved:()=>location.reload()}));
     }));`+code.slice(end);

  code=replaceExactly(code,
    "click('Nova entrega',()=>go('18-cadastro-agendamento-entrega.html'));render();",
    "click('Nova entrega',()=>run(()=>window.MWModals.agendarEntrega({api,pedidos,clientes,entregas,onSaved:()=>location.reload()})));render();",
    'Tela 17: agendamento de entrega');

  code=replaceExactly(code,
    "if(sel.value==='CANCELADA'&&!confirm('ATENÇÃO: cancelar esta entrega bloqueará novas atualizações. Deseja realmente cancelar?'))return;",
    `if(sel.value==='CANCELADA'&&!await window.MWModals.confirmar({
     titulo:'Confirmar cancelamento da entrega',
     mensagem:'Cancelar esta entrega impede novas mudanças pelo fluxo normal. Deseja continuar?',
     detalhes:'Entrega #'+entregaId+' — Pedido #'+e.id_pedido,
     confirmar:'Cancelar entrega',danger:true
   }))return;`,
    'Tela 19: confirmação de cancelamento');

  code=replaceExactly(code,
    "if(!confirm('Concluir o pedido? É necessário que Corte, Montagem e Acabamento estejam finalizados em TODOS os móveis.'))return;",
    `if(!await window.MWModals.confirmar({titulo:'Concluir produção do pedido',
       mensagem:'Confirma que Corte, Montagem e Acabamento estão concluídos em todos os móveis? O backend verificará a regra.',
       detalhes:'Pedido #'+id,confirmar:'Concluir produção'}))return;`,
    'Tela 08: confirmação de conclusão');

  code=replaceExactly(code,
    "if(!confirm('Remover material deste móvel?'))return;",
    `if(!await window.MWModals.confirmar({titulo:'Remover material',mensagem:'Deseja remover o material estimado deste móvel?',
       detalhes:m.nome,confirmar:'Remover material',danger:true}))return;`,
    'Tela 10: exclusão de material do item');

  code=replaceExactly(code,
    "if(!confirm('Excluir o cliente '+c.nome+'? Pedidos vinculados impedem a exclusão.'))return;",
    `if(!await window.MWModals.confirmar({titulo:'Excluir cliente',mensagem:'Pedidos vinculados impedem a exclusão. Confirma a tentativa de exclusão?',
       detalhes:c.nome,confirmar:'Excluir cliente',danger:true}))return;`,
    'Tela 04: exclusão de cliente');

  const old15=`saveBtn?.addEventListener('click',()=>run(async()=>{\n   await api('/etapas/'+etapaId+'/status'`;
  const new15=`saveBtn?.addEventListener('click',()=>run(async()=>{\n   if(!await window.MWModals.confirmar({titulo:'Confirmar atualização da etapa',mensagem:'Deseja registrar a mudança de status? A alteração ficará no histórico.',detalhes:e.nomeEtapa+' → '+(statusEtapa[sel.value]||sel.value),confirmar:'Salvar alteração'}))return;\n   await api('/etapas/'+etapaId+'/status'`;
  code=replaceExactly(code,old15,new15,'Tela 15: confirmação no formulário original');

  const changed=new Map([[src,code]]);
  for(const screen of [4,8,10,14,15,17,19]){
    const names={4:'04-lista-clientes.html',8:'08-detalhes-pedido.html',10:'10-estimativa-materiais.html',14:'14-acompanhamento-producao.html',15:'15-atualizacao-etapa.html',17:'17-lista-entregas.html',19:'19-atualizacao-entrega.html'};
    const f=pathSite(names[screen]);required(fs.existsSync(f),'Tela '+screen+' não encontrada.');
    let html=fs.readFileSync(f,'utf8');
    required(!html.includes('mw-modais.js'),'A Tela '+screen+' já contém as janelas.');
    html=replaceExactly(html,'</head>',`<link rel="stylesheet" href="assets/css/mw-modais.css">\n</head>`,'estilo tela '+screen);
    html=insertAsset(html,'<script defer src="assets/js/paginas/api-integracao.js"></script>',
      '<script defer src="assets/js/core/mw-modais.js"></script>',''+screen);
    changed.set(f,html);
  }
  const newFiles=new Map([
    [pathSite('assets/css/mw-modais.css'),fs.readFileSync(newCss,'utf8')],
    [pathSite('assets/js/core/mw-modais.js'),fs.readFileSync(newJs,'utf8')]
  ]);
  for(const [file,content] of newFiles){
    if(fs.existsSync(file))required(fs.readFileSync(file,'utf8')===content,
      'O arquivo '+path.basename(file)+' já existe com conteúdo diferente. Instalação interrompida.');
  }

  // Só após validar todos os pontos os arquivos são gravados; backups dos arquivos tocados.
  const stamp=new Date().toISOString().replace(/[:.]/g,'-');
  const backupDir=path.join(path.dirname(ROOT),'MarcenWork_Backup_Modais',stamp);
  for(const file of changed.keys()){
    const relative=path.relative(ROOT,file),destination=path.join(backupDir,relative);
    fs.mkdirSync(path.dirname(destination),{recursive:true});fs.copyFileSync(file,destination);
  }
  for(const [file,content] of [...changed,...newFiles]){
    fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,content,'utf8');
  }
  console.log('SUCESSO: modais instalados no frontend atual.');
  console.log('Modificadas: Telas 04, 08, 10, 14, 15, 17 e 19; api-integracao.js.');
  console.log('Novos: assets/css/mw-modais.css e assets/js/core/mw-modais.js.');
  console.log('Backup das versões anteriores:',backupDir);
  console.log('Backend e banco de dados não foram alterados.');
}
try{main();}catch(e){console.error('\nERRO:',e.message);process.exitCode=1;}
