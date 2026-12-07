(() => {
  const proto = !!document.querySelector('.brand') && !document.querySelector('#root');
  const key = proto ? 'ventura.prototype.appearance.v1' : 'ventura.appearance.v1';
  const palette = {background:'#f4f3f0',text:'#211f20',accent:'#ae1833'};
  const fonts=['Arial','Verdana','Georgia','Tahoma','Trebuchet MS'];
  let saved = {};
  try {saved=JSON.parse(localStorage.getItem(key)) || {}} catch {}
  const style=document.createElement('style');
  style.media='screen'; document.head.append(style);
  const validImage=value=>typeof value==='string' && /^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(value);
  function apply(p){
    const rules=[];
    if (/^#[\da-f]{6}$/i.test(p.background)) rules.push('body,.app-shell,.app-shell main,main{background:'+p.background+'!important}');
    if (/^#[\da-f]{6}$/i.test(p.text)) rules.push('main,main :is(h1,h2,h3,label,td,th,article,p),.app-shell main{color:'+p.text+'!important}');
    if (/^#[\da-f]{6}$/i.test(p.accent)) rules.push('.app-shell,.pdv-caixa{--pdv-cor:'+p.accent+'!important}.pdv-btn,.primary,nav button.active,.pdv-caixa .pdv-card:after{background:'+p.accent+'!important;color:white}');
    if(fonts.includes(p.font))rules.push('body,.app-shell,main,button,select,input,textarea{font-family:"'+p.font+'",sans-serif!important}');
    if([14,16,18,20,22].includes(Number(p.size)))rules.push('html{font-size:'+Number(p.size)+'px!important}body,main{font-size:1rem}');
    if(validImage(p.cover)){
      const bg='linear-gradient(90deg,#0002,#0007),url('+p.cover+')';
      rules.push('[aria-labelledby="login-title"]>.bg-cover,.brand{background-image:'+bg+'!important;background-size:cover;background-position:center '+(Math.min(100,Math.max(0,Number(p.position)||0)))+'%!important}');
    }
    if(validImage(p.logo))rules.push('img[src*="boa-ventura-logo"]{content:url('+p.logo+')} .brand:before{content:"";display:block;height:48px;background:url('+p.logo+') left center/contain no-repeat}');
    style.textContent=rules.join('\n');
  }
  apply(saved);
  let openDialog;
  function open(){
    if(openDialog?.open)return;
    const dlg=document.createElement('dialog');openDialog=dlg;dlg.setAttribute('aria-label','Aparência da loja');
    const form=document.createElement('form');dlg.append(form);
    dlg.style.cssText='margin:auto;width:min(460px,94vw);max-height:90dvh;overflow:auto;padding:20px;border:1px solid #bbb;border-radius:14px;background:white;color:#242024;z-index:100';
    form.innerHTML='<h2>Aparência da loja</h2><p>Preferências deste navegador.</p>';
    let draft={...saved},pending=0;
    const preview=document.createElement('div');preview.style.cssText='padding:16px;margin-block:12px;border:1px solid #ccc;border-radius:8px;';
    const image=document.createElement('img');image.alt='Logo';image.style.cssText='height:42px;max-width:110px;object-fit:contain;background:white;';
    const sample=document.createElement('b');sample.textContent=' Boa Ventura';
    preview.append(image,sample);form.append(preview);
    function paint(){
      preview.style.backgroundColor=draft.background||palette.background;
      preview.style.backgroundImage=validImage(draft.cover)?'url('+draft.cover+')':'none';
      preview.style.backgroundSize='cover';preview.style.backgroundPosition='center '+(draft.position??50)+'%';
      preview.style.color=draft.text||palette.text;preview.style.fontFamily=draft.font||'inherit';preview.style.fontSize=(draft.size||16)+'px';preview.style.borderLeft='6px solid '+(draft.accent||palette.accent);
      image.hidden=!validImage(draft.logo);if(!image.hidden)image.src=draft.logo;
    }
    function field(title,el){const l=document.createElement('label');l.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:10px;margin:8px 0;font-size:14px';el.style.maxWidth='60%';l.append(title,el);form.append(l)}
    const status=document.createElement('small');status.setAttribute('role','status');
    for(const [name,title] of [['cover','Foto de capa do login'],['logo','Logo da loja']]){
      const el=document.createElement('input');el.type='file';el.accept='image/jpeg,image/png,image/webp';field(title,el);
      el.onchange=async()=>{
        const f=el.files[0];if(!f)return;
        pending++;el.disabled=true;let bitmap;
        try{bitmap=await createImageBitmap(f);const canvas=document.createElement('canvas'),max=name==='logo'?400:1400,scale=Math.min(1,max/Math.max(bitmap.width,bitmap.height));
          canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
          canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);draft[name]=canvas.toDataURL('image/webp',.82);draft.position??=50;paint();status.textContent='';
        }catch{status.textContent='Escolha uma imagem JPG, PNG ou WebP válida.'}finally{bitmap?.close();pending--;el.disabled=false}
      }
    }
    const pos=document.createElement('input');pos.type='range';pos.min=0;pos.max=100;pos.value=draft.position??50;pos.oninput=()=>{draft.position=Number(pos.value);paint()};field('Enquadramento vertical da capa',pos);
    for(const [name,title] of [['background','Fundo'],['accent','Destaque'],['text','Letras']]){
      const el=document.createElement('input');el.type='color';el.value=draft[name]||palette[name];el.oninput=()=>{draft[name]=el.value;paint()};field(title,el)
    }
    for(const [name,title,options] of [['font','Fonte',fonts],['size','Tamanho das letras',[14,16,18,20,22]]]){
      const el=document.createElement('select');el.add(new Option('Padrão',''));for(const value of options)el.add(new Option(name==='size'?value+' px':value,value));el.value=draft[name]||'';el.onchange=()=>{draft[name]=el.value;paint()};field(title,el)
    }
    const footer=document.createElement('footer');footer.style.cssText='display:flex;flex-wrap:wrap;gap:7px;margin-top:14px';
    function button(label,action){const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='border:1px solid #aaa;border-radius:7px;padding:7px 10px;cursor:pointer';b.onclick=action;footer.append(b)}
    function commit(p){if(pending){status.textContent='Aguarde o carregamento da imagem.';return}try{localStorage.setItem(key,JSON.stringify(p));saved=p;apply(p);dlg.close()}catch{status.textContent='Não foi possível salvar neste navegador. Tente imagens menores.'}}
    button('Salvar',()=>commit(draft));button('Cancelar',()=>dlg.close());button('Restaurar padrão',()=>commit({}));form.append(status,footer);form.onsubmit=e=>e.preventDefault();paint();document.body.append(dlg);dlg.onclose=()=>dlg.remove();dlg.showModal();
  }
  document.addEventListener('ventura-aparencia',open);
  customElements.define('ventura-tools',class extends HTMLElement{
    connectedCallback(){if(this.childElementCount)return;
      const group=document.createElement('details'),title=document.createElement('summary'),button=document.createElement('button');
      group.style.cssText='padding:8px;color:inherit;font-size:13px';title.style.cursor='pointer';title.textContent='🔧 Ferramentas';title.title='Ferramentas';button.type='button';button.textContent='🎨 Aparência';button.style.cssText='padding:8px;cursor:pointer';button.onclick=open;group.append(title,button);this.append(group)}
  });
})();
