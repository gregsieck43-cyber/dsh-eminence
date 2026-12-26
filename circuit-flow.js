  // Coordinates of the 180 × 28 repeating mask in overdrive-slider.css, in
  // the direction of travel. Keep the branches locked to their junctions.
  const circuitLines=[
    [[0,14],[34,14],[42,6],[77,6],[85,14],[112,14],[120,22],[153,22],[161,14],[180,14]],
    [[0,10],[28,10],[35,3],[57,3]],
    [[0,18],[20,18],[27,25],[47,25]],
    [[111,3],[148,3],[155,10],[180,10]],
    [[143,25],[158,25],[165,18],[180,18]],
    [[53,6],[64,17],[87,17],[95,25],[112,25]],
    [[36,14],[42,20],[55,20]],
    [[102,14],[108,8],[132,8],[138,14],[147,14]]
  ];
  function circuitPoint(line,x){
    for(let i=1;i<line.length;i++){
      const [a,b]=line[i-1], [c,d]=line[i];
      if(x<=c)return [x,b+(d-b)*(x-a)/(c-a)];
    }
    return line.at(-1);
  }

  // One canvas lives in the slider's clipped fill. The second travels with
  // the knob, so even during a drag only the tip can emit anything outside.
  function drawCircuit(ctx,width){
    const routes=[];
    for(let offset=0;offset<width;offset+=180){
      circuitLines.forEach((line,i)=>{
        const first=line[0][0],last=Math.min(width-offset,line.at(-1)[0]);
        if(first<last)routes.push({line,offset,first,last,delay:[0,38,-28,38,-28,0,24,0][i]});
      });
    }
    const settings={
      2:{speed:.06,spacing:134,tail:22,brightness:.52,weight:.72},
      3:{speed:.10,spacing:108,tail:32,brightness:.78,weight:.94},
      4:{speed:.15,spacing:82,tail:44,brightness:.96,weight:1.14}
    };
    let distance=32,previous;
    return (now,power,halo,plasma,kick)=>{
      const dt=previous==null?0:Math.min(60,now-previous);
      previous=now;
      const {speed,spacing,tail,brightness,weight}=settings[power];
      distance+=dt*speed;
      ctx.clearRect(0,0,width,28);
      function stroke(color,size,alpha){
        ctx.strokeStyle=color;
        ctx.lineWidth=size*(weight+kick*.14);
        ctx.globalAlpha=(brightness+kick*.04)*alpha;
        ctx.stroke();
      }
      for(const {line,offset,first,last,delay} of routes){
        // Offset each rail, keeping shared junctions and tile seams in sync.
        const phase=(distance-offset-first-delay)%spacing;
        for(let x=first+(phase<0?phase+spacing:phase);x<last+tail;x+=spacing){
          const a=Math.max(first,x-tail),b=Math.min(last,x);
          if(b<=a)continue;
          const [u,v]=circuitPoint(line,b);
          const bright=Math.min(1,(b-a)/6);
          ctx.beginPath();
          ctx.moveTo(offset+a,circuitPoint(line,a)[1]);
          for(const [px,py] of line)if(px>a&&px<b)ctx.lineTo(offset+px,py);
          ctx.lineTo(offset+u,v);
          // A long white filament with tapered ends, even on short branches.
          const core=ctx.createLinearGradient(offset+x-tail,0,offset+x,0);
          core.addColorStop(0,plasma+'00');
          core.addColorStop(.27,plasma);
          core.addColorStop(.48,'white');
          core.addColorStop(.78,'white');
          core.addColorStop(1,plasma+'00');
          stroke(halo,5,.12*bright);
          stroke(core,3.8,.37*bright);
          stroke(core,1.35,bright);
        }
      }
    };
  }

  // Each wire has a depth, a spine from the rim and two smaller leads.
  // Stagger the forks and paint the far side first. Coordinates are local
  // to the knob, leaving space for the last fragments to drift out.
  const maxTraces=[
    [-.90,[[-6,-13],[-9,-16],[-15,-16]],               [[-19,-20],[-23,-16]]],
    [-.76,[[11,9],[14,12],[14,15]],                    [[18,19],[10,19]]],
    [-.56,[[-12,7],[-16,11],[-23,11],[-28,16]],        [[-38,16],[-32,20]]],
    [-.32,[[6,-13],[10,-17]],                          [[15,-17],[10,-20]]],
    [ .08,[[-14,1],[-21,1],[-25,-3],[-36,-3],[-40,1]], [[-52,1],[-46,7]]],
    [ .22,[[14,0],[17,0],[19,2]],                      [[19,8],[21,-2]]],
    [ .44,[[-3,14],[-6,17],[-11,17]],                  [[-14,20],[-17,17]]],
    [ .70,[[12,-7],[15,-10],[15,-13]],                 [[19,-17],[20,-13]]],
    [ .86,[[-13,-6],[-18,-6],[-24,-12],[-31,-12]],     [[-37,-18],[-43,-12]]],
    [1.00,[[-14,4],[-19,4],[-23,8],[-31,8]],           [[-36,13],[-40,8]]]
  ];
  function drawMaxFlash(ctx,age,halo,plasma){
    ctx.clearRect(0,0,96,56);
    if(age>=260)return;
    function smooth(t){
      t=Math.max(0,Math.min(1,t));
      return t*t*(3-2*t);
    }
    // Reveal the bends in order. Near wires have a wider, brighter core.
    function wire(points,progress,weight,alpha){
      if(progress<=0||alpha<=0)return;
      let [x,y]=points[0];
      ctx.beginPath();
      ctx.moveTo(68+x,28+y);
      for(let i=1;i<points.length;i++){
        const [u,v]=points[i],part=Math.min(1,progress);
        ctx.lineTo(68+x+(u-x)*part,28+y+(v-y)*part);
        progress-=1;
        if(progress<=0)break;
        x=u;y=v;
      }
      for(const [color,size,strength] of [[halo,4,.22],[plasma,1.85,.94],['white',.86,1]]){
        ctx.globalAlpha=alpha*strength;
        ctx.strokeStyle=color;
        ctx.lineWidth=size*weight;
        ctx.stroke();
      }
    }
    for(const [z,path,ends] of maxTraces){
      const t=age-9*(1-z);
      if(t<=0)continue;
      // Project about the rim contact. Foreground leads open toward the
      // viewer while the dimmer rear leads recede, without sliding the root.
      const [ax,ay]=path[0];
      const zoom=1/(1-.09*z*smooth(t/155));
      const project=([x,y])=>[ax+(x-ax)*zoom,ay+(y-ay)*zoom];
      const spine=path.map(project),weight=(.89+.25*z)*zoom;
      const light=smooth(t/44)*(.83+.17*z);
      const split=35+spine.length*8;
      wire(spine,t/split*(spine.length-1),weight,light*smooth((191+16*z-age)/101));
      if(t<split)continue;
      const [x,y]=spine.at(-1);
      ends.forEach((end,i)=>{
        const [u,v]=project(end);
        const time=t-split-i*9;
        const fade=smooth((210+10*z-age)/84);
        const forkLight=light*fade*smooth(time/18);
        wire([[x,y],[u,v]],time/36,weight*(i ? .51 : .68),forkLight);
        if(time<28)return;
        // Split each fine lead into a near and a far mote. The two depths
        // separate in projection as the conductor fades underneath them.
        const length=Math.hypot(u-x,v-y),dx=(u-x)/length,dy=(v-y)/length;
        for(const side of [-1,1]){
          const birth=age-time+28+(side+1)*7;
          const flight=(age-birth)/(260-birth);
          if(flight<=0)continue;
          const depth=z*.55+side*.45;
          const scale=1/(1-depth*.18*flight);
          const travel=flight*(6+2*depth)*scale,drift=side*flight*3;
          // The right edge of the picker is close to the knob.
          const px=u+(dx*travel-dy*drift)*(u>0 ? .39 : 1);
          const py=v+(dy*travel+dx*drift)*.56;
          const splitLight=forkLight*smooth(flight*7)*smooth(1.8-flight*3);
          if(splitLight>0)wire([[u,v],[px,py]],1,.36*weight,splitLight);
          const alpha=smooth(flight*4)*smooth((1-flight)*1.6)*(.77+.22*depth);
          const radius=(.83+.24*depth)*scale*(1-flight*.78);
          ctx.globalAlpha=alpha;
          ctx.fillStyle=depth>0?'white':plasma;
          ctx.beginPath();
          ctx.arc(68+px,28+py,radius,0,Math.PI*2);
          ctx.fill();
        }
      });
    }
  }

  // Observe the host's position without taking ownership of input or selection.
  function watchDetents(track,knob,reduced,update){
    const powers=new Map([['low',1],['低',1],['medium',2],['中',2],['high',3],['高',3],['max',4]]);
    const readPower=()=>{
      const name=(track.getAttribute('aria-valuetext')||'').trim().toLowerCase();
      return name ? powers.get(name)||0 : null;
    };
    const motion=track.querySelector('.ces-knob-motion');
    let flash,power=readPower();
    let landed=power,direction=0;
    track.setAttribute('data-eminence-power',power??0);

    function impact(direction){
      const enterMax=power===4;
      const peak=enterMax?'brightness(1.4) drop-shadow(0 0 5px #fffc)'
        :'brightness(1.22) drop-shadow(0 0 3px #fff9)';
      // Hold against the stop for one beat. Keep the face and traces rigid.
      const contact=`translateX(${direction}px)`;
      flash=knob.animate?.([
        {filter:'none',transform:'translateX(0)'},
        {filter:peak,transform:contact,offset:.18},
        {transform:contact,offset:.29},
        {filter:'brightness(1.08)',transform:'translateX(0)',offset:.47},
        {filter:'none',transform:'translateX(0)',offset:.73},
        {filter:'none',transform:'translateX(0)'}
      ],{duration:enterMax?260:180,easing:'linear'});
    }

    function sync(){
      const next=readPower();
      const steps=Number(track.getAttribute('aria-valuemax'));
      const target=Number(track.getAttribute('aria-valuenow'));
      // Auto uses a continuous 0–100 range. Never write to the host's
      // transform or change which level a pointer release will commit.
      const manual=steps>0&&steps<100&&target>=0&&target<=steps;
      const enabled=!reduced.matches&&!document.hidden&&track.isConnected;
      const position=motion?.style.transform?.match(/^translateX\(([\d.e+-]+)%\)$/);
      const pct=position?Math.min(1,Math.max(0,Number(position[1])/100)):0;
      let travel=null,pull=0;
      if(enabled&&manual&&position){
        travel=pct*steps;
        // A periodic potential well: slow at the marks, fast between them.
        // The slope stays positive, with zero offset at every half step.
        const angle=2*Math.PI*travel;
        pull=-.88*Math.sin(angle)/(2*Math.PI*Math.max(3,steps));
      }
      if(Math.abs(pull)>1e-7)track.style.setProperty('--eminence-pull',String(pull));
      else track.style.removeProperty('--eminence-pull');

      const changed=next!==power;
      if(changed){
        // The label is a preview. Wait for the actual knob, including on
        // long jumps, and discard a preview reversed before contact.
        direction=0;
        if(power!==null&&next!==null&&next!==landed){
          direction=Math.sign(target-(travel??target))||Math.sign(next-landed);
        }
        power=next;
        if(!direction)landed=power;
        track.setAttribute('data-eminence-power',power??0);
        flash?.cancel();
        flash=null;
      }
      if(!enabled&&flash){
        flash.cancel();
        flash=null;
      }
      const arrived=!!direction&&enabled&&(manual||!!power)
        &&(travel===null||Math.abs(travel-target)<=.24);
      if(arrived)impact(direction);
      if(direction&&(arrived||!enabled||(!manual&&!power))){
        direction=0;
        landed=power;
      }
      update({power,changed,arrived,enabled,position:pct+pull,steps});
    }
    const levels=new MutationObserver(sync);
    levels.observe(track,{attributeFilter:['aria-valuetext','aria-valuemax','aria-valuenow']});
    if(motion)levels.observe(motion,{attributeFilter:['style']});
    sync();
    return {sync,dispose(){
      levels.disconnect();
      flash?.cancel();
      track.removeAttribute('data-eminence-power');
      track.style.removeProperty('--eminence-pull');
    }};
  }

  function installCircuitFlow(track){
    const visuals=track.querySelector('.ces-visuals'),knob=track.querySelector('.ces-knob');
    if(!visuals||!knob||typeof ResizeObserver==='undefined')return ()=>{};
    const canvas=document.createElement('canvas'),tip=document.createElement('canvas');
    const ctx=canvas.getContext('2d'),traces=tip.getContext('2d');
    if(!ctx||!traces)return ()=>{};
    canvas.className='eminence-flow';
    tip.className='eminence-max-flash';
    for(const el of [canvas,tip])el.setAttribute('aria-hidden','true');
    visuals.append(canvas);
    knob.append(tip);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let frame,power,enterMax=false;
    const detents=watchDetents(track,knob,reduced,state=>{
      power=state.power;
      if(state.changed){
        enterMax=false;
        traces.clearRect(0,0,96,56);
      }
      if(state.arrived&&power===4)enterMax=true;
    });
    function resize(){
      detents.sync();
      cancelAnimationFrame(frame);
      const width=canvas.clientWidth;
      if(document.hidden||!track.isConnected||width<24||reduced.matches||power<2){
        enterMax=false;
        return;
      }
      const scale=Math.min(2,window.devicePixelRatio||1);
      for(const [el,brush,w,h] of [[canvas,ctx,width,28],[tip,traces,96,56]]){
        el.width=Math.round(w*scale);
        el.height=Math.round(h*scale);
        brush.setTransform(el.width/w,0,0,el.height/h,0,0);
        brush.lineJoin=el===canvas?'round':'miter';
        brush.lineCap=el===canvas?'butt':'round';
      }
      const render=drawCircuit(ctx,width);
      let last=-Infinity,burst=null;
      function draw(now){
        frame=requestAnimationFrame(draw);
        if(power<2||reduced.matches)return;
        // A level change can fall between normal flow frames. Do not defer
        // either the first flash frame or the frame that clears it.
        const ending=burst!==null&&now-burst>=260;
        if(now-last<15&&!enterMax&&!ending)return;
        last=now;
        const dark=document.body.hasAttribute('data-ds-dark-theme');
        const halo=dark?'#ff153e':'#5034ff',plasma=dark?'#ffb281':'#47dcff';
        if(enterMax)burst=now;
        enterMax=false;
        if(power!==4)burst=null;
        const age=burst===null?Infinity:now-burst;
        render(now,power,halo,plasma,Math.max(0,1-age/260));
        if(burst!==null){
          drawMaxFlash(traces,age,halo,plasma);
          if(age>=260)burst=null;
        }
      }
      frame=requestAnimationFrame(draw);
    }
    const observer=new ResizeObserver(resize);
    observer.observe(canvas);
    document.addEventListener('visibilitychange',resize);
    reduced.addEventListener?.('change',resize);
    return ()=>{
      detents.dispose();
      observer.disconnect();
      document.removeEventListener('visibilitychange',resize);
      reduced.removeEventListener?.('change',resize);
      cancelAnimationFrame(frame);
      canvas.remove();
      tip.remove();
    };
  }
