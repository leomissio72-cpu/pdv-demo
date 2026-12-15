# PDV do Depósito Boa Ventura

[Abrir a demonstração](https://leomissio72-cpu.github.io/pdv-demo/)

O site é uma demonstração compilada. A entrada cria uma sessão de visitante com acesso aos dados fictícios deste navegador. Evite dados reais. Não há autenticação de produção, sincronização entre dispositivos, processamento de pagamentos ou emissão fiscal real.

## Fontes dos dados

- A demonstração gera um único depósito em `pdv_deposito_estado_v1`. O catálogo inicial contém 13 produtos, dois vendedores e três clientes de exemplo. Vendas e lançamentos começam vazios.
- O painel usa vendas do dia sem cancelamentos e o saldo dos lotes dos produtos ativos. Catálogo e etiquetas consultam a mesma unidade. Devoluções usa o cancelamento integral do histórico de vendas.
- O balcão guarda turnos, movimentos e contas manuais em `pdv_deposito_turnos_v1`. Ao abrir a tela de caixa, o sistema calcula a variação em dinheiro desde a última conferência do turno. Vendas a prazo ficam em Fiados.
- As chaves anteriores ficam preservadas e fora da demonstração. Limpar os dados do navegador apaga os registros locais.

## Teste de regressão

Com Node.js, Playwright e Google Chrome instalados, execute `node tests/deposito.cjs` na raiz. O teste usa um navegador isolado e serve os arquivos locais por meio da interceptação de requisições do Playwright. As imagens externas são substituídas pelas ilustrações de reserva do catálogo.

## Manutenção

A entrada e o resumo ficam em `deposito.js` e `deposito.css`. O repositório contém os arquivos compilados do aplicativo. Uma nova compilação externa pode substituir as integrações em `assets/`. Antes de publicar outra versão, reaplique as mudanças no projeto de origem e execute o teste.
