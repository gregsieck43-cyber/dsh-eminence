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
assert.equal(pkg.version,'0.0.6');
assert.equal(read('VERSION').trim(),pkg.version);
assert.match(read('README.md'),/\[0\.0\.6\]\(VERSION\)/);
assert.match(read('CHANGELOG.md'),/## \[0\.0\.6\]/);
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
  const source=read('client.js').replace('  return {inject:', '  return {pendingBirthdays,readSeen,seenKey,exportRoom,planRoom,applyRoom,load,chatKey,key,readChats,saveChats,switchChat}; return {inject:');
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
  const name='测试角色',history=[['你好','欢迎']],profile={name,prompt:'自定义',special:'生日'};
  store.set(key,JSON.stringify({rows:[{name,month:2,day:29,id:'old'}],profiles:[profile],lead:false}));
  store.set(chatKey(name),JSON.stringify({sessionId:'old-device',history,archives:[{sessionId:'old-device-2',history:[['a','b']]}]}));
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
  assert.deepEqual(switchChat(current,0).archives[0].history,history);
  assert.equal(saveChats({[name]:{...current,sessionId:'new-device'}},{current:people}),'');
  const other={...file,profiles:[{...profile,prompt:'different'}],chats:[{name,threads:[{history:[['x','y']]}]}]};
  applyRoom(planRoom(other));
  assert.deepEqual(load().profiles,[profile]);
  assert.equal(readChats([name])[name].sessionId,'new-device');
  assert.equal(readChats([name])[name].archives.length,2);
  console.log('PASS: migration, optional chats, duplicate and invalid files, rollback, local conflicts');
}
