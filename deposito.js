import { _ as today, m as quantity, p as lowStock } from "./assets/pdv-Cg6tZRsc.js";

const currency = new Intl.NumberFormat("pt-BR", {style:"currency", currency:"BRL"});

export function depositLogin(React, login) {
  const h = React.createElement;
  return function Welcome({isOpen, onSuccess}) {
    const [busy, setBusy] = React.useState(false);
    const [error, setError] = React.useState("");
    if (!isOpen) return null;
    async function enter() {
      setBusy(true);
      try {
        const {user, token, expiresAt} = await login("demo", "demo");
        onSuccess({login:user.login, name:user.nome, tenant:user.unidade, profile:user.perfil, expiresAt, token});
      } catch {
        setError("Não foi possível abrir o depósito. Verifique o armazenamento deste navegador.");
        setBusy(false);
      }
    }
    return h("main", {className:"dep-welcome", "aria-labelledby":"login-title"},
      h("div",{className:"bg-cover", "aria-hidden":true}),
      h("section", null,
        h("img",{src:"/pdv-demo/boa-ventura-logo.webp",alt:"Boa Ventura"}),
        h("small",null,"Ponto de venda  /  Demonstração"),
        h("h1",{id:"login-title","data-nome-sistema":true},"Depósito Boa Ventura"),
        h("p",null,"Abra o caixa, consulte o estoque e acompanhe os pedidos do balcão."),
        h("button",{id:"btn-submit-login",disabled:busy,onClick:enter},busy?"Abrindo…":"Entrar na demonstração",h("span",{"aria-hidden":true},"→")),
        error && h("p",{role:"alert"},error),
        h("footer",null,"Dados de exemplo salvos só neste navegador. Use informações fictícias.")));
  };
}

export function depositHome(React, state, navigate) {
  const h = React.createElement;
  const unit = state.franchises[0]?.id;
  const active = row => row.tenantId === unit && row.ativo !== false;
  const products = (state.pdvProdutos || []).filter(active);
  const day = today();
  const sales = (state.pdvVendas || []).filter(s => active(s) && s.data === day && !s.cancelada);
  const revenue = sales.reduce((sum, s) => sum + Math.round(Number(s.total)*100),0)/100;
  const shortage = lowStock(products).sort((a,b) => quantity(a)-quantity(b));
  const go = (route,label,style="") => h("button",{className:style,onClick:()=>navigate(route)},label,h("span",{"aria-hidden":true},"→"));
  const metric = (route,title,value,detail) => h("button",{onClick:()=>navigate(route)},
    h("span",null,title),h("strong",null,value),h("small",null,detail));
  return h("section",{className:"dep-home","aria-label":"Resumo do depósito"},
    h("header",null,h("div",null,h("small",null,"Demonstração local · "+day.split("-").reverse().join("/")),
      h("h2",null,"Balcão do depósito")),go("pdv","Nova venda","dep-primary")),
    h("div",{className:"dep-metrics"},
      metric("pdv_vendas","Vendas de hoje",currency.format(revenue),sales.length===1?"1 venda concluída":sales.length+" vendas concluídas"),
      metric("pdv_estoque","Produtos ativos",products.length,"Consultar estoque"),
      metric("pdv_alertas","Reposição",shortage.length,"No mínimo ou abaixo")),
    h("div",{className:"dep-columns"},
      h("section",null,h("h3",null,"Repor estoque"),
        !shortage.length && h("p",null,"Nenhum produto atingiu o estoque mínimo."),
        ...shortage.slice(0,5).map(p=>h("div",{key:p.id,className:"dep-row"},
          h("div",null,h("b",null,p.nome),h("small",null,"Mínimo de "+p.estoqueMinimo+" "+p.unidade)),
          h("strong",{className:quantity(p)?"":"empty"},quantity(p)?quantity(p)+" "+p.unidade:"Esgotado"))),
        go("pdv_alertas","Ver todos os alertas")),
      h("section",null,h("h3",null,"Acesso rápido"),
        go("pdv_estoque","Estoque"),go("encomendas","Pedidos e encomendas"),
        go("cadastros","Cadastros"),go("balcao_fiados","Fiados"),go("pdv_vendas","Vendas e relatório"))));
}
