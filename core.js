export function chatPrefix({name,text}){return `你：${text}\n\n${name}：`;}
function chatKey(n){return 'shadow-room:chat:v1:'+n;}
function snapshot({sessionId,history=[],archives=[]}){return JSON.stringify({sessionId,history,archives});}
export function readChats(names){
  return Object.fromEntries(names.map(n=>{
    try{
      const raw=window.localStorage.getItem(chatKey(n));
      if(raw===null)return [n,{}];
      const p=JSON.parse(raw);
      const valid=c=>Array.isArray(c.history)&&c.history.every(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(v=>typeof v==='string'))&&(typeof c.sessionId==='string'||(!c.sessionId&&!c.history.length));
      if(!valid(p)||!p.archives.every(valid))throw Error();
      return [n,JSON.parse(snapshot(p))];
    }catch{return [n,{unreadable:true}];}
  }));
}
// Missing storage and an explicitly empty current thread are distinct.
function storedChat(p){return p.history===undefined?null:snapshot(p);}
function writeChat(name,base,next){
  if(!chatIsCurrent(name,base))throw Error('stale');
  window.localStorage.setItem(chatKey(name),snapshot(next));
}
function chatIsCurrent(name,p){
  try{return window.localStorage.getItem(chatKey(name))===storedChat(p);}
  catch{return false;}
}
export async function commitChat(name,base,next,reply=false){
  function write(){
    const current=readChats([name])[name];
    if(current.unreadable)throw Error('storage');
    const conflict=storedChat(current)!==storedChat(base);
    if(conflict){
      if(!reply||!current.history)throw Error('stale');
      // Never append a reply to a different context. Keep it as a separate thread.
      const branch={sessionId:'',history:next.history};
      next={...current,archives:[branch,...current.archives]};
    }
    writeChat(name,current,next);
    return {next,conflict};
  }
  // Lock only the read/modify/write, never a network request.
  return window.navigator?.locks?window.navigator.locks.request(chatKey(name),write):write();
}
export function saveChats(people,saved){
  const errors=[];
  for(const [n,p] of Object.entries(people)){
    const old=saved.current[n];
    if(p.unreadable){errors.push(n);continue;}
    if(old.sessionId===p.sessionId&&old.history===p.history&&old.archives===p.archives)continue;
    try{
      writeChat(n,old,p);
      saved.current={...saved.current,[n]:p};
    }catch{errors.push(n);}
  }
  return errors.join('、');
}
export function switchChat(p,index=-1){
  const archives=[...(p.archives||[])];
  const next=index<0?{}:archives.splice(index,1)[0];
  if(p.sessionId||p.history?.length)archives.unshift({sessionId:p.sessionId,history:p.history||[]});
  return {sessionId:next.sessionId,history:next.history||[],archives,loreWorkspace:p.loreWorkspace};
}
export async function continueInDSH(ctx,input){
  const ui=ctx.get('uiWorkspace');
  if(!ui)throw Error('DSH 会话导航不可用');
  const {commands}=ctx.remote;
  const current=ui.selection?.getSnapshot()?.sessionId;
  const items=ui.workspaces?.list.getSnapshot().items||[];
  const workspace=items.find(w=>w.sessionIds.includes(current))||(items.length===1?items[0]:null);
  if(!workspace?.workspaceId)throw Error('请先在目标工作区打开一个 DSH 会话，再续聊。');
  const {sourceId,...payload}=input;
  if(!sourceId)throw Error('找不到原角色会话');
  const loaded=await commands.execute(sourceId,'/shadow-import-history '+JSON.stringify({...payload,workspaceId:workspace.workspaceId}),[]);
  const result=loaded.ok&&loaded.value?.result;
  if(result?.kind!=='success'||!result.text)throw Error(result?.text||'历史导入失败，请重启 DSH 后重试');
  const sessionId=result.text;
  await ui.sessions.refresh().catch(()=>{});
  ui.openSession(sessionId);
  return sessionId;
}
export async function sendIsolated(remote,sessionId,payload,remember){
  if(!sessionId){
    const created=await remote.session.create({});
    if(!created.ok||!created.value?.sessionId)return null;
    sessionId=created.value.sessionId;
    remember(sessionId);
  }
  return remote.commands.execute(sessionId,'/shadow-chat '+JSON.stringify(payload),[]);
}

export function validTurn(pair){
  return Array.isArray(pair)&&pair.length===2&&pair.every(v=>typeof v==='string'&&v.length<=6000);
}
export function validProfile(p){
  return !!p&&typeof p.name==='string'&&!!p.name&&p.name===p.name.trim()&&p.name.length<=64&&
    !/[\x00-\x1f]/.test(p.name)&&!(p.name in Object.prototype)&&
    typeof p.prompt==='string'&&p.prompt.length<=12000&&typeof p.special==='string'&&p.special.length<=2000;
}
export function birthdayName(name){
  return new Map([['希德·卡盖诺','暗影'],['阿尔法','阿尔法/奥莉薇'],['克莱尔','姐姐'],['阿蕾克西娅','二公主'],['萝兹','萝兹（666）']]).get(name)||name;
}
export function scene(data,name,state={},now=Date.now()){
  const s=room(data,now,state.dates||[]);
  const birthday=state.forceBirthday===true||s.birthdays.some(r=>!r.days&&(r.name===name||r.name===birthdayName(name)));
  const activity=s.activities.find(r=>r.name===(name==='希德·卡盖诺'?'暗影':name));
  const manual=state.manual?.trim()||'';
  const label=manual||activity?.label||'';
  const key=JSON.stringify([s.time.slice(0,10),name,manual,activity?.range,label]);
  const sleeping=/睡觉|睡眠|午睡|入睡|熟睡|睡着|小睡|补觉|打盹|^睡$/.test(label)&&!/(没睡|不睡|睡醒|睡不着|起床)/.test(label);
  const tired=sleeping&&state.wake===key;
  return {birthday,key,time:s.time,label,range:manual?'':activity?.range,tired,ask:sleeping&&!tired};
}

export function room(data, now = Date.now(), custom = []) {
  const time = new Date(+now + 8 * 3600000).toISOString();
  const hour = Number(time.slice(11,13));
  const today = Date.parse(time.slice(0,10)+'T00:00:00Z');
  const activities = data.timeline.characters.map(name => {
    const slots = data.timeline.grid[name] || [];
    let a = hour, b = hour + 1;
    while (a && slots[a-1] === slots[hour]) a--;
    while (b < 24 && slots[b] === slots[hour]) b++;
    const fmt = n => String(n).padStart(2,'0')+':00';
    return {name, label:slots[hour] || '', range:slots[hour] ? fmt(a)+'–'+fmt(b) : ''};
  }).filter(r=>r.label.trim());
  const birthdays = [...data.birthdays,...custom].filter(valid).map(row => {
    let year = Number(time.slice(0,4)), next;
    do { next = Date.UTC(year++,row.month-1,row.day); }
    while (next < today || new Date(next).getUTCDate() !== row.day);
    return {...row, days:(next-today)/86400000};
  }).sort((a,b)=>a.days-b.days);
  return {time:time.slice(0,16).replace('T',' '), activities, birthdays};
}

export function valid(r) {
  return !!r && typeof r.name==='string' && !!r.name.trim() && r.name.length<=64 &&
    Number.isInteger(r.month) && r.month>=1 && r.month<=12 && Number.isInteger(r.day) &&
    r.day>=1 && r.day<=new Date(Date.UTC(2000,r.month,0)).getUTCDate();
}
export const loreSessionPrefix='session-shadow-lore-';
export async function searchLore(ctx,workspaceId,question,route=null,signal=new AbortController().signal){
  const ui=ctx.get('uiWorkspace');
  const query=question.trim();
  if(!query||!workspaceId||!ui?.workspaces?.list.getSnapshot().items.some(w=>w.workspaceId===workspaceId))
    throw Error('invalid');
  signal.throwIfAborted();
  const requestedId=loreSessionPrefix+crypto.randomUUID();
  const created=await ctx.remote.session.create({workspaceId,sessionId:requestedId});
  const sessionId=created.ok&&created.value?.sessionId;
  signal.throwIfAborted();
  if(sessionId!==requestedId)throw Error('create');
  if(route){
    const [provider,model]=route;
    try{
      const selected=await ctx.remote.session.selectModel({sessionId,provider,model});
      if(!selected.ok)throw Error();
    }catch{throw Error('loreModelError');}
  }
  signal.throwIfAborted();
  const result=await ctx.remote.session.prompt({
    sessionId,requestId:crypto.randomUUID(),mode:'queue',content:[{type:'text',text:query}]
  },signal);
  signal.throwIfAborted();
  if(!result.ok||result.value?.accepted===false)throw Error('prompt');
  await ui.sessions.refresh().catch(()=>{});
  signal.throwIfAborted();
  ui.openSession(sessionId);
  return sessionId;
}

export function mockRemote(fail=false){
  return {
    session:{create:async()=>({ok:true,value:{sessionId:'local-debug'}})},
    commands:{async execute(id,command){
      const prefix='/shadow-chat ';
      if(id!=='local-debug'||!command.startsWith(prefix))return {ok:false};
      const payload=JSON.parse(command.slice(prefix.length));
      await new Promise(resolve=>setTimeout(resolve,300));
      const result=fail?{kind:'error',text:'模拟请求失败，请关闭“模拟失败”后重试。'}:
        {kind:'success',text:chatPrefix(payload)+'[模拟回复] 收到：'+payload.text};
      return {ok:true,value:{result}};
    }}
  };
}
