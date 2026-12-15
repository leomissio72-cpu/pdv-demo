// Os filtros nunca ampliam o escopo recebido do aplicativo.
const reais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const moeda = centavos => reais.format(centavos / 100);
const ct = n => Math.round((Number(n) || 0) * 100);
const dia = d => [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-");
const data = s => new Date(s+"T12:00:00");
const exibir = s => s.split("-").reverse().join("/");
const normal = s => String(s || "").trim().toLocaleLowerCase("pt-BR");
const pagamento = v => v.pagamentos?.length ? v.pagamentos : [{forma:v.forma,valor:v.total}];
const parcelas = v => pagamento(v).map(p=>normal(p.forma));
const padrao = {periodo:"mes", forma:"", vendedor:"", categoria:"", de:"", ate:""};
const periodos = [["mes","Este mês"],["hoje","Hoje"],["7","Últimos 7 dias"],["30","Últimos 30 dias"],["anterior","Mês anterior"],["livre","Personalizado"]];

function intervalo(f, hoje) {
  const fim = dia(hoje), a = hoje.getFullYear(), m = hoje.getMonth();
  if (f.periodo==="livre") return [f.de,f.ate];
  if (f.periodo==="anterior") return [dia(new Date(a,m-1,1)),dia(new Date(a,m,0))];
  if (f.periodo==="mes") return [fim.slice(0,8)+"01",fim];
  const n = Number(f.periodo)||1;
  return [dia(new Date(a,m,hoje.getDate()-n+1)),fim];
}

export function calcularDeposito(base, filtro, hoje) {
  const f = {...padrao,...filtro};
  const [de,ate] = intervalo(f,hoje);
  const dentro = s => Boolean(s && s.slice(0,10)>=de && s.slice(0,10)<=ate);
  const historico = base.lancamentos.filter(l => !f.forma || normal(l.pay)===f.forma);
  const lancs = historico.filter(l=>dentro(l.date));
  const candidatas = base.vendas.filter(v=>dentro(v.data) &&
    (!f.forma || parcelas(v).includes(f.forma)) &&
    (!f.vendedor || (v.vendedorId || "_")===f.vendedor));
  const vendas = candidatas.filter(v=>!v.cancelada);
  const itens = vendas.flatMap(v=>v.itens || []);
  const soma = (rows,key) => rows.reduce((t,r)=>t+ct(r[key]),0);
  const total = soma(vendas,"total");
  const custoConhecido = vendas.every(v=>v.itens?.length) && itens.every(i=>i.custo!=null && Number.isFinite(Number(i.custo)));
  const custo = itens.reduce((s,i)=>s+ct(Number(i.qtd)*Number(i.custo)),0);
  const lucro = custoConhecido && vendas.length ? total-custo : null;
  const entradas = soma(lancs.filter(l=>l.type==="entrada"),"value");
  const despesas = soma(lancs.filter(l=>l.type==="despesa"),"value");
  const catalogo = base.produtos.filter(p=>p.ativo!==false && (!f.categoria || (p.categoria || "Sem categoria")===f.categoria));
  const abertos = base.pedidos.filter(p=>!["entregue","cancelado"].includes(p.status));
  const dias = 1+Math.round((data(ate).getTime()-data(de).getTime()) / 86400000);
  return {de,ate,dias,historico,lancs,vendas,entradas,despesas,catalogo,total,lucro,
    descontos:soma(vendas,"desconto"), taxas:soma(vendas,"taxa"), canceladas:candidatas.length-vendas.length,
    distintos:new Set(itens.map(i=>i.produtoId||i.codigo||i.nome)).size,
    clientes:new Set(vendas.map(v=>v.clienteId).filter(Boolean)).size,
    pedidos:abertos.length,prontos:abertos.filter(p=>p.status==="pronto").length,
    atrasados:abertos.filter(p=>p.entrega && p.entrega<dia(hoje)).length};
}

export function useDeposito(React, base, hoje) {
  const [f,set] = React.useState(padrao);
  const res = React.useMemo(()=>calcularDeposito(base,f,hoje),
    [base.vendas,base.lancamentos,base.produtos,base.pedidos,f,dia(hoje)]);
  const formas = new Map();
  const add = nome => {if(normal(nome)) formas.set(normal(nome),String(nome).trim());};
  base.lancamentos.forEach(l=>add(l.pay));
  base.vendas.forEach(v=>pagamento(v).forEach(p=>add(p.forma)));
  const vendedores = new Map(base.vendedores.map(v=>[v.id,v.nome]));
  for (const v of base.vendas) if(v.vendedorId && !vendedores.has(v.vendedorId)) vendedores.set(v.vendedorId,"Vendedor inativo · "+v.vendedorId.slice(-6));
  if (base.vendas.some(v=>!v.vendedorId)) vendedores.set("_","Sem vendedor");
  const categorias = [...new Set(base.produtos.filter(p=>p.ativo!==false).map(p=>p.categoria||"Sem categoria"))].sort();
  const h = React.createElement;
  function select(key,label,options) {
    return h("label",{key},label,h("select",{"aria-label":label,value:f[key],onChange:event=>{
      const value = event.target.value;
      set({...f,[key]:value,...(key==="periodo" && value==="livre"?{de:res.de,ate:res.ate}:{})});
    }},...options.map(([id,name])=>h("option",{key:id,value:id},name))));
  }
  function dateField(key,label) {
    return h("label",{key},label,h("input",{"aria-label":label,type:"date",value:f[key],max:dia(hoje),onChange:event=>{
      const val=event.target.value;
      if(!/^\d{4}-\d{2}-\d{2}$/.test(val)||val>dia(hoje))return;
      const next={...f,[key]:val};
      if(next.de>next.ate) next[key==="de"?"ate":"de"]=val;
      set(next);
    }}));
  }
  const go = route=>()=>base.onNavigate?.(route);
  const metric = (title,value,note,route,tone="")=>h("button",{type:"button",key:title,onClick:go(route),className:tone,disabled:!base.onNavigate},
    h("span",null,title),h("strong",null,value),h("small",null,note));
  function topo(r,repor) {
    const count=res.vendas.length,zero=res.lucro===null;
    const esgotados=repor.filter(x=>x.sit==="sem").length;
    const baixos=repor.filter(x=>x.sit==="baixo").length;
    const subtitulo = (title,source) => h("div",{className:"bv-sub"},h("h3",null,title),h("small",null,source));
    return h("div",{className:"bv-overview"},
      h("header",null,h("div",null,h("small",null,"BOA VENTURA  /  INÍCIO"),h("h2",null,"Visão geral do depósito")),
        base.onNavigate && h("button",{type:"button",onClick:go("pdv")},"＋ Nova venda")),
      h("section",{className:"bv-filter","aria-label":"Filtros do painel"},
        select("periodo","Período",periodos),
        f.periodo==="livre" && dateField("de","De"), f.periodo==="livre" && dateField("ate","Até"),
        select("forma","Pagamento",[["","Todas as formas"],...formas]),
        select("vendedor","Vendedor do PDV",[["","Todos os vendedores"],...vendedores]),
        select("categoria","Categoria do estoque",[["","Todas as categorias"],...categorias.map(c=>[c,c])]),
        h("button",{type:"button",onClick:()=>set(padrao)},"Limpar filtros")),
      subtitulo("Vendas do PDV",exibir(res.de)+" a "+exibir(res.ate)),
      f.forma && h("p",{className:"bv-hint"},"Vendas divididas entram pelo valor integral quando incluem a forma escolhida. O financeiro usa o pagamento registrado no lançamento."),
      h("div",{className:"bv-metrics","aria-live":"polite"},
        metric("Total vendido",moeda(res.total),count===1?"1 venda concluída":count+" vendas concluídas","pdv_vendas","principal"),
        metric("Ticket médio",count?moeda(res.total/count):"—",res.clientes+(res.clientes===1?" cliente identificado":" clientes identificados"),"pdv_vendas"),
        metric("Lucro bruto",zero?"—":moeda(res.lucro),zero?(count?"Custo incompleto":"Sem vendas"):res.total?"Margem de "+(res.lucro/res.total).toLocaleString("pt-BR",{style:"percent",maximumFractionDigits:1}):"Sem margem calculável","pdv_vendas",res.lucro<0?"alerta":"positivo"),
        metric("Descontos",moeda(res.descontos),"Taxas de pagamento "+moeda(res.taxas),"pdv_vendas"),
        metric("Produtos vendidos",res.distintos,"Produtos diferentes","pdv_vendas"),
        metric("Vendas canceladas",res.canceladas,"Fora do total vendido","pdv_vendas")),
      subtitulo("Financeiro","Lançamentos do período · independe do vendedor"),
      h("div",{className:"bv-metrics trio"},
        metric("Entradas",moeda(res.entradas),"Receitas lançadas","lancamentos","positivo"),
        metric("Despesas",moeda(res.despesas),"Saídas lançadas","lancamentos"),
        metric("Resultado",moeda(res.entradas-res.despesas),"Entradas menos despesas","lancamentos",res.entradas<res.despesas?"alerta":"")),
      subtitulo("Situação atual","Saldos em aberto e estoque de hoje · sem filtro de período"),
      h("div",{className:"bv-metrics"},
        metric("Fiado em aberto",moeda(ct(r.fiadoAberto)),"Após pagamentos parciais","balcao_fiados"),
        metric("Contas a receber",moeda(ct(r.aReceber)),"Saldo em aberto","contas_receber"),
        metric("A pagar em 7 dias",moeda(ct(r.pagar7dias)),r.qtdPagarVencido+" vencidas · "+moeda(ct(r.pagarVencido)),"rp",r.qtdPagarVencido?"alerta":""),
        metric("Pedidos em aberto",res.pedidos,res.prontos+(res.prontos===1?" pronto · ":" prontos · ")+res.atrasados+" em atraso","encomendas",res.atrasados?"alerta":""),
        metric("Produtos ativos",res.catalogo.length,f.categoria||"Todas as categorias","pdv_estoque"),
        metric("Reposição",baixos+esgotados,esgotados+(esgotados===1?" esgotado · ":" esgotados · ")+baixos+" com saldo baixo","pdv_alertas",baixos+esgotados?"alerta":"")));
  }
  return {...res,topo};
}
