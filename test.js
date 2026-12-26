import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {apply,reply} from './index.js';
import {room,valid,scene,sendIsolated,searchLore} from './core.js';
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const d=JSON.parse(read('data.json'));
assert.equal(d.birthdays.length,39);
assert(d.birthdays.every(valid));
assert.equal(d.timeline.characters.length,8);
for(let h=0;h<24;h++){
  const s=room(d,Date.UTC(2026,11,19,h-8,59));
  assert.deepEqual(s.activities.map(r=>r.name),d.timeline.characters.filter(n=>d.timeline.grid[n][h]?.trim()));
  for(const r of s.activities)assert.equal(r.label,d.timeline.grid[r.name][h]);
}
const leap={name:'测试',month:2,day:29};
assert(!valid({...leap,day:30}));
assert(!valid({...leap,name:' '}));
const days=t=>room(d,Date.parse(t),[leap]).birthdays.find(r=>r.name==='测试').days;
assert.equal(days('2028-02-28T15:59Z'),1);
assert.equal(days('2028-02-28T16:00Z'),0);
assert.equal(days('2028-02-29T16:00Z'),1460);
assert.equal(room(d,Date.parse('2026-12-31T16:00Z')).birthdays[0].days,9);
let tool,cmd,loreSection;
const systemPrompt={section:s=>{loreSection=s;}};
apply({systemPrompt,tools:{register:t=>tool=t},commands:{register:c=>cmd=c}});
assert.doesNotMatch(await tool.execute({view:'now'}),/伽马|伊普西龙|暂无记录/);
assert.match(await tool.execute({view:'birthdays'}),/1\/10 暗影/);
const pkg=JSON.parse(read('package.json'));
assert.equal(pkg.name,'dsh-eminence');
assert.equal(pkg.version,'0.1.1');
assert.equal(read('VERSION').trim(),pkg.version);
assert.match(read('README.md'),/\[0\.1\.1\]\(VERSION\)/);
assert.match(read('CHANGELOG.md'),/## \[0\.1\.1\]/);
assert.match(read('client.js'),/欢迎来到暗影庭院/);
assert.match(read('client.js'),/ces-slider-root/);
assert.match(read('client.js'),/庭院经费/);
assert.match(read('client.js'),/实验经费/);
assert.match(read('client.js'),/伽马，报销单就交给你了/);
assert.match(read('client.js'),/data-eminence-line/);
assert.equal(pkg.private,undefined);
assert.equal(pkg.dsh.bundle.patch,'./cordis.patch.yml');
assert.match(read('cordis.patch.yml'),/name: dsh-eminence/);
assert.match(read('client.js'),/id:'dsh-eminence'/);
assert.match(read('client.js'),/canvas\[data-home-whale\]/);
assert.match(read('client.js'),/localStorage\.getItem\(whaleKey\)==='on'/);
assert.match(read('client.js'),/eminence-moon/);
assert.match(read('client.js'),/潜伏于影/);
assert.match(read('background.css'),/body:not\(\[data-eminence-whale\]\) canvas\[data-home-whale\]/);
assert.equal(read('blood-moon.js').includes("localStorage.getItem(whaleKey)==='on'"),true);
assert.doesNotMatch(read('client.js')+read('panel.js')+read('cordis.patch.yml')+read('package.json'),/@local\/shadow-room|dsh-shadow-room/);
assert.equal(d.birthdays.find(r=>r.name==='伊奥塔').profile_ref,undefined);
for(const file of pkg.files.filter(f=>!f.includes('*')&&!['locale'].includes(f)))assert(read(file));
assert.equal(JSON.parse(read('locale/zh.json')).meta.title,'《想要成为影之实力者》主题插件');
assert.equal(JSON.parse(read('locale/en.json')).meta.title,'The Eminence in Shadow theme plugin');
const cards=JSON.parse(read('cards.json'));
assert.equal(cards.length,18);
assert(read('client.js').includes(JSON.stringify({...d,names:cards.slice(1).map(c=>c.name)})));
const at=h=>Date.UTC(2026,11,19,h-8,5);
const name='阿尔法',sleep=scene(d,name,{},at(2));
assert(sleep.ask&&scene(d,'希德·卡盖诺',{},at(4)).ask);
assert(!scene(d,'雪莉',{},at(2)).ask);
assert(!scene(d,name,{manual:'休息'},at(2)).ask);
assert(scene(d,'雪莉',{manual:'午睡'},at(2)).ask);
assert(scene(d,name,{wake:sleep.key},at(3)).tired);
assert(!scene(d,name,{wake:sleep.key},at(4)).tired);
assert(scene(d,name,{wake:sleep.key},at(26)).ask);
const agent={session:{header:{},requestHeader:()=>undefined,id:'test'},options:{provider:'test',model:'test'}};
let request;
const ctx={llm:{async *stream(options){request=options;yield {type:'text-delta',text:'你好'};yield {type:'finish',reason:{kind:'stop'}};}}};
const input={name,text:'你好'};
{
  const root=mkdtempSync(join(tmpdir(),'shadow-lore-'));
  try{
    const host={...ctx,workspaceRegistry:{get:id=>id==='library'?{path:root}:undefined}};
    const query={...input,loreWorkspace:'library',text:'你对精灵国事件怎么看？'};
    await assert.rejects(reply(host,agent,query,null,at(12)),/资料读取失败/);
    assert(!request);
    for(const folder of ['时间线','角色设定卡'])mkdirSync(join(root,folder));
    writeFileSync(join(root,'时间线','README.md'),'精灵国事件测试');
    writeFileSync(join(root,'角色设定卡','profiles.json'),JSON.stringify({profiles:[
      {name_zh:name+'·测试',fact:'目标人物'},{name_zh:'其他人',fact:'无关人物'}]}));
    await reply(host,agent,query,null,at(12));
    const parts=request.messages.at(-1).content;
    assert.match(parts[0].text,/精灵国事件测试.*目标人物/);
    assert(!parts[0].text.includes('无关人物'));
    assert.equal(parts[1].text,query.text);
    await reply(host,agent,input,null,at(12));
    assert.deepEqual(request.messages.at(-1).content,[{type:'text',text:input.text}]);
    request=undefined;
    console.log('PASS: optional role lore, matching profile, missing library, disable');
  }finally{rmSync(root,{recursive:true,force:true});}
}
await assert.rejects(reply(ctx,agent,input,null,at(2)),/确认/);assert(!request);
assert.equal(await reply(ctx,agent,{...input,wake:sleep.key},null,at(2)),'你好');
assert(request.system.includes(cards[0].prompt)&&request.system.includes(cards[2].prompt)&&request.system.includes('疲惫'));
await reply(ctx,agent,{...input,history:[['你好','早安']],manual:'整理书架'},null,at(2));
assert(request.system.includes('整理书架'));assert.equal(request.messages.length,3);
assert.deepEqual(request.messages[1].source,{kind:'model',provider:'test',model:'test'});
await reply(ctx,agent,{...input,history:[['记住42','好'],['刚才的数字','42']]},null,at(12));
assert.deepEqual(request.messages.map(m=>m.role),['user','assistant','user','assistant','user']);
for(const m of request.messages.filter(m=>m.role==='assistant'))assert.equal(m.source.kind,'model');
for(const card of cards.slice(1)){
  await reply(ctx,agent,{name:card.name,text:'你好',manual:'喝茶'},null,at(12));
  assert(request.system.includes(card.prompt));
}
assert.equal(cmd.name,'shadow-chat');
const ids={},calls=[];
let serial=0;
const remote={session:{async create(opts){assert.deepEqual(opts,{});return {ok:true,value:{sessionId:'new-'+ ++serial}};}},commands:{async execute(id){calls.push(id);return {ok:true};}}};
for(const who of ['阿尔法','贝塔','阿尔法'])await sendIsolated(remote,ids[who],{name:who},id=>ids[who]=id);
remote.session.create=async()=>({ok:false});
assert.equal(await sendIsolated(remote,null,{},()=>assert.fail()),null);
assert.deepEqual(calls,['new-1','new-2','new-1']);
ctx.llm.listProviders=()=>[{id:'alternate'}];
await reply(ctx,agent,{...input,route:['alternate','model-b']},null,at(12));
assert.equal(request.provider,'alternate');assert.equal(request.model,'model-b');
assert.deepEqual(agent.options,{provider:'test',model:'test'});
const blank={session:{id:'empty',header:{}}};
await reply(ctx,blank,{...input,route:['alternate','model-b']},null,at(12));assert.equal(request.model,'model-b');
await assert.rejects(reply(ctx,blank,input,null,at(12)),/没有默认模型/);
await reply(ctx,{session:{id:'routed',requestHeader:()=>({config:{provider:'p',model:'routed'}})}},input,null,at(12));assert.equal(request.model,'routed');
await reply(ctx,agent,input,null,at(12));assert.equal(request.model,'test');
console.log('PASS: isolated sessions, fail closed, per-request model selection');
import {continueInDSH} from './core.js';
const registered=new Map();
let stored,opened,attached,disposed,refreshed;
apply({systemPrompt,commands:{register:c=>registered.set(c.name,c)},tools:{register(){}},
  workspaceRegistry:{get:id=>id==='here'?{path:'project',attachSession:async id=>{assert.ok(disposed);attached=id}}:null},
  sessionData:{create:async(header,{seed})=>stored={header,seed}},
  agents:{createFromData:async data=>{assert.equal(data,stored);return {dispose(){disposed=true}}}}});
const ui={selection:{getSnapshot:()=>({sessionId:'current'})},
  workspaces:{list:{getSnapshot:()=>({items:[{workspaceId:'other',sessionIds:[]},{workspaceId:'here',sessionIds:['current']}]})}},
  sessions:{refresh:async()=>{assert.ok(attached);refreshed=true}},
  openSession:id=>{assert.ok(refreshed);opened=id}};
const bridge={get:()=>ui,remote:{commands:{async execute(id,line){
  assert.equal(id,'original');const [cmd,...rest]=line.split(' ');
  const result=await registered.get(cmd.slice(1)).handler({rawInput:rest.join(' ')});
  return {ok:true,value:{result}};
}}}};
const transcript=Array.from({length:15},(_,i)=>['问题 '+i,'回答 '+i+'\n第二行']);
const importInput={sourceId:'original',name,history:transcript};
await continueInDSH(bridge,importInput);
assert.equal(opened,stored.header.id);assert.equal(attached,opened);
assert.equal(stored.header.cwd,'project');
const events=stored.seed;
assert.ok(events[2].data.message.content[0].text.includes(cards.find(c=>c.name===name).prompt));
assert.deepEqual(events.map(e=>e.seq),events.map((_,i)=>i));
assert.deepEqual(events.filter(e=>['user/message','assistant/message'].includes(e.type)).map(e=>(e.data.message||e.data).content[0].text),transcript.flat());
assert.equal(events.filter(e=>e.type==='turn/end'&&e.data.reason.kind==='completed').length,15);
assert.equal(events.at(-1).type,'turn/end');
assert.ok(!events.some(e=>e.type.startsWith('inbox/')));
const customName='星野';
const profile={name:customName,prompt:'说话像个旅行诗人',special:'拿出一块草莓蛋糕'};
const customRole={name:customName,profile,dates:[{name:customName,month:3,day:2}]};
const midnight=Date.UTC(2026,2,1,16);
for(const offset of [-1,0,86400000]){
  await reply(ctx,agent,{...customRole,text:'晚上好'},null,midnight+offset);
  assert(request.system.includes(profile.prompt));
  assert.equal(request.system.includes(profile.special),offset===0);
}
const alpha=d.birthdays.find(r=>r.name==='阿尔法/奥莉薇');
const night=Date.UTC(2026,alpha.month-1,alpha.day,2-8);
const asleep=scene(d,name,{},night);
assert(asleep.birthday&&asleep.ask);
await reply(ctx,agent,{...input,profile:{...profile,name},wake:asleep.key},null,night);
assert([profile.prompt,profile.special,'疲惫',cards[2].prompt].every(v=>request.system.includes(v)));
await assert.rejects(reply(ctx,agent,{...input,profile},null,night));
await assert.rejects(reply(ctx,agent,{...customRole,text:'你好',dates:[{name:customName,month:2,day:30}]},null,night));
await continueInDSH(bridge,{...importInput,...customRole});
assert(stored.seed[2].data.message.content[0].text.includes(profile.prompt));
const party={...customRole,dates:[],forceBirthday:true};
await reply(ctx,agent,{...party,text:'生日快乐',manual:'喝茶'},null,midnight-1);
assert(request.system.includes(profile.special)&&request.system.includes('喝茶'));
await reply(ctx,agent,{...party,forceBirthday:false,text:'你好'},null,midnight-1);
assert(!request.system.includes(profile.special));
assert(scene(d,name,{forceBirthday:true},at(2)).ask);
assert(scene(d,name,{forceBirthday:true,wake:sleep.key},at(2)).tired);
await continueInDSH(bridge,{...importInput,...party});
assert(stored.seed[2].data.message.content[0].text.includes(profile.special));
console.log('PASS: manual birthday, reset, activity, sleep and native import');
console.log('PASS: birthday boundaries, aliases, sleep, custom prompts, native import');
opened=null;await assert.rejects(continueInDSH(bridge,{...importInput,history:[]}));assert.equal(opened,null);
ui.selection.getSnapshot=()=>({});
await assert.rejects(continueInDSH(bridge,importInput),/工作区/);
console.log('PASS: 15 completed native turns, full transcript, persona, workspace, no generation');
console.log('PASS: 17 cards, sleep gate, tired expiry, activity override, history, simulated model');
console.log('PASS: calendar, 192 slots, leap day, midnight, host tool, package');
{
  const calls=[];
  const workspace={workspaces:{list:{getSnapshot:()=>({items:[{workspaceId:'library'}]})}},
    sessions:{refresh:async()=>{}},openSession:id=>calls.push(id)};
  const session={
    async create(opts){calls.push(opts);return {ok:true,value:{sessionId:opts.sessionId}};},
    async prompt(request,signal){signal.throwIfAborted();calls.push(request);return {ok:true,value:{accepted:true}};}
  };
  const ctx={get:()=>workspace,remote:{session}};
  for(const [id,q] of [['','问题'],['missing','问题'],['library','  ']])
    await assert.rejects(searchLore(ctx,id,q),/invalid/);
  assert.deepEqual(calls,[]);
  await searchLore(ctx,'library','暗影在第七卷叫什么？');
  assert.equal(calls[0].workspaceId,'library');
  const id=calls[0].sessionId;
  assert.equal(calls[1].sessionId,id);
  assert.deepEqual(calls[1].content,[{type:'text',text:'暗影在第七卷叫什么？'}]);
  assert.match(loreSection.text({session:{id}}),/grep.*只读.*\n.*时间线.*\n.*行号/);
  assert.equal(loreSection.text({session:{id:'session-normal'}}),'');
  assert.equal(loreSection.text({}),'');
  assert.equal(calls[2],id);
  calls.length=0;
  session.selectModel=async opts=>{calls.push(opts);return {ok:true};};
  await searchLore(ctx,'library','问题',['provider-a','model-b']);
  const second=calls[0].sessionId;
  assert.notEqual(id,second);
  assert.deepEqual(calls[1],{sessionId:second,provider:'provider-a',model:'model-b'});
  assert.equal(calls[2].sessionId,second);
  assert.equal(calls[3],second);
  calls.length=0;
  session.selectModel=async()=>({ok:false});
  await assert.rejects(searchLore(ctx,'library','问题',['a','b']),/loreModelError/);
  assert.equal(calls.length,1);
  assert.equal(calls[0].workspaceId,'library');
  session.prompt=async()=>({ok:false});
  await assert.rejects(searchLore(ctx,'library','问题'),/prompt/);
  assert.equal(calls.length,2);
  // Leaving the panel during creation must not submit the stale question.
  const early=new AbortController();
  session.create=async ({sessionId})=>{early.abort();return {ok:true,value:{sessionId}};};
  session.prompt=async()=>assert.fail('prompt after cancellation');
  await assert.rejects(searchLore(ctx,'library','问题',null,early.signal),{name:'AbortError'});
  // A prompt may finish after unmount even when the host ignores the signal.
  const late=new AbortController();
  session.create=async ({sessionId})=>({ok:true,value:{sessionId}});
  session.prompt=async (_,signal)=>{
    assert.equal(signal,late.signal);late.abort();return {ok:true,value:{accepted:true}};
  };
  workspace.openSession=()=>assert.fail('stale session navigation');
  await assert.rejects(searchLore(ctx,'library','问题',null,late.signal),{name:'AbortError'});
  console.log('PASS: lore workspace, default and selected models, selection and prompt failures');
}


// Run the built client against two independent in-memory browser stores.
{
  const store=new Map();
  let failKey;
  const localStorage={
    get length(){return store.size;},
    key:i=>[...store.keys()][i],
    getItem:k=>store.get(k)??null,
    setItem(k,v){if(k===failKey)throw Error('quota');store.set(k,v);},
    removeItem:k=>store.delete(k)
  };
  let api;
  const win={localStorage,__ModuleLoader__:{load({factory}){api=factory(()=>({}));}}};
  const source=read('client.js').replace('  return {inject:', '  return {pendingBirthdays,readSeen,seenKey,exportRoom,planRoom,applyRoom,load,chatKey,key,readChats,saveChats,switchChat,commitChat,zh,en}; return {inject:');
  new Function('window','localStorage',source)(win,localStorage);
  {
    const {pendingBirthdays,readSeen,seenKey}=api;
    const today={time:'2026-12-31 23:59',birthdays:[{name:'A',days:0},{name:'B',days:1}]};
    const groups=lead=>pendingBirthdays(today,lead,readSeen());
    assert.deepEqual(groups(false).map(g=>g.names),[['A']]);
    const [a,b]=groups(true);
    const panel=read('panel.js');
    const handler=panel.slice(panel.indexOf('    function dismiss(group)'),panel.indexOf('    const btn=',panel.indexOf('    function dismiss(group)')));
    let seen=readSeen(),bursts=0;
    const click=group=>new Function('s','seen','readSeen','mark','localStorage','seenKey','dialog','birthdayBurst',
      handler+';return dismiss;')(today,seen,readSeen,value=>{seen=value;},localStorage,seenKey,{current:{}},()=>bursts++)(group);
    click(b);
    assert.equal(bursts,0);
    assert.deepEqual(groups(true),[a]);
    click(a);
    assert.equal(bursts,1);
    assert.deepEqual(seen,readSeen());
    assert.deepEqual(groups(true),[]);
    today.birthdays.push({name:'C',days:0},{name:'D',days:0});
    assert.deepEqual(groups(true).map(g=>g.names),[['C','D']]);
    const tomorrow={time:'2027-01-01 00:00',birthdays:[{name:'B',days:0}]};
    assert.deepEqual(pendingBirthdays(tomorrow,true,readSeen())[0].names,['B']);
    localStorage.removeItem(seenKey);
  }
  const {key,chatKey,exportRoom,planRoom,applyRoom,load,readChats,switchChat,saveChats}=api;
  for(const dict of [api.zh,api.en]){
    assert.ok(dict.loreDownload&&dict.download);
    assert.notEqual(dict.loreDownload,dict.download);
  }
  const name='测试角色',history=[['你好','欢迎']],profile={name,prompt:'自定义',special:'生日'};
  const atLimit=[['问'.repeat(6000),'答'.repeat(6000)]];
  store.set(key,JSON.stringify({rows:[{name,month:2,day:29,id:'old'}],profiles:[profile],lead:false}));
  store.set(chatKey(name),JSON.stringify({sessionId:'old-device',history,archives:[{sessionId:'old-device-2',history:atLimit}]}));
  assert.deepEqual(exportRoom(false).chats,[]);
  const file=JSON.parse(JSON.stringify(exportRoom(true)));
  assert(!JSON.stringify(file).includes('old-device'));
  store.clear();
  failKey=key;
  assert.throws(()=>applyRoom(planRoom(file)),/quota/);
  assert.equal(store.size,0);
  failKey=undefined;
  for(const bad of [{format:'future'},{rows:[{name,month:2,day:30}]},{profiles:[{}]},{chats:[{name,threads:[{history:[1]}]}]}]){
    assert.throws(()=>planRoom({...file,...bad}));
  }
  assert.throws(()=>planRoom({...file,profiles:[{...profile,prompt:'  '}]}));
  for(const [question,answer] of [['问'.repeat(6001),'答'],['问','答'.repeat(6001)]]){
    const oversized={sessionId:'',history:[[question,answer]]};
    assert.throws(()=>planRoom({...file,chats:[{name,threads:[oversized]}]}),/invalid backup/);
    for(const chat of [{...oversized,archives:[]},{sessionId:'',history,archives:[oversized]}]){
      store.set(chatKey(name),JSON.stringify(chat));
      assert.throws(()=>exportRoom(true),/invalid backup/);
      assert.deepEqual(exportRoom(false).chats,[]);
      assert.deepEqual(JSON.parse(store.get(chatKey(name))),chat);
      store.delete(chatKey(name));
    }
  }
  assert.equal(store.size,0);
  const plan=planRoom(file);
  assert.deepEqual(plan.counts,[1,1,2,0]);
  applyRoom(plan);
  assert.equal(load().lead,false);
  assert.notEqual(load().rows[0].id,'old');
  assert.deepEqual(load().profiles,[profile]);
  assert.deepEqual(planRoom(file).counts,[0,0,0,4]);
  const people=readChats([name]),current=people[name];
  assert.equal(current.sessionId,'');
  assert.deepEqual(current.history,history);
  assert.deepEqual(current.archives[0].history,atLimit);
  assert.deepEqual(switchChat(current,0).archives[0].history,history);
  assert.equal(saveChats({[name]:{...current,sessionId:'new-device'}},{current:people}),'');
  const other={...file,profiles:[{...profile,prompt:'different'}],chats:[{name,threads:[{history:[['x','y']]}]}]};
  applyRoom(planRoom(other));
  assert.deepEqual(load().profiles,[profile]);
  assert.equal(readChats([name])[name].sessionId,'new-device');
  assert.equal(readChats([name])[name].archives.length,2);
  const thread={...current,loreWorkspace:'library',forceBirthday:true,manual:'喝茶'};
  const blank=switchChat(thread);
  assert.equal(blank.loreWorkspace,'library');
  assert.equal(switchChat(blank,0).loreWorkspace,'library');
  assert(!blank.forceBirthday&&!blank.manual);
  const base=readChats([name])[name];
  const makeReply=q=>({...base,history:[...base.history,[q,'答']]});
  const first=await api.commitChat(name,base,makeReply('甲'),true);
  assert(!first.conflict);
  await assert.rejects(api.commitChat(name,base,switchChat(base)),/stale/);
  const second=await api.commitChat(name,base,makeReply('乙'),true);
  assert(second.conflict);
  const latest=readChats([name])[name];
  assert.deepEqual(latest.history,makeReply('甲').history);
  assert.deepEqual(latest.archives[0],{sessionId:'',history:makeReply('乙').history});
  assert.deepEqual(latest.archives.slice(1),base.archives);
  assert(!store.get(chatKey(name)).includes('loreWorkspace'));
  store.delete(chatKey(name));
  await assert.rejects(api.commitChat(name,base,makeReply('丙'),true),/stale/);
  assert(!store.has(chatKey(name)));
  console.log('PASS: parallel replies, stale writes, thread settings and locale keys');
  console.log('PASS: migration, optional chats, duplicate and invalid files, rollback, local conflicts');
}

// Render the bundled Chat and Roster with a fixed hook order and simulated browser events.
function chatWindow(initial){
  const name='测试角色',state={profiles:[{name,prompt:'测试',special:''}],rows:[]};
  const hooks=[],listeners={},requests=[],prompts=[];
  let index,controls,mount=true,api;
  function useState(init){
    const i=index++;
    if(mount)hooks[i]=typeof init==='function'?init():init;
    return [hooks[i],v=>{hooks[i]=typeof v==='function'?v(hooks[i]):v;}];
  }
  const react={useState,useRef:v=>useState({current:v})[0],useEffect:fn=>{if(mount)fn();},
    createElement(type,props,...children){
      if(typeof type==='function')return type(props);
      controls.push({type,props,children});
    }};
  const win={__ModuleLoader__:{load({factory}){api=factory(()=>react);}},
    addEventListener(type,fn){listeners[type]=fn;},
    confirm(msg){prompts.push(msg);tab.onConfirm?.();return tab.accept;},
    localStorage:{
      getItem:k=>k===key&&tab.chat?JSON.stringify(tab.chat):null,
      setItem(k,v){assert.equal(k,key);if(tab.full)throw Error('quota');tab.chat=JSON.parse(v);}
    }};
  new Function('window',read('client.js').replace('  return {inject:', '  return {Chat,chatKey,zh}; return {inject:'))(win);
  const key=api.chatKey(name);
  const remote={
    models:{catalog:async()=>({ok:false})},
    session:{create:async()=>({ok:true,value:{sessionId:'new'}})},
    commands:{async execute(id,command){
      requests.push({id,...JSON.parse(command.slice('/shadow-chat '.length))});
      tab.onReply?.();
      return {ok:true,value:{result:{kind:'success',text:'回复'}}};
    }}
  };
  function render(){
    index=0;controls=[];
    api.Chat({busyRef:{},state,ctx:{get:()=>null,remote},now:Date.now(),t:k=>api.zh[k],target:{}});
    mount=false;
    return controls;
  }
  const tab={chat:initial,requests,prompts,
    sync:()=>listeners.storage({key}),
    focus:()=>listeners.focus(),
    input:()=>render().find(c=>c.type==='input'&&c.props.maxLength===1500).props,
    type:value=>tab.input().onChange({target:{value}}),
    send:()=>render().find(c=>c.type==='form').props.onSubmit({preventDefault(){},stopPropagation(){}}),
    button:label=>render().find(c=>c.type==='button'&&c.children[0]===label)?.props
  };
  render().find(c=>c.props?.key===name).props.onClick();
  return tab;
}
{
  const a={sessionId:'a',history:[['甲','一']],archives:[]};
  const b={sessionId:'b',history:[['乙','二']],archives:[]};
  for(const imported of [false,true]){
    const tab=chatWindow(imported?{...a,sessionId:''}:a);
    tab.type('给甲的草稿');
    tab.chat=imported?{...b,sessionId:''}:b;
    tab.sync();
    await tab.send();
    assert.equal(tab.requests.length,0);
    assert.equal(tab.prompts.length,1);
    assert.equal(tab.input().value,'给甲的草稿');
    tab.accept=true;
    await tab.send();
    assert.equal(tab.requests.length,1);
    assert.deepEqual(tab.requests[0].history,b.history);
    assert.equal(tab.input().value,'');
    assert(!('draftThread' in tab.chat));
  }
  const focused=chatWindow(a);
  focused.type('草稿');
  focused.chat=b;
  focused.focus();
  focused.accept=true;
  focused.onConfirm=()=>{focused.chat=a;};
  await focused.send();
  assert.equal(focused.requests.length,0); // Chat changed during confirmation.
  await focused.send();
  assert.equal(focused.prompts.length,1); // Back in the original chat.
  assert.equal(focused.requests[0].id,'a');
  const tab=chatWindow(a);
  tab.type('旧草稿');
  tab.chat=b; // Storage event has not arrived yet.
  await tab.send();
  await tab.send();
  assert.equal(tab.requests.length,0);
  assert.equal(tab.prompts.length,1);
  tab.type('');
  tab.type('新草稿');
  await tab.send();
  assert.equal(tab.prompts.length,1);
  assert.equal(tab.requests[0].text,'新草稿');
  console.log('PASS: draft confirmation after cross-window switches and late storage events');
}
{
  const original={sessionId:'old',history:[['原问题','原回复']],archives:[{sessionId:'other',history:[['无关','存档']]}]};
  const recovered={sessionId:'',history:[...original.history,['新问题','回复']],archives:[]};
  const tab=chatWindow(original);
  tab.type('新问题');
  tab.onReply=()=>{tab.chat=null;};
  await tab.send();
  assert.equal(tab.chat,null); // Do not undo a deletion without explicit action.
  assert(tab.input().disabled);
  assert(tab.button('另存为新对话'));
  tab.full=true;
  await tab.button('另存为新对话').onClick();
  assert.equal(tab.chat,null);
  tab.full=false;
  await tab.button('另存为新对话').onClick();
  assert.deepEqual(tab.chat,recovered);
  assert.equal(tab.requests.length,1);
  assert(!tab.input().disabled);
  assert(!tab.button('另存为新对话'));
  tab.onReply=null;
  tab.type('继续');
  await tab.send();
  assert.equal(tab.requests[1].id,'new');
  assert.deepEqual(tab.requests[1].history,recovered.history);

  const retry=chatWindow(original);
  retry.full=true;
  retry.type('新问题');
  await retry.send();
  retry.full=false;
  retry.chat=null; // Cleared after the first failed save.
  await retry.button('重试保存').onClick();
  assert.equal(retry.chat,null);
  const latest={sessionId:'latest',history:[['另一个窗口','新对话']],archives:[]};
  retry.chat=latest;
  await retry.button('另存为新对话').onClick();
  assert.deepEqual(retry.chat,{...latest,archives:[{sessionId:'',history:recovered.history}]});
  assert.equal(retry.requests.length,1);

  const quota=chatWindow(original);
  quota.full=true;
  quota.type('新问题');
  await quota.send();
  quota.full=false;
  await quota.button('重试保存').onClick();
  assert.deepEqual(quota.chat,{...original,history:recovered.history});
  assert.equal(quota.requests.length,1);
  console.log('PASS: explicit recovery after deletion, concurrent recreation and quota retries');
}

// Exercise the same animation that ships in client.js, at a fixed frame rate.
{
  const css=read('overdrive-slider.css'),source=read('circuit-flow.js');
  assert(read('client.js').replaceAll('\r\n','\n').includes(source.replaceAll('\r\n','\n')));
  assert.match(css,/@media \(prefers-reduced-motion:no-preference\)/);
  assert.match(css,/\.ces-track:active \.ces-knob/);
  for(const [rule] of css.matchAll(/\.ces-knob\b[^{]*\{[^}]*\}/g)){
    assert.doesNotMatch(rule,/\bscale\s*[:(]|transition:\s*scale/);
  }
  assert.match(css,/\.ces-knob-motion\s*\{\s*translate:[^;]*--eminence-pull/);
  assert.match(css,/\.ces-visuals\s*\{\s*clip-path:[^;]*--ces-fill-edge[^;]*--eminence-pull/);
  let resize,visibility,frame,changed,level='Max',reduced=false,dark=true;
  let cancelled=0,removed=0,brightest=0,sparks=0,power;
  const flashes=[],strokes=new Set(),visited=new Set();
  const ctx={setTransform(){},clearRect(){},beginPath(){},
    createRadialGradient(){assert.fail('moving dots on the circuit');},
    createLinearGradient:()=>({addColorStop(){}}),
    stroke(){strokes.add(this.strokeStyle);brightest=Math.max(brightest,this.globalAlpha);},
    moveTo(x,y){
      assert(x>=0&&x<=this.width&&y>=0&&y<=28);
      // Every point follows an existing wire, including the repeated tile.
      const u=x%180;
      const i=circuitLines.findIndex(line=>u>=line[0][0]&&u<=line.at(-1)[0]&&Math.abs(circuitPoint(line,u)[1]-y)<1e-6);
      assert(i>=0,'pulse left the circuit');
      visited.add(i);
    },
    lineTo(x,y){this.moveTo(x,y);}};
  let turns=0,lit=false,dust=0,peak=0;
  const weights=new Set(),tipColors=new Set(),dustColors=new Set();
  function withinFlash(x,y){
    assert(x>=2&&x<=94&&y>=2&&y<=54,'flash clipped by canvas');
  }
  const tip={...ctx,
    clearRect(){lit=false;peak=0;},
    moveTo(x,y){withinFlash(x,y);this.previous=null;this.last=[x,y];},
    lineTo(x,y){
      withinFlash(x,y);
      const dx=x-this.last[0],dy=y-this.last[1];
      if(this.previous&&Math.abs(this.previous[0]*dy-this.previous[1]*dx)>.01)turns++;
      this.previous=[dx,dy];this.last=[x,y];
    },
    arc(x,y,r){withinFlash(x-r,y-r);withinFlash(x+r,y+r);assert(r>0&&r<1.5);},
    fill(){dustColors.add(this.fillStyle);dust++;lit=true;peak=Math.max(peak,this.globalAlpha);},
    stroke(){tipColors.add(this.strokeStyle);sparks++;lit=true;weights.add(this.lineWidth);peak=Math.max(peak,this.globalAlpha);}};
  const makeCanvas=brush=>({clientWidth:0,clientHeight:0,getContext:()=>brush,
    setAttribute(k,v){assert.equal(k,'aria-hidden');assert.equal(v,'true');},remove(){removed++;}});
  const canvas=makeCanvas(ctx),burst=makeCanvas(tip),canvases=[canvas,burst];
  const impacts=[],motion={style:{transform:'translateX(100%)'}};
  let shift=0,steps=4;
  const knob={append(el){assert.equal(el,burst);},animate(keys,options){
    for(const key of keys)assert.match(key.transform,/^translateX\((?:0|-?1px)\)$/);
    assert.equal(keys[0].transform,'translateX(0)');
    assert.equal(keys.at(-1).transform,'translateX(0)');
    assert(keys.every(k=>k.transform==='translateX(0)'||k.transform===keys[1].transform));
    impacts.push(keys[1].transform);flashes.push(options.duration);return {cancel(){cancelled++;}};
  }};
  const visuals={append(el){assert.equal(el,canvas);}};
  const labels=['off','low','medium','high','max'];
  const track={isConnected:true,querySelector:s=>({'.ces-knob':knob,'.ces-visuals':visuals,'.ces-knob-motion':motion})[s],
    style:{setProperty(k,v){assert.equal(k,'--eminence-pull');shift=Number(v);},removeProperty(){shift=0;}},
    setAttribute(k,v){assert.equal(k,'data-eminence-power');power=Number(v);},
    removeAttribute(){power=null;},getAttribute:k=>({
      'aria-valuetext':level,'aria-valuemax':String(steps),'aria-valuenow':String(labels.indexOf(level?.toLowerCase()))
    })[k]};
  const document={body:{hasAttribute:()=>dark},createElement:()=>canvases.shift(),
    addEventListener(_,fn){visibility=fn;},removeEventListener(_,fn){assert.equal(fn,visibility);visibility=null;}};
  class Observer{constructor(fn){resize=fn;}observe(el){assert.equal(el,canvas);}disconnect(){resize=null;}}
  class LevelObserver{
    constructor(fn){changed=fn;}
    observe(el,options){
      assert(el===track||el===motion);
      assert(options.attributeFilter.includes(el===track?'aria-valuetext':'style'));
    }
    disconnect(){changed=null;}
  }
  const {circuitLines,circuitPoint,installCircuitFlow}=new Function('document','window','ResizeObserver',
    'requestAnimationFrame','cancelAnimationFrame','MutationObserver','matchMedia',
    source+'\nreturn {circuitLines,circuitPoint,installCircuitFlow};')(
    document,{devicePixelRatio:1.5},Observer,fn=>frame=fn,()=>{frame=null;},LevelObserver,
    ()=>({get matches(){return reduced;}}));

  // Check both directions of the SVG paths so a mask edit cannot silently
  // leave the luminous pulses travelling on the old wires.
  const svg=css.match(/%3Cpath d='([^']+)'/)[1].split('M').slice(1);
  assert.equal(svg.length,circuitLines.length);
  for(const [i,line] of circuitLines.entries()){
    const data=points=>points.map(([x,y],j)=>j&&points[j-1][1]===y?'H'+x:(j?'L':'')+x+' '+y).join('');
    assert([data(line),data([...line].reverse())].includes(svg[i]));
    for(const p of line)assert.deepEqual(circuitPoint(line,p[0]),p);
  }
  const dispose=installCircuitFlow(track);
  const move=pct=>{motion.style.transform='translateX('+pct*100+'%)';changed();return pct+shift;};
  const select=(value,arrive=true)=>{
    level=value;changed();
    if(arrive&&value&&value!=='Auto')move(labels.indexOf(value.toLowerCase())/steps);
  };
  const layout=width=>{canvas.clientWidth=ctx.width=width;canvas.clientHeight=width?28:0;resize();};
  const run=(start,ms)=>{brightest=0;for(let t=start;t<start+ms;t+=17)frame(t);return brightest;};
  layout(216);run(0,500);assert.equal(sparks,0);
  select(null);select('Max');run(500,600);assert.equal(sparks,0);
  select('Max');select('Off',false);steps=100;select('Auto');layout(0);assert.equal(power,0);assert(!frame);
  assert.equal(move(.31),.31);
  steps=4;
  assert.deepEqual(flashes,[]);
  select('Low');select('Low');assert.equal(power,1);assert(!frame);
  // Resist departure, pass the midpoint without changing the selection
  // boundary, then pull into the next notch. Preview can precede motion.
  assert(move(.3125)<.29);
  assert.equal(move(.375),.375);
  select('Medium',false);layout(216);assert.equal(power,2);assert.equal(canvas.width,324);
  assert.equal(flashes.length,1);
  assert(move(.4375)>.46);
  assert.equal(move(.5),.5);assert.equal(flashes.length,2);
  assert.match(impacts[0],/translateX\(-/);assert.match(impacts[1],/translateX\([1-9]/);
  const medium=run(1100,800);
  select('High');assert.equal(power,3);
  const high=run(1900,1300);
  assert.equal(sparks,0);assert.deepEqual(flashes,[180,180,180]);
  select('Max',false);move(.84);frame(3199);
  assert.equal(sparks,0);assert.equal(flashes.length,3);
  select('MAX');assert.equal(power,4);assert.equal(flashes.length,4);
  visited.clear();frame(3200);frame(3217);
  const early=peak;
  run(3234,68);const full=peak;
  run(3302,102);assert(dust>0&&sparks>0&&weights.size>4);
  frame(3430);assert(early<full&&peak<full&&peak>0);
  frame(3460);assert(!lit,'Max flash must clear at 260 ms');
  assert.equal(ctx.lineCap,'butt');
  const first=sparks,firstDust=dust,max=run(3500,1100);
  assert(max>high&&high>medium&&medium>0);
  assert.equal(visited.size,8);assert.equal(sparks,first);
  // Stay at Max across several former idle intervals, including a resize.
  run(4600,12000);select('Max');layout(320);run(16600,6000);
  assert.equal(sparks,first,'Max flashed again without a level change');
  assert.equal(dust,firstDust);
  assert(turns>0&&!lit);
  assert(strokes.has('#ff153e'));
  assert.deepEqual(tipColors,new Set(['#ff153e','#ffb281','white']));
  assert.deepEqual(dustColors,new Set(['#ffb281','white']));
  tipColors.clear();dustColors.clear();
  strokes.clear();dark=false;select('High');run(22600,250);
  assert(strokes.has('#5034ff')&&!strokes.has('#ff153e'));
  select('Max');run(22900,310);assert(sparks>first&&!lit);
  assert.deepEqual(tipColors,new Set(['#5034ff','#47dcff','white']));
  assert.deepEqual(dustColors,new Set(['#47dcff','white']));
  const second=sparks;
  document.hidden=true;visibility();assert(!frame);
  document.hidden=false;visibility();assert(frame);
  run(23300,6000);assert.equal(sparks,second);assert.equal(canvas.width,480);
  // Reverse before arrival, then sweep a four-position track without ever
  // moving backwards, changing the closest tick or leaving either endpoint.
  select('High',false);move(.9);select('Max');assert.equal(flashes.length,6);
  select('Off');assert.equal(flashes.length,7);
  steps=3;
  let previous=-1;
  for(let i=0;i<=600;i++){
    const shown=move(i/600);
    assert(shown>previous&&shown>=0&&shown<=1);
    assert.equal(Math.round(shown*steps),Math.round(i/600*steps));
    if(i%100===0)assert.equal(shown,i/600);
    previous=shown;
  }
  steps=4;select('High');reduced=true;layout(0);select('Max');assert(!frame);assert.equal(flashes.length,8);
  assert.equal(move(.3),.3);
  dispose();assert(removed===2&&!frame&&!resize&&!visibility&&!changed&&power===null);
  assert.equal(cancelled,flashes.length);
  console.log('PASS: graded flow, detents, directional impact, one flash per Max arrival, theme and teardown');
}

// Drive home navigation and preference changes without real timers or a browser.
{
  let home=null,whale=false,callback,observer,click;
  const moon={style:{},getContext:()=>({clearRect(){},fillRect(){}}),setAttribute(){},remove(){}};
  const body={append(){},hasAttribute:k=>k==='data-ds-dark-theme'||whale};
  const document={body,createElement:()=>moon,querySelector:()=>home&&{parentElement:home},
    addEventListener(type,fn){if(type==='click')click=fn;},removeEventListener(){}};
  const reduced={matches:false,addEventListener(){},removeEventListener(){}};
  class Observer{constructor(fn){observer=fn;}observe(){}disconnect(){}}
  const install=new Function('document','window','matchMedia','MutationObserver','setTimeout','clearTimeout',
    read('blood-moon.js')+'\nreturn installBloodMoon;')(
      document,{getSelection:()=>null},()=>reduced,Observer,fn=>{callback=fn;},()=>{callback=null;});
  const dispose=install();
  assert(moon.hidden&&!callback);
  const navigate=()=>observer([{type:'childList',addedNodes:[{nodeType:1,matches:()=>true}],removedNodes:[]}]);
  home={isConnected:true,contains:()=>true};navigate();
  callback();
  assert(!moon.hidden);
  whale=true;observer([{type:'attributes'}]);
  assert(moon.hidden&&!callback);
  whale=false;observer([{type:'attributes'}]);
  click({button:0,target:{closest:()=>null}});
  assert(!moon.hidden);
  home=null;navigate();
  assert(moon.hidden&&!callback);
  reduced.matches=true;home={isConnected:true};navigate();
  assert(moon.hidden&&!callback);
  dispose();
  console.log('PASS: automatic and manual moon, navigation, whale and reduced motion');
}

{
  const {mockRemote,chatPrefix}=await import('./core.js');
  const payload={name:'Alpha',text:'ping',history:[]};
  let session;
  const failed=await sendIsolated(mockRemote(true),null,payload,id=>session=id);
  assert.equal(failed.value.result.kind,'error');
  const retry=await sendIsolated(mockRemote(),session,payload,()=>assert.fail());
  assert.equal(retry.value.result.kind,'success');
  assert.ok(retry.value.result.text.startsWith(chatPrefix(payload)));
  assert.ok(retry.value.result.text.endsWith('ping'));

  const source=read('panel.js');
  const hook=new Function('useRef','useState','useEffect','window','localStorage',
    source.slice(source.indexOf('function useMoonPosition'),source.indexOf('function DebugPage'))+';return useMoonPosition()');
  const storage=new Map();
  const viewport={innerWidth:800,innerHeight:600,addEventListener(k,fn){this.resize=fn;}};
  function mount(){
    let effect;
    const props=hook(current=>({current}),init=>[init(),()=>{}],fn=>effect=fn,viewport,
      {getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)});
    props.ref.current={style:{},offsetWidth:35,offsetHeight:100,setPointerCapture(){},
      getBoundingClientRect(){return {left:parseFloat(this.style.left??765),top:parseFloat(this.style.top??200)};}};
    effect();
    return props;
  }
  const props=mount();
  const event={currentTarget:props.ref.current,isPrimary:true,button:0,pointerId:1,clientX:780,clientY:220};
  props.onPointerDown(event);
  props.onPointerMove({...event,clientX:315,clientY:420});
  props.onPointerUp(event);
  let blocked=false;
  props.onClickCapture({detail:1,stopPropagation(){blocked=true;}});
  assert.ok(blocked);
  const restored=mount().ref.current.style;
  assert.equal(restored.left,'300px');
  assert.equal(restored.top,'400px');
  viewport.innerWidth=240;
  viewport.resize();
  assert.equal(restored.left,'205px');
  props.onPointerDown(event);
  props.onPointerMove({...event,clientX:781});
  props.onPointerUp(event);
  props.onClickCapture({detail:1,stopPropagation:()=>assert.fail()});
  viewport.innerWidth=800;
  for(const [x,y,left,top] of [[24,200,0,200],[750,200,765,200],[300,15,300,0],
    [300,490,300,500],[12,5,12,0],[25,200,25,200],[755,200,765,200]]){
    const moon=mount(),currentTarget=moon.ref.current;
    const rect=currentTarget.getBoundingClientRect();
    moon.onPointerDown({...event,currentTarget,clientX:rect.left,clientY:rect.top});
    moon.onPointerMove({...event,clientX:x,clientY:y});
    moon.onPointerUp(event);
    assert.equal(currentTarget.style.left,left+'px');
    assert.equal(currentTarget.style.top,top+'px');
  }
  const docked=mount().ref.current.style;
  viewport.innerWidth=1000;
  viewport.resize();
  assert.equal(docked.left,'965px');
  console.log('PASS: moon drag, click, restore, resize and local mock retry');
}

{
  const src=read('panel.js');
  const h=(tag,props,...children)=>({tag,props,children});
  const render=new Function('h','useState','useEffect','useRef','document',
    src.slice(src.indexOf('  function lineSize'),src.indexOf('  function DebugPage'))+
    'return {BubbleSample,lineSize}');
  const {BubbleSample,lineSize}=render(h,v=>[v],()=>{},()=>({}),{});
  assert.equal(lineSize('12345...'),'short');
  assert.equal(lineSize('123456\n7'),'medium');
  assert.equal(lineSize('1234567890123456'),'long');
  for(const dark of [false,true]){
    const tree=BubbleSample({dark,path:dark?'M0 0':null,value:'123456\n7',width:240,flow:dark,guides:true});
    const [svg,area]=tree.children[1].children[0].children;
    assert.equal(svg.children[0].tag,dark?'path':'rect');
    assert.equal(area.props.className,'dshwv-text');
    const row=area.children[0];
    assert.equal(row.props['data-eminence-line'],'medium');
    assert.equal(row.props['data-eminence-rice'],dark?'true':undefined);
    assert.equal(row.children[1].tag,'br');
  }
  console.log('PASS: bubble themes, fallback, manual breaks and size tiers');
}

{
  const window=new EventTarget(),store=new Map(),styles=[],attrs=new Map([['data-ds-dark-theme','']]);
  const document={
    head:{append:s=>styles.push(s)},
    createElement:()=>({remove(){this.removed=true;}}),
    body:{setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k)}
  };
  const active=new Set();
  const start=name=>()=>{active.add(name);return ()=>active.delete(name);};
  const install=Function('window','document','localStorage','installFish','installSilk','installLevels','zh','en',
    read('appearance.js').replace('/* WALLPAPER */','{resonance:"resonance",classic:"classic",silk:"silk",fish:"fish"}')+';return installAppearance'
  )(window,document,{getItem:k=>store.get(k)},start('fish'),start('silk'),start('levels'),{},{});
  function change(id,mode,image){
    const key='dsh-eminence.look.v1.'+id;
    store.set(key,JSON.stringify({mode,image}));
    window.dispatchEvent(new Event(key));
  }
  const dispose=install();
  assert.equal(attrs.get('data-eminence-fish'),'auto');
  assert(active.has('silk'));
  change('fish','slime');
  assert.equal(attrs.get('data-eminence-fish'),'slime');
  assert(attrs.has('data-ds-dark-theme'));
  change('fish','stock');
  assert(!active.has('fish'));
  assert.equal(styles[2].textContent,'');
  change('effort','resonance');
  assert(!active.has('silk')&&active.has('levels'));
  assert.equal(styles[1].textContent,'resonance');
  change('effort','classic');
  assert(!active.has('silk')&&active.has('levels'));
  assert.equal(styles[1].textContent,'classic');
  const image='data:image/webp;base64,YWJj';
  change('effort','custom',image);
  change('wallpaper','custom',image);
  assert(!active.size);
  dispose();
  assert(styles.every(s=>s.removed));
  const cleanup=install();
  assert(styles[3].textContent.includes(image)&&styles[4].textContent.includes(image));
  change('effort','custom','url(bad)');
  assert(active.has('silk'));
  cleanup();
  assert(!active.size);
  console.log('PASS: appearance defaults, fixed slime, stock, classic, image restore and effect cleanup');
}

// Check the generated skin, including tracks added after the picker opens.
{
  let plugin,dispose,scan;
  const window=new EventTarget(),attrs=new Map(),canvases=new Set(),styles=[];
  window.__ModuleLoader__={load:({factory})=>{plugin=factory(()=>({}));}};
  const key='dsh-eminence.look.v1.effort';
  let mode='overdrive';
  const change=value=>{
    mode=value;
    window.dispatchEvent(Object.assign(new Event('storage'),{key}));
  };
  const body={nodeType:1,querySelectorAll:()=>[],matches:()=>false,setAttribute(){},removeAttribute(){}};
  const document={body,querySelectorAll:()=>[],head:{append:s=>styles.push(s)},
    addEventListener(){},removeEventListener(){},
    createElement:()=>({setAttribute(){},getContext:()=>({}),remove(){canvases.delete(this);}})};
  const track={nodeType:1,isConnected:true,querySelectorAll:()=>[],querySelector:()=>track,
    matches:s=>s.includes('.ces-track'),append:el=>canvases.add(el),
    getAttribute:k=>attrs.get(k),setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k),
    style:{removeProperty(){}}};
  class Observer{
    constructor(fn){this.fn=fn;}
    observe(el,options){if(el===body&&options.attributeFilter?.includes('data-ces-preview'))scan=this.fn;}
    disconnect(){}
  }
  new Function('window','document','localStorage','MutationObserver','matchMedia','ResizeObserver',
    'cancelAnimationFrame',read('client.js'))(window,document,
    {getItem:k=>k===key?JSON.stringify({mode}):null},Observer,()=>({matches:false}),Observer,()=>{});
  plugin.apply({
    effect(fn){if(fn.name==='installAppearance')dispose=fn();},
    locale:{bind:()=>k=>k},
    slots:{inject:(key,fn)=>fn(),register(){}}
  });
  assert(styles[1].textContent.includes('.eminence-flow'));
  const insert=()=>scan([{target:body,addedNodes:[track],removedNodes:[]}]);
  insert();insert();
  assert.deepEqual([...canvases].map(c=>c.className),['eminence-flow','eminence-max-flash']);
  track.isConnected=false;
  scan([{target:body,addedNodes:[],removedNodes:[track]}]);
  assert(!canvases.size&&!attrs.size);
  track.isConnected=true;insert();
  change('classic');
  assert(!canvases.size&&!attrs.size&&!styles[1].textContent.includes('.eminence-flow'));
  change('overdrive');insert();assert.equal(canvases.size,2);
  change('stock');assert(!canvases.size&&!attrs.size);
  change('overdrive');insert();dispose();
  assert(!canvases.size&&!attrs.size);
  console.log('PASS: overdrive restore, picker reopen, storage changes and teardown');
}

// Exercise the bundled effect in its real lexical scope, through overlay registration.
{
  let plugin,overlay,cleanup;
  const window=new EventTarget();
  window.__ModuleLoader__={load:({factory})=>{plugin=factory(()=>({}));}};
  const attached=new Set(),frames=new Map(),listeners=new Set(),observers=new Set(),styles=[];
  const attrs=new Map([['aria-valuemax','4'],['aria-valuenow','1'],['aria-valuetext','Low']]);
  const variables=new Map(),style={setProperty:(k,v)=>variables.set(k,v),removeProperty:k=>variables.delete(k)};
  const motion={isConnected:true,style:{transform:'translateX(30%)'}};
  const track={isConnected:true,style,clientWidth:216,clientHeight:28,
    append:el=>attached.add(el),closest:()=>({style}),matches:()=>false,
    getAttribute:k=>attrs.get(k),setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k),
    querySelector:s=>s==='.ces-knob-motion'?motion:track};
  const impacts=[];
  track.animate=(frames,{duration})=>{
    assert(frames.every(f=>/^translateX\(-?[01]px\)$|^translateX\(0\)$/.test(f.transform)));
    impacts.push([frames[1].transform,duration]);
    return {cancel(){}};
  };
  let dark=true,fills=0,sparks=0,lit=false,now=0,frameId=0,edge;
  const body={nodeType:1,querySelectorAll:s=>s.includes('.ces-track')?[track]:[],closest:()=>null,
    matches:()=>false,hasAttribute:()=>dark,setAttribute(){},removeAttribute(){}};
  function canvas(){
    const el={dataset:{},clientWidth:216,clientHeight:28,setAttribute(){},remove(){attached.delete(this);}};
    const tip=()=>el.className==='eminence-max-flash';
    const brush={save(){},restore(){},setTransform(){},getTransform:()=>({a:1}),
      beginPath(){},moveTo(){},lineTo(){},rect(x,y,w){edge=x+w;},clip(){},arc(){},
      createLinearGradient:()=>({addColorStop(){}}),
      clearRect(){if(tip())lit=false;},
      fill(){if(!tip())fills++;},stroke(){if(tip()){sparks++;lit=true;}}};
    el.getContext=()=>brush;
    return el;
  }
  const document={body,querySelectorAll:()=>[],head:{append:s=>styles.push(s)},
    addEventListener:(k,fn)=>listeners.add(fn),removeEventListener:(k,fn)=>listeners.delete(fn),
    createElement:tag=>tag==='canvas'?canvas():{remove(){}}};
  let syncMotion,syncTheme;
  class Observer{
    constructor(fn){this.fn=fn;}
    observe(el,options){
      observers.add(this);
      if(el===motion)syncMotion=this.fn;
      if(el===body&&options?.attributeFilter?.includes('data-ds-dark-theme'))syncTheme=this.fn;
    }
    disconnect(){observers.delete(this);}
  }
  const key='dsh-eminence.look.v1.effort',store=new Map();
  store.set(key,JSON.stringify({mode:'resonance'}));
  const change=mode=>{
    store.set(key,JSON.stringify({mode,image:'data:image/webp;base64,YWJj'}));
    window.dispatchEvent(Object.assign(new Event('storage'),{key}));
  };
  const reduced=Object.assign(new EventTarget(),{matches:false});
  new Function('window','document','localStorage','MutationObserver','matchMedia','ResizeObserver',
    'requestAnimationFrame','cancelAnimationFrame','performance',read('client.js'))(
    window,document,{getItem:k=>store.get(k)},Observer,()=>reduced,Observer,
    fn=>{frames.set(++frameId,fn);return frameId;},id=>frames.delete(id),{now:()=>now});
  plugin.apply({
    effect(fn){if(fn.name==='installAppearance')cleanup=fn();},
    locale:{bind:()=>k=>k},
    slots:{inject:(key,fn)=>fn(),register:({name})=>{if(name==='shell.overlay')overlay=true;}}
  });
  assert(overlay);
  const canvases=()=>Array.from(attached,c=>c.className??'silk');
  assert.deepEqual(canvases(),['eminence-resonance','eminence-max-flash']);
  assert(styles[1].textContent.includes('--eminence-pull'));
  assert(attrs.has('data-eminence-power')&&listeners.size===1);
  syncMotion();
  assert(Number(variables.get('--eminence-pull'))<0);
  assert.equal(motion.style.transform,'translateX(30%)');
  assert.equal(impacts.length,0);

  // Switch skins at Max, then drive the original slider's preview and
  // position independently. Only an actual arrival can ignite the knob.
  const select=(level,pct=level/4,steps=4)=>{
    attrs.set('aria-valuetext',steps===100?'Auto':['Off','Low','Medium','High','Max'][level]);
    attrs.set('aria-valuemax',String(steps));
    attrs.set('aria-valuenow',String(steps===100?pct*100:level+steps-4));
    motion.style.transform='translateX('+pct*100+'%)';
    syncMotion();
  };
  const step=(ms=17)=>{
    assert(frames.size<=1,'more than one slider render loop');
    const batch=[...frames.values()];frames.clear();now+=ms;fills=0;
    for(const fn of batch)fn(now);
    return fills;
  };
  select(4);
  change('classic');
  change('resonance');
  assert.deepEqual(canvases(),['eminence-resonance','eminence-max-flash']);
  syncMotion();step();step(100);assert.equal(sparks,0);
  const settled=level=>{select(level);step();return step(400);};
  assert.equal(settled(0),0);
  const low=settled(1),medium=settled(2),high=settled(3);
  assert(low>0&&medium>low&&high>medium);
  const before=impacts.length;
  select(4,.84);step();step(100);select(3);step(300);assert.equal(sparks,0);
  assert.equal(impacts.length,before);
  select(4);step();step(120);assert(lit&&sparks>0);
  step(140);assert(!lit,'resonance flash must clear at 260 ms');
  assert.deepEqual(impacts.slice(before),[['translateX(1px)',260]]);
  const once=sparks;
  for(let i=0;i<360;i++)step();
  assert(fills>high);
  assert.equal(impacts.length,before+1);
  const crimson=variables.get('--magic-start');
  dark=false;syncTheme();step();step(120);
  assert.notEqual(variables.get('--magic-start'),crimson);
  document.hidden=true;listeners.forEach(fn=>fn());assert.equal(frames.size,0);
  document.hidden=false;listeners.forEach(fn=>fn());step();step(120);
  reduced.matches=true;reduced.dispatchEvent(new Event('change'));
  assert.equal(settled(3)+settled(4),0);
  reduced.matches=false;reduced.dispatchEvent(new Event('change'));step();step(120);
  assert.equal(sparks,once);
  select(0,.31,100);step();assert.equal(step(120),0);
  assert(!variables.has('--eminence-pull'));
  select(3,.72,3);step();step(120);assert(variables.has('--eminence-pull'));
  const shown=.72+Number(variables.get('--eminence-pull'));
  assert(Math.abs(edge-(14+shown*(track.clientWidth-28)))<.01,'silk clip missed the detent');
  assert.equal(sparks,once);
  console.log('PASS: resonance density, reversal, one Max burst, visibility and reduced motion');

  reduced.matches=true;
  change('silk');
  assert.deepEqual(canvases(),['silk']);
  assert(!variables.has('--eminence-pull'));
  assert(!attrs.has('data-eminence-power')&&!listeners.size);
  assert.equal(frames.size,1);
  step();
  assert(variables.has('--thread'));
  change('classic');
  assert(!attached.size&&!frames.size&&!variables.size);
  assert(styles[1].textContent.includes('.ces-tick'));
  change('stock');
  assert.equal(styles[1].textContent,'');
  change('custom');
  assert(styles[1].textContent.includes('data:image/webp'));
  assert(!attached.size&&!frames.size);
  change('resonance');
  assert.deepEqual(canvases(),['eminence-resonance','eminence-max-flash']);
  change('overdrive');
  assert.deepEqual(canvases(),['eminence-flow','eminence-max-flash']);
  change('resonance');
  assert.deepEqual(canvases(),['eminence-resonance','eminence-max-flash']);
  cleanup();
  change('silk');
  assert(!attached.size&&!frames.size&&!observers.size&&!listeners.size);
  console.log('PASS: bundled overlay, six slider skins, cross-window switching and cleanup');
}
