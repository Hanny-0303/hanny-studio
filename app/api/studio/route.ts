import {readStudio,writeStudio} from '../../../lib/storage';
import type {Studio} from '../../../lib/studio';
export async function GET(){try{return Response.json(await readStudio(),{headers:{'Cache-Control':'no-store'}})}catch(e){return Response.json({error:String(e)},{status:500})}}
export async function PUT(req:Request){try{const {data,revision}=await req.json() as {data:Studio;revision:number};const next=await writeStudio(data,revision);if(!next)return Response.json({error:'数据已在其他设备更新，请重新加载。'},{status:409});return Response.json({revision:next});}catch(e){return Response.json({error:String(e)},{status:400});}}
