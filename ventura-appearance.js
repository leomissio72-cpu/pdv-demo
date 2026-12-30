/*
 * Aparência / marca do assinante: nome do sistema, frase, logo, capa do login, cores, fonte e tamanho.
 * - Salva NO SERVIDOR (o app recebe o evento "ventura-aparencia-salvar" e grava a seção "aparencia"),
 *   então vale em todos os computadores e celulares, inclusive na tela de login.
 * - Guarda uma cópia neste aparelho só para a marca aparecer na hora, antes de o servidor responder.
 */
(() => {
  const proto = !!document.querySelector('.brand') && !document.querySelector('#root');
  // A demonstração publicada (?modo=demo) e a loja usam o mesmo endereço: cada uma com a sua cópia.
  const CHAVE = proto ? 'ventura.prototype.appearance.v1' : 'ventura.marca.v2' + (/[?&]modo=demo\b/.test(location.search) ? '.demo' : '');
  const CHAVE_LOJA = CHAVE + '.loja';
  const ANTIGA = 'ventura.appearance.v1';
  const padrao = { fundo: '#f4f3f0', letras: '#211f20', destaque: '#4b5563' };
  const fontes = ['Inter', 'Arial', 'Verdana', 'Georgia', 'Tahoma', 'Trebuchet MS'];
  const tamanhos = [14, 15, 16, 17, 18, 20];
  const cor = (v) => typeof v === 'string' && /^#[\da-f]{6}$/i.test(v);
  const img = (v) => typeof v === 'string' && /^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(v);
  const escurecer = (hex, f = 0.82) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');
  const aspas = (t) => '"' + String(t).replace(/["\\]/g, '\\$&') + '"';

  /** Preferências antigas (só deste navegador) viram o formato novo, para ninguém perder o que já tinha feito. */
  function lerCache() {
    try {
      const novo = JSON.parse(localStorage.getItem(CHAVE) || 'null');
      if (novo) return novo;
      const v = JSON.parse(localStorage.getItem(ANTIGA) || 'null');
      if (v) return { fundo: v.background, letras: v.text, destaque: v.accent, fonte: v.font, tamanho: Number(v.size) || undefined, capa: v.cover, logo: v.logo, posicaoCapa: v.position, _migrar: true };
    } catch {}
    return {};
  }
  let atual = lerCache();
  // Logo próprio da loja quando o sistema tem uma loja só (para a tela de login). Com várias lojas fica vazio.
  let logoLoja = null; try { logoLoja = localStorage.getItem(CHAVE_LOJA); } catch {}
  const estilo = document.createElement('style');
  estilo.media = 'screen'; document.head.append(estilo);
  const nomePadrao = document.title || 'Gestão do Ventura';

  function aplicar(p) {
    p = p || {};
    const r = [];
    if (cor(p.fundo)) r.push('body,.app-shell,.app-shell main,main{background:' + p.fundo + '!important}');
    if (cor(p.letras)) r.push('main,main :is(h1,h2,h3,label,td,th,article,p),.app-shell main{color:' + p.letras + '!important}');
    if (cor(p.destaque)) {
      // Destaque vale no sistema inteiro: menu, botões, abas e caixa.
      r.push(':root,.app-shell,.pdv-caixa{--cor-destaque:' + p.destaque + '!important;--cor-destaque-escura:' + escurecer(p.destaque) + '!important;--pdv-cor:' + p.destaque + '!important}');
      r.push('.pdv-btn,.primary,nav button.active,.pdv-caixa .pdv-card:after,#btn-submit-login{background:' + p.destaque + '!important;border-color:' + p.destaque + '!important;color:white!important}');
    }
    if (fontes.includes(p.fonte)) r.push('body,.app-shell,main,button,select,input,textarea{font-family:"' + p.fonte + '",sans-serif!important}');
    // Tamanho: aumenta/diminui a tela inteira por igual (também os textos com medida fixa).
    if (tamanhos.includes(Number(p.tamanho)) && Number(p.tamanho) !== 16) r.push('.app-shell,[aria-labelledby="login-title"]{zoom:' + (Number(p.tamanho) / 16).toFixed(4) + '}');
    if (img(p.capa)) {
      const bg = 'linear-gradient(90deg,#0002,#0007),url(' + p.capa + ')';
      r.push('[aria-labelledby="login-title"]>.bg-cover,.login-futuro,.brand{background-image:' + bg + '!important;background-size:cover;background-position:center ' + Math.min(100, Math.max(0, Number(p.posicaoCapa ?? 50))) + '%!important}');
    }
    const logo = img(logoLoja) ? logoLoja : p.logo;
    if (img(logo)) r.push('img[src*="boa-ventura-logo"],img[src*="loja/logo"]{content:url(' + logo + ')} .brand:before{content:"";display:block;height:48px;background:url(' + logo + ') left center/contain no-repeat}');
    const nome = (p.nome || '').trim();
    if (nome) r.push(':root{--nome-sistema:' + aspas(nome) + '}');
    estilo.textContent = r.join('\n');
    document.title = nome || nomePadrao;
    document.querySelectorAll('[data-nome-sistema]').forEach((el) => {
      if (!el.dataset.nomePadrao) el.dataset.nomePadrao = el.textContent || 'Gestão do Ventura';
      const alvo = nome || el.dataset.nomePadrao;
      if (el.textContent !== alvo) el.textContent = alvo;
    });
    document.querySelectorAll('[data-slogan-sistema]').forEach((el) => { el.textContent = (p.slogan || '').trim(); el.hidden = !p.slogan; });
  }
  function guardar(p) { atual = p || {}; try { localStorage.setItem(CHAVE, JSON.stringify(atual)); } catch {} aplicar(atual); }
  aplicar(atual);
  // Nome também nos elementos que aparecem depois (React desenha a tela aos poucos).
  const nomeAtual = () => (atual.nome || '').trim();
  new MutationObserver(() => { const n = nomeAtual(); if (n) document.querySelectorAll('[data-nome-sistema]').forEach((el) => { if (!el.dataset.nomePadrao) el.dataset.nomePadrao = el.textContent; if (el.textContent !== n) el.textContent = n; }); }).observe(document.documentElement, { childList: true, subtree: true });

  // Marca oficial do servidor (vale para todos os aparelhos). Tenta de novo se o app ainda não ligou o modo demonstração.
  const base = (document.querySelector('script[src*="ventura-appearance"]')?.getAttribute('src') || '').replace(/ventura-appearance\.js.*$/, '').replace(/\/$/, '');
  async function buscarDoServidor(tentativa = 0) {
    try {
      const resp = await fetch('/api/aparencia', { cache: 'no-store' }).catch(() => fetch(base + '/api/aparencia', { cache: 'no-store' }));
      if (!resp.ok) throw new Error();
      const r = await resp.json();
      if (!r || !('aparencia' in r)) throw new Error();
      logoLoja = img(r.logoLoja) ? r.logoLoja : null;
      try { if (logoLoja) localStorage.setItem(CHAVE_LOJA, logoLoja); else localStorage.removeItem(CHAVE_LOJA); } catch {}
      // Preferência antiga que ainda não foi para o servidor continua valendo neste aparelho.
      if (Object.keys(r.aparencia || {}).length || !atual._migrar) guardar(r.aparencia); else aplicar(atual);
    } catch { if (tentativa < 3) setTimeout(() => buscarDoServidor(tentativa + 1), 1500); }
  }
  if (!proto) setTimeout(() => buscarDoServidor(), 300);
  // Ao sair do sistema a tela de login volta a mostrar só a marca geral.
  if (!proto) document.addEventListener('ventura-marca-recarregar', () => buscarDoServidor());
  // O app avisa quando os dados chegam/mudam (depois de entrar ou quando outro aparelho salvou).
  document.addEventListener('ventura-aparencia-aplicar', (e) => { if (e.detail && typeof e.detail === 'object') guardar(e.detail); });

  let janela;
  function abrir() {
    if (janela?.open) return;
    const dlg = document.createElement('dialog'); janela = dlg; dlg.setAttribute('aria-label', 'Aparência e nome do sistema');
    const form = document.createElement('form'); dlg.append(form);
    dlg.style.cssText = 'margin:auto;width:min(480px,94vw);max-height:90dvh;overflow:auto;padding:20px;border:1px solid #bbb;border-radius:14px;background:white;color:#242024;z-index:100';
    form.innerHTML = '<h2 style="font-size:18px;font-weight:800;margin:0 0 4px">Aparência e nome do sistema</h2><p style="font-size:13px;color:#555;margin:0">Vale para todos os computadores e celulares da sua conta, inclusive a tela de login.</p>';
    const draft = { ...atual }; delete draft._migrar; let pendentes = 0;
    const previa = document.createElement('div'); previa.style.cssText = 'padding:16px;margin-block:12px;border:1px solid #ccc;border-radius:8px;';
    const logo = document.createElement('img'); logo.alt = 'Logo'; logo.style.cssText = 'height:42px;max-width:110px;object-fit:contain;background:white;vertical-align:middle;margin-right:8px';
    const nomeP = document.createElement('b'), sloganP = document.createElement('div'); sloganP.style.cssText = 'font-size:.85em;opacity:.8';
    previa.append(logo, nomeP, sloganP); form.append(previa);
    function pintar() {
      previa.style.backgroundColor = draft.fundo || padrao.fundo;
      previa.style.backgroundImage = img(draft.capa) ? 'url(' + draft.capa + ')' : 'none';
      previa.style.backgroundSize = 'cover'; previa.style.backgroundPosition = 'center ' + (draft.posicaoCapa ?? 50) + '%';
      previa.style.color = draft.letras || padrao.letras; previa.style.fontFamily = draft.fonte || 'inherit'; previa.style.fontSize = (draft.tamanho || 16) + 'px'; previa.style.borderLeft = '6px solid ' + (draft.destaque || padrao.destaque);
      logo.hidden = !img(draft.logo); if (!logo.hidden) logo.src = draft.logo;
      nomeP.textContent = (draft.nome || '').trim() || nomePadrao; sloganP.textContent = draft.slogan || '';
    }
    function campo(titulo, el) { const l = document.createElement('label'); l.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;margin:8px 0;font-size:14px'; el.style.maxWidth = '60%'; l.append(titulo, el); form.append(l); return el; }
    const status = document.createElement('p'); status.setAttribute('role', 'status'); status.style.cssText = 'font-size:13px;font-weight:600;min-height:1.2em';
    for (const [nome, titulo, max] of [['nome', 'Nome do sistema', 40], ['slogan', 'Frase (opcional)', 80]]) {
      const el = campo(titulo, document.createElement('input')); el.type = 'text'; el.maxLength = max; el.value = draft[nome] || ''; el.placeholder = nome === 'nome' ? nomePadrao : 'Ex.: Tudo para sua obra';
      el.style.cssText = 'max-width:60%;width:60%;padding:6px 8px;border:1px solid #bbb;border-radius:6px'; el.oninput = () => { draft[nome] = el.value; pintar(); };
    }
    for (const [nome, titulo] of [['capa', 'Foto de capa do login'], ['logo', 'Logo geral (loja sem logo próprio)']]) {
      const el = campo(titulo, document.createElement('input')); el.type = 'file'; el.accept = 'image/jpeg,image/png,image/webp';
      el.onchange = async () => {
        const f = el.files[0]; if (!f) return;
        pendentes++; el.disabled = true; let bmp;
        try {
          bmp = await createImageBitmap(f);
          const c = document.createElement('canvas'), max = nome === 'logo' ? 400 : 1400, e = Math.min(1, max / Math.max(bmp.width, bmp.height));
          c.width = Math.max(1, Math.round(bmp.width * e)); c.height = Math.max(1, Math.round(bmp.height * e));
          c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
          let q = .82, url = c.toDataURL('image/webp', q);
          const limite = nome === 'logo' ? 340000 : 1150000;
          while (url.length > limite && q > .4) { q -= .1; url = c.toDataURL('image/webp', q); }
          if (url.length > limite) throw new Error('grande');
          draft[nome] = url; draft.posicaoCapa ??= 50; pintar(); status.textContent = '';
        } catch (err) { status.textContent = err?.message === 'grande' ? 'Imagem grande demais mesmo reduzida. Use uma menor.' : 'Escolha uma imagem JPG, PNG ou WebP válida.'; }
        finally { bmp?.close(); pendentes--; el.disabled = false; }
      };
    }
    if (!proto) {
      const loja = campo('Logo da loja (menu e cupom)', document.createElement('button')); loja.type = 'button'; loja.textContent = 'Colocar logo da loja'; loja.style.cssText = 'padding:6px 10px;border:1px solid #bbb;border-radius:6px;font-weight:700;cursor:pointer';
      loja.onclick = () => { dlg.close(); document.dispatchEvent(new Event('ventura-logo-loja')); };
    }
    const pos = campo('Enquadramento vertical da capa', document.createElement('input')); pos.type = 'range'; pos.min = 0; pos.max = 100; pos.value = draft.posicaoCapa ?? 50; pos.oninput = () => { draft.posicaoCapa = Number(pos.value); pintar(); };
    for (const [nome, titulo] of [['fundo', 'Fundo'], ['destaque', 'Destaque (botões e menu)'], ['letras', 'Letras']]) {
      const el = campo(titulo, document.createElement('input')); el.type = 'color'; el.value = draft[nome] || padrao[nome]; el.oninput = () => { draft[nome] = el.value; pintar(); };
    }
    for (const [nome, titulo, opcoes] of [['fonte', 'Fonte', fontes], ['tamanho', 'Tamanho das letras', tamanhos]]) {
      const el = campo(titulo, document.createElement('select')); el.add(new Option('Padrão', '')); for (const v of opcoes) el.add(new Option(nome === 'tamanho' ? v + ' px' : v, v)); el.value = draft[nome] || ''; el.onchange = () => { draft[nome] = nome === 'tamanho' ? (Number(el.value) || undefined) : el.value || undefined; pintar(); };
    }
    const rodape = document.createElement('footer'); rodape.style.cssText = 'display:flex;flex-wrap:wrap;gap:7px;margin-top:14px';
    function botao(rotulo, acao, principal) { const b = document.createElement('button'); b.type = 'button'; b.textContent = rotulo; b.style.cssText = 'border:1px solid #aaa;border-radius:7px;padding:8px 12px;cursor:pointer;font-weight:700' + (principal ? ';background:#374151;color:white;border-color:#374151' : ''); b.onclick = acao; rodape.append(b); return b; }
    let salvando = false;
    function salvar(p) {
      if (pendentes) { status.textContent = 'Aguarde a imagem terminar de carregar.'; return; }
      if (salvando) return; salvando = true; status.style.color = '#334155'; status.textContent = 'Salvando para todos os aparelhos…';
      const limpo = Object.fromEntries(Object.entries(p).filter(([k, v]) => v !== '' && v !== undefined && k !== '_migrar'));
      document.dispatchEvent(new CustomEvent('ventura-aparencia-salvar', { detail: { dados: limpo, ok: (salvo) => { salvando = false; guardar(salvo || limpo); dlg.close(); }, erro: (msg) => { salvando = false; status.style.color = '#b91c1c'; status.textContent = msg || 'Não foi possível salvar.'; } } }));
      // Sem o app (página de demonstração antiga ou protótipo): fica só neste aparelho.
      setTimeout(() => { if (salvando && proto) { salvando = false; guardar(limpo); dlg.close(); } }, 400);
    }
    botao('Salvar', () => salvar(draft), true); botao('Cancelar', () => dlg.close()); botao('Restaurar padrão', () => { if (confirm('Voltar ao nome, cores e imagens padrão para todos os aparelhos?')) salvar({}); });
    form.append(status, rodape); form.onsubmit = (e) => e.preventDefault(); pintar(); document.body.append(dlg); dlg.onclose = () => dlg.remove(); dlg.showModal();
  }
  document.addEventListener('ventura-aparencia', abrir);
  if (!customElements.get('ventura-tools')) customElements.define('ventura-tools', class extends HTMLElement {
    connectedCallback() { if (this.childElementCount) return;
      const g = document.createElement('details'), t = document.createElement('summary'), b = document.createElement('button');
      g.style.cssText = 'padding:8px;color:inherit;font-size:13px'; t.style.cursor = 'pointer'; t.textContent = '🔧 Ferramentas'; t.title = 'Ferramentas'; b.type = 'button'; b.textContent = '🎨 Aparência'; b.style.cssText = 'padding:8px;cursor:pointer'; b.onclick = abrir; g.append(t, b); this.append(g); }
  });
})();
