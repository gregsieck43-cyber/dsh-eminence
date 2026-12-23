  const backupFormat='dsh-eminence/1';
  function checkBackup(ok){if(!ok)throw Error('invalid backup');}
  function portableThread(c){
    checkBackup(Array.isArray(c?.history)&&c.history.every(pair=>
      Array.isArray(pair)&&pair.length===2&&pair.every(v=>typeof v==='string')));
    return {history:c.history};
  }
  function exportRoom(includeChats){
    const state=load();
    checkBackup(!state.failed);
    const chats=[];
    if(includeChats){
      const prefix=chatKey('');
      for(let i=0;i<localStorage.length;i++){
        const k=localStorage.key(i);
        if(!k.startsWith(prefix))continue;
        const name=k.slice(prefix.length),p=readChats([name])[name];
        checkBackup(!p.unreadable);
        const threads=[p,...p.archives].filter(c=>c.history.length).map(portableThread);
        if(threads.length)chats.push({name,threads});
      }
    }
    return {format:backupFormat,rows:state.rows.map(({name,month,day})=>({name,month,day})),
      profiles:state.profiles.map(({name,prompt,special})=>({name,prompt,special})),
      lead:state.lead,intro:introEnabled(),whale:localStorage.getItem(whaleKey)==='on',chats};
  }
  function planRoom(file){
    checkBackup(file?.format===backupFormat&&Array.isArray(file.rows)&&Array.isArray(file.profiles)&&
      Array.isArray(file.chats)&&[file.lead,file.intro,file.whale].every(v=>typeof v==='boolean'));
    const state=load();
    checkBackup(!state.failed);
    const rows=[...state.rows],profiles=[...state.profiles],writes=[];
    const add=(k,value)=>writes.push([k,localStorage.getItem(k),value]);
    const dates=new Set([...data.birthdays,...rows].map(r=>r.name+'|'+date(r)));
    const names=new Set(profiles.map(p=>p.name));
    let skipped=0,count=0;
    for(const r of file.rows){
      checkBackup(valid(r)&&r.name===r.name.trim());
      const id=r.name+'|'+date(r);
      if(dates.has(id)){skipped++;continue;}
      dates.add(id);
      rows.push({name:r.name,month:r.month,day:r.day,id:crypto.getRandomValues(new Uint32Array(4)).join('-')});
    }
    for(const p of file.profiles){
      checkBackup(validProfile(p)&&(data.names.includes(p.name)||p.prompt.trim()));
      if(names.has(p.name)){skipped++;continue;}
      names.add(p.name);
      profiles.push({name:p.name,prompt:p.prompt,special:p.special});
    }
    const seen=new Set();
    for(const item of file.chats){
      const {name,threads}=item;
      checkBackup(validProfile({name,prompt:'',special:''})&&!seen.has(name)&&Array.isArray(threads));
      seen.add(name);
      const old=readChats([name])[name];
      checkBackup(!old.unreadable);
      const archives=[...(old.archives||[])];
      const known=new Set([old,...archives].map(c=>JSON.stringify(c.history)));
      let current=old,changed=false;
      for(const thread of threads){
        const {history}=portableThread(thread),id=JSON.stringify(history);
        checkBackup(history.every(validTurn));
        if(!history.length||known.has(id)){skipped++;continue;}
        known.add(id);
        // Never reuse a session identifier from another device.
        const next={sessionId:'',history};
        if(current.sessionId||current.history?.length)archives.push(next);
        else current=next;
        changed=true;count++;
      }
      if(changed)add(chatKey(name),snapshot({...current,archives}));
    }
    add(introKey,file.intro?'on':'off');
    add(whaleKey,file.whale?'on':'off');
    writes.push([key,state.raw,JSON.stringify({rows,profiles,lead:file.lead})]);
    return {writes,counts:[rows.length-state.rows.length,profiles.length-state.profiles.length,count,skipped]};
  }
  function applyRoom({writes}){
    const done=[];
    try{
      for(const entry of writes){
        const [k,before,after]=entry;
        checkBackup(localStorage.getItem(k)===before);
        if(before===after)continue;
        localStorage.setItem(k,after);
        done.push(entry);
      }
    }catch(error){
      for(const [k,before,after] of done.reverse()){
        if(localStorage.getItem(k)!==after)continue;
        if(before===null)localStorage.removeItem(k);
        else localStorage.setItem(k,before);
      }
      throw error;
    }
  }
  Object.assign(zh,{migration:'数据迁移',privateHint:'生日、角色提示词和偏好将保存为明文 JSON。请妥善保管，只导入可信文件。',
    withChats:'导出时包含角色聊天及历史存档',download:'导出备份',upload:'导入备份',importHint:'合并以下数据？同名角色设置保留本机版本，其他对话存入历史。生日提醒和背景偏好按备份恢复。',
    counts:'新增生日 / 角色设置 / 对话 / 跳过重复项',doneImport:'迁移完成',badBackup:'无法处理备份，请检查文件格式、版本和本机存储空间。',closeChat:'请先等待回复结束并关闭角色聊天窗口。'});
  Object.assign(en,{migration:'Data migration',privateHint:'Birthdays, character prompts and preferences are saved as plain JSON. Keep it private and import trusted files only.',
    withChats:'Include role chats and archives in export',download:'Export backup',upload:'Import backup',importHint:'Merge data? Local character settings win. Additional chats are archived. Reminder and appearance preferences will be restored.',
    counts:'New birthdays / profiles / chats / duplicates skipped',doneImport:'Migration complete',badBackup:'Check backup format, version and local storage space.',closeChat:'Wait for replies and close role chat first.'});
