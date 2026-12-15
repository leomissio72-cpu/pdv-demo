import {creditQuote, installmentText} from './credit.js';
import {showReceipt} from './receipt.js';
import {gerarCodigo,lerXmlNota,casarItem} from './nota.js';
const root=document.querySelector('#app'), dialog=document.querySelector('#receipt');
const key='pdv_deposito_turnos_v1', money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>crypto.randomUUID(), day=()=>new Date().toLocaleDateString('sv-SE');
const groups=['Clientes','Fornecedores','Vendedores','Produtos','Serviços','Cupons'];
const channels=['Balcão','Orçamento','Mesa','Comanda','Delivery','Agendamento','Autoatendimento','Evento'];
const payments=['Dinheiro','Pix manual','Pix integrado (demo)','Crédito','Débito','Fiado','Cheque','Boleto','Link de pagamento (demo)','Tap On (demo)','TEF (demo)'];
const scenarios=['Autorização simulada','Rejeição simulada','Contingência simulada','Falha de impressão simulada'];
const pages=['Vender','Pedidos','Cadastros','Estoque','Caixa','Financeiro','Fiscal','Relatórios','Catálogo','Devoluções','Etiquetas','Privacidade'];
function initial(){return {records:[],orders:[],sales:[],moves:[],stock:[],accounts:[],shifts:[],cart:[],editing:null}}
const initialPage=window.frameElement?.dataset.page;
let page=pages.includes(initialPage)?initialPage:'Vender',group='Clientes',user=window.frameElement?.dataset.operador,state;
try{state={...initial(),...JSON.parse(localStorage.getItem(key))}}catch{root.textContent='Os dados locais não puderam ser lidos.';throw Error('Dados inválidos')}
// The counter owns shifts and manual accounts only. Products and sales belong to the PDV.
const response = await parent.fetch('/api/state');
if (!response.ok) {
  root.textContent = 'Não foi possível consultar o depósito.';
  throw Error('Depósito indisponível');
}
const db = await response.json();
const unit = db.franchises[0].id;
const local = r => r.tenantId === unit;
const active = r => local(r) && r.ativo !== false;
const cents = n => Math.round(Number(n) * 100);
state.records = [
  ...db.pdvProdutos.filter(active).map(p=>({id:p.id,group:'Produtos',name:p.nome,code:p.codigo,price:cents(p.preco),
    qty:(p.lotes||[]).reduce((total,l)=>total+Number(l.qtd),0)})),
  ...db.pdvClientes.filter(active).map(c=>({...c,group:'Clientes',name:c.nome}))
];
state.sales = (db.pdvVendas||[]).filter(local).map(v=>({...v,date:v.data,client:v.clienteId,
  total:cents(v.total),returned:v.cancelada,payment:v.forma}));
state.orders = (db.pdvPedidos||[]).filter(local).map(o=>({...o,client:o.clienteId}));
function cashTotal(){
  return state.sales.filter(s=>!s.returned).reduce((sum,s)=>{
    const payments = s.pagamentos?.length ? s.pagamentos : [{forma:s.forma,valor:s.total/100}];
    return sum + payments.filter(p=>p.forma==='Dinheiro').reduce((a,p)=>a+cents(p.valor),0)
      + (s.fiadoRecebimentos||[]).filter(p=>p.metodo==='Dinheiro').reduce((a,p)=>a+cents(p.valor),0);
  },0);
}
const goods=()=>state.records.filter(r=>['Produtos','Serviços'].includes(r.group)), product=id=>goods().find(p=>p.id===id);
const options=values=>values.map(v=>'<option>'+esc(v)+'</option>').join('');
const field=(name,label,type='text',attrs='required')=>'<label>'+label+'<input name="'+name+'" type="'+type+'" '+attrs+'></label>';
const select=(name,label,html)=>'<label>'+label+'<select name="'+name+'">'+html+'</select></label>';
const action=(a,label,id='')=>'<button type="button" data-act="'+a+'" data-id="'+esc(id)+'">'+label+'</button>';
const row=(label,controls='')=>'<div class="row"><span>'+label+'</span><span>'+controls+'</span></div>';
const form=(id,body,label)=>'<form data-form="'+id+'">'+body+'<button class="primary">'+label+'</button></form>';
const qtyField=()=>field('qty','Quantidade','number','required min=".001" step=".001" value="1"');
const shift=()=>state.shifts.find(x=>!x.closed);
function put(){
  const {shifts,moves,accounts}=state;
  localStorage.setItem(key,JSON.stringify({shifts,moves,accounts}));
}
function reconcile(){
  const current=shift();
  if(!current)return;
  const total=cashTotal(), amount=total-current.baseline;
  if(amount){
    current.balance+=amount;
    current.baseline=total;
    state.moves.push({reason:'Vendas e estornos em dinheiro · '+day(),amount});
    put();
  }
}
reconcile();
function add(id,q){const p=product(id);if(!p||!(q>0))throw Error('Escolha um item e uma quantidade positiva.');const item=state.cart.find(x=>x.id===id);if(item)item.qty+=q;else state.cart.push({id,qty:q})}
function items(){return state.cart.map(x=>({...x,name:product(x.id).name,code:product(x.id).code,price:product(x.id).price}))}
const subtotal=list=>list.reduce((sum,i)=>sum+Math.round(i.qty*i.price),0);
function netAmount(d,list){const coupon=d.coupon&&state.records.find(r=>r.group==='Cupons'&&r.name.toLowerCase()===d.coupon.toLowerCase());if(d.coupon&&!coupon)throw Error('Cupom desconhecido.');const total=subtotal(list)-Math.round(Number(d.discount)*100)-(coupon?.price||0);if(total<0)throw Error('Desconto superior ao subtotal.');
return total}
function creditFields(){
  return '<fieldset data-credit hidden style="width:100%;padding:1rem"><legend>Crédito parcelado</legend>'+
    select('installments','Parcelas',options(Array.from({length:12},(_,i)=>i+1)))+
    field('rate','Taxa da operadora para estas parcelas (%)','number','min="0" max="99.99" step=".01" value="0"')+
    '<button type="button" data-act="rate">Salvar taxa</button><p data-quote aria-live="polite"></p></fieldset>';
}
function updateCredit(loadRate=false){
  const f=root.querySelector('[data-form=checkout]');
  if(!f)return;
  const el=f.elements,active=el.payment.value==='Crédito';
  const box=f.querySelector('[data-credit]');
  box.hidden=!active;box.disabled=!active;
  el.tendered.parentElement.style.display=el.payment.value==='Dinheiro'?'grid':'none';
  el.tendered.disabled=el.payment.value!=='Dinheiro';
  if(!active)return;
  const n=Number(el.installments.value),saved=Number(state.creditRates?.[n]||0);
  if(loadRate)el.rate.value=String(saved);
  const quote=box.querySelector('[data-quote]');
  try{
    const rate=el.rate.valueAsNumber;
    const result=creditQuote(netAmount({discount:el.discount.value,coupon:el.coupon.value},items()),n,rate);
    quote.textContent='Repasse: '+money(result.fee)+' · Total do cliente: '+money(result.total)+' · '+installmentText(result.amounts,money)+(rate!==saved?' · Salve a taxa para usar nesta venda.':'');
  }catch(e){quote.textContent=e.message}
}
function sell(){const list=items();return form('add',select('product','Produto ou serviço',goods().map(p=>'<option value="'+p.id+'">'+esc(p.name)+' · '+money(p.price)+'</option>').join(''))+qtyField(),'Adicionar')+form('scan',field('code','Código de barras'),'Inserir pelo código')+list.map(i=>row(esc(i.name)+' × '+i.qty+' · '+money(Math.round(i.qty*i.price)),action('remove','Remover',i.id))).join('')+'<h3>Subtotal '+money(subtotal(list))+'</h3>'+form('checkout',select('channel','Origem',options(channels))+field('ref','Identificação / mesa','text','')+select('client','Cliente','<option value="">Consumidor final</option>'+state.records.filter(r=>r.group==='Clientes').map(r=>'<option value="'+r.id+'">'+esc(r.name)+'</option>').join(''))+select('payment','Pagamento',options(payments))+creditFields()+field('tendered','Dinheiro recebido (R$)','number','min="0" step=".01"')+field('discount','Desconto (R$)','number','min="0" step=".01" value="0"')+field('coupon','Cupom','text','')+select('scenario','Cenário fiscal de demonstração',options(scenarios))+field('when','Agendamento','datetime-local','')+'<button name="intent" value="hold">Guardar pedido</button>','Finalizar venda')}
function notaHtml(){
  const n=state.nota;
  if(!n)return '<h3>Entrada pela nota fiscal</h3><div class="panel"><label>Importar XML da NF-e<input type="file" name="xml" accept=".xml,text/xml,application/xml"></label><span>Os itens já cadastrados são reconhecidos; os novos são cadastrados com código criado pelo sistema.</span></div>';
  return '<h3>Conferir nota '+esc(n.numero)+' · '+esc(n.fornecedor)+'</h3>'+n.itens.map((i,k)=>{const p=i.produto&&product(i.produto);return row('<label style="display:flex;gap:.5em;align-items:center"><input type="checkbox" data-nota="'+k+'" '+(i.ok?'checked':'')+'> '+esc(i.descricao)+' · '+i.quantidade+' '+esc(i.unidade||'')+' · custo '+money(i.custo)+'</label>',p?'Soma em: '+esc(p.name):'Produto novo'+(i.codigo?' · '+esc(i.codigo):' · código pelo sistema'))}).join('')+action('nota-ok','Dar entrada')+action('nota-cancel','Cancelar');
}
function render(){if(!user){location.replace('../');return}
let body='';
if(page==='Vender')body=sell();
if(page==='Pedidos')body=state.orders.map(o=>row(esc([o.channel,o.ref,o.when,o.status].filter(Boolean).join(' · '))+' · '+money(subtotal(o.items)),o.status!=='Finalizado'?action('resume','Abrir no caixa',o.id)+action('advance','Avançar preparo',o.id):'')).join('')||'Nenhum pedido.';
if(page==='Cadastros')body=select('group','Cadastro',options(groups))+form('record',field('name',group==='Cupons'?'Código do cupom':'Nome')+(['Produtos','Serviços','Cupons'].includes(group)?field('price',group==='Cupons'?'Desconto fixo (R$)':'Preço (R$)','number','required min="0" step=".01"'):'')+(group==='Produtos'?field('code','Código de barras (vazio = o sistema cria)','text','')+action('gencode','Gerar código')+field('category','Categoria','text','list="cats"')+'<datalist id="cats">'+options([...new Set(state.records.filter(r=>r.category).map(r=>r.category))])+'</datalist>'+field('brand','Marca','text','')+field('unit','Unidade','text','value="un"')+field('cost','Custo (R$)','number','min="0" step=".01"')+field('location','Localização','text','')+field('minimum','Estoque mínimo','number','min="0" step=".001" value="0"')+field('qty','Estoque inicial','number','required min="0" step=".001"'):'')+(['Clientes','Fornecedores'].includes(group)?field('doc',group==='Clientes'?'CPF/CNPJ':'CNPJ','text','')+field('phone','Telefone','tel','')+field('email','E-mail','email',''):'')+(group==='Clientes'?field('address','Endereço','text',''):'')+field('detail','Observação','text',''),'Cadastrar')+state.records.filter(r=>r.group===group).map(r=>row(esc(r.name)+' '+esc([r.code,r.category,r.brand,r.doc,r.phone,r.email,r.address,r.location,r.detail].filter(Boolean).join(' · '))+(r.price!=null?' · '+money(r.price):''))).join('');
if(page==='Estoque')body=notaHtml()+'<h3>Entrada e baixa manual</h3>'+form('stock',field('code','Código de barras (leitor)','text','')+select('product','Produto',state.records.filter(r=>r.group==='Produtos').map(p=>'<option value="'+p.id+'">'+esc(p.name)+' · saldo '+p.qty+'</option>').join(''))+select('kind','Movimento',options(['Entrada','Baixa manual','Inventário']))+field('qty','Quantidade','number','required min="0" step=".001"')+field('reason','Motivo / documento','text','required placeholder="Nº da nota, perda, vencido, consumo…"'),'Registrar movimento')+state.records.filter(r=>r.group==='Produtos').map(p=>row(esc(p.name),String(p.qty))).join('')+'<h3>Movimentações</h3>'+state.stock.slice().reverse().map(m=>row(esc(m.date+' · '+m.name+' · '+m.reason),esc((m.delta>0?'+':'')+m.delta+(m.balance!=null?' · saldo '+m.balance:'')))).join('');
if(page==='Estoque'){
  const low=goods().filter(p=>p.group==='Produtos' && p.qty<=Number(p.minimum||0));
  if(low.length)body='<h3>Reposição necessária</h3>'+low.map(p=>row(esc(p.name),'Saldo '+p.qty+' · mínimo '+Number(p.minimum||0))).join('')+body;
}
if(page==='Caixa')body=(shift()?form('cash',select('kind','Movimento',options(['Suprimento','Sangria']))+field('amount','Valor','number','required min=".01" step=".01"')+field('reason','Descrição'),'Registrar')+action('close','Fechar caixa'):form('open',field('amount','Fundo inicial','number','required min="0" step=".01" value="0"'),'Abrir caixa'))+state.shifts.slice().reverse().map(s=>row(esc(s.date)+' · '+(s.closed?'Fechado':'Aberto'),money(s.balance))).join('')+state.moves.slice().reverse().map(m=>row(esc(m.reason),money(m.amount))).join('');
if(page==='Financeiro')body='<p>Contas manuais do balcão. Para vendas a prazo, consulte Fiados.</p>'+form('account',select('kind','Tipo',options(['A receber','A pagar']))+field('name','Descrição')+field('amount','Valor','number','required min=".01" step=".01"')+field('due','Vencimento','date'),'Lançar')+state.accounts.map(a=>row(esc([a.kind,a.name,a.due].join(' · '))+' · '+money(a.amount),a.paid?'Baixado':action('pay','Dar baixa',a.id))).join('');
if(page==='Fiscal')body='<p>Simulação local · sem valor fiscal. A fila de contingência é revisada a cada minuto com a demonstração aberta.</p><a href="cupom.webp" target="_blank">Ver modelo de cupom fornecido</a>'+state.sales.slice().reverse().map(s=>row(esc(s.date+' · '+s.status)+' · '+money(s.total),(s.status===scenarios[1]?'':action('receipt','Reimprimir',s.id))+(!s.returned&&s.status===scenarios[1]?action('retry','Simular correção',s.id):''))).join('');
if(page==='Relatórios'){const valid=state.sales.filter(s=>!s.returned);const total=valid.reduce((sum,s)=>sum+s.total,0);body='<h3>'+valid.length+' vendas · '+money(total)+'</h3>'+payments.map(p=>row(esc(p),money(valid.filter(s=>s.payment===p).reduce((sum,s)=>sum+s.total,0)))).join('')+action('export','Exportar vendas CSV')}
if(page==='Relatórios'){
  const sold=new Map();
  for(const s of state.sales.filter(s=>!s.returned))for(const item of s.items){
    const entry=sold.get(item.id)||{name:item.name,qty:0};
    entry.qty+=item.qty;sold.set(item.id,entry);
  }
  body+='<h3>Produtos e serviços mais vendidos</h3>'+[...sold.values()].sort((a,b)=>b.qty-a.qty).map(i=>row(esc(i.name),i.qty.toLocaleString('pt-BR'))).join('');
}
if(page==='Catálogo')body=goods().map(p=>row(esc(p.name)+' · '+money(p.price),(p.qty>0?action('buy','Adicionar à venda',p.id):'Esgotado'))).join('');
if(page==='Devoluções')body=state.sales.map(s=>row(esc(s.date+' · '+s.id)+' · '+money(s.total),s.returned?'Devolvida':action('refund','Devolver venda',s.id))).join('')||'Nenhuma venda.';
if(page==='Etiquetas')body=goods().map(p=>row(esc(p.name),action('label','Imprimir etiqueta',p.id))).join('');
if(page==='Privacidade')body=state.records.filter(r=>r.group==='Clientes').map(r=>row(esc(r.name),action('portable','Exportar dados',r.id)+action('anon','Anonimizar',r.id))).join('')||'Nenhum cliente cadastrado.';
root.innerHTML='<section aria-label="'+page+'"><p role="alert" id="msg"></p>'+body+'</section>';const g=root.querySelector('[name=group]');if(g)g.value=group;
if(page==='Vender'&&state.editing){const o=state.orders.find(o=>o.id===state.editing);if(o){const f=root.querySelector('[data-form=checkout]');for(const k of ['channel','ref','when','client','payment','discount','coupon','installments'])if(o[k]!=null)f.elements[k].value=o[k]}} if(page==='Vender') updateCredit(true)}
function checkout(d,hold){const list=items();if(!list.length)throw Error('Adicione itens.');const base=netAmount(d,list);
const credit=d.payment==='Crédito'?creditQuote(base,Number(d.installments||1),Number(state.creditRates?.[d.installments||1]||0)):null;
const total=credit?.total??base;
const o=state.orders.find(o=>o.id===state.editing);
if(hold){const obj={...d,items:list,status:'Em aberto'};if(o)Object.assign(o,obj);else state.orders.push({...obj,id:uid()});page='Pedidos'}else{if(!shift())throw Error('Abra o caixa antes de finalizar.');if(d.payment==='Fiado'&&!d.client)throw Error('Selecione o cliente para o fiado.');for(const i of list){const p=product(i.id);if(p.group==='Produtos'&&p.qty<i.qty)throw Error('Estoque insuficiente: '+p.name)}
const received=d.payment==='Dinheiro' && d.tendered ? Math.round(Number(d.tendered)*100) : total;
if(received<total)throw Error('O dinheiro recebido é menor que o total.');
const s={...d,credit,received,id:uid(),date:day(),operator:user,items:list,total,status:d.scenario,created:Date.now()};for(const i of list){const p=product(i.id);if(p.group==='Produtos'){p.qty-=i.qty;state.stock.push({date:s.date,name:p.name,delta:-i.qty,reason:'Venda '+s.id})}}
state.sales.push(s);if(d.payment==='Dinheiro'){shift().balance+=total;state.moves.push({reason:'Venda '+s.id,amount:total})}if(d.payment==='Fiado')state.accounts.push({id:uid(),sale:s.id,client:d.client,name:state.records.find(r=>r.id===d.client).name,amount:total,due:day(),kind:'A receber'});if(o)o.status='Finalizado';page='Fiscal'}
state.cart=[];state.editing=null}
function transact(fn){const before=structuredClone(state);try{const previousPage=page;fn();put();render();if(page!==previousPage)setTimeout(()=>{const go=()=>parent.postMessage({type:'ventura-page',page},location.origin);const opened=document.querySelector('dialog[open]');if(opened)opened.addEventListener('close',go,{once:true});else go()},0);return true}catch(e){state=before;const msg=document.querySelector('#msg');if(msg)msg.textContent=e.message}}
root.onsubmit=e=>{e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f));const saved=transact(()=>{switch(f.dataset.form){
case 'add':add(d.product,Number(d.qty));break;
case 'scan':{const p=goods().find(p=>p.code===d.code.trim());if(!p)throw Error('Código desconhecido.');add(p.id,1);break}
case 'record':if(!d.name.trim())throw Error('Informe o nome.');if(group==='Produtos'){d.code=(d.code||'').trim()||gerarCodigo(state.records.map(r=>r.code));d.cost=d.cost?Math.round(Number(d.cost)*100):undefined}if(state.records.some(r=>r.group===group&&(r.name.toLowerCase()===d.name.trim().toLowerCase()||(d.code&&d.code===r.code))))throw Error('Cadastro duplicado.');state.records.push({...d,id:uid(),name:d.name.trim(),group,price:d.price==null?null:Math.round(Number(d.price)*100),qty:Number(d.qty||0)});if(group==='Produtos'&&Number(d.qty)>0)state.stock.push({date:day(),productId:state.records.at(-1).id,name:d.name.trim(),delta:Number(d.qty),balance:Number(d.qty),reason:'Saldo inicial · '+user});break;
case 'checkout':if(d.payment==='Crédito' && Number(d.rate)!==Number(state.creditRates?.[d.installments]||0))throw Error('Salve a taxa antes de continuar.');checkout(d,e.submitter?.value==='hold');break;
case 'stock':{const p=d.code?.trim()?goods().find(x=>x.code===d.code.trim()):product(d.product);if(d.code?.trim()&&!p)throw Error('Código não cadastrado. Cadastre o produto em Cadastros.');if(!p)throw Error('Selecione um produto.');const qty=Number(d.qty),delta=d.kind==='Inventário'?qty-p.qty:d.kind==='Entrada'?qty:-qty;if(p.qty+delta<0)throw Error('Saldo insuficiente.');if(d.kind!=='Inventário'&&qty<=0)throw Error('Informe uma quantidade maior que zero.');p.qty=Math.round((p.qty+delta)*1000)/1000;state.stock.push({date:day(),productId:p.id,name:p.name,delta,balance:p.qty,reason:d.kind+' · '+d.reason+' · '+user});break}
case 'open':if(shift())throw Error('Já existe caixa aberto.');state.shifts.push({id:uid(),date:day(),baseline:cashTotal(),balance:Math.round(Number(d.amount)*100)});break;
case 'cash':{const amount=Math.round(Number(d.amount)*100)*(d.kind==='Sangria'?-1:1);if(!shift()||shift().balance+amount<0)throw Error('Saldo insuficiente.');shift().balance+=amount;state.moves.push({reason:d.kind+' · '+d.reason,amount});break}
case 'account':state.accounts.push({...d,id:uid(),amount:Math.round(Number(d.amount)*100)});break}});
if(saved && ['stock','record'].includes(f.dataset.form))document.querySelector('#msg').textContent=f.dataset.form==='stock'?'Movimento registrado. Saldo atualizado.':'Cadastro salvo.';
if(saved && f.dataset.form==='checkout' && e.submitter?.value!=='hold'){
  const sale=state.sales.at(-1);
  if(sale.status===scenarios[1])document.querySelector('#msg').textContent='Rejeição simulada: cadastro fiscal de demonstração incompleto.';
  else if(sale.status===scenarios[3])document.querySelector('#msg').textContent='Falha de impressão simulada. Use Reimprimir para tentar novamente.';
  else showReceipt(sale);
}};
root.oninput=e=>{if(['rate','coupon','discount'].includes(e.target.name))updateCredit()};
root.onchange=e=>{if(e.target.name==='xml'&&e.target.files[0]){e.target.files[0].text().then(xml=>transact(()=>{const n=lerXmlNota(xml),doc=n.chave||('NF '+n.numero+' '+n.fornecedor);if(state.stock.some(m=>m.doc===doc)&&!confirm('Já foi dada entrada desta nota. Lançar de novo?'))return;state.nota={...n,doc,itens:n.itens.map(i=>({...i,ok:i.quantidade>0,produto:casarItem(i,state.records.filter(r=>r.group==='Produtos'))?.id||''}))}}));return}
if(e.target.dataset.nota){state.nota.itens[e.target.dataset.nota].ok=e.target.checked;put();return}
if(['payment','installments'].includes(e.target.name))updateCredit(true);if(e.target.name==='group'){group=e.target.value;render()}};
root.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.page){page=b.dataset.page;render();return}const a=b.dataset.act,id=b.dataset.id;if(!a)return;
if(a==='rate'){
  const f=b.form,rate=f.elements.rate;
  if(!rate.value || !rate.reportValidity())return;
  const n=Number(f.elements.installments.value), previous=state.creditRates;
  try{state.creditRates={...previous,[n]:rate.valueAsNumber};put();updateCredit(true);f.querySelector('[data-quote]').append(' · Taxa salva.')}
  catch(e){state.creditRates=previous;document.querySelector('#msg').textContent=e.message}
  return;
}
if(a==='gencode'){b.form.elements.code.value=gerarCodigo(state.records.map(r=>r.code));return}
if(a==='buy'){
  sessionStorage.setItem('dep_catalog_item',id);
  parent.postMessage({type:'ventura-page',page:'Vender'},location.origin);
  return;
}
if(a==='anon'){
  if(confirm('Remover os dados pessoais deste cadastro? O histórico de vendas será mantido.'))
    parent.postMessage({type:'deposit-anonymize',id},location.origin);
  return;
}
transact(()=>{switch(a){

case 'nota-cancel':state.nota=null;break;
case 'nota-ok':{const n=state.nota,itens=n.itens.filter(i=>i.ok);if(!itens.length)throw Error('Marque pelo menos um item.');for(const i of itens){let p=i.produto&&product(i.produto);if(!p){const code=i.codigo&&!state.records.some(r=>r.code===i.codigo)?i.codigo:gerarCodigo(state.records.map(r=>r.code));p={id:uid(),group:'Produtos',name:i.descricao,code,price:Math.round(i.custo*1.3),cost:i.custo,unit:(i.unidade||'un').toLowerCase(),qty:0,minimum:0,supplier:n.fornecedor,supplierCodes:[]};state.records.push(p)}if(i.codFornecedor&&!(p.supplierCodes||[]).includes(i.codFornecedor))p.supplierCodes=[...(p.supplierCodes||[]),i.codFornecedor];p.cost=i.custo;p.qty=Math.round((Number(p.qty)+i.quantidade)*1000)/1000;state.stock.push({date:day(),productId:p.id,name:p.name,delta:i.quantidade,balance:p.qty,doc:n.doc,reason:'Nota '+n.numero+' · '+n.fornecedor+' · '+user})}state.nota=null;break}
case 'remove':state.cart=state.cart.filter(x=>x.id!==id);break;
case 'close':shift().closed=true;break;
case 'pay':state.accounts.find(x=>x.id===id).paid=true;break;
case 'resume':if(state.cart.length&&state.editing!==id)throw Error('Guarde o carrinho atual primeiro.');state.cart=state.orders.find(x=>x.id===id).items.map(({id,qty})=>({id,qty}));state.editing=id;page='Vender';break;
case 'advance':{const o=state.orders.find(x=>x.id===id);o.status=o.status==='Em aberto'?'Em preparo':'Pronto';break}
case 'retry':state.sales.find(x=>x.id===id).status=scenarios[0];break;
case 'refund':{const s=state.sales.find(s=>s.id===id);if(s.returned)break;if(s.payment==='Dinheiro'&&(!shift()||shift().balance<s.total))throw Error('Abra o caixa com saldo para o estorno.');if(s.payment==='Fiado'&&state.accounts.some(a=>a.sale===id&&a.paid))throw Error('A parcela já foi recebida.');for(const i of s.items){const p=product(i.id);if(p?.group==='Produtos'){p.qty+=i.qty;state.stock.push({date:day(),name:p.name,delta:i.qty,reason:'Devolução '+id})}}if(s.payment==='Dinheiro'){shift().balance-=s.total;state.moves.push({reason:'Devolução '+id,amount:-s.total})}state.accounts=state.accounts.filter(a=>a.sale!==id);s.returned=true;break}
case 'label':{const p=product(id);dialog.querySelector('article').innerHTML='<h3>'+esc(p.name)+'</h3><p>'+esc(p.code)+'</p><p>'+money(p.price)+'</p>';dialog.showModal();break}
case 'portable':{const r=state.records.find(r=>r.id===id);const data={cliente:r,vendas:state.sales.filter(s=>s.client===id),pedidos:state.orders.filter(o=>o.client===id)};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='cliente.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);break}
case 'receipt':{const s=state.sales.find(x=>x.id===id);showReceipt(s);break}
case 'export':{const csv=['Data;Venda;Pagamento;Total',...state.sales.map(s=>[s.date,s.id,s.payment,(s.total/100).toFixed(2).replace('.',',')].join(';'))].join('\r\n');const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));const link=document.createElement('a');link.href=url;link.download='vendas-demo.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);break}}})};
setInterval(()=>{if(state.sales.some(s=>s.status===scenarios[2]&&Date.now()-s.created>=60000))transact(()=>{for(const s of state.sales)if(s.status===scenarios[2]&&Date.now()-s.created>=60000)s.status=scenarios[0]})},60000);
render();
