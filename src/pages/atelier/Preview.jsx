import {useLayoutEffect,useRef,useState} from 'react';
import rules from './rules.json';
import './preview.css';

const studies={bloc:()=>import('./bloc.html?raw'),casa:()=>import('./casa.html?raw')};
const names={cad:'Plan CAD curent',bloc:'Bloc · P+3 / P+4',casa:'Casă · P+1'};
function Review({checks=[]}){
 const ref=useRef(null);
 const [seen,set]=useState([]);
 return <><button type="button" onClick={()=>ref.current.showModal()}>Reguli · {seen.length}/{rules.length}</button>
 <dialog className="ua-review" ref={ref}>
 <div><strong>Reguli UrbAI · {seen.length} din {rules.length}</strong> <button onClick={()=>ref.current.close()}>Închide</button></div>
 {checks.map(x=><p key={x}>{x}</p>)}
 <p>Analiză manuală pentru vederea curentă. Bifele sunt temporare. Verificarea nu certifică proiectul.</p>
 {rules.map(([id,label,body])=><details key={id}><summary>{id} · {label}</summary><p>{body}</p>
 <label>Am analizat regula<input type="checkbox" checked={seen.includes(id)} onChange={e=>set(e.target.checked?[...seen,id]:seen.filter(x=>x!==id))}/></label></details>)}
 </dialog></>
}
export function PreviewTabs({mode,setMode}){
 const [docs,save]=useState({});
 async function choose(k){
   setMode(k);
   if(k==='cad'||docs[k])return;
   try{
    const content=(await studies[k]()).default.replace('__RULES__',()=>JSON.stringify(rules).replaceAll('<','\\u003c'));
    save(old=>({...old,[k]:content}));
   }catch{save(old=>({...old,[k]:null}))}
 }
 return <div className="ua-preview">
  <nav aria-label="Previzualizare arhitectură">{Object.entries(names).map(([k,v])=><button key={k} aria-pressed={mode===k} onClick={()=>choose(k)}>{v}</button>)}
  {mode==='casa'&&<Review key={mode}/>}</nav>
  {mode!=='cad'&&<div className="ua-caption">Studiu independent · {mode==='bloc'?'40 × 12 m · parametri proprii':'13 × 10 m · planșe inițiale fixe'}. Modificările nu schimbă DXF-ul din fila CAD.</div>}
  {mode!=='cad'&&!docs[mode]&&<p role="status">{docs[mode]===null?'Încărcarea a eșuat. Apasă din nou fila.':'Se încarcă studiul…'}</p>}
  {Object.entries(docs).map(([key,doc])=>doc&&<iframe key={key} hidden={key!==mode} title={names[key]} sandbox="allow-scripts allow-downloads" srcDoc={doc}/>)}
 </div>
}
export function LiveDrawing({result,title,params,scale,zoom,placeRef}){
 const [full,expand]=useState(false);
 const drag=useRef(null),box=useRef(null);
 useLayoutEffect(()=>{box.current.scrollTo(...placeRef.current)},[placeRef]);
 const stats=result.stats,checks=[title+' · '+params.width+' × '+params.depth+' m',...(result.warnings||[])];
 if(stats)checks.push(Math.abs(stats.area-params.width*params.depth)<0.001&&Math.abs(stats.gross-2*stats.area)<0.001?'R008 · amprenta și totalul P+1 corespund gabaritului dreptunghiular.':'R008 · verifică suprafețele și gabaritul.');
 const src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(result.svg);
 function resize(next){
  const node=box.current,ratio=next/scale;
  const x=(node.scrollLeft+node.clientWidth/2)*ratio,y=(node.scrollTop+node.clientHeight/2)*ratio;
  zoom(next);
  requestAnimationFrame(()=>node.scrollTo(x-node.clientWidth/2,y-node.clientHeight/2));
 }
 return <div className={full?'ua-live ua-full':'ua-live'} onKeyDown={e=>{if(e.key==='Escape'&&!e.target.closest('dialog'))expand(false)}}>
 <nav aria-label="Control plan"><button onClick={()=>resize(Math.max(1,scale/1.5))}>−</button>
 <button onClick={()=>resize(1)}>{Math.round(scale*100)}% · Încadrare</button><button onClick={()=>resize(Math.min(12,scale*1.5))}>+</button>
 <button onClick={()=>expand(!full)}>{full?'Restrânge':'Extinde'}</button><Review checks={checks}/></nav>
 <div ref={box} className="ua-sheet" onScroll={e=>{placeRef.current=[e.currentTarget.scrollLeft,e.currentTarget.scrollTop]}} onPointerDown={e=>{
 if(e.pointerType!=='mouse'||e.button!==0)return;
 const t=e.currentTarget;t.setPointerCapture(e.pointerId);drag.current=[e.clientX+t.scrollLeft,e.clientY+t.scrollTop];
 }} onPointerMove={e=>{if(drag.current)e.currentTarget.scrollTo(drag.current[0]-e.clientX,drag.current[1]-e.clientY)}}
 onLostPointerCapture={()=>{drag.current=null}}>
 <img draggable={false} src={src} style={{width:scale*100+'%',height:scale*100+'%',maxWidth:'none'}} alt={'Plan cotat · '+title}/></div></div>
}
