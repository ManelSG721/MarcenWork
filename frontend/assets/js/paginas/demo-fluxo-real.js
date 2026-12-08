/* Demonstração guiada do backend real MarcenWork — somente uso local. */
'use strict';
const base = 'http://localhost:8080/api';
const $ = id => document.getElementById(id);
let contexto = null;
let atual = 0;
const passos = [
  ['Iniciar Corte', () => etapa('CORTE','EM_ANDAMENTO')],
  ['Concluir Corte', () => etapa('CORTE','CONCLUIDA')],
  ['Iniciar Montagem', () => etapa('MONTAGEM','EM_ANDAMENTO')],
  ['Concluir Montagem', () => etapa('MONTAGEM','CONCLUIDA')],
  ['Iniciar Acabamento', () => etapa('ACABAMENTO','EM_ANDAMENTO')],
  ['Concluir Acabamento', () => etapa('ACABAMENTO','CONCLUIDA')],
  ['Concluir Pedido', () => requisitar(`/pedidos/${contexto.idPedido}/concluir`, {method:'PATCH'})],
  ['Cadastrar Entrega', async () => {
    const novo = await requisitar(`/pedidos/${contexto.idPedido}/entrega`, post({
      enderecoEntrega:'Rua Exemplo, 100 - Centro', dataPrevista:dataFutura(15),
      responsavelTransporte:'Transporte demonstrativo', veiculo:'Veículo de teste', observacao:'Entrega de teste'
    })); contexto.idEntrega=novo.id_entrega;
  }],
  ['Agendar Entrega', () => entrega('AGENDADA')],
  ['Marcar Em transporte', () => entrega('EM_TRANSPORTE')],
  ['Concluir Entrega', () => entrega('ENTREGUE')]
];
function dataFutura(dias){const d = new Date(); d.setDate(d.getDate()+dias); return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
function post(dados){return {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(dados)}}
function patch(dados){return {method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(dados)}}
async function requisitar(path,options={}){
  const res=await fetch(base+path,options);
  const texto=await res.text();let dados;
  try{dados=JSON.parse(texto)}catch(_){dados=texto}
  if(!res.ok) throw Error(`HTTP ${res.status} — ${typeof dados==='string'?dados:JSON.stringify(dados)}`);
  return dados;
}
async function etapa(nome,status){return requisitar(`/etapas/${contexto.etapas[nome]}/status`, patch({status,idUsuario:1,observacao:`Teste de ${nome}`}));}
async function entrega(status){return requisitar(`/entregas/${contexto.idEntrega}/status`,patch({status,observacao:`Atualização demonstrativa: ${status}`}));}
function escrever(mensagem){$('log').textContent = `${new Date().toLocaleTimeString('pt-BR')}  ${mensagem}
`+$('log').textContent;}
function pintar(){const area=$('passos');area.innerHTML='';passos.forEach(([rotulo],i)=>{
 const botao=document.createElement('button');botao.textContent=`${i+1}. ${rotulo}`;
 botao.className=i<atual?'feito':'';botao.disabled=!contexto || i!==atual;
 botao.addEventListener('click',()=>executar(i));area.appendChild(botao);
 });$('atualizar').disabled=!contexto;
}
async function preparar(){const b=$('preparar');b.disabled=true;escrever('Preparando exemplo no PostgreSQL...');
 try{
   await requisitar('/health');
   const chave=String(Date.now());
   const c=await requisitar('/clientes',post({nome:`Cliente Demonstração ${chave}`,email:`demo${chave}@example.com`}));
   const pe=await requisitar('/pedidos',post({descricao:'Pedido demonstrativo de armário sob medida',prazoEntrega:dataFutura(20),idCliente:c.idCliente,idUsuario:1}));
   const item=await requisitar(`/pedidos/${pe.idPedido}/itens`,post({nome:'Armário aéreo',descricao:'Móvel demonstrativo',tipoMovel:'Armário',caracteristicas:'Duas portas'}));
   await requisitar(`/itens/${item.idItem}/medidas`,post({largura:1.20,altura:0.80,profundidade:0.35}));
   const eps=await requisitar(`/itens/${item.idItem}/etapas/planejar`,post({prazoCorte:dataFutura(5),prazoMontagem:dataFutura(10),prazoAcabamento:dataFutura(12),idResponsavel:1}));
   contexto={idCliente:c.idCliente,idPedido:pe.idPedido,idItem:item.idItem,idEntrega:null,etapas:Object.fromEntries(eps.map(e=>[e.nomeEtapa,e.idEtapa]))};
   atual=0;
   $('identificadores').textContent=`Cliente #${c.idCliente} · Pedido #${pe.idPedido} · Item #${item.idItem}`;
   escrever('Exemplo criado. Inicie a etapa de Corte para continuar.'); pintar(); await consultar();
 }catch(e){escrever('Não foi possível preparar o exemplo: '+e.message);b.disabled=false;}
}
async function executar(i){if(i!==atual||!contexto)return;const botoes=[...$('passos').querySelectorAll('button')];botoes.forEach(b=>b.disabled=true);
 try{await passos[i][1]();escrever('OK: '+passos[i][0]);atual++;pintar();await consultar();}
 catch(e){escrever('ERRO ao '+passos[i][0]+': '+e.message);pintar();}
}
async function consultar(){if(!contexto)return;
 try{const [etapas,historico]=await Promise.all([
   requisitar(`/itens/${contexto.idItem}/etapas`),requisitar(`/itens/${contexto.idItem}/historico`)]);
   $('producao').textContent=JSON.stringify({etapas,historico},null,2);
   $('entrega').textContent=contexto.idEntrega ? JSON.stringify(await requisitar(`/entregas/${contexto.idEntrega}`),null,2) : 'Ainda não cadastrada.';
 }catch(e){escrever('Erro de consulta: '+e.message)}
}
$('preparar').addEventListener('click',preparar);
$('atualizar').addEventListener('click',consultar);
pintar();
