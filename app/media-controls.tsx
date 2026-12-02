'use client';
import {useEffect,useRef,useState} from 'react';
import {Upload,Images,X,ChevronLeft,ChevronRight,Download,Check,FileText,Plus} from 'lucide-react';
import {type Asset,reorderAssets} from '../lib/studio';
import {usePointerSort} from './use-pointer-sort';
export const isImage=(a:Asset)=>a.type.startsWith('image/');
export const imageAccept='image/png,image/jpeg,image/webp,image/gif,image/avif';
export const assetKey=(a:Asset)=>a.id||a.url;
export function appendUnique(list:Asset[],items:Asset[]):Asset[]{
 const seen=new Set(list.map(assetKey));return [...list,...items.filter(a=>{const k=assetKey(a);if(seen.has(k))return false;seen.add(k);return true}).map(a=>({...a}))];
}
export type MediaCandidate={asset:Asset;topic:string;platform:string;kind:string;topicId:string};
export function UploadZone({label,accept,onFiles,progress}:{label:string;accept?:string;onFiles:(f:File[])=>void;progress:number|null}){
 const ref=useRef<HTMLInputElement>(null);const [over,setOver]=useState(false);
 function acceptFiles(f:File[]){if(progress!==null||!f.length)return;onFiles(accept?.startsWith('image/')?f.filter(x=>x.type.startsWith('image/')):f)}
 return <div className={'upload-zone '+(over?'over':'')} tabIndex={0} role="button" aria-label={label} aria-disabled={progress!==null} onClick={()=>progress===null&&ref.current?.click()} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();ref.current?.click()}}} onDragOver={e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();setOver(true)}}} onDragLeave={()=>setOver(false)} onDrop={e=>{e.preventDefault();setOver(false);acceptFiles(Array.from(e.dataTransfer.files))}} onPaste={e=>{const f=Array.from(e.clipboardData.files);if(f.length){e.preventDefault();e.stopPropagation();acceptFiles(f)}}}>
 <input ref={ref} type="file" multiple hidden accept={accept} disabled={progress!==null} onClick={e=>e.stopPropagation()} onChange={e=>{acceptFiles(Array.from(e.target.files||[]));e.target.value=''}}/>
 <Upload size={17}/><span>{progress===null?label:'上传中 '+Math.round(progress)+'%'}</span>{progress!==null&&<progress max={100} value={progress}/>}
 </div>
}
export function MediaGrid({items,onChange,onRemove,onPreview,numbered=false,sort=true,chosenId,onChoose}:{items:Asset[];onChange:(a:Asset[])=>void;onRemove:(a:Asset)=>void;onPreview:(a:Asset[],i:number)=>void;numbered?:boolean;sort?:boolean;chosenId?:string;onChoose?:(id:string)=>void}){
 const id=useRef('media-'+Math.random().toString(36).slice(2));
 const sorter=usePointerSort('[data-media-sort="'+id.current+'"]','data-media-id');
 const images=items.filter(isImage);
 if(!items.length)return null;
 return <div className="layout-grid media-grid">{items.map((a,i)=><div key={assetKey(a)} data-media-sort={id.current} data-media-id={assetKey(a)} className={'layout-card '+(sort&&items.length>1?'layout-sortable':'')+(onChoose&&chosenId===a.id?' adopted-cover':'')} {...sorter.props(assetKey(a),items.map(assetKey),(from,to)=>onChange(reorderAssets(items,from,to)),sort,'input, [data-no-sort]')}>
 {isImage(a)?<button className="media-image" aria-label={'预览 '+a.name} draggable={false} onClick={()=>onPreview(images,images.findIndex(x=>assetKey(x)===assetKey(a)))}><img src={a.url} alt={a.name} draggable={false}/></button>:<a className="media-image file-preview" href={a.url} target="_blank" rel="noreferrer"><FileText size={28}/><span>{a.name}</span></a>}
 {onChoose&&<button data-no-sort className="adopt-cover" aria-pressed={chosenId===a.id} onClick={()=>onChoose(a.id)}>{chosenId===a.id?"✓ 采用版":"设为采用版"}</button>}<div className="layout-card-bar">{numbered&&<b>P{i+1}</b>}<input className="layout-note" value={a.note||''} placeholder="备注" aria-label={(numbered?'P'+(i+1):a.name)+' 备注'} onChange={e=>onChange(items.map(x=>assetKey(x)===assetKey(a)?{...x,note:e.target.value}:x))}/><button type="button" className="icon-btn" data-no-sort title="移除素材" aria-label={'移除 '+(numbered?'P'+(i+1):a.name)} onClick={()=>onRemove(a)}><X size={16}/></button></div>
 </div>)}</div>
}
export function ImageViewer({images,index,onClose}:{images:Asset[];index:number;onClose:()=>void}){
 const [current,setCurrent]=useState(index);
 useEffect(()=>{const listener=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose();if(e.key==='ArrowLeft')setCurrent(i=>Math.max(0,i-1));if(e.key==='ArrowRight')setCurrent(i=>Math.min(images.length-1,i+1))};window.addEventListener('keydown',listener);return()=>window.removeEventListener('keydown',listener)},[images.length,onClose]);
 const a=images[current];if(!a)return null;
 return <div className="image-viewer" role="dialog" aria-modal="true" aria-label="图片预览" onClick={onClose}><header onClick={e=>e.stopPropagation()}><span>{current+1} / {images.length} · {a.note||a.name}</span><a href={a.url} download={a.name} aria-label="下载原图" title="下载原图"><Download size={21}/></a><button onClick={onClose} aria-label="关闭预览"><X size={24}/></button></header><button className="viewer-prev" disabled={current===0} aria-label="上一张" onClick={e=>{e.stopPropagation();setCurrent(i=>i-1)}}><ChevronLeft size={30}/></button><img src={a.url} alt={a.name} onClick={e=>e.stopPropagation()}/><button className="viewer-next" disabled={current===images.length-1} aria-label="下一张" onClick={e=>{e.stopPropagation();setCurrent(i=>i+1)}}><ChevronRight size={30}/></button></div>
}
export function AssetPicker({candidates,exclude,topicId,imagesOnly,onCancel,onAdd}:{candidates:MediaCandidate[];exclude:Asset[];topicId:string;imagesOnly:boolean;onCancel:()=>void;onAdd:(a:Asset[])=>void}){
 const [q,setQ]=useState(''),[selected,setSelected]=useState<string[]>([]),[scope,setScope]=useState('当前选题');
 const excluded=new Set(exclude.map(assetKey));const seen=new Set<string>();
 const sorted=[...candidates].sort((a,b)=>Number(b.topicId===topicId)-Number(a.topicId===topicId));
 const list=sorted.filter(c=>{const k=assetKey(c.asset);if(excluded.has(k)||imagesOnly&&!isImage(c.asset)||scope==='当前选题'&&c.topicId!==topicId||q&&!([c.topic,c.platform,c.asset.name,c.asset.note,c.kind].join(' ').toLowerCase().includes(q.toLowerCase()))||seen.has(k))return false;seen.add(k);return true});
 const chosen=selected.map(k=>sorted.find(c=>assetKey(c.asset)===k)?.asset).filter((a):a is Asset=>!!a);
 return <div className="picker-overlay" role="dialog" aria-modal="true" aria-label="从素材库选取"><section className="picker-panel"><header><h2>从素材库选取</h2><button className="icon-btn" aria-label="关闭素材选择" onClick={onCancel}><X size={20}/></button></header><div className="picker-filters"><select value={scope} onChange={e=>setScope(e.target.value)} aria-label="素材范围"><option>当前选题</option><option>全部选题</option></select><input value={q} onChange={e=>setQ(e.target.value)} placeholder="搜索选题、平台、素材…" aria-label="搜索素材"/></div><div className="picker-grid">{list.map(({asset,topic,platform,kind})=><button className={'picker-item '+(selected.includes(assetKey(asset))?'selected':'')} aria-pressed={selected.includes(assetKey(asset))} key={assetKey(asset)} onClick={()=>setSelected(s=>s.includes(assetKey(asset))?s.filter(x=>x!==assetKey(asset)):[...s,assetKey(asset)])}>{isImage(asset)?<img src={asset.url} alt={asset.name}/>:<FileText size={32}/>}<span>{asset.note||asset.name}</span><small>{topic} · {platform||kind}</small>{selected.includes(assetKey(asset))&&<Check className="picker-check" size={18}/>}</button>)}{!list.length&&<div className="empty">暂无可选素材</div>}</div><footer><span>{chosen.length} 项已选择</span><button className="secondary" onClick={onCancel}>取消</button><button className="primary" disabled={!chosen.length} onClick={()=>onAdd(chosen.map(a=>({...a,note:''})))}><Plus size={16}/> 添加</button></footer></section></div>
}
