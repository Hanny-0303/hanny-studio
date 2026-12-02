'use client';

import {useEffect,useId,useRef,useState} from 'react';
import {Check,ChevronDown,ChevronUp,Copy,ExternalLink,GripVertical,Pencil,Plus,Trash2} from 'lucide-react';
import {type DeskProject,uid} from '../lib/studio';
import type {DeskChange} from './use-desk-autosave';
import {usePointerSort} from './use-pointer-sort';

function externalLink(value:string):string|undefined {
  const trimmed=value.trim();
  if(!trimmed)return;
  try{
    const url=new URL(/^[a-z][a-z\d+.-]*:/i.test(trimmed)?trimmed:'https://'+trimmed);
    if(['http:','https:'].includes(url.protocol)&&!url.username&&!url.password)return url.href;
  }catch{}
}

function Notes({value}:{value:string}){
  const text=useRef<HTMLParagraphElement>(null);
  const [expanded,setExpanded]=useState(false);
  const [overflow,setOverflow]=useState(false);
  useEffect(()=>{
    const element=text.current;
    if(!element||expanded)return;
    const measure=()=>setOverflow(element.scrollHeight>element.clientHeight+1);
    const observer=new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return ()=>observer.disconnect();
  },[value,expanded]);
  return <div className="project-notes" data-no-project-sort>
    <p ref={text} className={expanded?'':'clamped'}>{value}</p>
    {(expanded||overflow)&&<button type="button" className="text-button" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?'收起备注':'展开全文'}</button>}
  </div>;
}

type DeskProps = {
  memo:string; projects:DeskProject[]; onChange:(edit:DeskChange)=>void;
  failed:boolean; retry:()=>Promise<void>;
};

export function DashboardDesk({memo,projects,onChange,failed,retry}:DeskProps){
  const id=useId();
  const [memoOpen,setMemoOpen]=useState(true);
  const [projectsOpen,setProjectsOpen]=useState(true);
  const [editing,setEditing]=useState<string|null>(null);
  const [deleting,setDeleting]=useState<string|null>(null);
  const [newId,setNewId]=useState<string|null>(null);
  const [copied,setCopied]=useState<string|null>(null);
  const [copyFailed,setCopyFailed]=useState(false);
  const copyTimer=useRef<number|undefined>(undefined);
  useEffect(()=>()=>window.clearTimeout(copyTimer.current),[]);
  const sort=usePointerSort('[data-desk-project]','data-desk-project');
  const projectIds=projects.map(p=>p.id);

  function add(){
    const project={id:uid(),name:'新项目',link:'',note:''};
    onChange({kind:'add',project});
    setProjectsOpen(true);
    setNewId(project.id);
    setEditing(project.id);
  }

  async function copy(project:DeskProject,link:string){
    window.clearTimeout(copyTimer.current);
    try{
      await navigator.clipboard.writeText(link);
      setCopied(project.id);
      setCopyFailed(false);
    }catch{
      setCopied(project.id);
      setCopyFailed(true);
    }
    copyTimer.current=window.setTimeout(()=>setCopied(null),1800);
  }

  return <aside className="dashboard-desk" aria-label="工作台侧栏">
    <section className="panel desk-panel">
      <h2><button type="button" className="desk-toggle" aria-expanded={memoOpen} aria-controls={id+'-memo'} onClick={()=>setMemoOpen(!memoOpen)}>随手记 {memoOpen?<ChevronUp size={17}/>:<ChevronDown size={17}/>}</button></h2>
      {memoOpen&&<textarea id={id+'-memo'} className="desk-memo" aria-label="随手记" placeholder="记下点什么…" value={memo} onChange={e=>onChange({kind:'memo',value:e.target.value})}/>}
    </section>
    <section className="panel desk-panel">
      <div className="desk-heading">
        <h2><button type="button" className="desk-toggle" aria-expanded={projectsOpen} aria-controls={id+'-projects'} onClick={()=>setProjectsOpen(!projectsOpen)}>我的项目 {projectsOpen?<ChevronUp size={17}/>:<ChevronDown size={17}/>}</button></h2>
        <button type="button" className="icon-btn" aria-label="新增项目" title="新增项目" onClick={add}><Plus size={18}/></button>
      </div>
      {projectsOpen&&<div id={id+'-projects'} className="desk-projects">
        {projects.map(project=>{
          const link=externalLink(project.link);
          const name=project.name.trim()||'未命名项目';
          const isEditing=editing===project.id;
          const update=(field:'name'|'link'|'note',value:string)=>onChange({kind:'edit',id:project.id,field,value});
          const sortProps=sort.props(project.id,projectIds,(from,to)=>onChange({kind:'move',id:from,target:to,after:projectIds.indexOf(from)<projectIds.indexOf(to)}),!isEditing,'input,textarea,button,a,[data-no-project-sort]');
          return <article key={project.id} data-desk-project={project.id} className="desk-project" {...sortProps}>
            <div className="desk-project-heading">
              <GripVertical className="project-grip" size={16} aria-hidden="true"/>
              {isEditing?<input aria-label="项目名称" value={project.name} autoFocus onFocus={e=>{if(newId===project.id){e.currentTarget.select();setNewId(null)}}} onChange={e=>update('name',e.target.value)}/>:<b>{name}</b>}
              <button type="button" className="icon-btn" title={isEditing?'完成编辑':'编辑项目'} aria-label={(isEditing?'完成编辑 ':'编辑项目 ')+name} onClick={()=>setEditing(isEditing?null:project.id)}>{isEditing?<Check size={15}/>:<Pencil size={15}/>}</button>
              <button type="button" className="icon-btn project-remove" title="删除项目" aria-label={'删除项目 '+name} onClick={()=>setDeleting(project.id)}><Trash2 size={15}/></button>
            </div>
            {deleting===project.id&&<div className="project-delete-confirm" data-no-project-sort>
              <span>删除这个项目？</span>
              <button type="button" className="text-button" onClick={()=>setDeleting(null)}>取消</button>
              <button type="button" className="text-button" onClick={()=>{onChange({kind:'delete',id:project.id});setDeleting(null);if(isEditing)setEditing(null)}}>确认删除</button>
            </div>}
            {isEditing?<div className="desk-project-fields" data-no-project-sort>
              <label>链接<input aria-label="项目链接" inputMode="url" value={project.link} placeholder="选填" onChange={e=>update('link',e.target.value)}/></label>
              {project.link.trim()&&!link&&<small>请输入有效的 HTTP 或 HTTPS 链接。</small>}
              <label>备注<textarea aria-label="项目备注" value={project.note} placeholder="选填" rows={3} onChange={e=>update('note',e.target.value)}/></label>
            </div>:<>
              {link&&<div className="project-links">
                <a href={link} target="_blank" rel="noopener noreferrer"><ExternalLink size={14}/> 打开链接</a>
                <button type="button" className="text-button" aria-label={'复制项目链接 '+name} title="复制链接" onClick={()=>void copy(project,link)}>{copied===project.id&&!copyFailed?<Check size={14}/>:<Copy size={14}/>}</button>
                {copied===project.id&&<small role="status">{copyFailed?'复制失败':'已复制'}</small>}
              </div>}
              {project.note.trim()&&<Notes value={project.note}/>}
            </>}
          </article>;
        })}
        {!projects.length&&<p className="muted">还没有项目</p>}
      </div>}
    </section>
    {failed&&<p className="desk-save-error" role="status">有改动尚未同步。<button type="button" className="text-button" onClick={()=>void retry()}>重试</button></p>}
  </aside>;
}
