export function priceInfo(price, cost) {
  const profit = Math.round((price-cost)*100)/100;
  const pct = base => base > 0 ? (100*profit/base).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+'%' : '—';
  return 'Lucro bruto por unidade: '+profit.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})+' · Markup: '+pct(cost)+' · Margem sobre a venda: '+pct(price);
}
const left=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const parity=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
const flip=s=>Array.from(s,c=>c==='1'?'0':'1').join('');
export function barcodeBits(code) {
  if(!/^\d{13}$/.test(code)||Array.from(code).reduce((n,c,i)=>n+Number(c)*(i%2?3:1),0)%10) return '';
  return '101'+Array.from(code.slice(1,7),(c,i)=>parity[code[0]][i]==='L'?left[c]:flip(left[c]).split('').reverse().join('')).join('')+'01010'+Array.from(code.slice(7),c=>flip(left[c])).join('')+'101';
}
export function printLabel(name, code) {
  const bits=barcodeBits(code);
  if(!bits) throw Error('Código EAN-13 inválido.');
  const frame=document.createElement('iframe');
  frame.style.cssText='position:fixed;width:1px;height:1px;bottom:0;border:0';
  document.body.append(frame);
  const doc=frame.contentDocument;
  doc.open();
  doc.write('<!doctype html><meta charset=utf-8><style>@page{margin:3mm}body{font:10pt sans-serif;margin:0}article{width:41mm;text-align:center;break-inside:avoid}svg{display:block;width:40mm;height:23mm}small{letter-spacing:1px}</style><article><b></b><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 115 60" preserveAspectRatio="none">'+Array.from(bits,(c,i)=>c==='1'?'<rect x="'+(11+i)+'" width="1" height="60"/>':'').join('')+'</svg><small>'+code+'</small></article>');
  doc.close();doc.querySelector('b').textContent=name;
  frame.contentWindow.onafterprint=()=>frame.remove();
  frame.contentWindow.focus();frame.contentWindow.print();
}
