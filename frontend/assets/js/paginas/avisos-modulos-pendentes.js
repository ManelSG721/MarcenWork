(() => {
'use strict';
const page=document.body.dataset.mwScreen;
const text={
 '01':'Login demonstrativo: NÃO autentica senhas nem aplica segurança. Utilize somente credenciais fictícias.',
 '02':'Painel administrativo demonstrativo: os indicadores e gráficos ainda não são calculados a partir do PostgreSQL.',
 '03':'Painel do funcionário demonstrativo: ainda não existe autenticação ou autorização por perfil no backend.',
 '20':'Relatórios em formato de prévia: dados ilustrativos, ainda não gerados pelo banco de dados.',
 '21':'Usuários demonstrativos: cadastro e inativação ainda são operações locais, não uma gestão segura de usuários.',
 '22':'Cadastro de usuários demonstrativo: senhas não são autenticadas ou armazenadas com segurança pela API.'
};
if(!text[page])return;
const parent=document.querySelector('main')||document.body;
const notice=document.createElement('div');
notice.style.cssText='background:#fff9ed;color:#6a4b26;border:1px solid #e4c18b;padding:12px 16px;margin:16px;border-radius:8px;font:14px Arial;position:relative;z-index:5';
notice.textContent=text[page];parent.prepend(notice);
})();
