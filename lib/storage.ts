import {env} from 'cloudflare:workers';
import {initialStudio,validStudio,migrateStudio,type Studio} from './studio';
// The entire studio is shared solely within this owner-private Site. No public access.
export async function readStudio():Promise<{data:Studio;revision:number}>{
  if(!env.DB) throw new Error('数据库尚未连接');
  const row=await env.DB.prepare('SELECT document, revision FROM studio WHERE id = ?').bind('owner').first<{document:string;revision:number}>();
  if(row){
    const old:Studio=JSON.parse(row.document),data=migrateStudio(old);
    if(data===old)return {data,revision:row.revision};
    // Atomic optimistic update: simultaneous requests must never overwrite a newer edit.
    const next=await writeStudio(data,row.revision);
    if(next)return {data,revision:next};
    return readStudio();
  }
  const data=initialStudio();await env.DB.prepare('INSERT OR IGNORE INTO studio (id, document, revision) VALUES (?, ?, 1)').bind('owner',JSON.stringify(data)).run();
  const saved=await env.DB.prepare('SELECT document, revision FROM studio WHERE id = ?').bind('owner').first<{document:string;revision:number}>();
  return {data:JSON.parse(saved!.document),revision:saved!.revision};
}
export async function writeStudio(data:Studio,revision:number){
  if(!validStudio(data))throw new Error('数据格式不正确');
  const document=JSON.stringify(migrateStudio(data));if(new TextEncoder().encode(document).length>1500000)throw new Error('内容容量已达上限，请先备份整理');
  if(!env.DB)throw new Error('数据库尚未连接');
  const result=await env.DB.prepare('UPDATE studio SET document = ?, revision = revision + 1 WHERE id = ? AND revision = ?').bind(document,'owner',revision).run();
  return result.meta.changes===1?revision+1:null;
}
