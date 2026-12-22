// Pedidos e entregas acompanham o cadastro do produto no mesmo salvamento do lote.
export function painelCompras(h, produtos, ocupado, executar, salvar, entradaManual, hoje, operador) {
  const campo = {className:"rounded-lg border px-2 py-1 text-sm max-w-full"};
  const botao = {type:"submit",disabled:ocupado,className:"rounded-lg border px-3 py-2 font-bold"};
  const quantidade = (nome, valor, max) => h("input",{...campo,name:nome,type:"number",min:0.001,step:0.001,max,defaultValue:valor,required:true,"aria-label":nome});
  function enviar(acao) {
    return event => {
      event.preventDefault();
      const form = event.currentTarget;
      if (ocupado || form.dataset.enviando) return;
      form.dataset.enviando = "1";
      const dados = new FormData(form);
      executar(async () => {
        try {await acao(dados); form.reset();} finally {delete form.dataset.enviando;}
      });
    };
  }
  const linhas = produtos.flatMap(p => (p.comprasDeposito || []).map(pedido=>({p,pedido})));
  return h("details",{className:"rounded-xl border p-4 my-3"},
    h("summary",{className:"font-bold cursor-pointer"},"Pedidos de compra e recebimentos"),
    h("form",{className:"flex flex-wrap items-end gap-2 my-3",onSubmit:enviar(async dados=>{
      const p=produtos.find(item=>item.id===dados.get("produto"));
      const fornecedor=String(dados.get("fornecedor")).trim(), qtd=Number(dados.get("Quantidade pedida"));
      if (!p || !fornecedor || !Number.isFinite(qtd) || qtd<=0) throw Error("Informe produto, fornecedor e quantidade.");
      const pedido={id:crypto.randomUUID(),data:hoje,fornecedor,qtd,recebido:0};
      await salvar({...p,comprasDeposito:[...(p.comprasDeposito||[]),pedido]});
    })},h("label",null,"Produto ",h("select",{...campo,name:"produto",required:true},h("option",{value:""},"Selecione"),...produtos.filter(p=>p.ativo!==false).map(p=>h("option",{key:p.id,value:p.id},p.nome)))),
    h("label",null,"Fornecedor ",h("input",{...campo,name:"fornecedor",required:true})),h("label",null,"Quantidade pedida ",quantidade("Quantidade pedida",1)),h("button",botao,"Registrar pedido")),
    ...linhas.slice().reverse().map(({p,pedido})=>{
      const falta=Number((pedido.qtd-pedido.recebido).toFixed(3));
      return h("article",{key:pedido.id,className:"border-t py-2"},h("strong",null,p.nome+" · "+pedido.fornecedor),
        h("p",null,pedido.data+" · Pedido "+pedido.qtd+" · Recebido "+pedido.recebido+" · Pendente "+falta+" "+p.unidade),
        falta>0 ? h("form",{className:"flex flex-wrap gap-2 items-end",onSubmit:enviar(async dados=>{
          const qtd=Number(dados.get("Quantidade entregue"));
          if(!Number.isFinite(qtd)||qtd<=0||qtd>falta) throw Error("Confira a quantidade pendente.");
          const novo=entradaManual(p,qtd,{hoje,por:operador,fornecedor:pedido.fornecedor,validade:String(dados.get("validade")||"")||undefined,doc:pedido.id,motivo:"Recebimento de pedido"});
          await salvar({...novo,comprasDeposito:p.comprasDeposito.map(x=>x.id===pedido.id?{...x,recebido:Number((x.recebido+qtd).toFixed(3))}:x)});
        })},h("label",null,"Quantidade entregue ",quantidade("Quantidade entregue",falta,falta)),
        h("label",null,"Validade do lote ",h("input",{...campo,type:"date",name:"validade"})),h("button",botao,"Confirmar entrada")):h("small",null,"Recebimento concluído"));
    }));
}
