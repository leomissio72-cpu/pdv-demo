import {i as interop} from "./rolldown-runtime-COiEfhsA.js";
import {r as reactModule,t as jsxModule} from "./jsx-runtime-BvOdzzIr.js";
const React=interop(reactModule(),1), jsx=jsxModule().jsx;
const routes={"Vender":"pdv","Pedidos":"encomendas","Cadastros":"produtos","Estoque":"pdv_estoque","Caixa":"balcao_caixa","Financeiro":"balcao_financeiro","Fiscal":"notas_fiscais","Relatórios":"relatorios","Catálogo":"balcao_catalogo","Devoluções":"balcao_devolucoes","Etiquetas":"balcao_etiquetas","Privacidade":"balcao_privacidade"};
export function PdvScreen({page,userName,onNavigate}){
  const frame=React.useRef(null);
  React.useEffect(()=>{
    function navigate(event){
      if(event.origin!==location.origin||event.source!==frame.current?.contentWindow||event.data?.type!=="ventura-page")return;
      const route=routes[event.data.page];
      if(typeof route==="string")onNavigate(route);
    }
    addEventListener("message",navigate);
    return ()=>removeEventListener("message",navigate);
  },[onNavigate]);
  return jsx("iframe",{ref:frame,title:page,"data-operador":userName||"Operador","data-page":page,src:"/pdv-demo/loja/index.html",style:{width:"100%",height:"calc(100dvh - 150px)",minHeight:410,border:0}},page);
}
