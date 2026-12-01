import {installmentText} from './credit.js';
import QR from './qr.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const currency = cents => (cents / 100).toLocaleString('pt-BR', {style:'currency', currency:'BRL'});
const line = (label, value) => '<div class="bv-line"><span>'+escape(label)+'</span><b>'+escape(value)+'</b></div>';

function qrImage(id) {
  const qr = new QR(-1, 1);
  qr.addData('BOA VENTURA DEMO | '+id);
  qr.make();
  const size = qr.getModuleCount();
  const parts = [];
  for (let y=0; y<size; y++) for (let x=0; x<size; x++) {
    if (qr.isDark(y,x)) parts.push('M'+(x+4)+' '+(y+4)+'h1v1h-1z');
  }
  return '<svg role="img" aria-label="Identificador da venda de demonstração" width="33mm" height="33mm" viewBox="0 0 '+(size+8)+' '+(size+8)+'" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="'+parts.join('')+'"/></svg>';
}

export function receiptHTML(s) {
  const subtotal = s.items.reduce((sum,i)=>sum+Math.round(i.qty*i.price),0);
  const lines = s.items.map((i,n)=>'<div>'+escape(String(n+1).padStart(3,'0')+' '+(i.code||'')+' '+i.name)+'</div>'+line(i.qty.toLocaleString('pt-BR')+' × '+currency(i.price),currency(Math.round(i.qty*i.price)))).join('');
  return '<h3>BOA VENTURA</h3><p>CUPOM DE DEMONSTRAÇÃO<br>SEM VALOR FISCAL</p><hr>'+lines+'<hr>'+line('Qtd. de itens',s.items.length)+line('Subtotal',currency(subtotal))+line('Desconto',currency(subtotal-s.total+(s.credit?.fee||0)))+(s.credit?line('Taxa repassada ('+s.credit.percent+'%)',currency(s.credit.fee))+line('Parcelas',installmentText(s.credit.amounts,currency)):'')+line('Valor a pagar',currency(s.total))+line(s.payment,currency(s.received??s.total))+line('Troco',currency((s.received??s.total)-s.total))+'<hr><p>'+escape(s.date)+' · '+escape(s.operator)+'<br>'+escape(s.status)+(s.returned?'<br>VENDA DEVOLVIDA':'')+'</p><p>'+qrImage(s.id)+'<br>Identificador da venda<br>'+escape(s.id)+'</p>';
}

export function showReceipt(s) {
  document.querySelector('#bv-receipt')?.remove();
  const dialog = document.createElement('dialog');
  dialog.id='bv-receipt';
  const width = localStorage.getItem('bv-paper')==='58'?'58':'80';
  const css = document.createElement('style');
  css.textContent = '#bv-receipt{color:#111;background:white;border:1px solid #bbb;padding:3mm;max-height:94vh;max-width:95vw}#bv-receipt article{font:12px monospace;line-height:1.35;width:var(--bv-width);max-width:100%;overflow-wrap:anywhere}#bv-receipt h3,#bv-receipt p{text-align:center}#bv-receipt hr{border:0;border-top:1px dashed}#bv-receipt .bv-line{display:flex;justify-content:space-between;gap:3mm}#bv-receipt footer{display:flex;gap:4px;flex-wrap:wrap}@media print{@page{margin:0}html,body{height:auto!important;overflow:visible!important;background:white!important}body>*:not(#bv-receipt){display:none!important}#bv-receipt[open]{display:block;position:static;margin:0;padding:2mm;border:none;overflow:visible;max-height:none}#bv-receipt footer{display:none}#bv-receipt::backdrop{background:white}}';
  dialog.innerHTML='<article>'+receiptHTML(s)+'</article><footer><label>Papel <select><option>58</option><option>80</option></select> mm</label><button>Imprimir</button><button>Fechar</button></footer>';
  dialog.append(css);
  const select=dialog.querySelector('select');
  function paper(){dialog.style.setProperty('--bv-width',select.value==='58'?'48mm':'72mm');localStorage.setItem('bv-paper',select.value)}
  select.value=width;paper();
  select.onchange=paper;
  const [print,close]=dialog.querySelectorAll('button');
  print.onclick=()=>window.print();close.onclick=()=>dialog.close();
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);dialog.showModal();
}
