import {existsSync,readFileSync,writeFileSync,readdirSync} from 'node:fs';
const candidates=['./cards/','../角色扮演提示词/'].map(dir=>new URL(dir,import.meta.url));
const base=candidates.find(dir=>existsSync(dir));
if(!base)throw Error('找不到角色卡目录：请保留 cards/');
const files=readdirSync(base).filter(f=>/^(0\d|1[0-7])_.+\.md$/.test(f)).sort();
if(files.length!==18)throw Error('需要通用规则与17张单人角色卡');
const cards=files.map((file,i)=>{
  const text=readFileSync(new URL(file,base),'utf8').replaceAll('\r','');
  const prompt=text.match(/^```text\n([\s\S]*?)\n```/m)?.[1]?.trim();
  if(!prompt||Number(file.slice(0,2))!==i)throw Error(file);
  return {name:file.slice(3,-3),prompt};
});
writeFileSync(new URL('cards.json',import.meta.url),JSON.stringify(cards,null,2));
