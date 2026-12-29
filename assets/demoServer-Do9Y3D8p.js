// src/demo/ambiente.ts
var estatico = typeof window !== "undefined";
var demonstracao = estatico && new URLSearchParams(window.location.search).get("modo") === "demo";
var lojaLocal = estatico && !demonstracao;
function chaveDoAmbiente(nome) {
  return lojaLocal ? "ventura_local_v1:" + nome : nome;
}

// src/utils/sessaoLimite.ts
var LIMITE_INATIVIDADE_MS = 30 * 60 * 1e3;
var LIMITE_SESSAO_MS = 8 * 60 * 60 * 1e3;
var CHAVE_ULTIMA_ATIVIDADE = chaveDoAmbiente("gestao_ultima_atividade");
function sessaoGuardadaValida(sessao, ultimaAtividade, agora = Date.now()) {
  if (!sessao) return false;
  if (sessao.expiresAt && sessao.expiresAt <= agora) return false;
  if (ultimaAtividade && agora - ultimaAtividade >= LIMITE_INATIVIDADE_MS) return false;
  return true;
}
function lerUltimaAtividade() {
  try {
    const v = Number(localStorage.getItem(CHAVE_ULTIMA_ATIVIDADE));
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
}
function gravarUltimaAtividade(quando = Date.now()) {
  try {
    localStorage.setItem(CHAVE_ULTIMA_ATIVIDADE, String(quando));
  } catch {
  }
}

// src/demo/acessoLocal.ts
var CONTA = chaveDoAmbiente("conta");
var SESSAO = chaveDoAmbiente("sessao");
var LEMBRAR = chaveDoAmbiente("lembrar_login");
function contaSalva() {
  const raw = localStorage.getItem(CONTA);
  if (raw === null) return null;
  const account = JSON.parse(raw);
  if (!account?.login || !account.salt || !account.verifier) {
    throw new Error("N\xE3o foi poss\xEDvel ler o acesso deste navegador.");
  }
  return account;
}
async function derivar(senha, salt) {
  if (!crypto.subtle) throw new Error("Abra o sistema em HTTPS para usar o acesso local.");
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(senha), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({
    name: "PBKDF2",
    hash: "SHA-256",
    iterations: 6e5,
    salt: encoder.encode(salt)
  }, key, 256);
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}
function usuarioLocal() {
  const login = contaSalva()?.login;
  if (!login) throw new Error("Crie o primeiro acesso neste navegador.");
  return { id: "admin-local", nome: login, login, email: "", perfil: "dono", unidade: "dono", status: "ativo", last: "Agora" };
}
async function autenticarLocal(login, senha) {
  const conta = contaSalva();
  if (!conta || !senha || typeof senha !== "string" || typeof login !== "string") return null;
  const verifier = await derivar(senha, conta.salt);
  if (verifier !== conta.verifier || login.trim().toLowerCase() !== conta.login.toLowerCase()) return null;
  const session = { token: crypto.randomUUID(), expiresAt: Date.now() + LIMITE_SESSAO_MS };
  sessionStorage.setItem(SESSAO, JSON.stringify(session));
  gravarUltimaAtividade();
  return { ...session, user: usuarioLocal() };
}
function encerrarLocal() {
  sessionStorage.removeItem(SESSAO);
}
function sessaoLocalValida(token) {
  try {
    const raw = sessionStorage.getItem(SESSAO);
    const sessao = raw && JSON.parse(raw);
    return Boolean(token && sessao?.token === token && contaSalva() && sessaoGuardadaValida(sessao, lerUltimaAtividade()));
  } catch {
    return false;
  }
}

// src/data/initialData.ts
var initialBusinesses = [
  {
    id: "lavo",
    royaltyType: "pct",
    name: "LAVO",
    royalty: 0,
    color: "#3c63da",
    brand: "LAVO"
  },
  {
    id: "mexicano",
    brand: "MEXICANISSIMO",
    color: "#3c63da",
    name: "MEXICANISSIMO",
    royaltyType: "pct",
    royalty: 0
  }
];
var initialFranchises = [
  {
    id: "f_1791493345753",
    code: "LV-01",
    name: "Vila Ol\xEDmpia",
    businessId: "lavo",
    city: "S\xE3o Paulo",
    region: "Sudeste",
    address: "Rua Alvorada, 550",
    lat: -23.7761745,
    lng: -46.6757729,
    resp: "Rodrigo",
    email: "",
    phone: "",
    faturamento: 0,
    status: "green",
    active: true,
    coordinatesVerified: true,
    pendencias: 0,
    rpDone: 5
  },
  {
    id: "f_1791493393092",
    code: "LV-02",
    name: "Clodomiro",
    businessId: "lavo",
    city: "S\xC3O PAULO",
    region: "Sudeste",
    address: "Rua Clodomiro Amazonas 980",
    lat: -23.5928422,
    lng: -46.6773993,
    resp: "RODRIGO",
    email: "",
    phone: "",
    faturamento: 0,
    status: "green",
    active: true,
    coordinatesVerified: true,
    pendencias: 0,
    rpDone: 5
  },
  {
    id: "f_1791493433153",
    code: "LV-03",
    name: "Brooklin",
    businessId: "lavo",
    city: "S\xC3O PAULO",
    region: "Sudeste",
    address: "Av santo Amaro 3252",
    lat: -23.6127394,
    lng: -46.6782742,
    resp: "RODRIGO",
    email: "",
    phone: "",
    faturamento: 0,
    status: "green",
    active: true,
    coordinatesVerified: true,
    pendencias: 0,
    rpDone: 5
  },
  {
    id: "f_1791493489437",
    code: "LV-04",
    name: "Morumbi",
    businessId: "lavo",
    city: "S\xC3O PAULO",
    region: "Sudeste",
    address: "Av Giovanni Gronchi 3577",
    lat: -23.6376932,
    lng: -46.7369104,
    resp: "RODRIGO",
    email: "",
    phone: "",
    faturamento: 0,
    status: "green",
    active: true,
    coordinatesVerified: true,
    pendencias: 0,
    rpDone: 5
  },
  {
    id: "f_1791493539509",
    code: "LV-05",
    name: "Santo Andr\xE9",
    businessId: "lavo",
    city: "S\xC3O PAULO",
    region: "Sudeste",
    address: "Av dos estados, 1586",
    lat: -23.6263972,
    lng: -46.540195,
    resp: "RODRIGO",
    email: "",
    phone: "",
    faturamento: 0,
    status: "green",
    active: true,
    coordinatesVerified: true,
    pendencias: 0,
    rpDone: 5
  },
  {
    id: "f_1791493654697",
    code: "M-01",
    name: "MEXICANO",
    businessId: "mexicano",
    city: "Santo Andr\xE9",
    region: "Sudeste",
    address: "Rua das Figueiras, 780, Santo Andr\xE9 - SP, 09080-300",
    lat: -23.6470113,
    lng: -46.5410612,
    resp: "RODRIGO",
    email: "",
    phone: "",
    faturamento: 0,
    status: "green",
    active: true,
    coordinatesVerified: true,
    pendencias: 0,
    rpDone: 5
  }
];
var defaultDreParams = {
  impostos: 0.08,
  cmv: 0.3,
  fees: 0.025,
  discount: 0.015,
  despesas: {
    folha: 0.18,
    vt: 0.012,
    aluguel: 0.08,
    luz: 0.023,
    agua: 0.012,
    internet: 4e-3,
    royalties: 0.06,
    outros: 8e-3
  }
};
var defaultPaymentMethods = [
  { id: "dinheiro", name: "Dinheiro", icon: "\u{1F4B5}", fee: 0, prazoDias: 0, cutoffHour: 23, parcelas: false, bandeira: null },
  { id: "pix", name: "PIX", icon: "\u26A1", fee: 5e-3, prazoDias: 0, cutoffHour: 23, parcelas: false, bandeira: null },
  { id: "debito", name: "Cart\xE3o de D\xE9bito", icon: "\u{1F4B3}", fee: 0.012, prazoDias: 1, cutoffHour: 18, parcelas: false, bandeira: "Visa/Master" },
  { id: "credito", name: "Cart\xE3o de Cr\xE9dito", icon: "\u{1F4B3}", fee: 0.03, prazoDias: 30, cutoffHour: 18, parcelas: true, bandeira: "Visa/Master" },
  { id: "credito2", name: "Cr\xE9dito 2-6x", icon: "\u{1FA99}", fee: 0.038, prazoDias: 30, cutoffHour: 18, parcelas: true, bandeira: "Visa/Master" },
  { id: "credito12", name: "Cr\xE9dito 7-12x", icon: "\u{1FA99}", fee: 0.045, prazoDias: 30, cutoffHour: 18, parcelas: true, bandeira: "Visa/Master" },
  { id: "boleto", name: "Boleto Banc\xE1rio", icon: "\u{1F4C4}", fee: 0.015, prazoDias: 2, cutoffHour: 14, parcelas: false, bandeira: null },
  { id: "voucher", name: "Vale / Voucher", icon: "\u{1F39F}\uFE0F", fee: 0.035, prazoDias: 15, cutoffHour: 18, parcelas: false, bandeira: "Alelo/VR" }
];
var defaultBusinessRules = {
  maxDiscount: 10,
  minTicket: 20,
  advance: false
};
var initialConfigs = [
  {
    key: "app_name",
    name: "Nome da Plataforma",
    value: "Red Cow Enterprise \u2014 SaaS Financeiro para Franquias",
    type: "string",
    category: "Geral",
    description: "Nome exibido no cabe\xE7alho e relat\xF3rios",
    lastModified: (/* @__PURE__ */ new Date()).toISOString(),
    modifiedBy: "Sistema"
  },
  {
    key: "tax_default",
    name: "Al\xEDquota Padr\xE3o de Impostos (%)",
    value: "8.00",
    type: "number",
    category: "Financeiro",
    description: "Imposto sobre vendas padr\xE3o aplicado \xE0s franquias",
    lastModified: (/* @__PURE__ */ new Date()).toISOString(),
    modifiedBy: "Sistema"
  },
  {
    key: "cmv_default",
    name: "CMV Padr\xE3o (%)",
    value: "30.00",
    type: "number",
    category: "Financeiro",
    description: "Custo de Mercadoria Vendida padr\xE3o estimado",
    lastModified: (/* @__PURE__ */ new Date()).toISOString(),
    modifiedBy: "Sistema"
  },
  {
    key: "royalty_default",
    name: "Royalty M\xE9dio de Franquia (%)",
    value: "6.00",
    type: "number",
    category: "Financeiro",
    description: "Percentual sobre receita bruta pago \xE0 matriz",
    lastModified: (/* @__PURE__ */ new Date()).toISOString(),
    modifiedBy: "Sistema"
  },
  {
    key: "max_discount_limit",
    name: "Limite M\xE1ximo de Desconto (%)",
    value: "15.00",
    type: "number",
    category: "Regras de Neg\xF3cio",
    description: "Desconto m\xE1ximo permitido sem autoriza\xE7\xE3o da diretoria",
    lastModified: (/* @__PURE__ */ new Date()).toISOString(),
    modifiedBy: "Sistema"
  },
  {
    key: "bank_cutoff_hour",
    name: "Hor\xE1rio de Corte Banc\xE1rio Padr\xE3o",
    value: "18:00",
    type: "string",
    category: "Regras de Neg\xF3cio",
    description: "Vendas ap\xF3s este hor\xE1rio s\xE3o liquidadas no ciclo seguinte",
    lastModified: (/* @__PURE__ */ new Date()).toISOString(),
    modifiedBy: "Sistema"
  },
  {
    key: "realtime_sync_enabled",
    name: "Sincroniza\xE7\xE3o em Tempo Real",
    value: "true",
    type: "boolean",
    category: "Sincroniza\xE7\xE3o",
    description: "Propaga\xE7\xE3o instant\xE2nea de altera\xE7\xF5es para todos os aparelhos conectados",
    lastModified: (/* @__PURE__ */ new Date()).toISOString(),
    modifiedBy: "Sistema"
  },
  {
    key: "audit_log_retention_days",
    name: "Reten\xE7\xE3o de Logs de Auditoria (dias)",
    value: "90",
    type: "number",
    category: "Seguran\xE7a",
    description: "Tempo de armazenamento do hist\xF3rico de altera\xE7\xF5es administrativas",
    lastModified: (/* @__PURE__ */ new Date()).toISOString(),
    modifiedBy: "Sistema"
  },
  {
    key: "auto_conciliation_threshold",
    name: "Toler\xE2ncia de Concilia\xE7\xE3o Autom\xE1tica (R$)",
    value: "0.05",
    type: "number",
    category: "Opera\xE7\xE3o",
    description: "Diferen\xE7a m\xE1xima aceita para correspond\xEAncia autom\xE1tica de extrato",
    lastModified: (/* @__PURE__ */ new Date()).toISOString(),
    modifiedBy: "Sistema"
  },
  {
    key: "system_maintenance_mode",
    name: "Modo de Manuten\xE7\xE3o",
    value: "false",
    type: "boolean",
    category: "Geral",
    description: "Bloqueia edi\xE7\xF5es por franqueados mantendo apenas leitura",
    lastModified: (/* @__PURE__ */ new Date()).toISOString(),
    modifiedBy: "Sistema"
  }
];

// src/utils/cep.ts
var limparCep = (v) => String(v || "").replace(/\D/g, "").slice(0, 8);
var formatarCep = (v) => {
  const c = limparCep(v);
  return c.length === 8 ? `${c.slice(0, 5)}-${c.slice(5)}` : String(v || "");
};
function deViaCep(d, cep) {
  if (!d || d.erro) return null;
  return { cep: formatarCep(cep), rua: String(d.logradouro || ""), bairro: String(d.bairro || ""), cidade: String(d.localidade || ""), uf: String(d.uf || "") };
}
function deBrasilApi(d, cep) {
  if (!d || !d.city) return null;
  return { cep: formatarCep(cep), rua: String(d.street || ""), bairro: String(d.neighborhood || ""), cidade: String(d.city || ""), uf: String(d.state || "") };
}
async function buscarCepPublico(cep, buscar = fetch, tempoMs = 6e3) {
  const c = limparCep(cep);
  if (c.length !== 8) throw new Error("CEP tem 8 n\xFAmeros.");
  const pedir = async (url) => {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), tempoMs);
    try {
      return await buscar(url, { signal: ctl.signal, headers: { Accept: "application/json" } });
    } finally {
      clearTimeout(t);
    }
  };
  let algumRespondeu = false;
  try {
    const r = await pedir(`https://viacep.com.br/ws/${c}/json/`);
    if (r.ok) {
      algumRespondeu = true;
      const e = deViaCep(await r.json(), c);
      if (e) return e;
    } else if (r.status === 400) algumRespondeu = true;
  } catch {
  }
  try {
    const r = await pedir(`https://brasilapi.com.br/api/cep/v2/${c}`);
    if (r.status === 404) return null;
    if (r.ok) return deBrasilApi(await r.json(), c);
  } catch {
  }
  if (algumRespondeu) return null;
  throw new Error("Consulta de CEP indispon\xEDvel. Preencha o endere\xE7o \xE0 m\xE3o.");
}

// src/utils/avisos.ts
var TIPOS_AVISO = [
  { id: "vencimentos", nome: "Contas vencendo e atrasadas", descricao: "Todo dia de manh\xE3: contas a pagar que vencem hoje ou j\xE1 venceram e contas a receber atrasadas.", perfis: ["dono", "equipe", "admin", "franqueado", "operador"] },
  { id: "aprovacoes", nome: "Aprova\xE7\xF5es e pagamentos", descricao: "Pedido de freelancer/reembolso para aprovar, aprovado para pagar, recusado.", perfis: ["dono", "equipe", "admin", "franqueado", "operador"] },
  { id: "caixa", nome: "Quebra de caixa", descricao: "Quando um fechamento de caixa \xE9 salvo com diferen\xE7a.", perfis: ["dono", "equipe", "admin", "franqueado"] },
  { id: "erros", nome: "Erros do sistema", descricao: "Quando o sistema registra um erro (com o c\xF3digo para achar no Log de Erros).", perfis: ["dono", "equipe"] }
];
var tiposPadrao = (perfil) => TIPOS_AVISO.filter((t) => t.perfis.includes(String(perfil || "").toLowerCase())).map((t) => t.id);

// src/demo/produtosDemo.ts
var ilustracao = (simbolo, fundo) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="18" fill="${fundo}"/><circle cx="60" cy="60" r="40" fill="#ffffff" opacity=".55"/><text x="60" y="78" font-size="52" text-anchor="middle">${simbolo}</text></svg>`
);
var BASE = [
  // nome, categoria, código, preço, símbolo, cor de fundo, estoque
  ["Tomada 10 A", "El\xE9trica", "1001", 12.9, "\u{1F50C}", "#e0f2fe", 20],
  ["L\xE2mpada LED 9 W", "El\xE9trica", "7896000000019", 8.5, "\u{1F4A1}", "#fef9c3", 40],
  ["Fita isolante 10 m", "El\xE9trica", "1002", 7.9, "\u{1F39E}\uFE0F", "#e2e8f0", 3],
  ["Torneira de jardim", "Hidr\xE1ulica", "1003", 24.9, "\u{1F6B0}", "#dbeafe", 15],
  ["Chuveiro el\xE9trico", "Hidr\xE1ulica", "7891000000069", 89.9, "\u{1F6BF}", "#cffafe", 0],
  ["Martelo unha 27 mm", "Ferramentas", "7891000000076", 39.9, "\u{1F528}", "#fee2e2", 8],
  ["Chave de fenda 1/4", "Ferramentas", "7891000000083", 14.5, "\u{1FA9B}", "#ffedd5", 25],
  ["Trena 5 m", "Ferramentas", "7891000000090", 19.9, "\u{1F4CF}", "#fef3c7", 12],
  ["Parafuso 6 mm (100 un)", "Fixa\xE7\xE3o", "7891000000106", 16, "\u{1F529}", "#e5e7eb", 30],
  ["Tinta acr\xEDlica 3,6 L", "Pintura", "7891000000113", 119, "\u{1FAA3}", "#dcfce7", 6],
  ["Pincel 2 polegadas", "Pintura", "7891000000120", 9.9, "\u{1F58C}\uFE0F", "#f3e8ff", 18],
  ["Luva de prote\xE7\xE3o", "Seguran\xE7a", "7891000000137", 11.5, "\u{1F9E4}", "#ecfccb", 2],
  ["Cadeado 30 mm", "Seguran\xE7a", "7891000000144", 22.9, "\u{1F512}", "#f1f5f9", 10]
];
function vendedoresDemo(tenantIds, hoje) {
  const base = [{ nome: "Carlos Balc\xE3o", codigo: "01", comissao: 2 }, { nome: "Paula Vendas", codigo: "02", comissao: 2.5 }];
  return tenantIds.flatMap((tenantId) => base.map((v, i) => ({ id: `demo_vend_${tenantId}_${i}`, tenantId, ...v, ativo: true, criadoEm: hoje })));
}
var fornecedorDemo = { id: "demo_forn_1", name: "Distribuidora Exemplo", tradeName: "Distribuidora", document: "11222333000181", contact: "(11) 4000-0000 \xB7 vendas@exemplo.com.br", city: "S\xE3o Paulo", status: "ativo" };
function clientesDemo(tenantIds, hoje) {
  const base = [
    { nome: "Construtora Exemplo Ltda", documento: "11222333000181", telefone: "11988887777", cidade: "S\xE3o Paulo", limiteCredito: 2e3 },
    { nome: "Cliente Balc\xE3o Exemplo", documento: "52998224725", telefone: "11977776666", cidade: "Santo Andr\xE9" },
    { nome: "Obra Rua das Flores", telefone: "11966665555", cidade: "S\xE3o Paulo", obs: "Entrega pela manh\xE3" }
  ];
  return tenantIds.flatMap((tenantId) => base.map((c, i) => ({ id: `demo_cli_${tenantId}_${i}`, tenantId, ...c, ativo: true, criadoEm: hoje })));
}
var MINIMOS = [5, 10, 5, 3, 2, 3, 5, 4, 50, 3, 5, 5, 3];
var CODIGOS_DEMO_CORRIGIDOS = { "7896000000017": "7896000000019", "7891000000062": "7891000000069", "7891000000079": "7891000000076", "7891000000086": "7891000000083", "7891000000093": "7891000000090", "7891000000109": "7891000000106", "7891000000116": "7891000000113", "7891000000123": "7891000000120", "7891000000130": "7891000000137", "7891000000147": "7891000000144" };
function produtosDemo(tenantIds, hoje) {
  return tenantIds.flatMap((tenantId) => BASE.map(([nome, categoria, codigo, preco, simbolo, cor, qtd], i) => ({
    id: `demo_${tenantId}_${i}`,
    tenantId,
    codigo,
    nome,
    categoria,
    unidade: "un",
    preco,
    custo: Math.round(preco * 55) / 100,
    estoqueMinimo: MINIMOS[i] ?? 3,
    lotes: qtd > 0 ? [{ id: `demo_lote_${tenantId}_${i}`, qtd, entrada: hoje, fornecedor: "Distribuidora Exemplo", custo: Math.round(preco * 55) / 100 }] : [],
    ativo: true,
    criadoEm: hoje,
    fornecedor: "Distribuidora Exemplo",
    imagem: ilustracao(simbolo, cor)
  })));
}

// src/demo/demoServer.ts
var LOJA_DEMO = { ...initialFranchises[0], name: "Boa Ventura", code: "BV-01" };
var MARCA_DEMO = { ...initialBusinesses.find((b) => b.id === LOJA_DEMO.businessId) || initialBusinesses[0], name: "Boa Ventura", brand: "Boa Ventura", segmento: "varejo" };
var initialFranchises2 = [LOJA_DEMO];
var initialBusinesses2 = [MARCA_DEMO];
function paraLojaUnica(e) {
  if (e.demoLojaUnica) return false;
  const fica = (x) => {
    const t = String(x?.tenant ?? x?.tenantId ?? "").trim();
    return !t || t === LOJA_DEMO.id || t === "dono";
  };
  for (const [k, v] of Object.entries(e)) {
    if (k === "franchises" || k === "businesses" || k === "users" || !Array.isArray(v)) continue;
    if (v.some((x) => x && typeof x === "object" && ("tenant" in x || "tenantId" in x))) e[k] = v.filter(fica);
  }
  e.franchises = initialFranchises2;
  e.businesses = initialBusinesses2;
  e.demoLojaUnica = true;
  return true;
}
var CHAVE_DEPOSITO = "pdv_deposito_estado_v1";
var SECOES_DEPOSITO = ["pdvVendas", "pdvPedidos", "pdvConciliacoes", "pdvClientes", "pdvProdutos", "pdvVendedores", "manualEntries", "bills", "contasReceber"];
function mesclarDeposito(e, dep) {
  if (e.demoDepositoMesclado || !dep || typeof dep !== "object") return false;
  const loja = (x) => {
    const y = { ...x };
    for (const k of ["tenant", "tenantId"]) if (k in y && y[k] && y[k] !== "dono") y[k] = LOJA_DEMO.id;
    return y;
  };
  for (const k of SECOES_DEPOSITO) {
    const novos = Array.isArray(dep[k]) ? dep[k] : [];
    if (!novos.length) continue;
    const atual = Array.isArray(e[k]) ? e[k] : [];
    const ids = new Set(atual.map((x) => x?.id));
    const extra = novos.filter((x) => x && x.id && !ids.has(x.id) && !String(x.id).startsWith("demo_")).map(loja);
    if (extra.length) e[k] = [...atual, ...extra];
  }
  e.demoDepositoMesclado = true;
  return true;
}
var CHAVE = lojaLocal ? chaveDoAmbiente("estado") : "demo_estado_v1";
var USUARIO_DEMO = {
  id: "demo",
  nome: "Visitante (demonstra\xE7\xE3o)",
  email: "",
  login: "demo",
  perfil: "dono",
  unidade: "dono",
  status: "ativo",
  last: "Agora"
};
function gerarLancamentos() {
  const lista = [];
  const hoje = /* @__PURE__ */ new Date();
  let n = 0;
  let s = 42;
  const acaso = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  const pagamentos = ["PIX", "Cart\xE3o de Cr\xE9dito", "Cart\xE3o de D\xE9bito", "Dinheiro"];
  for (const f of initialFranchises2) {
    for (let d = 89; d >= 0; d--) {
      const dia = new Date(hoje);
      dia.setDate(hoje.getDate() - d);
      const data = dia.toISOString().slice(0, 10);
      lista.push({
        id: `demo_e${++n}`,
        tenant: f.id,
        type: "entrada",
        date: data,
        value: Math.round(1800 + acaso() * 2600),
        desc: "Vendas do dia (exemplo)",
        catId: "vendas",
        catName: "Vendas",
        pay: pagamentos[Math.floor(acaso() * pagamentos.length)],
        created: dia.toISOString()
      });
      if (dia.getDate() === 5) {
        lista.push({ id: `demo_e${++n}`, tenant: f.id, type: "despesa", date: data, value: 9500, desc: "Aluguel (exemplo)", catId: "aluguel", catName: "Aluguel", pay: "Boleto", created: dia.toISOString() });
      }
      if (dia.getDate() === 10) {
        lista.push({ id: `demo_e${++n}`, tenant: f.id, type: "despesa", date: data, value: Math.round(900 + acaso() * 500), desc: "Energia el\xE9trica (exemplo)", catId: "luz", catName: "Energia el\xE9trica", pay: "Boleto", created: dia.toISOString() });
      }
      if (dia.getDay() === 1) {
        lista.push({ id: `demo_e${++n}`, tenant: f.id, type: "despesa", date: data, value: Math.round(2500 + acaso() * 1800), desc: "Compra de insumos (exemplo)", catId: "cmv", catName: "Insumos / CMV", pay: "PIX", created: dia.toISOString() });
      }
    }
  }
  return lista;
}
function estadoInicial() {
  const agora = (/* @__PURE__ */ new Date()).toISOString();
  if (lojaLocal) {
    return {
      businesses: [{ id: "loja", name: "Boa Ventura", brand: "Boa Ventura", segmento: "varejo", royalty: 0, royaltyType: "pct" }],
      franchises: [{ id: "loja-local", businessId: "loja", name: "Boa Ventura", code: "BV-01", active: true, status: "green" }],
      users: [usuarioLocal()],
      employees: [],
      manualEntries: [],
      bills: [],
      contasReceber: [],
      suppliers: [],
      products: [],
      notasFiscais: [],
      planoContas: [],
      intercompanyRules: [],
      pdvProdutos: [],
      pdvClientes: [],
      pdvVendedores: [],
      pdvVendas: [],
      pdvPedidos: [],
      pdvConciliacoes: [],
      configs: initialConfigs,
      dreParams: { default: defaultDreParams },
      paymentMethods: defaultPaymentMethods,
      businessRules: defaultBusinessRules,
      permissions: {},
      vtConfigs: {},
      systemSettings: {},
      royalties: {},
      matrizFunds: {},
      royaltyHistory: [],
      espelhoNavegadorDesligado: true,
      lastUpdated: agora,
      version: 1
    };
  }
  return {
    businesses: initialBusinesses2,
    franchises: initialFranchises2,
    employees: [],
    users: [USUARIO_DEMO],
    manualEntries: gerarLancamentos(),
    bills: [],
    configs: initialConfigs,
    dreParams: { default: defaultDreParams },
    paymentMethods: defaultPaymentMethods,
    businessRules: defaultBusinessRules,
    royalties: {},
    matrizFunds: {},
    royaltyHistory: [],
    permissions: {},
    vtConfigs: {},
    products: [],
    suppliers: [fornecedorDemo],
    intercompanyRules: [],
    notasFiscais: [],
    planoContas: [],
    pdvProdutos: produtosDemo(initialFranchises2.map((f) => f.id), agora.slice(0, 10)),
    pdvClientes: clientesDemo(initialFranchises2.map((f) => f.id), agora.slice(0, 10)),
    pdvVendedores: vendedoresDemo(initialFranchises2.map((f) => f.id), agora.slice(0, 10)),
    demoFornecedorSemeado: true,
    systemSettings: {},
    demoLojaUnica: true,
    // Garante que o navegador nunca tente copiar estes dados para o Firebase real.
    espelhoNavegadorDesligado: true,
    lastUpdated: agora,
    version: 1
  };
}
function ler() {
  if (lojaLocal) {
    const raw = localStorage.getItem(CHAVE);
    if (raw !== null) {
      const state2 = JSON.parse(raw);
      if (!Array.isArray(state2?.franchises)) throw new Error("Dados locais inv\xE1lidos.");
      return state2;
    }
    const state = estadoInicial();
    gravar(state);
    return state;
  }
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (bruto) {
      const e2 = JSON.parse(bruto);
      if (e2 && e2.pdvProdutos === void 0) {
        e2.pdvProdutos = produtosDemo((e2.franchises || initialFranchises2).map((f) => f.id), (/* @__PURE__ */ new Date()).toISOString().slice(0, 10));
        gravar(e2);
      }
      if (e2 && e2.pdvVendedores === void 0) {
        e2.pdvVendedores = vendedoresDemo((e2.franchises || initialFranchises2).map((f) => f.id), (/* @__PURE__ */ new Date()).toISOString().slice(0, 10));
        gravar(e2);
      }
      if (e2 && !e2.demoFornecedorSemeado) {
        if (!(e2.suppliers || []).length) e2.suppliers = [fornecedorDemo];
        e2.demoFornecedorSemeado = true;
        gravar(e2);
      }
      if (e2 && !e2.demoCodigosCorrigidos) {
        e2.pdvProdutos = (e2.pdvProdutos || []).map((p) => String(p?.id || "").startsWith("demo_") && CODIGOS_DEMO_CORRIGIDOS[p.codigo] ? { ...p, codigo: CODIGOS_DEMO_CORRIGIDOS[p.codigo] } : p);
        e2.demoCodigosCorrigidos = true;
        gravar(e2);
      }
      if (e2 && paraLojaUnica(e2)) gravar(e2);
      if (e2 && !e2.demoDepositoMesclado) {
        try {
          const d = localStorage.getItem(CHAVE_DEPOSITO);
          if (mesclarDeposito(e2, d ? JSON.parse(d) : null)) gravar(e2);
        } catch {
        }
      }
      if (e2 && e2.pdvClientes === void 0) {
        e2.pdvClientes = clientesDemo((e2.franchises || initialFranchises2).map((f) => f.id), (/* @__PURE__ */ new Date()).toISOString().slice(0, 10));
        gravar(e2);
      }
      return e2;
    }
  } catch {
  }
  const e = estadoInicial();
  try {
    const d = localStorage.getItem(CHAVE_DEPOSITO);
    mesclarDeposito(e, d ? JSON.parse(d) : null);
  } catch {
  }
  gravar(e);
  return e;
}
function gravar(e) {
  localStorage.setItem(CHAVE, JSON.stringify(e));
}
function tocar(e) {
  e.lastUpdated = (/* @__PURE__ */ new Date()).toISOString();
  e.version = (Number(e.version) || 0) + 1;
  gravar(e);
}
var logs = [];
function registrar(acao, texto) {
  logs.unshift({ id: `audit_${Date.now()}`, timestamp: (/* @__PURE__ */ new Date()).toISOString(), action: acao, key: lojaLocal ? "local" : "demo", oldValue: null, newValue: texto, user: lojaLocal ? usuarioLocal().nome : USUARIO_DEMO.nome });
}
function json(corpo, status = 200) {
  return new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });
}
var indisponivel = () => json({ error: lojaLocal ? "Esta fun\xE7\xE3o precisa de um servidor conectado." : "Esta fun\xE7\xE3o n\xE3o est\xE1 dispon\xEDvel no modo demonstra\xE7\xE3o." }, 400);
function aplicarSecao(e, secao, dados) {
  e[secao] = dados;
}
async function responder(caminho, metodo, corpo, token) {
  const rota = caminho.replace(/\/+$/, "");
  if (rota === "/api/auth/captcha") return json({ siteKey: null });
  if (rota === "/api/auth/logout") {
    if (lojaLocal) encerrarLocal();
    return json({ ok: true });
  }
  if (rota === "/api/auth/login" && metodo === "POST") {
    if (lojaLocal) {
      const access = await autenticarLocal(corpo?.username, corpo?.password);
      if (!access) return json({ error: "Login ou senha incorretos." }, 401);
      registrar("LOGIN", "Entrou na loja");
      return json(access);
    }
    if (corpo?.username !== "demo" || corpo?.password !== "demo") return json({ error: "Acesso de demonstra\xE7\xE3o inv\xE1lido." }, 401);
    registrar("LOGIN", "Entrou na demonstra\xE7\xE3o");
    return json({ user: { ...USUARIO_DEMO, lastLoginAt: (/* @__PURE__ */ new Date()).toISOString() }, expiresAt: Date.now() + 8 * 60 * 60 * 1e3, token: "demo" });
  }
  if (rota === "/api/aparencia") {
    const raw = localStorage.getItem(CHAVE);
    return json({ aparencia: raw ? JSON.parse(raw)?.aparencia || {} : {} });
  }
  if (lojaLocal && !sessaoLocalValida(token)) return json({ error: "Sess\xE3o expirada. Entre novamente." }, 401);
  const e = ler();
  if (rota === "/api/health") {
    return json({ status: "ok", cloud: "local", storage: "durable", estadoDeFabrica: false, durableSeeded: true, serverTime: (/* @__PURE__ */ new Date()).toISOString(), dbVersion: e.version, lastUpdated: e.lastUpdated });
  }
  if (rota === "/api/events") return json({ sse: false });
  if (rota === "/api/auth/restore" || rota === "/api/manter-ativo") return json({ ok: true });
  if (rota.startsWith("/api/auth/")) return indisponivel();
  if (rota.startsWith("/api/cep/")) {
    try {
      const r = await buscarCepPublico(rota.slice(9));
      return r ? json(r) : json({ error: "CEP n\xE3o encontrado. Confira os n\xFAmeros ou preencha o endere\xE7o \xE0 m\xE3o." }, 404);
    } catch (err) {
      return json({ error: err?.message || "Consulta de CEP indispon\xEDvel." }, 502);
    }
  }
  if (rota === "/api/state" && metodo === "GET") return json(e);
  if (rota === "/api/state/sync" && metodo === "POST") {
    if (lojaLocal && corpo?.credential) return json({ error: "Novas credenciais de usu\xE1rios exigem o servidor." }, 400);
    if (corpo?.batch && typeof corpo.batch === "object") {
      for (const [sec, dados] of Object.entries(corpo.batch)) if (dados !== void 0) aplicarSecao(e, sec, dados);
    } else if (corpo?.section && corpo.data !== void 0) {
      aplicarSecao(e, String(corpo.section), corpo.data);
    }
    tocar(e);
    registrar("SYNC", `Atualizou ${corpo?.section || Object.keys(corpo?.batch || {}).join(", ")}`);
    return json({ success: true, lastUpdated: e.lastUpdated, state: e });
  }
  if (rota === "/api/state/reset" || rota === "/api/state/clear-operational") {
    const novo = estadoInicial();
    if (rota === "/api/state/clear-operational") novo.manualEntries = [];
    gravar(novo);
    return json({ success: true, state: novo });
  }
  if (rota === "/api/config" && metodo === "GET") return json({ configs: e.configs || [], lastUpdated: e.lastUpdated, total: (e.configs || []).length });
  if (rota === "/api/config/audit") return json({ auditLogs: logs.slice(0, 50) });
  if (rota === "/api/config/bulk" && metodo === "POST") {
    for (const u of corpo?.updates || []) e.configs = (e.configs || []).map((c) => c.key === u.key ? { ...c, value: u.value } : c);
    tocar(e);
    return json({ success: true, state: e });
  }
  if (rota.startsWith("/api/config/") && metodo !== "GET") {
    const chave = decodeURIComponent(rota.slice("/api/config/".length));
    e.configs = (e.configs || []).map((c) => c.key === chave ? { ...c, value: corpo?.value } : c);
    tocar(e);
    return json({ success: true, state: e });
  }
  if (rota === "/api/entries" && metodo === "POST") {
    const novo = { ...corpo, id: corpo?.id || `demo_${Date.now()}`, created: (/* @__PURE__ */ new Date()).toISOString() };
    e.manualEntries = [novo, ...e.manualEntries || []];
    tocar(e);
    return json({ success: true, entry: novo, state: e });
  }
  if (rota === "/api/entries/bulk" && metodo === "POST") {
    const novos = (corpo?.entries || []).map((x, i) => ({ ...x, id: x?.id || `demo_${Date.now()}_${i}` }));
    e.manualEntries = [...novos, ...e.manualEntries || []];
    tocar(e);
    return json({ success: true, entries: novos, state: e });
  }
  if (rota.startsWith("/api/entries/") && metodo === "DELETE") {
    const id = decodeURIComponent(rota.slice("/api/entries/".length));
    e.manualEntries = (e.manualEntries || []).filter((x) => x.id !== id);
    tocar(e);
    return json({ success: true, state: e });
  }
  if (rota === "/api/ia/status") return json({ configurada: false, provedores: [] });
  if (rota === "/api/ia/config" && metodo === "GET") return json({ ativos: [], preferido: null, provedores: [["gemini", "Gemini"], ["groq", "Groq"], ["mistral", "Mistral"], ["cohere", "Cohere"], ["claude", "Claude"]].map(([id, nome]) => ({ id, nome, configurado: false, origem: null, final: null, salvaEm: null, salvaPor: null, precisaSalvarDeNovo: false })) });
  if (rota === "/api/push/chave") return json({ publica: "", tipos: TIPOS_AVISO });
  if (rota === "/api/push/minhas") return json({ inscricoes: [], padrao: tiposPadrao("dono") });
  if (rota === "/api/historico" || rota === "/api/erros" || rota === "/api/copias") return json(rota === "/api/copias" ? { copias: [] } : []);
  return metodo === "GET" ? json({}) : indisponivel();
}
function ligarModoDemonstracao() {
  const fetchOriginal = window.fetch.bind(window);
  window.fetch = async (entrada, opcoes = {}) => {
    const url = new URL(typeof entrada === "string" ? entrada : entrada instanceof URL ? entrada.href : entrada.url, window.location.href);
    const pos = url.pathname.indexOf("/api/");
    if (url.origin !== window.location.origin || pos === -1) return fetchOriginal(entrada, opcoes);
    const caminho = url.pathname.slice(pos);
    const metodo = String(opcoes.method || (entrada instanceof Request ? entrada.method : "GET")).toUpperCase();
    let corpo = void 0;
    try {
      if (typeof opcoes.body === "string") corpo = JSON.parse(opcoes.body);
    } catch {
    }
    try {
      const headers = new Headers(opcoes.headers ?? (entrada instanceof Request ? entrada.headers : void 0));
      const token = headers.get("Authorization")?.replace(/^Bearer /, "") || "";
      return await responder(caminho, metodo, corpo, token);
    } catch (erro) {
      if (lojaLocal) {
        const cheio = erro instanceof DOMException && erro.name === "QuotaExceededError";
        return json({ error: cheio ? "N\xE3o pode salvar. O armazenamento deste navegador est\xE1 cheio." : "N\xE3o foi poss\xEDvel acessar os dados locais." }, 500);
      }
      console.warn("[demo]", caminho, erro);
      return indisponivel();
    }
  };
}
export {
  ligarModoDemonstracao,
  mesclarDeposito
};
