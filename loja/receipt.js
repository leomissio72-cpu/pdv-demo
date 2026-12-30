import {installmentText} from './credit.js';
import QR from './qr.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const currency = cents => (cents / 100).toLocaleString('pt-BR', {style:'currency', currency:'BRL'});
const line = (label, value) => '<div class="bv-line"><span>'+escape(label)+'</span><b>'+escape(value)+'</b></div>';

function qrImage(id, texto, titulo) {
  const qr = new QR(-1, 1);
  qr.addData(texto || 'BOA VENTURA DEMO | '+id);
  qr.make();
  const size = qr.getModuleCount();
  const parts = [];
  for (let y=0; y<size; y++) for (let x=0; x<size; x++) {
    if (qr.isDark(y,x)) parts.push('M'+(x+4)+' '+(y+4)+'h1v1h-1z');
  }
  return '<svg role="img" aria-label="'+escape(titulo || 'Identificador da venda de demonstração')+'" width="33mm" height="33mm" viewBox="0 0 '+(size+8)+' '+(size+8)+'" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="'+parts.join('')+'"/></svg>';
}

const dataHora = iso => { const m = String(iso||'').match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d:\d\d:\d\d)/); return m ? m[3]+'/'+m[2]+'/'+m[1]+' '+m[4] : ''; };

/** DANFE NFC-e: o comprovante fiscal impresso (só para nota autorizada; simulação e teste saem marcados). */
function danfeHTML(s) {
  const f = s.fiscal, e = f.emitente || {};
  const subtotal = s.items.reduce((sum,i)=>sum+Math.round(i.qty*i.price),0), diferenca = subtotal-s.total;
  const pago = f.pagamentos.reduce((sum,p)=>sum+p.valor,0);
  const semValor = f.simulada ? 'SIMULAÇÃO · NÃO É DOCUMENTO FISCAL<br>NOTA NÃO ENVIADA À SEFAZ' : f.ambiente==='homologacao' ? 'EMITIDA EM AMBIENTE DE HOMOLOGAÇÃO<br>SEM VALOR FISCAL' : '';
  const faixa = (f.status==='cancelada' ? '<p><b>NFC-e CANCELADA</b></p>' : '')+(semValor ? '<p><b>'+semValor+'</b></p>' : '');
  const itens = s.items.map((i,n)=>'<div>'+escape(String(n+1).padStart(3,'0')+' '+(i.code||'')+' '+i.name)+'</div>'+line(i.qty.toLocaleString('pt-BR')+' '+String(f.unidades?.[n]||'un').toUpperCase()+' × '+currency(i.price),currency(Math.round(i.qty*i.price)))).join('');
  const doc = String(f.consumidor||'').length===14 ? 'CNPJ' : 'CPF';
  return marcaHTML(s,false)+'<h3>'+escape(e.razaoSocial)+'</h3><p>CNPJ '+escape(e.cnpj)+' · IE '+escape(e.ie)+'<br>'+escape(e.endereco)+'</p><hr>'
    +'<p><b>DANFE NFC-e</b><br>Documento Auxiliar da Nota Fiscal de Consumidor Eletrônica</p>'+faixa+'<hr>'+itens+'<hr>'
    +line('Qtd. total de itens',s.items.length)+line('Valor total',currency(subtotal))+(diferenca>0?line('Desconto',currency(diferenca)):diferenca<0?line('Acréscimo',currency(-diferenca)):'')+line('Valor a pagar',currency(s.total))
    +'<div class="bv-line"><b>FORMA DE PAGAMENTO</b><b>VALOR PAGO</b></div>'+f.pagamentos.map(p=>line(p.nome,currency(p.valor))).join('')+(pago>s.total?line('Troco',currency(pago-s.total)):'')+'<hr>'
    +(f.simulada ? '' : '<p>Consulte pela Chave de Acesso em<br>'+escape(f.urlChave)+'<br><b>'+escape(String(f.chave).replace(/(\d{4})(?=\d)/g,'$1 '))+'</b></p>')
    +'<p>'+(f.consumidor ? 'CONSUMIDOR '+doc+' '+escape(s.cpf || f.consumidor) : 'CONSUMIDOR NÃO IDENTIFICADO')+'</p>'
    +'<p><b>NFC-e nº '+escape(String(f.numero).padStart(9,'0'))+' Série '+escape(String(f.serie).padStart(3,'0'))+'</b><br>'+escape(dataHora(f.dhEmi || f.emitidaEm))+(f.simulada ? '' : '<br>Protocolo de Autorização: '+escape(f.protocolo)+'<br>Data de Autorização: '+escape(dataHora(f.autorizadaEm)))+'</p>'
    +'<p class="bv-qr">'+qrImage(s.id, f.qrCode, f.simulada ? 'QR Code de simulação' : 'QR Code para consultar a nota na SEFAZ')+'</p>'
    +(f.infoAdicional ? '<p>'+escape(f.infoAdicional)+'</p>' : '')
    +'<p>'+escape(s.operator ? 'Operador: '+s.operator : '')+(s.pedido?' · Encomenda nº '+escape(s.pedido):'')+'</p>'+faixa;
}

/** Alto do cupom: logo e nome da loja que fez a venda (sem logo, só o nome). */
function marcaHTML(s, comNome) {
  const pagina = window.frameElement?.dataset, m = s.loja || {nome: pagina?.lojaNome, logo: pagina?.lojaLogo};
  const logo = /^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(m.logo||'') ? '<img class="bv-logo" alt="'+escape(m.nome||'Logo da loja')+'" src="'+m.logo+'">' : '';
  return logo+(comNome ? '<h3>'+escape((m.nome||'Boa Ventura').toUpperCase())+'</h3>' : '');
}

export function receiptHTML(s) {
  if (s.fiscal) return danfeHTML(s);
  const subtotal = s.items.reduce((sum,i)=>sum+Math.round(i.qty*i.price),0);
  const lines = s.items.map((i,n)=>'<div>'+escape(String(n+1).padStart(3,'0')+' '+(i.code||'')+' '+i.name)+'</div>'+line(i.qty.toLocaleString('pt-BR')+' × '+currency(i.price),currency(Math.round(i.qty*i.price)))).join('');
  const consumidor = s.cpf ? '<div>CPF/CNPJ: '+escape(s.cpf)+'</div>' : '<div>Consumidor não identificado</div>';
  return marcaHTML(s,true)+'<p>CUPOM DE DEMONSTRAÇÃO<br>SEM VALOR FISCAL</p><hr>'+consumidor+(s.pedido?line('Encomenda nº', s.pedido):'')+'<hr>'+lines+'<hr>'+line('Qtd. de itens',s.items.length)+line('Subtotal',currency(subtotal))+line('Desconto',currency(subtotal-s.total+(s.credit?.fee||0)))+(s.credit?line('Taxa repassada ('+s.credit.percent+'%)',currency(s.credit.fee))+line('Parcelas',installmentText(s.credit.amounts,currency)):'')+line('Valor a pagar',currency(s.total))+line(s.payment,currency(s.received??s.total))+line('Troco',currency((s.received??s.total)-s.total))+'<hr><p>'+escape(s.date)+' · '+escape(s.operator)+'<br>'+escape(s.status)+(s.returned?'<br>VENDA DEVOLVIDA':'')+'</p><p>'+qrImage(s.id)+'<br>Identificador da venda<br>'+escape(s.id)+'</p>';
}

/** Modo fiscal dentro da impressão (só quando o caixa informa; as páginas antigas do balcão não mudam). */
function opcoesFiscais(m) {
  if (!m) return '';
  const situacao = m.ativo ? 'ligado'+(m.teste?' (teste)':'') : 'desligado';
  return '<div class="bv-fiscal"><span>Modo fiscal: <b>'+situacao+'</b></span>'+(m.podeMudar?'<button class="bv-config" type="button">'+(m.ativo?'Configurar':'Ligar')+'</button>':'')
    +(m.ativo?'<label>Comprovante fiscal nas próximas vendas <select class="bv-escolha" aria-label="Comprovante fiscal nas próximas vendas"'+(m.podeMudar?'':' disabled')+'>'+m.opcoes.map(o=>'<option value="'+escape(o.id)+'"'+(o.id===m.imprimir?' selected':'')+'>'+escape(o.nome)+'</option>').join('')+'</select></label>':'')+'</div>';
}
function ligarOpcoesFiscais(dialog, m) {
  if (!m) return;
  const config=dialog.querySelector('.bv-config'), escolha=dialog.querySelector('.bv-escolha');
  if(config)config.onclick=()=>{dialog.close();m.abrir()};
  if(escolha){let atual=m.imprimir;escolha.onchange=async()=>{const nova=escolha.value;escolha.disabled=true;if(await m.mudar(nova))atual=nova;else escolha.value=atual;escolha.disabled=false}}
}

export function showReceipt(s) {
  document.querySelector('#bv-receipt')?.remove();
  const dialog = document.createElement('dialog');
  dialog.id='bv-receipt';
  const width = localStorage.getItem('bv-paper')==='58'?'58':'80';
  const css = document.createElement('style');
  // Janela do cupom: o papel rola no meio e os botões ficam sempre visíveis embaixo.
  css.textContent = '#bv-receipt[open]{position:fixed;inset:0;margin:auto;height:fit-content;display:flex;flex-direction:column;color:#111;background:white;border:1px solid #bbb;border-radius:12px;padding:0;max-height:92vh;max-width:min(95vw,400px);box-shadow:0 20px 60px #0004}#bv-receipt::backdrop{background:#0f172a99}#bv-receipt .bv-papel{overflow:auto;padding:4mm;background:#f4f4f5}#bv-receipt article{font:12px monospace;line-height:1.35;width:var(--bv-width);max-width:100%;overflow-wrap:anywhere;background:white;margin:auto;padding:3mm;box-shadow:0 1px 4px #0002}#bv-receipt h3,#bv-receipt p{text-align:center}#bv-receipt .bv-logo{display:block;margin:0 auto 2mm;max-width:min(100%,48mm);max-height:22mm;object-fit:contain}#bv-receipt article svg{display:block;margin:1mm auto}#bv-receipt hr{border:0;border-top:1px dashed}#bv-receipt .bv-line{display:flex;justify-content:space-between;gap:3mm}#bv-receipt footer{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px;border-top:1px solid #e5e7eb;background:white;font:14px system-ui,sans-serif}#bv-receipt footer label{grid-column:1/-1;display:flex;align-items:center;gap:6px;color:#475569;font-size:12px}#bv-receipt footer .bv-fiscal{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;padding:8px 10px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;color:#334155;font-size:13px}#bv-receipt footer .bv-fiscal label{flex:1 1 100%;justify-content:space-between}#bv-receipt footer .bv-fiscal .bv-config{padding:5px 12px;font-size:13px;border-radius:7px}#bv-receipt footer select{padding:2px 6px;border:1px solid #cbd5e1;border-radius:6px}#bv-receipt footer button{padding:12px;border-radius:10px;font-weight:700;font-size:15px;cursor:pointer;border:1px solid #cbd5e1;background:white;color:#334155}#bv-receipt footer .bv-imprimir{background:#374151;border-color:#374151;color:white}#bv-receipt footer button:hover{filter:brightness(.95)}@media print{@page{margin:0}html,body{height:auto!important;overflow:visible!important;background:white!important}body>*:not(#bv-receipt){display:none!important}#bv-receipt[open]{display:block;position:static;margin:0;padding:0;border:none;box-shadow:none;overflow:visible;max-height:none}#bv-receipt .bv-papel{padding:0;background:white;overflow:visible}#bv-receipt .bv-logo{filter:grayscale(1) contrast(1.25)}#bv-receipt article{box-shadow:none;padding:2mm;margin:0}#bv-receipt footer{display:none}#bv-receipt::backdrop{background:white}}';
  dialog.innerHTML='<div class="bv-papel"><article>'+receiptHTML(s)+'</article></div><footer><label>Papel da térmica <select aria-label="Largura do papel"><option>58</option><option>80</option></select> mm</label>'+opcoesFiscais(s.modoFiscal)+'<button class="bv-imprimir" type="button">'+(s.fiscal?'🖨 Imprimir comprovante fiscal':'🖨 Imprimir')+'</button><button class="bv-fechar" type="button">Fechar sem imprimir</button></footer>';
  dialog.append(css);
  const select=dialog.querySelector('select');
  ligarOpcoesFiscais(dialog,s.modoFiscal);
  function paper(){dialog.style.setProperty('--bv-width',select.value==='58'?'48mm':'72mm');localStorage.setItem('bv-paper',select.value)}
  select.value=width;paper();
  select.onchange=paper;
  const print=dialog.querySelector('.bv-imprimir'), close=dialog.querySelector('.bv-fechar');
  // Mesma impressão que já funcionava na térmica (janela de impressão do navegador com o cupom sozinho).
  print.onclick=()=>window.print();close.onclick=()=>dialog.close();
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);dialog.showModal();print.focus();
  // Modo fiscal em "Imprimir": já manda para a impressora e fecha a janela depois.
  if(s.direto){window.addEventListener('afterprint',()=>dialog.close(),{once:true});const logo=dialog.querySelector('.bv-logo');Promise.resolve(logo?.decode?.()).catch(()=>{}).then(()=>setTimeout(()=>window.print(),50))}
}
