// Entrada pela nota (XML da NF-e) e código de barras criado pelo sistema — balcão de demonstração.
export function digitoEan13(doze){let s=0;for(let i=0;i<12;i++)s+=Number(doze[i])*(i%2?3:1);return (10-s%10)%10}
/** EAN-13 interno (começa com 2, faixa de uso da própria loja), sem repetir os códigos existentes. */
export function gerarCodigo(existentes){const usados=new Set(existentes.filter(Boolean).map(String));let n=Math.max(0,...[...usados].filter(c=>/^2\d{12}$/.test(c)).map(c=>Number(c.slice(1,12))))+1;for(;;){const d='2'+String(n).padStart(11,'0'),c=d+digitoEan13(d);if(!usados.has(c))return c;n++}}
/** Lê o XML da NF-e: número, fornecedor, chave e itens (descrição, quantidade, custo, código de barras, código do fornecedor). */
export function lerXmlNota(xml){
  const doc=new DOMParser().parseFromString(xml,'application/xml'),get=s=>doc.querySelector(s)?.textContent?.trim()||'';
  const itens=[...doc.querySelectorAll('det')].map(d=>{const t=s=>d.querySelector(s)?.textContent?.trim()||'';const gtin=t('cEAN').replace(/\D/g,'');return {descricao:t('xProd'),quantidade:Number(t('qCom'))||0,custo:Math.round(Number(t('vUnCom'))*100)||0,codigo:/^\d{8,14}$/.test(gtin)&&!/^0+$/.test(gtin)?gtin:'',codFornecedor:t('cProd'),unidade:t('uCom')}}).filter(i=>i.descricao);
  if(!itens.length)throw Error('Não encontrei itens neste XML. Use o XML da NF-e (não o PDF).');
  const chave=(doc.querySelector('infNFe')?.getAttribute('Id')||get('chNFe')).replace(/\D/g,'');
  return {numero:get('ide nNF')||get('nNF'),fornecedor:get('emit xNome')||get('emit xFant')||'Fornecedor',chave,itens};
}
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
/** Acha o produto já cadastrado: código de barras → código do fornecedor → mesmo nome. */
export function casarItem(item,produtos){return produtos.find(p=>item.codigo&&p.code===item.codigo)||produtos.find(p=>item.codFornecedor&&(p.supplierCodes||[]).includes(item.codFornecedor))||produtos.find(p=>norm(p.name)===norm(item.descricao))}
