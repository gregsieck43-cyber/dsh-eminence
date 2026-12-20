  const introKey='dsh-eminence.intro.v1';
  function introEnabled(){
    try{return localStorage.getItem(introKey)!=='off';}catch{return true;}
  }
  function installIntro(){
    if(!introEnabled()||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
    const layer=document.createElement('div');
    layer.setAttribute('aria-hidden','true');
    layer.style.cssText='position:fixed;inset:0;z-index:2147483646;pointer-events:none';
    const root=layer.attachShadow({mode:'closed'});
    root.innerHTML=`
      <style>
      :host{--ink:#0956ae;--beam:#20aeff;--paper:#f6fbff;--halo:#bde7ff}
      :host-context(body[data-ds-dark-theme]){--ink:#ffcfbf;--beam:#ff244c;--paper:#080510;--halo:#52091e}
      section{position:absolute;inset:0;display:grid;place-items:center;overflow:hidden;color:var(--ink);background:radial-gradient(circle,var(--halo),var(--paper) 68%);animation:veil 3s both}
      svg{position:absolute;inset:0;color:var(--beam);mask-image:radial-gradient(ellipse 39% 21%,transparent 38%,black 100%)}
      .wire{stroke-dasharray:1 1;animation:charge var(--time) linear var(--delay) both}
      .spark{stroke:var(--ink);stroke-dasharray:.078 1.1;filter:drop-shadow(0 0 4px var(--beam));animation:flow var(--time) linear var(--delay) 2 both}
      circle{fill:var(--paper);animation:lit .25s calc(var(--delay) + var(--time)) both}
      span{position:absolute;font:600 min(10vw,clamp(18px,4.2vmin,44px)) "Songti SC",SimSun,serif;letter-spacing:.2em;padding-left:.2em;white-space:nowrap;text-shadow:0 0 14px var(--paper);animation:line 1.1s .12s both}
      span:last-child{animation:welcome 1.1s 1.19s both;font-size:min(6vw,clamp(15px,3.4vmin,36px))}
      @keyframes veil{0%{opacity:0}7%,85%{opacity:1}100%{opacity:0}}
      @keyframes charge{from{stroke-dashoffset:1;opacity:.95}to{stroke-dashoffset:0;opacity:.52}}
      @keyframes flow{from{stroke-dashoffset:.078}to{stroke-dashoffset:-1}}
      @keyframes lit{from{opacity:0}50%{fill:var(--ink)}to{opacity:1}}
      @keyframes line{0%,100%{opacity:0}24%,78%{opacity:1}}
      @keyframes welcome{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:none}}
      </style>
      <section><svg width="100%" height="100%" stroke="currentColor" fill="none"></svg><span>潜伏于影</span><span>欢迎来到暗影庭院</span></section>`;
    document.body.append(layer);
    const svg=root.querySelector('svg');
    const started=performance.now();
    let previousLanes=0;
    function layout(w,h){
      if(!w||!h)return;
      const unit=Math.min(w,h), lanes=Math.max(3,Math.min(20,Math.round(w/185)));
      const gap=Math.min(w*.095,h*.14), pitch=(w/2-gap)/lanes;
      const bend=Math.min(pitch*.62,h*.105);
      // Keep existing animations alive while dragging the window edge.
      const rebuild=lanes!==previousLanes;
      const elapsed=(performance.now()-started)/1000;
      let traces='',index=0;
      function trace(d,delay,duration,weight,end){
        if(!rebuild){
          const group=svg.children[index++];
          group.children[0].setAttribute('d',d);
          group.children[1].setAttribute('d',d);
          if(end){
            const dot=group.children[2];
            dot.setAttribute('cx',end[0]);
            dot.setAttribute('cy',end[1]);
            dot.setAttribute('r',Math.max(2.5,unit*.004));
          }
          return;
        }
        traces+=`<g style="--delay:${delay-elapsed}s;--time:${duration}s" stroke-width="${weight}">
          <path class="wire" pathLength="1" d="${d}"/>
          <path class="spark" pathLength="1" d="${d}"/>
          ${end?`<circle cx="${end[0]}" cy="${end[1]}" r="${Math.max(2.5,unit*.004)}"/>`:''}
        </g>`;
      }
      for(const side of [-1,1]){
        const center=w/2;
        for(let i=0;i<lanes;i++){
          const x=center+side*(gap+pitch*(i+.15));
          const y=h*(.86-.042*((i*3+(side>0?1:0))%5));
          const top=h*(.19+.046*((i*2+1)%5));
          const delay=.06+.07*((i*3+side+5)%6);
          const speed=1.26+.11*(i%4);
          for(let k=0;k<3;k++){
            const start=x+side*k*Math.min(9,pitch*.105);
            const step=side*bend;
            const d=`M${start} ${h+3} V${y} l${step} ${-bend} V${top} l${-step} ${-bend} V-5`;
            trace(d,delay+k*.055,speed,k===0?2:.85);
          }
          const fork=Math.min(bend*.61,h*.06), stop=h*(.46-.05*(i%3));
          trace(`M${x} ${y} l${-side*fork} ${-fork} V${stop}`,
            delay+speed*(1-y/h),speed*(y-stop)/h,1.3,[x-side*fork,stop]);
        }
        for(let i=0;i<3;i++){
          const x=center+side*gap*(.15+.21*i),y=h*(.78+.047*i);
          const run=Math.min(gap*.31,h*.07),stop=h*(.59+.042*i);
          trace(`M${x} ${h+3} V${y} l${side*run} ${-run} V${stop}`,
            .03+i*.12,.62,1.6,[x+side*run,stop]);
        }
      }
      if(rebuild){
        svg.innerHTML=traces;
        previousLanes=lanes;
      }
    }
    layout(layer.clientWidth,layer.clientHeight);
    const observer=new ResizeObserver(([entry])=>{
      layout(entry.contentRect.width,entry.contentRect.height);
    });
    observer.observe(layer);
    const timer=setTimeout(stop,3050);
    function stop(){
      clearTimeout(timer);
      observer.disconnect();
      layer.remove();
      for(const type of ['keydown','pointerdown'])window.removeEventListener(type,stop,true);
    }
    for(const type of ['keydown','pointerdown'])window.addEventListener(type,stop,true);
    return stop;
  }
