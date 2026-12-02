'use client';
import {useEffect,useRef,useState} from 'react';
import {AppWindow,PenLine,Image as ImageIcon,LayoutDashboard,GripVertical,Settings2,ExternalLink,ArrowLeft,ArrowRight,X,Monitor,Check,Maximize2} from 'lucide-react';

type Panel='studio'|'writing'|'cover';
type Links={writing:string;cover:string};
type Layout={order:Panel[];sizes:Record<Panel,number>;links:Links};
const ids:Panel[]=['writing','cover','studio'];
const names={studio:'工作台',writing:'自媒体稿子',cover:'生成自媒体封面图'};
const icons={studio:LayoutDashboard,writing:PenLine,cover:ImageIcon};
const initial:Layout={order:['writing','cover','studio'],sizes:{writing:1,cover:1,studio:1},links:{writing:'',cover:''}};
const storageKey='hanny-creative-windows-v1';
export function privateChatLink(value:string){try{const u=new URL(value.trim());if(u.origin!=='https://chatgpt.com'||!/^\/c\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/?$/i.test(u.pathname))return '';return u.origin+u.pathname.replace(/\/$/,'')}catch{return ''}}
function restore():Layout {try{const val=JSON.parse(localStorage.getItem(storageKey)||'null') as Layout|null;if(!val)return initial;const order=Array.isArray(val.order)?[...new Set(val.order.filter(p=>ids.includes(p)))]:initial.order;return {order:order.length?order:initial.order,sizes:Object.fromEntries(ids.map(p=>[p,Number.isFinite(val.sizes?.[p])&&val.sizes[p]>0?val.sizes[p]:1])) as Record<Panel,number>,links:{writing:privateChatLink(val.links?.writing||''),cover:privateChatLink(val.links?.cover||'')}}}catch{return initial}}
export default function CreativeWindows({close}:{close:()=>void}){
 const [layout,setLayout]=useState<Layout>(initial),[ready,setReady]=useState(false),[editing,setEditing]=useState(false),[draft,setDraft]=useState<Links>({writing:'',cover:''}),[error,setError]=useState(''),[message,setMessage]=useState(''),[blocked,setBlocked]=useState<Panel[]>([]),[drag,setDrag]=useState<Panel|null>(null);
 const preview=useRef<HTMLDivElement>(null);
 const movePointer=useRef<{panel:Panel;id:number;start:number}|null>(null);
 const resize=useRef<{left:Panel;right:Panel;start:number;first:number;second:number;total:number;width:number;pointer:number}|null>(null);
 useEffect(()=>{const x=restore();setLayout(x);setDraft(x.links);setReady(true)},[]);
 useEffect(()=>{if(ready)try{localStorage.setItem(storageKey,JSON.stringify(layout))}catch{}},[layout,ready]);
 const selected=layout.order;
 function toggle(p:Panel){setMessage('');setBlocked([]);setLayout(l=>({...l,order:l.order.includes(p)?l.order.length>1?l.order.filter(x=>x!==p):l.order:[...l.order,p]}))}
 function reorder(p:Panel,target:Panel){if(p===target)return;setLayout(l=>{const order=[...l.order],from=order.indexOf(p),to=order.indexOf(target);if(from<0||to<0)return l;order.splice(from,1);order.splice(to,0,p);return {...l,order}})}
 function beginMove(e:React.PointerEvent<HTMLButtonElement>,p:Panel){e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);movePointer.current={panel:p,id:e.pointerId,start:e.clientX};setDrag(p)}
 function endMove(e:React.PointerEvent<HTMLButtonElement>){const r=movePointer.current;movePointer.current=null;setDrag(null);if(!r||Math.abs(e.clientX-r.start)<8)return;const target=[...preview.current?.querySelectorAll<HTMLElement>('[data-panel]')||[]].find(el=>{const b=el.getBoundingClientRect();return e.clientX>=b.left&&e.clientX<=b.right});if(target&&ids.includes(target.dataset.panel as Panel))reorder(r.panel,target.dataset.panel as Panel)}
 function move(p:Panel,delta:number){const i=selected.indexOf(p),target=selected[i+delta];if(target)reorder(p,target)}
 function startResize(e:React.PointerEvent<HTMLButtonElement>,left:Panel,right:Panel){e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);resize.current={left,right,start:e.clientX,first:layout.sizes[left],second:layout.sizes[right],total:selected.reduce((n,p)=>n+layout.sizes[p],0),width:preview.current?.clientWidth||1,pointer:e.pointerId}}
 function updateResize(e:React.PointerEvent<HTMLButtonElement>){const r=resize.current;if(!r||r.pointer!==e.pointerId)return;const total=r.first+r.second,min=Math.min(total*.34,r.total*.15),first=Math.max(min,Math.min(total-min,r.first+(e.clientX-r.start)/r.width*r.total));setLayout(l=>({...l,sizes:{...l.sizes,[r.left]:first,[r.right]:total-first}}))}
 function saveLinks(){const writing=privateChatLink(draft.writing),cover=privateChatLink(draft.cover);if((draft.writing.trim()&&!writing)||(draft.cover.trim()&&!cover)){setError('请输入 chatgpt.com/c/… 格式的私人对话地址。');return}setLayout(l=>({...l,links:{writing,cover}}));setDraft({writing,cover});setError('');setEditing(false)}
 function launch(order:Panel[]){setMessage('');setBlocked([]);const missing=order.filter(p=>p!=='studio'&&!layout.links[p]);if(missing.length){setDraft(layout.links);setEditing(true);setError('请先保存'+missing.map(p=>names[p]).join('、')+'的对话链接。');return}
  if(order.length===1&&order[0]==='studio'){close();return}
  const mobile=window.matchMedia('(max-width: 760px)').matches||/iPhone|iPad|Android/.test(navigator.userAgent);
  const screenWidth=window.screen.availWidth||window.innerWidth,height=window.screen.availHeight||window.innerHeight;
  const total=order.reduce((n,p)=>n+layout.sizes[p],0);let x=0;const denied:Panel[]=[];
  order.forEach(p=>{const width=Math.round(screenWidth*layout.sizes[p]/total);const left=x;x+=width;const url=p==='studio'?window.location.origin+'/?workspace=1':layout.links[p];const w=window.open('','_blank',mobile?'':`popup=yes,width=${Math.max(320,width)},height=${height},left=${left},top=0`);if(!w){denied.push(p);return}try{w.opener=null;w.location.replace(url)}catch{try{w.location.href=url}catch{denied.push(p)}}});
  setBlocked(denied);setMessage(mobile?'手机浏览器会在独立标签页打开；桌面端更适合并排工作。':denied.length?'浏览器拦截了部分窗口，请用下方按钮逐个打开。':'窗口已请求打开。可在桌面上拖动和调整实际窗口位置。');
 }
 return <div className="creative-body">
  <div className="creative-actions">{ids.map(p=>{const Icon=icons[p];return <button key={p} className="creative-choice" aria-pressed={selected.includes(p)} onClick={()=>toggle(p)}><Icon size={19}/><span>{names[p]}</span>{selected.includes(p)&&<Check size={16}/>}</button>})}</div>
  <div className="creative-section-head"><h3>窗口布局</h3><button className="text-button" onClick={()=>setLayout(l=>({...l,sizes:{writing:1,cover:1,studio:1}}))}>等宽</button></div>
  <div className="creative-preview" ref={preview}>{selected.map((p,i)=>{const Icon=icons[p];return <div key={p} className={'creative-pane pane-'+p+(drag===p?' dragging':'')} data-panel={p} style={{flex:layout.sizes[p]}} draggable onDragStart={e=>{setDrag(p);e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',p)}} onDragOver={e=>{e.preventDefault();e.dataTransfer.dropEffect='move'}} onDrop={e=>{e.preventDefault();const source=e.dataTransfer.getData('text/plain') as Panel;if(ids.includes(source))reorder(source,p);setDrag(null)}} onDragEnd={()=>setDrag(null)}>
   <div className="pane-bar"><button className="pane-grip" draggable={false} title="拖动换位置" aria-label={names[p]+"拖动换位"} onPointerDown={e=>beginMove(e,p)} onPointerUp={endMove} onPointerCancel={()=>{movePointer.current=null;setDrag(null)}}><GripVertical size={17}/></button><div className="row"><button title="左移" aria-label={names[p]+'左移'} disabled={i===0} onClick={()=>move(p,-1)}><ArrowLeft size={15}/></button><button title="右移" aria-label={names[p]+'右移'} disabled={i===selected.length-1} onClick={()=>move(p,1)}><ArrowRight size={15}/></button><button title="单独打开" aria-label={'单独打开'+names[p]} onClick={()=>launch([p])}><Maximize2 size={15}/></button></div></div>
   <div className="pane-center"><Icon size={30}/><strong>{names[p]}</strong><small>{Math.round(layout.sizes[p]/selected.reduce((n,x)=>n+layout.sizes[x],0)*100)}%</small></div>
   {i<selected.length-1&&<button className="pane-resizer" aria-label="调整窗口宽度" title="拖动调整宽度" onPointerDown={e=>startResize(e,p,selected[i+1])} onPointerMove={updateResize} onPointerUp={()=>{resize.current=null}} onPointerCancel={()=>{resize.current=null}}/>}
  </div>})}</div>
  <p className="creative-note"><Monitor size={16}/> 拖动窗口卡片换位置，拖动分隔线调整宽度。实际并排由桌面浏览器支持。</p>
  <div className="creative-link-head"><button className="text-button" onClick={()=>{setDraft(layout.links);setEditing(!editing);setError('')}}><Settings2 size={16}/> 设置 ChatGPT 对话</button><span>{Number(!!layout.links.writing)+Number(!!layout.links.cover)}/2 已设置</span></div>
  {editing&&<div className="creative-link-form"><label>自媒体稿子<input value={draft.writing} onChange={e=>setDraft({...draft,writing:e.target.value})} placeholder="https://chatgpt.com/c/…" autoComplete="off"/></label><label>生成自媒体封面图<input value={draft.cover} onChange={e=>setDraft({...draft,cover:e.target.value})} placeholder="https://chatgpt.com/c/…" autoComplete="off"/></label><p>从原对话的浏览器地址栏复制链接；不要创建公开分享链接。地址仅保存在当前浏览器。</p>{error&&<p className="creative-error" role="alert">{error}</p>}<button className="secondary" onClick={saveLinks}>保存对话链接</button></div>}
  {message&&<p className="creative-message" role="status">{message}</p>}
  {blocked.length>0&&<div className="row wrap">{blocked.map(p=><button key={p} className="secondary" onClick={()=>launch([p])}><ExternalLink size={15}/>{names[p]}</button>)}</div>}
  <div className="creative-footer"><button className="secondary" onClick={close}>关闭</button><button className="primary" onClick={()=>launch(selected)}><AppWindow size={17}/> 打开{selected.length===1?'窗口':selected.length===2?'双窗口':'三窗口'}</button></div>
 </div>
}
