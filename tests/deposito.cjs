// Execute com node tests/deposito.cjs e Playwright instalado.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

async function test(browser) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  // O teste é isolado. Não acessa o site publicado nem depende das fotos de terceiros.
  const root = path.resolve(__dirname, '..');
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname !== 'localhost') return route.fulfill({ status: 404 });
    const relative = url.pathname.replace(/^\/pdv-demo\//, '') || 'index.html';
    const file = path.resolve(root, relative);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) {
      errors.push(relative);
      return route.fulfill({ status: 404 });
    }
    return route.fulfill({ path: file });
  });
  await page.addInitScript(() => {
    if (!localStorage.demo_estado_v1) localStorage.demo_estado_v1 = '{"businesses":[{"id":"legacy"}]}';
  });
  await page.goto('http://localhost/pdv-demo/');
  await page.click('#btn-submit-login');
  await page.waitForSelector('.dep-home');
  const nav = async label => {
    const item = page.locator('aside .ventura-rail').getByText(label,{exact:true}).first();
    await item.click();
    await page.locator('aside .ventura-rail [aria-current=page]').getByText(label,{exact:true}).waitFor();
  };
  const frame = page.frameLocator('iframe[data-page]');
  const read = () => page.evaluate(() => JSON.parse(localStorage.pdv_deposito_estado_v1));
  const db = await read();
  assert.equal(db.franchises.length, 1);
  assert.equal(db.pdvProdutos.length, 13);
  assert.equal(db.pdvClientes.length, 3);
  assert.equal(db.pdvVendedores.length, 2);
  assert.equal(db.manualEntries.length, 0);
  assert(!JSON.stringify(db).includes('legacy'));
  for (const records of [db.pdvProdutos, db.pdvClientes, db.pdvVendedores])
    assert(records.every(r => r.tenantId === db.franchises[0].id));

  await nav('Caixa');
  await frame.getByText('Abrir caixa').click();
  await frame.getByText('Fechar caixa').waitFor();
  await nav('Início');
  await page.click('.dep-primary');
  await page.locator('.pdv-card').filter({hasText:'Tomada'}).first().click();
  await page.locator('#pdv-recebido').fill('20');
  await page.getByText(/Finalizar venda/).first().click();
  await page.getByText('Fechar sem imprimir').waitFor();
  assert((await page.locator('dialog').innerText()).includes('7,10'));
  assert.equal((await read()).pdvProdutos[0].lotes[0].qtd, 19);
  assert.equal((await read()).pdvVendas[0].total, 12.9);
  await page.getByText('Fechar sem imprimir').click();
  await page.reload();
  await page.locator('.dep-home').getByText(/12,90/).waitFor();
  await page.setViewportSize({width:390,height:844});
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= 390));
  await page.setViewportSize({width:1366,height:768});
  await nav('Caixa');
  await frame.getByText(/12,90/).first().waitFor();
  await nav('Catálogo');
  await frame.getByText('Adicionar à venda').first().waitFor();
  assert.equal(await frame.locator('.row').count(),13);
  await frame.getByText('Adicionar à venda').first().click();
  await page.locator('#pdv-carrinho').getByText('Tomada 10 A').waitFor();
  await nav('Etiquetas');
  await frame.getByText('Imprimir etiqueta').first().waitFor();
  assert.equal(await frame.locator('.row').count(),13);
  for (const name of ['Estoque','Alertas','Cadastros','Fiados','Pedidos e encomendas','Vendas e relatório']) {
    await nav(name);
    await page.locator('main h2, main h3').first().waitFor();
    const content = await page.locator('main').innerText();
    assert(!/encontrou um problema|Erro na tela/.test(content));
    if (name === 'Vendas e relatório') assert(content.includes('12,90'));
  }
  await nav('Devoluções e estornos');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button',{name:'Cancelar',exact:true}).last().click();
  await page.waitForFunction(() => JSON.parse(localStorage.pdv_deposito_estado_v1).pdvVendas[0].cancelada);
  assert.equal((await read()).pdvProdutos[0].lotes[0].qtd,20);
  await nav('Início');
  await page.locator('.dep-home').getByText('0 vendas concluídas').waitFor();
  await nav('Caixa');
  await frame.locator('.row').first().getByText(/0,00/).waitFor();
  await page.keyboard.press('Control+k');
  await page.locator('.ventura-rail input[type=search]').fill('fiado');
  await page.keyboard.press('Enter');
  await page.locator('.ventura-fiados').waitFor();
  await nav('Início');
  await page.setViewportSize({width:390,height:844});
  await page.click('.dep-primary');
  await page.locator('.pdv-card').first().waitFor();
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= 390));
  assert.deepEqual(errors, []);
  console.log('PDV do depósito aprovado');
}

(async () => {
  const browser = await chromium.launch({channel:'chrome', headless:true});
  try { await test(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
