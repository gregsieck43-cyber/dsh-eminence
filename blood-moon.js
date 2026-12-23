  function drawBloodMoon(ctx,t){
    const grid=t<300?16:t<650?32:64, unit=64/grid;
    const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
    const colors=['#630d29','#941333','#c5233b','#ec3941','#ff6551','#ff9770'];
    ctx.clearRect(0,0,64,64);
    for(let j=0;j<grid;j++)for(let i=0;i<grid;i++){
      const x=(i+.5)*unit-32,y=(j+.5)*unit-32,r=Math.hypot(x,y);
      if(r>29)continue;
      const d=bayer[(i%4)+4*(j%4)]/16;
      if(t<900*(.6*d+.4*(y+29)/58)||t>4000+1400*(.55*d+.45*(x+29)/58))continue;
      const sea=Math.sin(.32*x+.13*y)+Math.cos(.39*y)+.6*Math.sin(.63*x-.53*y);
      const light=3.35-.035*(x+y)+.47*sea+.7*(d-.5);
      let k=r>27?5:Math.max(0,Math.min(4,Math.floor(light)));
      const cloud=y+.18*x+1.4*Math.sin(x*.2);
      if((cloud>10&&cloud<13&&x<10)||(cloud>15&&cloud<16.5&&x<1))k=0;
      ctx.fillStyle=colors[k];
      ctx.fillRect(i*unit,j*unit,unit,unit);
    }
  }
  const whaleKey='dsh-eminence.home-whale.v1';
  function restoreWhale(){
    let enabled=false;
    try{enabled=localStorage.getItem(whaleKey)==='on';}catch{}
    document.body.toggleAttribute('data-eminence-whale',enabled);
  }
  function installBloodMoon(){
    const moon=document.createElement('canvas');
    moon.width=moon.height=64;
    moon.className='eminence-blood-moon';
    moon.setAttribute('aria-hidden','true');
    const brush=moon.getContext('2d');
    if(!brush)return ()=>{};
    document.body.append(moon);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let timer,home=null;
    function activeHome(){
      if(document.hidden||reduced.matches||!document.body.hasAttribute('data-ds-dark-theme')||
        document.body.hasAttribute('data-eminence-whale'))return null;
      return document.querySelector('canvas[data-home-whale]')?.parentElement||null;
    }
    moon.hidden=true;
    function play(){
      const start=performance.now();
      function frame(){
        if(!home||home!==activeHome()){reset();return;}
        const t=performance.now()-start;
        if(t>=5400){
          moon.hidden=true;
          timer=setTimeout(play,60000+Math.random()*60000);
          return;
        }
        moon.hidden=false;
        drawBloodMoon(brush,t);
        moon.style.opacity=String(.43*Math.min(1,t/750,(5400-t)/1200));
        timer=setTimeout(frame,t>=900&&t<4000?4000-t:65);
      }
      frame();
    }
    function reset(){
      const next=activeHome();
      if(home===next)return;
      home=next;
      clearTimeout(timer);
      moon.hidden=true;
      if(home)timer=setTimeout(play,2500);
    }
    function clickHome(e){
      if(e.button!==0||e.defaultPrevented)return;
      const frame=activeHome();
      if(!frame?.contains(e.target)||e.target.closest('button,a,input,textarea,select,label,summary,[role="button"],[contenteditable="true"],[role="textbox"],[data-composer-card]'))return;
      const selection=window.getSelection();
      if(selection&&!selection.isCollapsed&&frame.contains(selection.anchorNode))return;
      home=frame;
      clearTimeout(timer);
      play();
    }
    document.addEventListener('click',clickHome);
    // The host mounts and removes the home canvas without changing the theme.
    const observer=new MutationObserver(records=>{
      if(home&&!home.isConnected||records.some(r=>r.type==='attributes'||
        [...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&
          (n.matches('canvas[data-home-whale]')||n.querySelector('canvas[data-home-whale]')))))reset();
    });
    observer.observe(document.body,{childList:true,subtree:true,attributeFilter:['data-ds-dark-theme','data-eminence-whale','data-home-whale']});
    reduced.addEventListener('change',reset);
    document.addEventListener('visibilitychange',reset);
    reset();
    return ()=>{
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener('click',clickHome);
      reduced.removeEventListener('change',reset);
      document.removeEventListener('visibilitychange',reset);
      moon.remove();
    };
  }
