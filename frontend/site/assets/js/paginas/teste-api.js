/* JavaScript original da página, extraído para manutenção. */
'use strict';
const API = 'http://localhost:8080/api';
async function chamar(url, options={}, output){
  const el=document.getElementById(output);el.textContent='Consultando...';
  try {const res=await fetch(API+url,options);let body=await res.text();
    try {body=JSON.parse(body)}catch(e){}
    el.textContent=(res.ok?'OK — ':'ERRO HTTP '+res.status+' — ')+JSON.stringify(body,null,2);
  }catch(e){el.textContent='Não foi possível conectar à API em localhost:8080. Inicie Spring Boot e confira CORS/porta. Detalhe: '+e.message}
}
function jsonPost(obj){return {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(obj)}}
document.getElementById('health').onclick=()=>chamar('/health',{},'res-health');
document.getElementById('criarCliente').onclick=()=>chamar('/clientes',jsonPost({nome:document.getElementById("clienteNome").value,email:document.getElementById("clienteEmail").value}), 'res-clientes');
document.getElementById('listarClientes').onclick=()=>chamar('/clientes',{},'res-clientes');
document.getElementById('criarMaterial').onclick=()=>chamar('/materiais',jsonPost({nome:document.getElementById("materialNome").value,tipo:document.getElementById("materialTipo").value,unidadeMedida:document.getElementById("materialUnidade").value}), 'res-materiais');
document.getElementById('listarMateriais').onclick=()=>chamar('/materiais',{},'res-materiais');
document.getElementById('criarPedido').onclick=()=>chamar('/pedidos',jsonPost({descricao:document.getElementById("pedidoDescricao").value,prazoEntrega:document.getElementById("pedidoPrazo").value,idCliente:Number(document.getElementById("pedidoCliente").value),idUsuario:1}), 'res-pedidos');
document.getElementById('listarPedidos').onclick=()=>chamar('/pedidos',{},'res-pedidos');
const future=new Date();future.setDate(future.getDate()+20);
document.getElementById("pedidoPrazo").value=`${future.getFullYear()}-${String(future.getMonth()+1).padStart(2,'0')}-${String(future.getDate()).padStart(2,'0')}`;
