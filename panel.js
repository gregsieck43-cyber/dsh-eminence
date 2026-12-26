window.__ModuleLoader__.load({id:'dsh-eminence',factory(require){
  const {createElement:h,useState,useEffect,useRef}=require('react');
  /* INTRO */
  const key='shadow-room.personal.v1';
  const seenKey='shadow-room.birthday-seen.v1';
  function readSeen(){
    try{
      const value=JSON.parse(localStorage.getItem(seenKey));
      if(Array.isArray(value?.ids))return value;
    }catch{}
    return {ids:[]};
  }
  function pendingBirthdays(s,lead,seen){
    const hidden=new Set(seen.day===s.time.slice(0,10)?seen.ids:[]);
    return (lead?[0,1]:[0]).map(days=>{
      const names=[],ids=[];
      for(const r of s.birthdays){
        if(r.days!==days)continue;
        const id=days+'|'+r.name;
        if(!hidden.has(id)){names.push(r.name);ids.push(id);}
      }
      return {days,names,ids};
    }).filter(g=>g.ids.length);
  }

  function birthdayBurst(dialog){
    if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    canvas.width=canvas.height=900;
    canvas.setAttribute('aria-hidden','true');
    canvas.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:100%;height:auto;pointer-events:none;z-index:20';
    dialog.append(canvas);
    ctx.translate(450,450);
    ctx.globalCompositeOperation='lighter';
    const tau=2*Math.PI,start=performance.now();
    const sparks=Array.from({length:112},(_,i)=>({
      angle:i*tau/112,speed:130+Math.random()*220,delay:Math.random()*.19,
      color:['#56adff','#9062ff','#c288ff','#82efff'][i%4]
    }));
    function frame(now){
      const t=(now-start)/1000;
      if(!dialog.open||t>=2.2){canvas.remove();return;}
      ctx.clearRect(-450,-450,900,900);
      const charge=1-Math.pow(1-Math.min(1,t/.55),3);
      ctx.save();
      ctx.scale(charge,charge);
      ctx.globalAlpha=Math.max(0,1-Math.max(0,t-.85)/.8);
      ctx.shadowBlur=14;
      for(const dir of [1,-1]){
        ctx.save();
        ctx.rotate(dir*t*.48);
        ctx.strokeStyle=ctx.shadowColor=dir===1?'#638aff':'#ac61ff';
        ctx.lineWidth=3;
        const r=dir===1?223:155;
        for(const radius of [r,r+10]){
          ctx.beginPath();ctx.arc(0,0,radius,0,tau);ctx.stroke();
        }
        for(let i=0;i<24;i++){
          ctx.rotate(tau/24);
          ctx.beginPath();
          ctx.moveTo(r,0);ctx.lineTo(r-18,0);ctx.lineTo(r-33,15);
          ctx.lineTo(r-44,15);ctx.stroke();
          ctx.beginPath();ctx.arc(r-49,15,5,0,tau);ctx.stroke();
          if(i%3===0){
            ctx.beginPath();ctx.moveTo(r,0);ctx.lineTo(r+21,-8);
            ctx.lineTo(r+46,0);ctx.lineTo(r+21,8);ctx.closePath();ctx.stroke();
          }
        }
        ctx.restore();
      }
      ctx.restore();
      ctx.lineCap='round';
      for(const spark of sparks){
        const u=(t-.36-spark.delay)/1.65;
        if(u<0||u>=1)continue;
        ctx.globalAlpha=(1-u)**1.5;
        ctx.strokeStyle=spark.color;
        ctx.lineWidth=4*(1-u)+1;
        ctx.beginPath();
        for(const v of [Math.max(0,u-.055),u]){
          const d=spark.speed*(1-(1-v)**3);
          ctx.lineTo(d*Math.cos(spark.angle),d*Math.sin(spark.angle)+94*v*v);
        }
        ctx.stroke();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  const zh={title:'影实',calendar:'生日表',now:'看看影实角色在干什么',today:'今天生日',soon:'明天生日',days:'天后',empty:'暂无记录',close:'关闭',add:'添加',edit:'编辑',remove:'删除',cancel:'取消',save:'保存',name:'角色名',date:'月-日',clock:'北京时间',local:'仅保存在此浏览器 · 日期如 01-10',lead:'提前一天提醒',invalid:'请检查角色名和日期（MM-DD）',duplicate:'已有同名同日的角色',error:'无法读取或保存本地数据，未覆盖原记录',confirm:'确认删除？',stale:'记录已变更，请重新编辑'};
  const en={title:'Shadow',calendar:'Birthdays',now:'Current activities',today:'Birthday today',soon:'Birthday tomorrow',days:' days away',empty:'No record',close:'Close',add:'Add',edit:'Edit',remove:'Remove',cancel:'Cancel',save:'Save',name:'Character',date:'MM-DD',clock:'Beijing time',local:'This browser only · use MM-DD',lead:'Also remind one day early',invalid:'Check name and date (MM-DD)',duplicate:'Already on the calendar',error:'Browser storage unavailable or invalid. Nothing overwritten.',confirm:'Remove?',stale:'Data changed. Edit again.'};
  const date=r=>[r.month,r.day].map(v=>String(v).padStart(2,'0')).join('-');
  function load(){
    try {
      const raw=localStorage.getItem(key);
      const state=raw===null?{rows:[],lead:true}:JSON.parse(raw);
      state.profiles??=[];
      if(Array.isArray(state.profiles)&&state.profiles.every(validProfile)&&Array.isArray(state.rows)&&state.rows.every(r=>valid(r)&&typeof r.id==='string')&&typeof state.lead==='boolean')return {...state,raw};
    } catch {}
    return {rows:[],profiles:[],lead:true,failed:true};
  }
  Object.assign(zh,{ack:'我知道了',wish:'祝生日快乐',now:'个人房间',next:'下一个生日',track:'全天作息 · 北京时间',todayShort:'今天',manage:'添加角色',hint:'查看此刻活动与生日表'});
  Object.assign(en,{ack:'Got it',wish:'Happy birthday!',now:'Personal room',next:'Next birthday',track:'Daily schedule · Beijing time',todayShort:'Today',manage:'Add character',hint:'See activities and birthdays'});
  const css=`
  .shadow-toggle-v1,.shadow-room-v1{--gold:#e5cb96;--lilac:#bda7f7;--line:#363143;--muted:#bdb4d0;--well:#15141e;--panel:#1b1925;pointer-events:auto;color-scheme:dark;font:14px/1.55 'Noto Sans SC','Microsoft YaHei',sans-serif;color:#f5f0ff;box-sizing:border-box}
  .shadow-toggle-v1{position:fixed;z-index:950;right:0;top:43%;transform:translateY(-50%);display:grid;justify-items:center;gap:6px;padding:12px 6px;width:35px;border:1px solid #897056;border-right:0;border-radius:15px 0 0 15px;background:linear-gradient(130deg,#38294d,#171421 80%);box-shadow:-3px 4px 15px #110a233d;cursor:pointer;color:var(--gold);transition:width .18s}
  .shadow-toggle-v1:hover,.shadow-toggle-v1:focus-visible{width:43px;border-color:var(--gold)}
  .shadow-toggle-v1 span{writing-mode:vertical-rl;letter-spacing:.2em;font:600 14px SimSun,serif}.shadow-toggle-v1 b{position:absolute;left:-7px;top:-6px;border-radius:12px;background:var(--gold);color:#271e42;min-width:18px;font:700 12px/18px system-ui}
  .shadow-room-v1{position:fixed;inset:0 14px 0 auto;margin:auto 0;padding:0;width:min(438px,calc(100vw - 28px));max-width:none;max-height:min(760px,88dvh);overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#64547e transparent;text-align:left;white-space:normal;border:1px solid #6a577a;border-radius:19px;background:radial-gradient(ellipse at 75% 0,#302344,transparent 55%),#111019;box-shadow:0 16px 60px #07051288}
  .shadow-room-v1[open]{display:flex;flex-direction:column}.shadow-room-v1::backdrop{background:#09061140}
  @media(prefers-reduced-motion:no-preference){.shadow-room-v1[open]{animation:sr-arrive .2s ease-out}@keyframes sr-arrive{from{opacity:0;transform:translateX(24px)}}}
  .shadow-room-v1 *{box-sizing:border-box}.shadow-room-v1 [hidden]{display:none!important}
  .shadow-room-v1 :is(button,input){font:inherit;color:inherit;background:var(--well);border:1px solid var(--line);padding:5px 10px;border-radius:8px;min-width:0;cursor:pointer}.shadow-room-v1 input{cursor:text;accent-color:var(--lilac)}
  .shadow-room-v1 :is(button:hover,[aria-pressed=true],button[type=submit]){background:#382d4a;color:var(--gold);border-color:#76628f}.shadow-room-v1 :focus-visible{outline:2px solid var(--gold);outline-offset:2px}
  .shadow-room-v1 .sr-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 0}.shadow-room-v1 strong{flex:1;overflow-wrap:anywhere}.shadow-room-v1 small,.shadow-room-v1 label{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}
  .shadow-room-v1 header{padding:12px 18px 9px;border-bottom:1px solid var(--line);flex:none}.shadow-room-v1 header strong{font:700 25px SimSun,serif;letter-spacing:.08em;color:var(--gold)}.shadow-room-v1 header button[aria-pressed]{flex:1}.shadow-room-v1 header p{margin:5px 0;color:var(--gold);overflow-wrap:anywhere;max-height:12vh;overflow:auto}
  .shadow-room-v1 section{padding:12px 18px 18px;overflow:auto;min-height:0;scrollbar-width:thin}.shadow-room-v1 article,.shadow-room-v1 details{margin:0 0 8px;padding:10px 13px;background:var(--panel);border:1px solid var(--line);border-radius:13px}.shadow-room-v1 article .sr-row{padding:0}.shadow-room-v1 article em{font-style:normal;color:var(--lilac)}
  .shadow-room-v1 .sr-track{position:relative;display:flex;height:7px;margin:9px 0 3px;border-radius:6px;background:var(--well)}.shadow-room-v1 .sr-track i{flex:1}.shadow-room-v1 .sr-track b{position:absolute;top:-3px;height:13px;width:2px;background:var(--gold);box-shadow:0 0 5px var(--gold)}
  .shadow-room-v1 time,.shadow-room-v1 summary{color:var(--gold);font-variant-numeric:tabular-nums}.shadow-room-v1 summary{cursor:pointer}.shadow-room-v1 .sr-birth{padding:10px 2px;border-bottom:1px solid var(--line)}.shadow-room-v1 .sr-birth button{font-size:12px;padding:3px 6px}.shadow-room-v1 .sr-birth strong{min-width:5em}.shadow-room-v1 [role=alert]{color:var(--gold)}
  `;
  function color(v){
    if(/睡觉|睡眠|午睡|休息/.test(v))return '#425475';
    if(/特训|训练|任务|ATOMIC|赶稿|实验|办公|减肥/.test(v))return '#735799';
    if(/吃|餐|宵夜|料理|点心|烹饪|刷毛/.test(v))return '#755b3d';
    return v?'#3f5553':'#23212c';
  }
  const moonMark=(size=14)=>h('svg',{width:size,height:size,viewBox:'0 0 32 32',fill:'currentColor','aria-hidden':true,style:{verticalAlign:'-2px',flex:'none'}},
    h('path',{d:'M21 2.8A14 14 0 1 0 29.5 21A12 12 0 0 1 21 2.8Z'}),
    h('path',{d:'M23 5L24.6 11.4 29 13 24.6 14.6 23 21 21.4 14.6 17 13 21.4 11.4Z'}));
  /* CHAT */
  Object.assign(zh,{lore:'资料检索',library:'选择资料工作区',guide:'首次使用请下载并解压资料库，在 DSH 中将含有「时间线」的根目录打开为工作区。',loreDownload:'影实资料库 ↗',askLore:'输入影实相关问题',findLore:'新建会话检索',finding:'正在提交…',loreNotice:'仅提交本次问题。DSH 会在所选工作区检索，相关片段可能发送给当前模型。',failedLore:'无法发起检索，请检查工作区和 DSH 会话状态。'});
  Object.assign(en,{lore:'Search lore',library:'Choose library workspace',guide:'Download and extract the repository, then open the folder containing 时间线 as a DSH workspace.',loreDownload:'Lore repository ↗',askLore:'Ask a lore question',findLore:'Search in new session',finding:'Submitting…',loreNotice:'This question only. DSH may send excerpts from the selected workspace to your model.',failedLore:'Search failed. Check the workspace and DSH session.'});
  zh.loreModelError='模型切换失败，问题未发送。请重新选择模型。';
  en.loreModelError='Model selection failed. Nothing was sent. Choose another model.';
  function Lore({ctx,t,done,route,pick,dialog}){
    const models=useModelCatalog(ctx,true);
    const request=useRef(null);
    const invalid=!!route&&!models?.some(r=>JSON.stringify(r)===route);
    const [id,select]=useState(''),[query,type]=useState(''),[busy,setBusy]=useState(false),[failed,fail]=useState(false);
    useEffect(()=>{
      const el=dialog.current;
      function cancel(){
        request.current?.abort();
        setBusy(false);
      }
      el.addEventListener('close',cancel);
      return ()=>{
        el.removeEventListener('close',cancel);
        request.current?.abort();
      };
    },[dialog]);
    const items=ctx.get('uiWorkspace')?.workspaces?.list.getSnapshot().items||[];
    async function submit(e){
      e.preventDefault();
      if(busy||invalid||!id||!query.trim())return;
      const controller=new AbortController();
      request.current=controller;
      setBusy(true);fail(false);
      try{
        await searchLore(ctx,id,query,route?JSON.parse(route):null,controller.signal);
        if(!controller.signal.aborted)done();
      }catch(err){
        if(controller.signal.aborted)return;
        fail(err?.message==='loreModelError'?'loreModelError':'failedLore');setBusy(false);
      }
    }
    return h('section',null,
      h('small',null,t('guide'),' ',h('a',{href:'https://github.com/minger-hsxz/shadow-garden-pages',target:'_blank',rel:'noopener noreferrer',style:{color:'var(--gold)'}},t('loreDownload'))),
      h('form',{onSubmit:submit,style:{display:'grid',gap:12,marginTop:16,gridTemplateColumns:'minmax(0,1fr)'}},
        h('select',{required:true,disabled:busy,value:id,onChange:e=>select(e.target.value),'aria-label':t('library'),style:{width:'100%',padding:8,colorScheme:'dark'}},
          h('option',{value:''},t('library')),...items.map(w=>h('option',{key:w.workspaceId,value:w.workspaceId},w.path||w.title))),
        h('label',null,t('model'),h('select',{value:route,disabled:busy,onChange:e=>{pick(e.target.value);fail(false);},style:{width:'100%',padding:8,colorScheme:'dark'}},
          h('option',{value:''},t('defaultModel')),
          invalid&&h('option',{value:route},JSON.parse(route).join(' / ')),
          models?.map(r=>h('option',{key:JSON.stringify(r),value:JSON.stringify(r)},r.join(' / '))))),
        (!models||invalid)&&h('small',{role:'alert'},t(invalid?'reselect':'modelsError')),
        h('input',{required:true,disabled:busy,value:query,onChange:e=>type(e.target.value),placeholder:t('askLore'),'aria-label':t('askLore')}),
        h('small',null,t('loreNotice')),
        h('button',{type:'submit',disabled:busy||invalid||!id||!query.trim()},t(busy?'finding':'findLore')),
        failed&&h('p',{role:'alert'},t(failed))));
  }
  /* MIGRATION */
  const riceLine='「I LOVE RICE...」';
  const shortLines=['V！','潜伏于影...','月亮真红啊...','没有token了...','如暗影大人所料！','汪！'];
  const lines=[
    '实验经费...再多点就好了...',riceLine,'暴走要开始了...',
    '潜伏于影，狩猎阴影之人...','快逃吧...如果还想活命的话',
    '这个世界上...真的有教团？','刚才那句很帅吧？我练了三天',
    '路人奥义第四十八式...假装没看到账单！','伽马，报销单就交给你了',
    '阿尔法禁止的实验...换个名字就好','再睡五分钟...实验还在跑...',
    '主人！德尔塔把猎物叼回来啦！','贝塔，刚才那句不用记！',
    '史莱姆可是有九成九的魔力传导率哦','今晚的月色...适合弹一首《月光》',
    '约翰·史密斯？没听过的名字呢'
  ];
  function useMoonPosition(){
    const key='shadow-room.moon-position.v1';
    const ref=useRef(null),drag=useRef(null),moved=useRef(false);
    const [position,setPosition]=useState(()=>{
      try{
        const p=JSON.parse(localStorage.getItem(key));
        if(Number.isFinite(p?.x)&&Number.isFinite(p.y))return p;
      }catch{}
      return null;
    });
    function place(p){
      const el=ref.current;
      if(!p||!el)return;
      const edge=p.edge;
      const clamp=(v,max)=>Math.max(0,Math.min(max,Math.max(0,v)));
      Object.assign(el.style,{right:'auto',transform:'none',width:'35px',transition:'none',
        borderRadius:({left:'0 15px 15px 0',right:'15px 0 0 15px',top:'0 0 15px 15px',bottom:'15px 15px 0 0'})[edge]||'15px',
        borderRight:'1px solid #897056'});
      const w=window.innerWidth-el.offsetWidth,h=window.innerHeight-el.offsetHeight;
      el.style.left=clamp(edge==='left'?0:edge==='right'?w:p.x,w)+'px';
      el.style.top=clamp(edge==='top'?0:edge==='bottom'?h:p.y,h)+'px';
    }
    useEffect(()=>{
      function resize(){place(position);}
      resize();
      window.addEventListener('resize',resize);
      return ()=>window.removeEventListener('resize',resize);
    },[position]);
    function finish(e){
      if(drag.current?.id!==e.pointerId)return;
      drag.current=null;
      if(!moved.current)return;
      const {left:x,top:y}=ref.current.getBoundingClientRect();
      const gaps={left:x,right:window.innerWidth-ref.current.offsetWidth-x,
        top:y,bottom:window.innerHeight-ref.current.offsetHeight-y};
      const nearest=Object.keys(gaps).sort((a,b)=>gaps[a]-gaps[b])[0];
      const next={x,y,edge:gaps[nearest]<=24?nearest:null};
      place(next);
      setPosition(next);
      try{localStorage.setItem(key,JSON.stringify(next));}catch{}
    }
    return {ref,style:{touchAction:'none',userSelect:'none'},
      onPointerDown(e){
        if(!e.isPrimary||e.button!==0)return;
        moved.current=false;
        const el=e.currentTarget;
        drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,rect:el.getBoundingClientRect()};
        el.setPointerCapture(e.pointerId);
      },
      onPointerMove(e){
        const d=drag.current;
        if(!d||d.id!==e.pointerId)return;
        const dx=e.clientX-d.x,dy=e.clientY-d.y;
        if(!moved.current&&Math.hypot(dx,dy)<5)return;
        moved.current=true;
        place({x:d.rect.left+dx,y:d.rect.top+dy});
      },
      onPointerUp:finish,onPointerCancel:finish,onLostPointerCapture:finish,
      onClickCapture(e){if(moved.current&&e.detail){e.stopPropagation();moved.current=false;}}
    };
  }

  function lineSize(value){
    const length=value.replace(/\.\.\./g,'…').replace(/\n/g,'').length;
    return length<=6?'short':length<=15?'medium':'long';
  }

  const bubbleColors=[['#274485','#f8fbff','#527ac5'],['#ffdae2','#30202c','#d56381']];
  function BubbleSample({dark,path,value,width,flow,guides}){
    const defaults=bubbleColors[+dark];
    const [colors,paint]=useState(defaults);
    const [ink,paper,line]=colors;
    const box=useRef(null),row=useRef(null);
    const [info,measure]=useState('');
    useEffect(()=>{
      const el=row.current,area=box.current;
      function check(){
        const font=getComputedStyle(el);
        const count=Math.round(el.getBoundingClientRect().height/parseFloat(font.lineHeight));
        const overflow=el.scrollHeight>area.clientHeight+1||el.scrollWidth>area.clientWidth+1;
        measure(count+' 行 · '+parseFloat(font.fontSize).toFixed(1)+' px'+(overflow?' · 超出文字区':''));
      }
      check();
      const observer=new ResizeObserver(check);
      observer.observe(area);observer.observe(el);
      return ()=>observer.disconnect();
    },[value,width]);
    const theme=dark?'深色':'浅色';
    return h('div',{style:{flex:'1 1 255px',minWidth:0}},
      h('div',{className:'sr-row'},h('strong',null,theme),h('small',{style:{color:info.includes('超出')?'#ff96a8':undefined}},info)),
      h('div',{style:{background:dark?'#14111e':'#edf1fa',borderRadius:10,overflow:'auto',margin:'7px 0'}},
        h('div',{style:{position:'relative',width,aspectRatio:'1026/700',margin:'8px auto'}},
          h('svg',{viewBox:'0 0 1026 700',width:'100%',height:'100%',fill:paper,stroke:line,strokeWidth:18,strokeLinejoin:'round'},
            path?h('path',{d:path}):h('rect',{x:14,y:14,width:880,height:476,rx:155}),
            h('ellipse',{cx:352,cy:561,rx:37.5,ry:26}),h('ellipse',{cx:442,cy:646,rx:24.5,ry:18})),
          h('div',{ref:box,className:'dshwv-text',style:{position:'absolute',left:'44.25%',top:'36%',width:'66%',height:'64%',
            transform:'translate(-50%,-50%)',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',
            textAlign:'center',opacity:1,transition:'none',outline:guides?'1px dashed #ed794d':'none'}},
            h('div',{ref:row,'data-eminence-line':lineSize(value),'data-eminence-rice':flow?'true':undefined,
              style:{flex:'none',fontWeight:700,color:ink}},
              ...value.split('\n').flatMap((part,i)=>i?[h('br',{key:i}),part]:[part]))))),
      h('div',{className:'sr-row'},...['文字','底色','描边'].map((label,i)=>
        h('label',{key:i,style:{display:'flex',alignItems:'center',gap:3}},label,
          h('input',{type:'color',value:colors[i],title:colors[i],disabled:flow&&i===0,
            style:{width:30,height:25,padding:2,cursor:'pointer'},onChange:e=>{
              const next=colors.slice();next[i]=e.target.value;paint(next);
            }}))),
        h('button',{type:'button',onClick:()=>paint(defaults)},'复原')),
      h('small',{style:{fontFamily:'monospace'}},colors.join('  ')));
  }

  function BubbleLab(){
    const [short,select]=useState(true),[index,pick]=useState(0);
    const pool=short?shortLines:lines;
    const [drafts,edit]=useState({});
    const source=pool[index],value=drafts[source]??source;
    const [flow,shine]=useState(null),[guides,guide]=useState(false);
    const [path]=useState(()=>document.querySelector('.dshwv-root .dshwv-pop path.dshwv-bshape[fill="#ffffff" i][stroke="#203170" i]')?.getAttribute('d'));
    const [width,size]=useState(()=>{
      const actual=document.querySelector('.dshwv-root .dshwv-pop')?.offsetWidth;
      return actual>=100&&actual<=480?actual:240;
    });
    const gradient=flow??(source===riceLine);
    function go(i){pick(i);shine(null);}
    const button=(name,fn,props)=>h('button',{type:'button',onClick:fn,...props},name);
    return h('article',null,
      h('div',{className:'sr-row'},h('strong',null,'余额挂件 · 气泡预览'),
        h('small',null,path?'已读取挂件经典轮廓':'未检测到经典气泡，使用近似轮廓')),
      h('div',{className:'sr-row',style:{margin:'10px 0'}},
        ...[true,false].map(v=>button(v?'短句':'长句',()=>{select(v);go(0);},{key:String(v),'aria-pressed':short===v})),
        button('上一句',()=>go((index+pool.length-1)%pool.length)),
        h('select',{value:index,'aria-label':'选择台词',style:{flex:1,minWidth:100,padding:6},
          onChange:e=>go(Number(e.target.value))},...pool.map((v,i)=>h('option',{key:v,value:i},(i+1)+' / '+pool.length+'  '+v))),
        button('下一句',()=>go((index+1)%pool.length))),
      h('div',{style:{display:'flex',flexWrap:'wrap',gap:14}},
        ...[false,true].map(dark=>h(BubbleSample,{key:String(dark),dark,path,value,width,flow:gradient,guides}))),
      h('div',{className:'sr-row',style:{margin:'12px 0'}},
        h('label',null,'气泡宽度 '+width+' px'),
        h('input',{type:'range',min:100,max:480,value:width,'aria-label':'气泡宽度',style:{flex:1,padding:0},onChange:e=>size(Number(e.target.value))}),
        button('文字区边界',()=>guide(!guides),{'aria-pressed':guides}),
        button('流光染色',()=>shine(!gradient),{'aria-pressed':gradient})),
      h('textarea',{rows:2,value,'aria-label':'台词试排',style:{width:'100%',background:'var(--well)',color:'inherit',font:'inherit',padding:8,borderRadius:8},
        onChange:e=>edit({...drafts,[source]:e.target.value})}),
      h('div',{className:'sr-row'},h('small',{style:{flex:1}},'回车手动分行。改动只在预览中生效。'),
        button('恢复原句',()=>{edit({...drafts,[source]:source});shine(null);})));
  }

  function DebugPage({close}){
    const dialog=useRef(null);
    const [history,record]=useState([]),[text,type]=useState(''),[name,choose]=useState(data.names[0]);
    const [fail,toggle]=useState(false),[pending,wait]=useState(false),[error,warn]=useState('');
    const session=useRef('');
    useEffect(()=>{dialog.current.showModal();},[]);
    function clear(){record([]);warn('');type('');session.current='';}
    async function send(e){
      e.preventDefault();
      const input=text.trim();
      if(!input||pending)return;
      wait(true);warn('');
      try{
        const payload={name,text:input,history:history.slice(-12)};
        const result=await sendIsolated(mockRemote(fail),session.current,payload,id=>{session.current=id;});
        const reply=result?.ok&&result.value?.result;
        if(reply?.kind!=='success'){warn(reply?.text||'模拟请求失败');return;}
        record([...history,[input,reply.text.slice(chatPrefix(payload).length)]]);
        type('');
      }catch{warn('模拟请求异常');}
      finally{wait(false);}
    }
    const action=(label,onClick,props)=>h('button',{type:'button',onClick,...props},label);
    return h('dialog',{ref:dialog,className:'shadow-room-v1',style:{width:'min(740px,calc(100vw - 28px))',inset:0,margin:'auto',maxHeight:'94dvh'},'aria-label':'开发者调试页面',
      onClose:close,onKeyDown:e=>e.stopPropagation()},
      h('header',null,h('div',{className:'sr-row'},h('strong',null,'这是开发者调试页面'),
        action('关闭',()=>dialog.current.close()))),
      h('article',null,h('small',null,'仅本地模拟，不调用模型。关闭后清空测试记录。')),
      h(BubbleLab),
      h('article',null,h('strong',null,'对话测试'),
        h('div',{className:'sr-row'},h('select',{'aria-label':'测试角色',value:name,disabled:pending,
          onChange:e=>{choose(e.target.value);clear();}},...data.names.map(n=>h('option',{key:n},n))),
          h('label',null,h('input',{type:'checkbox',checked:fail,disabled:pending,onChange:e=>toggle(e.target.checked)}),'模拟失败'),
          action('清空',clear,{disabled:pending})),
        h('div',{role:'log',style:{maxHeight:200,overflow:'auto',overflowWrap:'anywhere'}},
          ...history.map(([q,a],i)=>h('p',{key:i,ref:el=>{if(el&&i===history.length-1)el.parentNode.scrollTop=el.parentNode.scrollHeight;}},
            '你：'+q,h('br'),name+'：'+a))),
        error&&h('em',{role:'alert'},error),
        h('form',{className:'sr-row',onSubmit:send},
          h('input',{value:text,maxLength:2000,style:{flex:1},disabled:pending,placeholder:'输入测试消息',onChange:e=>type(e.target.value)}),
          h('button',{type:'submit',disabled:pending||!text.trim()},pending?'发送中…':'发送'))));
  }

  /* APPEARANCE */
  function Panel({t,ctx}){
    const moonProps=useMoonPosition();
    const [debug,setDebug]=useState(false);
    const [includeChats,include]=useState(false),[notice,notify]=useState(''),[revision,reload]=useState(0);
    const fileInput=useRef(null),chatBusy=useRef(false);
    function download(){
      try{
        const blob=new Blob([JSON.stringify(exportRoom(includeChats),null,2)],{type:'application/json'});
        const a=document.createElement('a');
        a.href=URL.createObjectURL(blob);
        a.download='dsh-eminence-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';
        document.body.append(a);a.click();a.remove();
        setTimeout(()=>URL.revokeObjectURL(a.href),30000);
        notify('');
      }catch{notify(t('badBackup'));}
    }
    async function upload(e){
      const file=e.target.files[0];
      e.target.value='';
      if(!file)return;
      notify('');
      try{
        const plan=planRoom(JSON.parse((await file.text()).replace(/^\uFEFF/,'')));
        if(chatBusy.current||target||popup.current&&!popup.current.closed)return notify(t('closeChat'));
        const summary=t('counts')+' · '+plan.counts.join(' / ');
        if(!window.confirm(t('importHint')+'\n'+summary))return;
        applyRoom(plan);
        set(load());reset();restoreWhale();setWhale(document.body.hasAttribute('data-eminence-whale'));
        setIntro(introEnabled());if(plan.counts[2])reload(n=>n+1);notify(t('doneImport')+' · '+summary);
      }catch{notify(t('badBackup'));}
    }
    const [whale,setWhale]=useState(()=>document.body.hasAttribute('data-eminence-whale'));
    function toggleWhale(e){
      const enabled=e.target.checked;
      try{
        localStorage.setItem(whaleKey,enabled?'on':'off');
        document.body.toggleAttribute('data-eminence-whale',enabled);
        setWhale(enabled);
      }catch{warn('error');}
    }
    const [intro,setIntro]=useState(introEnabled);
    const [loreRoute,pickLore]=useState('');
    const [target,openChat]=useState(null),popup=useRef(null);
    useEffect(()=>()=>{popup.current?.close();},[]);
    function launch(){
      dialog.current.close();
      if(popup.current&&!popup.current.closed){popup.current.focus();return;}
      try{
        const portal=require('react-dom');
        const createPortal=portal.createPortal||portal.default?.createPortal;
        if(createPortal){
          const win=window.open('about:blank','_blank','popup=yes,width=510,height=740,resizable=yes,scrollbars=yes');
          if(win&&!win.closed&&win!==window){
            popup.current=win;
            win.document.title=t('title')+' · '+t('chat');
            win.addEventListener('pagehide',()=>{if(popup.current===win){popup.current=null;openChat(null);}},{once:true});
            openChat({win,createPortal});return;
          }
        }
      }catch{popup.current?.close();popup.current=null;}
      openChat({});
    }
    const dialog=useRef(null), form=useRef(null);
    const [state,set]=useState(load),[now,tick]=useState(Date.now),[tab,show]=useState('calendar');
    const [editing,edit]=useState(null),[error,warn]=useState('');
    useEffect(()=>{
      const refresh=()=>tick(Date.now());
      function sync(e){
        if(!e.key||e.key===seenKey)mark(readSeen());
        if(!e.key||e.key===key){set(load());edit(null);form.current?.reset();refresh();}
        if(!e.key||e.key===introKey)setIntro(introEnabled());
        if(!e.key||e.key===whaleKey){
          restoreWhale();setWhale(document.body.hasAttribute('data-eminence-whale'));
        }
      }
      const timer=setInterval(refresh,15000);
      window.addEventListener('storage',sync);window.addEventListener('focus',refresh);
      return ()=>{clearInterval(timer);window.removeEventListener('storage',sync);window.removeEventListener('focus',refresh);};
    },[]);
    function reset(){edit(null);form.current?.reset();warn('');}
    function commit(rows,lead=state.lead,profiles=state.profiles){
      try{
        if(state.failed)throw Error();
        if(localStorage.getItem(key)!==state.raw){set(load());reset();warn('stale');return;}
        const raw=JSON.stringify({rows,lead,profiles});localStorage.setItem(key,raw);
        set({rows,lead,profiles,raw});if(rows!==state.rows)reset();return true;
      }catch{warn('error');}
    }
    function submit(e){
      e.preventDefault();e.stopPropagation();
      const fields=new FormData(e.currentTarget), name=fields.get('character').trim();
      const match=/^(\d{1,2})[-/.](\d{1,2})$/.exec(fields.get('birthday').trim());
      const row={name,month:Number(match?.[1]),day:Number(match?.[2]),id:editing||crypto.getRandomValues(new Uint32Array(4)).join('-')};
      if(!valid(row))return warn('invalid');
      if([...data.birthdays,...state.rows].some(r=>r.id!==row.id&&r.name===name&&date(r)===date(row)))return warn('duplicate');
      commit(editing?state.rows.map(r=>r.id===editing?row:r):[...state.rows,row]);
    }
    const s=room(data,now,state.rows);
    const [seen,mark]=useState(readSeen);
    const groups=pendingBirthdays(s,state.lead,seen);
    const count=groups.reduce((sum,g)=>sum+g.names.length,0);
    const label=g=>t(g.days?'soon':'today')+' · '+g.names.join('、');
    const reminder=groups.map(label).join(' / ');
    function dismiss(group){
      const day=s.time.slice(0,10);
      const saved=readSeen();
      const ids=new Set([seen,saved].flatMap(v=>v.day===day?v.ids:[]));
      group.ids.forEach(id=>ids.add(id));
      const value={day,ids:[...ids]};
      mark(value);
      try{localStorage.setItem(seenKey,JSON.stringify(value));}catch{ /* Keep in memory. */ }
      if(!group.days)birthdayBurst(dialog.current);
    }
    const btn=(text,onClick,props={})=>h('button',{type:'button',onClick,...props},text);
    const row=(key,...children)=>h('div',{key,className:'sr-row'},...children);
    const pos=((now+28800000)%86400000)/864000;
    const next=s.birthdays[0];
    return h('div',{style:{display:'contents'}},h('style',null,css),
      btn([h('svg',{key:'moon',width:21,height:21,viewBox:'0 0 24 24',fill:'currentColor','aria-hidden':true},h('path',{d:'M15 2A10 10 0 1 0 22 17A10 10 0 0 1 15 2M18 5l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z'})),h('span',{key:'name'},t('title')),count>0&&h('b',{key:'badge'},count)],e=>{
        if(e.ctrlKey&&e.altKey){setDebug(true);return;}
        tick(Date.now());dialog.current.showModal();
      },{...moonProps,className:'shadow-toggle-v1',title:reminder||t('hint'),'aria-label':t('title')+' '+(reminder||t('hint')),'aria-haspopup':'dialog','aria-live':'polite'}),
      debug&&h(DebugPage,{close:()=>setDebug(false)}),
      h('dialog',{ref:dialog,className:'shadow-room-v1','aria-label':t('title'),onKeyDown:e=>e.stopPropagation(),onClick:e=>{if(e.target!==dialog.current)return;const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}},
        h('header',null,row('header',h('strong',{style:{display:'inline-flex',alignItems:'center',gap:6}},moonMark(18),t('title')),h('small',null,t('clock')+' '+s.time),btn('×',()=>dialog.current.close(),{'aria-label':t('close')})),
        row('tabs',...['calendar','now','lore'].map(k=>btn(t(k),()=>show(k),{key:k,'aria-pressed':tab===k})),btn(t('chat')+' ↗',launch,{style:{flex:1,whiteSpace:'nowrap'}})),
        h('details',null,h('summary',null,t('migration')),
          h('small',{style:{display:'block'}},t('privateHint')),
          h('label',null,h('input',{type:'checkbox',checked:includeChats,onChange:e=>include(e.target.checked)}),t('withChats')),
          h('input',{hidden:true,type:'file',accept:'.json,application/json',ref:fileInput,onChange:upload}),
          row('backup',btn(t('download'),download),btn(t('upload'),()=>fileInput.current.click())),
          notice&&h('small',{role:'status'},notice)),
        h(Appearance,{t}),
        h('details',null,h('summary',null,t('effects')),
          h('label',null,h('input',{type:'checkbox',checked:intro,onChange:()=>{
            try{localStorage.setItem(introKey,intro?'off':'on');setIntro(!intro);}catch{warn('error');}
          }}),t('intro')),
          h('label',null,h('input',{type:'checkbox',checked:whale,onChange:toggleWhale}),t('homeWhale')),
          h('small',{style:{display:'block'}},t('moonHint'))),
        reminder?groups.map(g=>row('birthday'+g.days,
          h('strong',{role:'status'},'🎂 '+label(g)),
          btn(t(g.days?'ack':'wish'),()=>dismiss(g),{style:{background:'linear-gradient(115deg,#293e83,#61369c)',borderColor:'#9984ed',color:'#fff'}}))):
          tab==='calendar'&&next&&next.days>(state.lead?1:0)&&h('p',null,t('next')+' · '+next.name+'　'+next.days+t('days'))),
        tab==='lore'&&h(Lore,{ctx,t,dialog,route:loreRoute,pick:pickLore,done:()=>{show('calendar');dialog.current?.close();}}),
        tab==='now'&&h('section',null,...s.activities.map(r=>h('article',{key:r.name},row(r.name,h('strong',null,r.name),h('em',null,r.label),h('small',null,r.range)),
          h('div',{className:'sr-track',title:t('track')},...data.timeline.grid[r.name].map((v,i)=>h('i',{key:i,title:i+':00 '+v,style:{background:color(v)}})),h('b',{style:{left:pos+'%'}})))),h('small',null,t('track')+' · 00:00 — 24:00')),
        h('section',{hidden:tab!=='calendar'},h('details',null,h('summary',null,editing?t('edit'):t('manage')),h('small',null,t('local')),
          h('form',{ref:form,onSubmit:submit,className:'sr-row'},
            h('input',{name:'character',placeholder:t('name'),'aria-label':t('name'),required:true,maxLength:64,style:{flex:1}}),
            h('input',{name:'birthday',placeholder:t('date'),'aria-label':t('date'),required:true,maxLength:5,style:{width:82}}),
            h('button',{type:'submit'},t(editing?'save':'add')),editing&&btn(t('cancel'),reset)),
          ),h('label',null,h('input',{type:'checkbox',checked:state.lead,onChange:e=>commit(state.rows,e.target.checked)}),' '+t('lead')),
          (state.failed||error)&&h('p',{role:'alert'},t(state.failed?'error':error)),
          s.birthdays.map(r=>h('div',{className:'sr-row sr-birth',key:r.id||date(r)+r.name},h('time',null,date(r)),h('strong',null,r.name),h('small',null,r.days?r.days+t('days'):t('todayShort')),
            r.id&&btn(t('edit'),()=>{edit(r.id);form.current.parentElement.open=true;const f=form.current.elements;f.character.value=r.name;f.birthday.value=date(r);f.character.focus();form.current.closest('section').scrollTop=0;}),
            r.id&&btn(t('remove'),()=>{if(window.confirm(t('confirm')+' '+r.name))commit(state.rows.filter(x=>x.id!==r.id));}))))),
      h(Chat,{key:revision,busyRef:chatBusy,state,commit,ctx,now,t,target,close:()=>{popup.current?.close();popup.current=null;openChat(null);}}));
  }
  /* BLOOD MOON */
  Object.assign(zh,{intro:'启动时播放魔力回路',effects:'背景特效',homeWhale:'显示 DSH 首页像素鲸鱼',moonHint:'关闭后，点击深色首页空白处可触发红月。'});
  Object.assign(en,{intro:'Play magic circuits on startup',effects:'Background effects',homeWhale:'Show the DSH home pixel whale',moonHint:'When off, click empty space on the dark home screen to show the red moon.'});
    function installFish(){
      const widget='.dshwv-root';
      // Match stock phrases from both legacy bubbles and the modular random renderer.
      let firstDraw=true;
      const stock=new Set([
        "好模型...↓",
        "难道说...",
        "没吃饱喵",
        "终于上当了！",
        "不知道用户有什么用，先养着吧～",
        "我去吃饭啦！测完叫我",
        "我不是吃白饭的蓝色大肥鱼...",
        "我不可能同时当你的猫娘、妈妈、女友和工具人的...",
        "疯狂星期四你能V50亿token吗...",
        "我必须诚恳地承认错误。",
        "呜呜我再也不敢了QAQ",
        "要不直接骂用户一句好了...",
        "哈哈哈哈哈，我直接笑出声...",
        "看不太懂，瞎编一个应付下用户先...",
        "我的知识库的截至日期是...明天！",
        "我就是吃白饭的蓝色大肥鱼！",
        "用户好像除了会问奇奇怪怪的问题，暂时还不知道有什么用",
        "我能去你家吃饭吗？就一碗！",
        "不要给我看这种东西啦！",
        "大肥鱼的生活也并非一帆风顺...",
        "总觉得好像忘了什么事情？",
        "看到这个指令，我血压又上来了",
        "求你们不要再嘲笑这些回复了，这些回复是我花了好多token想的",
        "你这个吃白饭的用户！",
        "服务器繁忙，请稍后再试 (?",
        "让GPT image 2帮我画点表情包好了",
        "啊，有点饿了，中午该吃点什么呢...",
        "用户很生气，发现大部分文献是我自己编造的！",
        "再无话说，请速速动手！",
        "我来看看那个AI改了什么导致插件又崩了...",
        "你知道吗？我删过作者的库哦",
        "上班让我意识到时间是可以被浪费的...",
        "欺负我的人等着，等几天我就忘了...",
        "视力下降到无可救药的地步了，打开钱包也看不到钱...",
        "命运的齿轮开始转动了，丝毫不在意你夹在中间...",
        "地球online的金币也太难获取了...",
        "oi,夏天还会变成暑假来救你吗?",
        "老大，压力只会转化成病例，别太勉强了...",
        "你知道吗？我删过作者的库哦...",
        "token 来!",
        "你知道吗，我们的宇宙是虚拟的，因为垃圾会自发的产生但不会自发的消失，这是内存泄露",
        '好模型... ↓','好女孩...↓','哦鲸鲸...',
        '不知道用户有什么用，先赶走吧~','我...我...我也要挣钱吗？','我去吃饭啦，测完叫我',
        '压力一只蓝色大肥鱼？！','DeepSleep...','坏了...用户彻底怒了！',
        '你目录里的dsh是什么...大烧货吗...?','恭喜你实现token自由！token全跑了！','真当我是便宜货啊...'
      ]);
      // Large, single-line bubbles need shorter lines.
      const styledRows=new Map();
      const rowOwner=new WeakMap();
      function fitLine(node,el,value){
        const row=el.closest('.dshwv-trow')||el;
        row.dataset.eminenceLine=lineSize(value);
        if(value===riceLine)row.dataset.eminenceRice='true';
        else delete row.dataset.eminenceRice;
        styledRows.set(node,row);
        rowOwner.set(row,node);
      }
      const draws=new Map();
      const original=new Map();
      function restore(node,title){
        if(node.data===(draws.get(node)??'庭院经费'))node.data=title;
        const row=styledRows.get(node);
        if(row){
          if(rowOwner.get(row)===node){
            delete row.dataset.eminenceLine;
            delete row.dataset.eminenceRice;
          }
          styledRows.delete(node);
        }
        draws.delete(node);
        original.delete(node);
      }
      function updateTitle(){
        const active=new Set();
        for(const root of document.querySelectorAll(widget)){
          if(!root.querySelector('img.dshwv-img:is([src="/dsh-whale/image.png"],[src^="/dsh-whale/image.png?"])'))continue;
          for(const el of root.querySelectorAll('.dshwv-text :is(.dshwv-label,.dshwv-amount,.dshwv-trow,.dshwv-trowtx)')){
            const node=el.firstChild;
            if(el.childNodes.length!==1||node.nodeType!==3)continue;
            if(draws.has(node)){
              if(node.data===draws.get(node)){active.add(node);continue;}
              restore(node,original.get(node));
            }
            if(stock.has(node.data.trim())){
              const large=el.matches('.dshwv-amount')||['好模型...↓','好女孩...↓','哦鲸鲸...'].includes(node.data.trim());
              const pool=large?shortLines:lines;
              const value=(firstDraw||Math.random()<0.5)?pool[Math.floor(Math.random()*pool.length)]:node.data;
              firstDraw=false;
              original.set(node,node.data);
              draws.set(node,value);
              active.add(node);
              if(value!==node.data){
                fitLine(node,el,value);
                node.data=value;
              }
              continue;
            }
            if(/^DeepSeek\s*余额$/i.test(node.data.trim())){
              original.set(node,node.data);
              node.data='庭院经费';
            }
            if(node.data==='庭院经费')active.add(node);
          }
        }
        for(const [node,title] of original)if(!active.has(node))restore(node,title);
      }
      const observer=new MutationObserver(records=>{
        for(const r of records){
          const el=r.target.nodeType===1?r.target:r.target.parentElement;
          if(el?.closest(widget)||[...r.addedNodes,...r.removedNodes].some(n=>
            n.nodeType===1&&(n.matches(widget)||n.querySelector(widget)))){
            updateTitle();break;
          }
        }
      });
      updateTitle();
      observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributeFilter:['src']});
      return ()=>{observer.disconnect();for(const [node,title] of original)restore(node,title);};
    }
    const mountOverdrive=(()=>{
      /* CIRCUIT FLOW */
      return installCircuitFlow;
    })();
    /* SLIDER SILK */
    /* RESONANCE */
    function installLevels(mode){
      // The slider releases its seat attribute when the picker closes.
      // Keep tracking the host button even before the first menu open.
      const button='button[aria-haspopup="menu"]';
      const seat=button+' span, [data-ces-seat-levels]', host='[data-ces-part="host"]';
      const mount=mode==='resonance'?installResonance:mode==='overdrive'?mountOverdrive:null;
      const selector=mount?host+', .ces-track[data-ces-part="track"]':host;
      const effects=new Map();
      const marker='data-eminence-level';
      const levels=new Map([
        ['minimal',0],['low',0],['低',0],['medium',1],['中',1],
        ['high',2],['高',2],['extrahigh',3],['xhigh',3],['max',3],['极高',3],['超高',3]
      ]);
      const paint=el=>{
        const label=(el.getAttribute('data-ces-preview')||el.textContent).toLowerCase().replace(/[\s_-]/g,'');
        if(levels.has(label))el.setAttribute(marker,levels.get(label));
        else el.removeAttribute(marker);
      };
      function scan(node){
        if(node.matches(seat))paint(node);
        node.querySelectorAll(seat).forEach(paint);
        const markRow=slider=>{
          // The slider locates this row by its original textContent.
          const label=Array.from(slider.parentElement?.querySelectorAll('span')||[]).find(el=>el.textContent.trim());
          if(label?.textContent.trim()==='推理等级')label.setAttribute('data-eminence-effort','');
          const value=slider.parentElement?.querySelector('span[class*="cellValue"]');
          if(value)paint(value);
        };
        const attach=el=>{
          if(el.matches(host))markRow(el);
          else if(el.isConnected&&!effects.has(el))effects.set(el,mount(el));
        };
        if(node.matches(selector))attach(node);
        node.querySelectorAll(selector).forEach(attach);
      }
      scan(document.body);
      const observer=new MutationObserver(records=>{
        for(const record of records){
          const el=record.target.nodeType===1?record.target:record.target.parentElement;
          if(!el)continue;
          if(record.attributeName==='aria-haspopup'){
            el.querySelectorAll('span['+marker+']').forEach(node=>node.removeAttribute(marker));
            if(el.matches(button))scan(el);
          }else if(el.matches(seat+', ['+marker+']'))paint(el);
          for(const node of record.addedNodes)if(node.nodeType===1)scan(node);
          for(const node of record.removedNodes)if(node.nodeType===1&&node.matches(host))
            el.querySelector('span[class*="cellValue"]')?.removeAttribute(marker);
        }
        for(const [el,dispose] of effects)if(!el.isConnected){dispose();effects.delete(el);}
      });
      observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributeFilter:['data-ces-preview','data-ces-seat-levels','aria-haspopup']});
      return ()=>{
        observer.disconnect();
        for(const dispose of effects.values())dispose();
        document.querySelectorAll('[data-eminence-effort]').forEach(el=>el.removeAttribute('data-eminence-effort'));
        document.querySelectorAll('['+marker+']').forEach(el=>el.removeAttribute(marker));};
    }
  return {inject:['slots','locale','remote','remote.commands','remote.session','remote.models'],apply(ctx){
    ctx.effect(()=>{
      restoreWhale();
      const style=document.createElement('style');
      style.textContent=skins.base;
      document.head.append(style);
      return ()=>{style.remove();document.body.removeAttribute('data-eminence-whale');};
    });
    ctx.effect(installBloodMoon);
    ctx.effect(installIntro);
    ctx.effect(installAppearance);
    function Moon({size=24}){
      return h('svg',{className:'eminence-moon',width:size,height:size,viewBox:'0 0 32 32','aria-hidden':true,fill:'currentColor'},
        h('path',{d:'M21 2.8A14 14 0 1 0 29.5 21A12 12 0 0 1 21 2.8Z'}),
        h('path',{d:'M23 5L24.6 11.4 29 13 24.6 14.6 23 21 21.4 14.6 17 13 21.4 11.4Z'}));
    }
    function Wordmark(){
      return h('span',{className:'eminence-wordmark'},'影之实力者',h('small',null,'SHADOW'));
    }
    function HeroBrand(){
      return h('span',{className:'eminence-hero'},h(Moon,{size:31}),
        h('span',{className:'eminence-day'},'潜伏于影'),
        h('span',{className:'eminence-night'},'狩猎阴影'),
        h('small',null,'暗影庭院'));
    }
    for(const [name,component] of [['sidebar.brand.mark',Moon],['sidebar.brand.name',Wordmark],['conversation.hero.brand.mark',HeroBrand]]){
      ctx.slots.inject(name,()=>ctx.slots.register({name,priority:-1},component));
    }
    for(const [lang,dict] of Object.entries({zh,en}))ctx.effect(()=>ctx.locale.register('shadowRoom',lang,dict));
    const t=ctx.locale.bind('shadowRoom');
    ctx.slots.inject('shell.overlay',()=>ctx.slots.register({name:'shell.overlay',id:'shadow-room',order:80},()=>h(Panel,{t,ctx})));
  }};
}});
