export const platforms = ['小红书','抖音'];
export const accounts = ['日常漫游','创作实验室'];
export const unassignedAccount = '未分配账号';
export const stages = ['待写稿','待拍摄','待剪辑','待发布','已发布'];
export const formats = ['图文','视频','图文、视频'];
export type Asset = { id:string; name:string; url:string; type:string; note?:string };
export type DraftHistory = {date:string;title:string;body:string;script:string;caption:string;publishCopy?:string;layoutImages?:Asset[]};
export type Draft = { id:string; platform:string; format:string; title:string; coverText:string; covers:Asset[]; coverId:string; body:string; script:string; caption:string; publishCopy?:string; layoutImages?:Asset[]; tags:string; notes:string; stage:string; planned:string; published:string; link:string; assets:Asset[]; views:string; likes:string; collects:string; comments:string; followers:string; review:string; history:DraftHistory[] };
export type Topic = { pinned?:boolean; id:string; title:string; account:string; brief:string; created:string; demo?:boolean; drafts:Draft[]; archivedDrafts?:Draft[]; assets:Asset[]; parent:string };
export type Reference = {id:string;title:string;url:string;notes:string;topicId:string;assets:Asset[];source?:string};
export type DeskProject = {id:string; name:string; link:string; note:string};
export type Studio = {memo?:string; projects?:DeskProject[]; schemaVersion?:number; accounts?:string[];referenceSources?:string[];topics:Topic[];references:Reference[];profile:{name:string;position:string;audience:string;voice:string;cover:string;platformRules:string};platforms:string[]};
export const defaultReferenceSources=['截图','小红书','抖音','X / 推特','其他'];
export function inferReferenceSource(ref:Pick<Reference,'url'|'assets'>):string {
  try {
    const host=new URL(ref.url.trim()).hostname.toLowerCase();
    const matches=(domain:string)=>host===domain||host.endsWith('.'+domain);
    if(matches('xiaohongshu.com')||matches('xhslink.com'))return '小红书';
    if(matches('douyin.com')||matches('iesdouyin.com'))return '抖音';
    if(matches('x.com')||matches('twitter.com')||matches('t.co'))return 'X / 推特';
  }catch{}
  return !ref.url.trim()&&ref.assets.length?'截图':'其他';
}
export const referenceSource=(ref:Reference)=>ref.source?.trim()||inferReferenceSource(ref);
export const hasReferenceContent=(ref:Reference)=>!!(ref.assets.length||ref.title.trim()||ref.url.trim()||ref.notes.trim()||ref.topicId);
export function studioReferenceSources(data:Studio|null):string[]{
  return [...new Set([...defaultReferenceSources,...(data?.referenceSources||[]),...(data?.references.map(referenceSource)||[])])].filter(s=>typeof s==='string'&&s.trim());
}
export const uid=()=>crypto.randomUUID();
export const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'});
export function newDraft(platform:string):Draft{return {id:uid(),platform,format:platform==='小红书'?'图文':'视频',title:'',coverText:'',covers:[],coverId:'',body:'',script:'',caption:'',publishCopy:'',layoutImages:[],tags:'',notes:'',stage:'待写稿',planned:'',published:'',link:'',assets:[],views:'',likes:'',collects:'',comments:'',followers:'',review:'',history:[]};}
// Reorder visible rows in their existing slots, preserving all hidden rows.
export function reorderTopics(topics:Topic[],visibleIds:string[],from:string,to:string):Topic[]{
  const order=visibleIds.filter(id=>topics.some(t=>t.id===id));
  const a=order.indexOf(from),b=order.indexOf(to);if(a<0||b<0||a===b)return topics;
  order.splice(b,0,...order.splice(a,1));
  const byId=new Map(topics.map(t=>[t.id,t])),slots=new Set(order);let n=0;
  return topics.map(t=>slots.has(t.id)?byId.get(order[n++])!:t);
}
export function publishedPlatformCount(topic:Topic):number {
  return platforms.filter(platform=>topic.drafts.some(draft=>draft.platform===platform&&draft.stage==='已发布')).length;
}
function validDeskProject(value:unknown):value is DeskProject {
  if(!value||typeof value!=='object')return false;
  const p=value as Partial<DeskProject>;
  return typeof p.id==='string'&&!!p.id&&typeof p.name==='string'&&typeof p.link==='string'&&typeof p.note==='string';
}
export function reorderAssets(assets:Asset[],from:string,to:string):Asset[]{
  const a=assets.findIndex(x=>x.id===from),b=assets.findIndex(x=>x.id===to);
  if(a<0||b<0||a===b)return assets;
  const next=[...assets];next.splice(b,0,...next.splice(a,1));return next;
}
export function draftSnapshot(d:Draft):DraftHistory{return {date:new Date().toISOString(),title:d.title,body:d.body,script:d.script,caption:d.caption,publishCopy:d.publishCopy||'',layoutImages:d.layoutImages||[]};}
export function draftContentChanged(a:Draft,b:Draft):boolean{return (['title','body','script','caption'] as const).some(k=>a[k]!==b[k])||(a.publishCopy||'')!==(b.publishCopy||'')||JSON.stringify(a.layoutImages||[])!==JSON.stringify(b.layoutImages||[]);}
export function newTopic(title='',account=unassignedAccount):Topic{return {id:uid(),title,account,brief:'',created:today(),drafts:[],assets:[],parent:''};}
export function initialStudio():Studio {
  return {schemaVersion:3,topics:[],references:[],profile:{name:'Hanny',position:'',audience:'',voice:'',cover:'',platformRules:''},platforms:[...platforms]};
}
// Keep existing text verbatim; deduplicate exact repeats and retain every unique field.
export function mergedContent(d:{caption?:string;body?:string;script?:string}):string {
  return [...new Set([d.caption,d.body,d.script].filter((s):s is string=>typeof s==='string'&&s.trim().length>0))].join('\n\n');
}
export function normalizeFormat(format:string,platform:string):string {
  if(formats.includes(format)) return format;
  const graphic=/图文|文章/.test(format),video=/视频|直播/.test(format);
  return graphic&&video?'图文、视频':graphic?'图文':video?'视频':platform==='小红书'?'图文':'视频';
}
export function normalizeDraft(d:Draft):Draft {
  const stage=stages.includes(d.stage)?d.stage:d.stage==='待排版'?'待发布':'待写稿';
  const notes=stage!==d.stage?[d.notes,'原创作状态：'+d.stage].filter(Boolean).join('\n'):d.notes;
  return {...d,format:normalizeFormat(d.format,d.platform),stage,notes,caption:mergedContent(d),body:'',script:'',history:d.history.map(h=>({...h,caption:mergedContent(h),body:'',script:''}))};
}
export function migrateStudio(data:Studio):Studio {
  if(data.schemaVersion===3)return data;
  const base=data.schemaVersion===2?data:{...data,schemaVersion:2,platforms:[...platforms],topics:data.topics.map(t=>{
    const {demo,...rest}=t;
    const drafts=t.drafts.map(normalizeDraft),archived=[...(t.archivedDrafts||[]).map(normalizeDraft),...drafts.filter(d=>!platforms.includes(d.platform))];
    return {...rest,drafts:drafts.filter(d=>platforms.includes(d.platform)),...(archived.length?{archivedDrafts:archived}:{})};
  })};
  return {...base,schemaVersion:3,topics:base.topics.map(t=>({...t,account:legacyAccount(t)}))};
}
function legacyAccount(topic:Topic & {category?:string}):string {
  if (accounts.includes(topic.account) || topic.account === unassignedAccount) return topic.account;
  return topic.category && accounts.includes(topic.category) ? topic.category : unassignedAccount;
}
export function studioAccounts(data:Studio | null):string[] {
  return [...new Set([...accounts, ...(data?.accounts || []), ...(data?.topics.map(t=>t.account) || [])])]
    .filter(account=>typeof account==='string' && account.trim() && account!==unassignedAccount);
}
export function addPlatform(data:Studio,platform:string):Studio {
  return {...data,platforms:[...data.platforms,platform],topics:data.topics.map(t=>{
    const archived=t.archivedDrafts||[];
    return {...t,drafts:[...t.drafts,...archived.filter(d=>d.platform===platform)],archivedDrafts:archived.filter(d=>d.platform!==platform)};
  })};
}
export function validStudio(x:unknown):x is Studio {if(!x||typeof x!=='object')return false;const s=x as Studio;return Array.isArray(s.topics)&&Array.isArray(s.references)&&Array.isArray(s.platforms)&&(s.accounts===undefined||Array.isArray(s.accounts)&&s.accounts.every(a=>typeof a==='string'))&&(s.memo===undefined||typeof s.memo==='string')&&(s.projects===undefined||Array.isArray(s.projects)&&s.projects.every(validDeskProject)&&new Set(s.projects.map(p=>p.id)).size===s.projects.length)&&!!s.profile&&s.topics.every(t=>typeof t.id==='string'&&typeof t.title==='string'&&Array.isArray(t.drafts)&&Array.isArray(t.assets)&&t.drafts.every(d=>typeof d.id==='string'&&typeof d.platform==='string'&&Array.isArray(d.covers)&&Array.isArray(d.assets)&&Array.isArray(d.history)));}
