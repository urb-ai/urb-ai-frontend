import {useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {getAccessToken} from '../api/client';
import {PreviewTabs,LiveDrawing} from './atelier/Preview';
import './CadPlans.css';

// Pe domeniile Vercel Preview cererea trece prin proxy-ul din vercel.json; CORS-ul backendului admite doar domeniul live.
const host=window.location.hostname;
const isPreview=host.endsWith('.vercel.app')&&host!=='urb-ai-frontend.vercel.app';
const api=isPreview?'':(import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/$/,'');
const tabs={R:'Referințe ResPlan',P:'Parter',E:'Etaj',U:'Amplasare'};
const fields={
 width:['Lățime',13,8,25],depth:['Adâncime',10,8,25],beds:['Dormitoare',3,1,5],baths:['Băi',2,1,4],
 lotWidth:['Front teren',22,18,35],lotDepth:['Adâncime teren',32,20,45],
 west:['Distanță vest',4,1,15],front:['Distanță sud',6,1,20],
 sideLimit:['Retragere laterală',3,0,8],frontLimit:['Retragere sud',5,0,12],rearLimit:['Retragere nord',5,0,12]
};
const defaults=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v[1]]));
const fmt=x=>x.toLocaleString('ro-RO',{maximumFractionDigits:2});
async function post(body,signal){
 const token=await getAccessToken();
 if(!token) throw Error('Sesiunea a expirat. Reconectează-te.');
 const response=await fetch(api+'/api/cad/plan',{method:'POST',signal,
   headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!response.ok){
   const data=await response.json().catch(()=>({}));
   throw Error(data.error||'Serviciu CAD indisponibil ('+response.status+')');
 }
 return response;
}
export default function CadPlans(){
 const [mode,setMode]=useState('cad');
 const [scale,zoom]=useState(1),placeRef=useRef([0,0]);
 const [sheet,tab]=useState('R'),[rank,choose]=useState(0);
 const [p,edit]=useState(defaults),[ref,editRef]=useState(defaults);
 const [last,show]=useState(null),[error,say]=useState(''),[busy,setBusy]=useState(false);
 const isRef=sheet==='R', values=isRef?ref:p;
 const keys=Object.keys(fields).filter(k=>['width','depth'].includes(k)||['beds','baths'].includes(k)===isRef);
 const params=Object.fromEntries(keys.map(k=>[k,values[k]===''?null:Number(values[k])]));
 if(isRef)params.rank=rank;
 const request=JSON.stringify({sheet,params});
 const result=last?.request===request?last:null;
 useEffect(()=>{
   if(mode!=='cad')return;
   const ctrl=new AbortController();
   const timer=setTimeout(async()=>{
     try{
       const data=await (await post(JSON.parse(request),ctrl.signal)).json();
       if(!ctrl.signal.aborted){show({...data,request});say('')}
     }catch(e){if(!ctrl.signal.aborted){show(null);say(e.message)}}
   },400);
   return ()=>{clearTimeout(timer);ctrl.abort()};
 },[request,mode]);
 // R019: parterul și etajul au același gabarit, deci încadrarea se păstrează la comutare.
 function open(id){
   if(![sheet,id].every(x=>x==='P'||x==='E')){zoom(1);placeRef.current=[0,0]}
   tab(id);say('');
 }
 async function download(){
   setBusy(true);say('');
   try{
     const response=await post({sheet,params,format:'dxf'});
     if(!response.headers.get('content-type')?.includes('application/dxf'))throw Error('Fișier DXF indisponibil.');
     const url=URL.createObjectURL(await response.blob());
     const a=document.createElement('a');a.href=url;
     a.download='UrbAI-'+(result.source?'ResPlan-'+result.source:sheet)+'.dxf';
     a.click();setTimeout(()=>URL.revokeObjectURL(url),20000);
   }catch(e){say(e.message)}finally{setBusy(false)}
 }
 return <div className="urbcad">
 <header><Link to="/app">← UrbAI</Link><strong>Planuri DXF</strong><small>STUDIU · BETA</small></header>
 <PreviewTabs mode={mode} setMode={setMode}/>
 {mode==='cad'&&<main><aside>
 <h2>{isRef?'Caută o distribuție':'Locuință P+1'}</h2>
 <p>{isRef?'Se caută până la trei planuri cu numărul de camere cerut și proporții apropiate. Conturul de încadrare este exprimat în metri.':'Model cu distribuție fixă. Dimensiunile sunt comune pentru parter, etaj și amplasare. Acces din sud.'}</p>
 {keys.map(k=>{
   const [label,,lo,hi]=fields[k], count=k==='beds'||k==='baths';
   const [min,max]=!isRef&&k==='width'?[12,15]:!isRef&&k==='depth'?[10,12]:[lo,hi];
   return <label key={k}><span>{label}<small>{min}–{max}{count?'':' m'}</small></span>
   <input type="number" step={count?1:.1} min={min} max={max} value={values[k]} onChange={e=>{
    (isRef?editRef:edit)({...values,[k]:e.target.value});choose(0);say('');
   }}/></label>
 })}
 <button onClick={()=>{(isRef?editRef:edit)(defaults);choose(0);say('')}}>Restabilește exemplul</button>
 {isRef?<p>Geometrii adaptate din <a href="https://github.com/m-agour/ResPlan">ResPlan</a> · M. N. Abouagour și colab. · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Referințele sunt independente de exemplul P+1.</p>:<p>Retragerile și terenul sunt ipoteze editabile. Scara interioară este schematică.</p>}
 </aside><section>
 <nav>{Object.entries(tabs).map(([id,title])=><button key={id} onClick={()=>open(id)} aria-pressed={sheet===id}>{title}</button>)}</nav>
 {error&&<p role="alert">{error}</p>}
 {!result&&!error&&<p role="status">Se calculează planul…</p>}
 {result&&<>
 <div className="urbcad-row">
 {isRef?result.variants.map((id,i)=><button key={id} onClick={()=>choose(i)} aria-pressed={rank===i}>Varianta {i+1} · #{id}</button>):<strong>Sc {fmt(result.stats.area)} m² · Sd {fmt(result.stats.gross)} m² · POT {fmt(result.stats.pot)}% · CUT {fmt(result.stats.cut)}</strong>}
 <button className="urbcad-save" disabled={busy} onClick={download}>{busy?'Export…':'Descarcă DXF'}</button>
 </div>
 <LiveDrawing key={request} result={result} title={tabs[sheet]} params={params} scale={scale} zoom={zoom} placeRef={placeRef}/>
 {result.warnings.map(t=><p className="urbcad-warn" key={t}>{t}</p>)}
 {result.rooms?.length>0&&<p>{result.rooms.map(r=>r.name+' '+fmt(r.area)+' m²').join(' · ')}</p>}
 </>}
 <p>DXF R2010 în metri, fără cartuș. Studiu orientativ, fără verificare pentru autorizare sau execuție.</p>
 </section></main>}</div>
}
