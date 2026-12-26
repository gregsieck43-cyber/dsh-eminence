    function createSilkBrush(){
const counts=[2,6,13,23],{sin,cos,PI}=Math
const palettes=[
[['#ff5362','#dc173b','#970c28'],['#ee2745','#a50924','#460413'],['#bd102b','#680418','#1d0109'],['#88041b','#34000d','#060105']],
[['#65c8ff','#308afa','#2566e2'],['#529eff','#4764ee','#5141d6'],['#596aff','#6039dc','#5518a6'],['#7247f2','#631ac1','#37056c']]]
function interpolate(values,pct){
 const position=pct*(values.length-1),i=Math.min(values.length-2,Math.floor(position))
 return Math.round(values[i]+(values[i+1]-values[i])*(position-i))
}
function color(root,n,light,pct){
 const colors=palettes[+light][n].map((_,index)=>{
  const channels=[1,3,5].map(start=>interpolate(palettes[+light].map(row=>parseInt(row[index].slice(start,start+2),16)),pct))
  return 'rgb('+channels.join(',')+')'
 })
 ;['start','mid','end'].forEach((key,i)=>root.style.setProperty('--magic-'+key,colors[i]))
 root.style.setProperty('--magic-node',light?colors[2]:'#ff405d')
 root.style.setProperty('--thread',light?['#c9f2ff','#c4d7ff','#d4bdff','#daacff'][n]:['#ffe0e6','#ff9aae','#ff5275','#da123c'][n])
 root.style.setProperty('--halo',light?colors[1]:'#d40027')
}
function spin(g,shots,x,n,t,light,count,weave){
 const R=Math.random,low=n===0&&!weave
 const span=low?22:Math.max(8,x-14)
 function cast(seed){
  let life=.28+R()*.52,at=R()*.65
  return {birth:t-(seed?R()*life:0),life,at,travel:Math.min(.99-at,.26+R()*.75),
   angle:R()*PI*2,sign:R()<.5?-1:1,spin:2+R()*5,
   len:Math.min(span*.55,18+R()*49),radius:(low?6:10)*(.34+R()*.66),
   bend:(R()-.5)*(low?3:7),width:.85+R()*.48,twist:1.4+R()*2.4}
 }
 while(shots.length<count)shots.push(cast(true))
 shots.length=count
 g.save();g.beginPath()
 if(low)g.arc(14,14,9,0,2*PI);else g.rect(0,0,x,28)
 g.clip()
 let ink=light?['#bdecff','#ccdcff','#e5cdff','#f1ceff'][n]:['#ffceda','#ff95aa','#ff587c','#ff315a'][n]
 g.shadowColor=light?'#b797ff':'#ff0039';g.shadowBlur=1.4*g.getTransform().a
 for(let j=0;j<shots.length;j++){
  let s=shots[j]
  if(t-s.birth>=s.life)s=shots[j]=cast(false)
  let p=(t-s.birth)/s.life,u=(low?3:0)+span*(s.at+p*s.travel)
  const guide=weave?.(j,u,p)
  if(guide)u+=guide.advance
  let tail=[],front=[]
  for(let m=0;m<=24;m++){
   let q=m/24,f=s.angle+s.sign*(q*s.twist-p*s.spin)
   let X=u+(q-.5)*s.len
   let Y=14+s.bend*(1-p)+sin(f)*s.radius*(1-.48*q)
   if(guide)Y=guide.bend(X,Y)
   let b=s.width*(.43+.16*cos(f))*sin(PI*q)**.62
   front.push([X,Y-b]);tail.push([X,Y+b])
  }
  g.beginPath();for(let pt of front)g.lineTo(...pt);for(let pt of tail.reverse())g.lineTo(...pt)
  g.fillStyle=guide?.ink||(j%4===0?(light?'#fffaff':'#ffb7c6'):ink)
  g.globalAlpha=sin(PI*p)**.34;g.fill()
 }
 g.restore()
}

function reset(root){
 for(const name of ['magic-start','magic-mid','magic-end','magic-node','thread','halo'])root.style.removeProperty('--'+name)
}
return {color,spin,reset,counts,interpolate}
    }

    function installSilk(){
const {color,spin,reset,counts,interpolate}=createSilkBrush()
const active=new Map(), reduced=matchMedia('(prefers-reduced-motion: reduce)')
function attach(track){
 if(active.has(track))return
 const root=track.closest('.ces-slider-root'),motion=track.querySelector('.ces-knob-motion')
 if(!root||!motion)return
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d'),shots=[]
 canvas.dataset.eminenceSilk=''
 track.append(canvas)
 let frame,previous='',lastTime=0
 function render(ms){
  if(!track.isConnected || !motion.isConnected){active.get(track)?.();return}
  frame=requestAnimationFrame(render)
  const w=track.clientWidth,h=track.clientHeight
  if(!w||!h)return
  const pct=Math.max(0,Math.min(1,(parseFloat(motion.style.transform.split('(')[1])||0)/100))
  const n=Math.round(pct*3),light=!document.body.hasAttribute('data-ds-dark-theme')
  const key=[n,light,w,h,pct,reduced.matches].join(':')
  if(previous===key&&(reduced.matches||ms-lastTime<16))return
  if(previous!==key)color(root,n,light,pct)
  previous=key;lastTime=ms
  if(canvas.width!==w*2||canvas.height!==h*2){canvas.width=w*2;canvas.height=h*2}
  g.setTransform(2,0,0,h/14,0,0);g.clearRect(0,0,w,28)
  if(!reduced.matches)spin(g,shots,14+pct*(w-28),n,ms/1000,light,interpolate(counts,pct))
 }
 active.set(track,()=>{
  cancelAnimationFrame(frame);canvas.remove();active.delete(track)
  reset(root)
 })
 frame=requestAnimationFrame(render)
}
function scan(node){
 if(node.nodeType!==1)return
 const track=node.closest('.ces-slider-root .ces-track')
 if(track)attach(track)
 node.querySelectorAll('.ces-slider-root .ces-track').forEach(attach)
}
scan(document.body)
const observer=new MutationObserver(records=>{
 for(const rec of records)rec.addedNodes.forEach(scan)
})
observer.observe(document.body,{subtree:true,childList:true})
return ()=>{observer.disconnect();for(const stop of active.values())stop()}
    }
