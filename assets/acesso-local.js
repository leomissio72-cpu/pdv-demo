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
function estadoAcesso() {
  try {
    const conta = contaSalva();
    return { existe: !!conta, login: localStorage.getItem(LEMBRAR) ? conta?.login || "" : "", erro: "" };
  } catch {
    return { existe: true, login: "", erro: "N\xE3o foi poss\xEDvel abrir o armazenamento local. Verifique as permiss\xF5es deste navegador." };
  }
}
function lembrarLogin(lembrar) {
  if (lembrar) localStorage.setItem(LEMBRAR, "1");
  else localStorage.removeItem(LEMBRAR);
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
async function criarAcesso(login, senha) {
  if (!login.trim() || senha.trim().length < 8) throw new Error("Informe o login e uma senha de pelo menos 8 caracteres.");
  const salt = crypto.randomUUID();
  const verifier = await derivar(senha, salt);
  const salvar = () => {
    if (contaSalva()) throw new Error("J\xE1 existe um acesso neste navegador. Use o bot\xE3o Entrar.");
    localStorage.setItem(CONTA, JSON.stringify({ login: login.trim(), salt, verifier }));
  };
  if (navigator.locks) await navigator.locks.request(CONTA, salvar);
  else salvar();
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
export {
  autenticarLocal,
  chaveDoAmbiente,
  criarAcesso,
  demonstracao,
  encerrarLocal,
  estadoAcesso,
  estatico,
  lembrarLogin,
  lojaLocal,
  sessaoLocalValida,
  usuarioLocal
};
