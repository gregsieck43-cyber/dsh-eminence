  const skins=/* WALLPAPER */;
  const skinKey='dsh-eminence.look.v1.';
  const choices={
    wallpaper:['auto','light','dark','plain','custom'],
    effort:['silk','resonance','overdrive','classic','stock','custom'],
    fish:['auto','slime','demon','stock']
  };
  Object.assign(zh,{appearance:'外观自定义',wallpaper:'背景',effort:'推理条',fish:'余额挂件',auto:'跟随系统',light:'浅色背景',dark:'深色背景',plain:'无图片',silk:'新版 · 魔力丝线',classic:'旧版 · 魔力回路',stock:'插件原版',custom:'自定义图片',slime:'浅色 · 史莱姆大肥鱼',demon:'深色 · 恶魔大肥鱼',chooseImage:'上传图片',clearImage:'删除图片',skinHelp:'图片仅保存在本机浏览器。推理条建议用横向长图。',skinError:'无法保存，请检查本地存储空间或换一张 PNG、JPEG、WebP 图片。'});
  Object.assign(en,{appearance:'Appearance',wallpaper:'Background',effort:'Reasoning slider',fish:'Balance widget',auto:'Follow system',light:'Light wallpaper',dark:'Dark wallpaper',plain:'No image',silk:'New · Magic silk',classic:'Classic · Magic circuits',stock:'Original plugin',custom:'Custom image',slime:'Light · Slime',demon:'Dark · Demon',chooseImage:'Upload image',clearImage:'Delete image',skinHelp:'Images stay in this browser. Use a wide image for the slider.',skinError:'Could not save. Check browser storage or try another PNG, JPEG or WebP.'});
  zh.resonance='魔力丝线 · 共振';
  en.resonance='Magic silk · Resonance';
  zh.overdrive='魔力回路 · 超频';
  en.overdrive='Magic circuits · Overdrive';
  function readLook(id){
    const options=choices[id];
    let saved;
    try{saved=JSON.parse(localStorage.getItem(skinKey+id));}catch{}
    const image=id!=='fish'&&typeof saved?.image==='string'&&/^data:image\/(webp|png);base64,[A-Za-z0-9+/]+=*$/.test(saved.image)?saved.image:'';
    const mode=options.includes(saved?.mode)&&(saved.mode!=='custom'||image)?saved.mode:options[0];
    return {mode,image};
  }
  function watchLook(id,update){
    const refresh=e=>{if(!e.key||e.key===skinKey+id)update(readLook(id));};
    window.addEventListener('storage',refresh);
    window.addEventListener(skinKey+id,refresh);
    refresh({});
    return ()=>{
      window.removeEventListener('storage',refresh);
      window.removeEventListener(skinKey+id,refresh);
    };
  }
  function installAppearance(){
    const cleanups=Object.keys(choices).map(id=>{
      const style=document.createElement('style');
      document.head.append(style);
      let stop,previous;
      const unwatch=watchLook(id,({mode,image})=>{
        if(previous===mode&&mode!=='custom')return;
        previous=mode;
        stop?.();
        stop=null;
        if(id==='wallpaper'){
          const src={light:'var(--eminence-light)',dark:'var(--eminence-dark)',plain:'none',custom:'url('+image+')'}[mode];
          style.textContent=src?'html body::before{background-image:'+src+' !important}':'';
        }else if(id==='fish'){
          document.body.setAttribute('data-eminence-fish',mode);
          style.textContent=mode==='stock'?'':skins.fish;
          if(mode!=='stock')stop=installFish();
        }else{
          style.textContent=mode==='stock'?'':mode==='custom'?
            'body .ces-slider-root .ces-track{background:url('+image+') center/100% 100% no-repeat!important}'+
            'body .ces-slider-root .ces-fill{background:rgb(120 92 255 / 26%)!important;box-shadow:inset 0 -3px #957aff!important}'+
            'body .ces-slider-root :is(.ces-stars,.ces-energy,.ces-burst-plane){display:none!important}':skins[mode];
          if(mode==='silk'||mode==='classic'||mode==='resonance'||mode==='overdrive'){
            const levels=installLevels(mode),silk=mode==='silk'?installSilk():null;
            stop=()=>{silk?.();levels();};
          }
        }
      });
      return ()=>{unwatch();stop?.();style.remove();};
    });
    return ()=>{cleanups.forEach(fn=>fn());document.body.removeAttribute('data-eminence-fish');};
  }
  async function resizeLook(file,id){
    if(!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error();
    const bitmap=await createImageBitmap(file);
    try{
      const canvas=document.createElement('canvas');
      const scale=Math.min(1,(id==='effort'?1400:2560)/bitmap.width,(id==='effort'?256:1600)/bitmap.height);
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));
      canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
      return canvas.toDataURL('image/webp',.88);
    }finally{bitmap.close();}
  }
  function LookRow({id,t}){
    const [{mode,image},setLook]=useState(()=>readLook(id));
    const [error,setError]=useState(false),[busy,setBusy]=useState(false);
    const input=useRef(null);
    useEffect(()=>watchLook(id,setLook),[id]);
    function save(next,picture=image){
      try{
        localStorage.setItem(skinKey+id,JSON.stringify({mode:next,image:picture}));
        window.dispatchEvent(new Event(skinKey+id));
        setError(false);
      }catch{setError(true);}
    }
    async function upload(e){
      const file=e.target.files[0];
      e.target.value='';
      if(!file)return;
      setBusy(true);
      try{save('custom',await resizeLook(file,id));}
      catch{setError(true);}
      finally{setBusy(false);}
    }
    const button=(key,onClick)=>h('button',{type:'button',disabled:busy,onClick},t(key));
    return h('div',{style:{margin:'12px 0'}},
      h('label',{style:{display:'flex',gap:12,alignItems:'center'}},t(id),
        h('select',{value:mode,disabled:busy,onChange:e=>save(e.target.value),style:{flex:1,minWidth:0,padding:7,color:'var(--gold)',background:'var(--well)',border:'1px solid var(--line)',borderRadius:8}},
          ...choices[id].filter(v=>v!=='custom'||image).map(v=>h('option',{key:v,value:v},t(v))))),
      id!=='fish'&&h('div',{style:{display:'flex',gap:6,marginTop:6,flexWrap:'wrap'}},
        h('input',{type:'file',hidden:true,style:{display:'none'},ref:input,accept:'image/png,image/jpeg,image/webp',onChange:upload}),
        image&&h('img',{src:image,alt:'',style:{width:68,height:32,objectFit:'cover',borderRadius:6}}),
        button('chooseImage',()=>input.current.click()),
        image&&button('clearImage',()=>save(mode==='custom'?choices[id][0]:mode,''))),
      error&&h('small',{role:'alert'},t('skinError')));
  }
  function Appearance({t}){
    return h('details',null,h('summary',null,t('appearance')),
      ...Object.keys(choices).map(id=>h(LookRow,{id,t,key:id})),h('small',null,t('skinHelp')));
  }
