'use client';

import {useCallback,useEffect,useRef,useState} from 'react';
import type {DeskProject,Studio} from '../lib/studio';

type Desk = {memo:string; projects:DeskProject[]};
export type DeskChange =
  | {kind:'memo'; value:string}
  | {kind:'add'; project:DeskProject}
  | {kind:'edit'; id:string; field:'name'|'link'|'note'; value:string}
  | {kind:'delete'; id:string}
  | {kind:'move'; id:string; target:string; after:boolean};

const recoveryKey='hanny-studio:desk-pending';
const emptyDesk:Desk={memo:'',projects:[]};

function applyChanges(data:Studio|null,changes:DeskChange[]):Desk {
  let memo=data?.memo??emptyDesk.memo;
  let projects=data?.projects??emptyDesk.projects;
  for(const change of changes){
    switch(change.kind){
      case 'memo':
        memo=change.value;
        break;
      case 'add':
        if(!projects.some(p=>p.id===change.project.id))projects=[...projects,change.project];
        break;
      case 'edit':
        projects=projects.map(p=>p.id===change.id?{...p,[change.field]:change.value}:p);
        break;
      case 'delete':
        projects=projects.filter(p=>p.id!==change.id);
        break;
      case 'move': {
        const from=projects.findIndex(p=>p.id===change.id);
        const to=projects.findIndex(p=>p.id===change.target);
        if(from<0||to<0||from===to)break;
        projects=[...projects];
        const [moved]=projects.splice(from,1);
        const targetIndex=projects.findIndex(p=>p.id===change.target);
        projects.splice(targetIndex+(change.after?1:0),0,moved);
        break;
      }
    }
  }
  return {memo,projects};
}

export function useDeskAutosave(
  data:Studio|null,
  unavailable:boolean,
  readLatest:()=>Studio|null,
  save:(next:Studio,optimistic?:boolean,quiet?:boolean)=>Promise<boolean>,
  refresh:()=>Promise<void>,
){
  const pending=useRef<DeskChange[]>([]);
  const inFlight=useRef(false);
  const [changes,setChanges]=useState<DeskChange[]>([]);
  const [failed,setFailed]=useState(false);
  const latest=useRef({readLatest,save,refresh});
  latest.current={readLatest,save,refresh};

  const queue=useCallback((next:DeskChange[])=>{
    pending.current=next;
    setChanges(next);
    try{
      if(next.length)sessionStorage.setItem(recoveryKey,JSON.stringify(next));
      else sessionStorage.removeItem(recoveryKey);
    }catch{}
  },[]);

  useEffect(()=>{
    try{
      const recovered=JSON.parse(sessionStorage.getItem(recoveryKey)??'[]');
      if(Array.isArray(recovered)&&recovered.length)queue(recovered);
    }catch{}
  },[queue]);

  function change(edit:DeskChange){
    const edits=pending.current;
    const last=edits.at(-1);
    const replaces=!inFlight.current&&((edit.kind==='memo'&&last?.kind==='memo')||
      (edit.kind==='edit'&&last?.kind==='edit'&&edit.id===last.id&&edit.field===last.field));
    queue([...(replaces?edits.slice(0,-1):edits),edit]);
  }

  const flush=useCallback(async()=>{
    const current=latest.current.readLatest();
    if(!current||!pending.current.length||inFlight.current)return;
    inFlight.current=true;
    const batch=pending.current;
    try{
      const ok=await latest.current.save({...current,...applyChanges(current,batch)},false,true);
      if(ok)queue(pending.current.slice(batch.length));
      else setFailed(true);
    }finally{inFlight.current=false}
  },[queue]);

  useEffect(()=>{
    if(!data||!changes.length||unavailable||failed)return;
    const timer=window.setTimeout(()=>void flush(),450);
    return ()=>window.clearTimeout(timer);
  },[data,changes,unavailable,failed,flush]);

  async function retry(){
    await latest.current.refresh();
    setFailed(false);
  }

  return {desk:applyChanges(data,changes),change,failed,retry};
}
