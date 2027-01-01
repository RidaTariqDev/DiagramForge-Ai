import React, { useEffect, useMemo, useState } from 'react';
import mermaid from 'mermaid';
import {
  Sparkles, LayoutDashboard, Plus, FolderOpen, History, Cpu, Settings,
  LogOut, Search, Trash2, ChevronRight, Workflow, Boxes, GitBranch,
  Database, Layers3, UserRound, Download, Copy, Save, RefreshCw,
  AlertCircle, LoaderCircle, FileCode2, Image, FileImage, ArrowLeft,
  Clock3, CheckCircle2, XCircle
} from 'lucide-react';
import { supabase } from './supabase';
import './style.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const types = [
  ['flowchart','Flowchart',Workflow,'bg-lilac'],
  ['class','UML Class',Boxes,'bg-pink'],
  ['sequence','Sequence',GitBranch,'bg-mint'],
  ['er','ER Diagram',Database,'bg-peach'],
  ['architecture','Architecture',Layers3,'bg-blue'],
  ['usecase','Use Case',UserRound,'bg-pink']
];
mermaid.initialize({ startOnLoad:false, securityLevel:'strict', theme:'default', flowchart:{ htmlLabels:true, curve:'basis' } });

function slug(s){ return (s || 'diagram').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'diagram'; }
async function getSvg(code){
  const { svg } = await mermaid.render(`diagram-${Date.now()}-${Math.random().toString(36).slice(2)}`, code);
  return svg;
}
function downloadBlob(blob, filename){
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function exportDiagram(code,title,format){
  const svg = await getSvg(code);
  const name = slug(title);
  if(format === 'svg') return downloadBlob(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}),`${name}.svg`);
  if(format === 'mmd') return downloadBlob(new Blob([code],{type:'text/plain;charset=utf-8'}),`${name}.mmd`);
  const image = new window.Image();
  const svgBlob = new Blob([svg],{type:'image/svg+xml;charset=utf-8'});
  const url = URL.createObjectURL(svgBlob);
  await new Promise((resolve,reject)=>{ image.onload=resolve; image.onerror=reject; image.src=url; });
  const viewBox = svg.match(/viewBox=["']\s*[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)\s*["']/i);
  const svgWidth = Number(viewBox?.[1]) || Number(svg.match(/\bwidth=["']([\d.]+)/i)?.[1]) || image.naturalWidth || 1200;
  const svgHeight = Number(viewBox?.[2]) || Number(svg.match(/\bheight=["']([\d.]+)/i)?.[1]) || image.naturalHeight || 700;
  const scale = Math.min(2, 4096 / Math.max(svgWidth, svgHeight));
  const width = Math.max(400, Math.round(svgWidth * scale));
  const height = Math.max(300, Math.round(svgHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width * 2; canvas.height = height * 2;
  const ctx = canvas.getContext('2d');
  ctx.scale(2,2); ctx.fillStyle='#ffffff'; ctx.fillRect(0,0,width,height); ctx.drawImage(image,0,0,width,height);
  URL.revokeObjectURL(url);
  const blob = await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob) throw new Error('PNG conversion failed. Try SVG export instead.');
  downloadBlob(blob,`${name}.png`);
}
function Brand(){return <div className="brand"><span className="brand-mark"><Workflow size={21}/></span><span>Diagram<span className="text-lavender">Forge</span></span></div>;}
function Field({label,value,set,type='text',placeholder}){return <label className="block mb-4"><span className="block font-bold text-sm mb-2">{label}</span><input className="field" required type={type} value={value} onChange={e=>set(e.target.value)} placeholder={placeholder||label}/></label>;}

export default function App(){
  const [session,setSession]=useState(null),[ready,setReady]=useState(false);
  useEffect(()=>{
    if(!supabase){setReady(true);return;}
    supabase.auth.getSession().then(({data})=>{setSession(data.session);setReady(true);});
    const {data}=supabase.auth.onAuthStateChange((_event,s)=>setSession(s));
    return ()=>data.subscription.unsubscribe();
  },[]);
  if(!ready) return <div className="min-h-screen grid place-items-center"><LoaderCircle className="animate-spin"/></div>;
  return session ? <Workspace session={session}/> : <Auth/>;
}

function Auth(){
  const [mode,setMode]=useState('login'),[email,E]=useState(''),[password,P]=useState(''),[name,N]=useState(''),[error,Err]=useState(''),[busy,B]=useState(false);
  async function submit(e){
    e.preventDefault(); B(true); Err('');
    if(!supabase){Err('Configure frontend/.env with your Supabase URL and anon/publishable key, then restart Vite.');B(false);return;}
    const r=mode==='signup'
      ? await supabase.auth.signUp({email,password,options:{data:{full_name:name}}})
      : await supabase.auth.signInWithPassword({email,password});
    if(r.error) Err(r.error.message);
    else if(mode==='signup'&&!r.data.session) Err('Account created. Check your email to confirm, then sign in.');
    B(false);
  }
  return <div className="min-h-screen grid lg:grid-cols-2 bg-paper">
    <section className="p-8 lg:p-16 flex flex-col justify-between"><Brand/><div className="max-w-lg py-14"><span className="pill"><Sparkles size={15}/> AI DIAGRAM STUDIO</span><h1 className="text-5xl font-extrabold leading-tight mt-7">Turn a sentence into a <span className="text-lavender">clear diagram.</span></h1><p className="text-muted text-lg mt-5">Describe a system. Generate a structured diagram. Edit, save and export it.</p><div className="grid grid-cols-2 gap-3 mt-9">{types.slice(0,4).map(([id,n,I,c])=><div className={`${c} rounded-2xl p-4 font-bold flex gap-3 items-center`} key={id}><I/>{n}</div>)}</div></div><p className="text-muted text-sm">Your ideas, diagrammed.</p></section>
    <section className="bg-white flex items-center justify-center p-7"><form onSubmit={submit} className="w-full max-w-md"><h2 className="text-3xl font-extrabold">{mode==='login'?'Welcome back':'Create your account'}</h2><p className="text-muted mt-2 mb-8">Sign in to your DiagramForge workspace.</p>{mode==='signup'&&<Field label="Full name" value={name} set={N}/>}<Field label="Email address" value={email} set={E} type="email"/><Field label="Password" value={password} set={P} type="password"/>{error&&<div className="notice mb-4"><AlertCircle size={17}/>{error}</div>}<button className="primary w-full" disabled={busy}>{busy?'Please wait...':mode==='login'?'Sign in':'Create account'}</button><p className="text-center text-muted mt-6">{mode==='login'?"Don't have an account?":'Already registered?'} <button type="button" className="text-lavender font-extrabold" onClick={()=>setMode(mode==='login'?'signup':'login')}>{mode==='login'?'Create one':'Sign in'}</button></p></form></section>
  </div>;
}

function Workspace({session}){
  const [page,Page]=useState('dashboard'),[rows,Rows]=useState([]),[selected,Selected]=useState(null),[loading,Loading]=useState(true),[toast,Toast]=useState(''),[toastKind,ToastKind]=useState('info');
  const notify=(m,k='info')=>{Toast(m);ToastKind(k);window.setTimeout(()=>Toast(''),4500);};
  async function load(){Loading(true);const {data,error}=await supabase.from('diagrams').select('*').order('updated_at',{ascending:false});if(error)notify(error.message,'error');else Rows(data||[]);Loading(false);}
  useEffect(()=>{load();},[]);
  async function save(x){
    const row={user_id:session.user.id,title:x.title,diagram_type:x.diagram_type,prompt:x.prompt||'',mermaid_code:x.mermaid_code,execution_log:x.execution_log||[]};
    let query=x.id ? supabase.from('diagrams').update(row).eq('id',x.id).select().single() : supabase.from('diagrams').insert(row).select().single();
    const {data,error}=await query;
    if(error){notify(`Save failed: ${error.message}`,'error');return null;}
    const {data:versions,error:vErr}=await supabase.from('diagram_versions').select('version_number').eq('diagram_id',data.id).order('version_number',{ascending:false}).limit(1);
    const next=(versions?.[0]?.version_number||0)+1;
    const {error:insertVersionError}=await supabase.from('diagram_versions').insert({diagram_id:data.id,user_id:session.user.id,version_number:next,title:data.title,mermaid_code:data.mermaid_code});
    if(vErr||insertVersionError) notify(`Diagram saved, but version history could not be recorded: ${(vErr||insertVersionError).message}`,'error');
    else notify(`Saved successfully as version ${next}`,'success');
    await load();
    Selected(data);
    return data;
  }
  async function remove(id){if(!window.confirm('Delete this diagram and its saved versions?'))return;const {error}=await supabase.from('diagrams').delete().eq('id',id);if(error)notify(error.message,'error');else{notify('Diagram deleted','success');load();}}
  const open=d=>{Selected(d);Page('editor');};
  const nav=[['dashboard','Overview',LayoutDashboard],['create','Create diagram',Plus],['projects','My diagrams',FolderOpen],['history','Version history',History],['execution','OS execution',Cpu],['profile','Profile & settings',Settings]];
  const heading=nav.find(n=>n[0]===page)?.[1]||'Diagram editor';
  return <div className="min-h-screen flex bg-paper">
    <aside className="w-64 shrink-0 bg-white border-r border-purple-100 p-5 flex flex-col"><Brand/><div className="small-label mt-12 mb-3">WORKSPACE</div>{nav.map(([id,n,I])=><button key={id} className={`nav ${page===id?'nav-active':''}`} onClick={()=>{Page(id);if(id!=='editor')Selected(null);}}><I size={18}/>{n}</button>)}<div className="mt-auto border-t pt-5"><div className="font-bold text-sm truncate">{session.user.email}</div><button className="nav mt-3" onClick={()=>supabase.auth.signOut()}><LogOut size={18}/>Sign out</button></div></aside>
    <main className="flex-1 min-w-0"><header className="h-20 bg-white border-b flex items-center justify-between px-5 lg:px-10"><div><div className="font-extrabold text-xl">{heading}</div><div className="text-xs text-muted">Your pastel workspace for structured diagrams</div></div><button className="primary" onClick={()=>{Selected(null);Page('create');}}><Plus size={17}/>New diagram</button></header>
      <div className="p-5 lg:p-10 max-w-7xl mx-auto">{toast&&<div className={`notice mb-5 ${toastKind==='error'?'notice-error':''}`}>{toast}</div>}
        {page==='dashboard'&&<Dashboard rows={rows} loading={loading} create={()=>Page('create')} open={open}/>}
        {page==='projects'&&<Projects rows={rows} loading={loading} open={open} remove={remove} create={()=>{Selected(null);Page('create');}}/>}
        {page==='create'&&<Create token={session.access_token} save={save} open={open} notify={notify}/>}
        {page==='editor'&&selected&&<Editor key={selected.id} d={selected} save={save} notify={notify}/>}
        {page==='history'&&<HistoryPage rows={rows} session={session} notify={notify} open={open}/>}
        {page==='execution'&&<ExecutionPage rows={rows}/>}
        {page==='profile'&&<Profile session={session} notify={notify}/>}
      </div>
    </main>
  </div>;
}

function Dashboard({rows,loading,create,open}){
  return <><section className="hero rounded-3xl p-8 lg:p-10 mb-8"><span className="text-lavender font-extrabold"><Sparkles size={16} className="inline mr-2"/>AI DIAGRAM STUDIO</span><h1 className="text-4xl font-extrabold mt-3">What are we building today?</h1><p className="text-muted mt-3 mb-6 max-w-2xl">Describe a process, app or system. DiagramForge turns it into an editable diagram.</p><button className="primary" onClick={create}><Sparkles size={17}/>Generate a diagram</button></section><div className="grid sm:grid-cols-3 gap-4 mb-8"><Stat label="Saved diagrams" value={rows.length} icon={FolderOpen}/><Stat label="Diagram types used" value={new Set(rows.map(x=>x.diagram_type)).size} icon={Boxes}/><Stat label="Versions stored" value="In history" icon={History}/></div><h2 className="section-title mb-4">Recent diagrams</h2>{loading?<Loading/>:rows.length?<div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{rows.slice(0,6).map(d=><Card key={d.id} d={d} open={open}/>)}</div>:<Empty create={create}/>}</>;
}
function Stat({label,value,icon:I}){return <div className="surface p-5 flex gap-4 items-center"><div className="w-12 h-12 bg-lilac rounded-xl grid place-items-center"><I/></div><div><div className="text-2xl font-extrabold">{value}</div><div className="text-sm text-muted">{label}</div></div></div>;}
function Card({d,open}){const t=types.find(x=>x[0]===d.diagram_type);const I=t?.[2]||Workflow;return <button className="surface p-5 text-left hover:-translate-y-1 transition" onClick={()=>open(d)}><div className="flex justify-between"><span className="w-11 h-11 bg-lilac rounded-xl grid place-items-center"><I/></span><ChevronRight className="text-muted"/></div><div className="font-extrabold mt-5">{d.title}</div><div className="text-sm text-muted mt-1">{t?.[1]||d.diagram_type} · {new Date(d.updated_at).toLocaleDateString()}</div></button>;}
function Projects({rows,loading,open,remove,create}){const [q,Q]=useState('');const filtered=rows.filter(d=>d.title.toLowerCase().includes(q.toLowerCase()));return <><div className="surface p-4 flex gap-3 items-center mb-6"><Search className="text-muted"/><input className="outline-none flex-1" placeholder="Search diagrams..." value={q} onChange={e=>Q(e.target.value)}/></div>{loading?<Loading/>:filtered.length?<div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{filtered.map(d=><div key={d.id} className="relative"><Card d={d} open={open}/><button className="absolute right-12 top-7 text-muted hover:text-red-500" onClick={()=>remove(d.id)} title="Delete"><Trash2 size={17}/></button></div>)}</div>:<Empty create={create}/>}</>;}

function Create({token,save,open,notify}){
  const [prompt,P]=useState(''),[type,T]=useState('flowchart'),[busy,B]=useState(false),[result,Result]=useState(null),[exporting,X]=useState(false);
  async function generate(){
    if(prompt.trim().length<8){notify('Please add a detailed system description.');return;}
    B(true);Result(null);
    try{
      const r=await fetch(`${API}/api/diagrams/generate`,{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${token}`},body:JSON.stringify({prompt,diagram_type:type})});
      let data={};try{data=await r.json();}catch{}
      if(!r.ok)throw Error(data.detail||`Generation failed (${r.status})`);
      Result(data);
    }catch(e){notify(e.message,'error');}finally{B(false);}
  }
  async function saveIt(){if(!result)return;const d=await save({title:result.title,diagram_type:type,prompt,mermaid_code:result.mermaid_code,execution_log:result.execution_log});if(d)open(d);}
  async function exportAs(format){try{X(true);await exportDiagram(result.mermaid_code,result.title,format);}catch(e){notify(`Export failed: ${e.message}`,'error');}finally{X(false);}}
  return <div className="grid xl:grid-cols-2 gap-6"><section className="surface p-6"><h2 className="section-title">Describe your idea</h2><p className="text-muted text-sm mt-1 mb-5">Choose the diagram type that matches the system you want to explain.</p><div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-6">{types.map(([id,n,I])=><button key={id} className={`type-card ${type===id?'type-selected':''}`} onClick={()=>{T(id);Result(null);}}><I size={20}/>{n}</button>)}</div><label className="font-bold text-sm">System description</label><textarea className="field min-h-52 mt-2" value={prompt} onChange={e=>P(e.target.value)} placeholder="Describe the actual actors, data, actions, decisions and outcomes. Example: A student browses courses, submits a registration request, and the system checks seat availability. If a seat is available, the student is enrolled and receives confirmation. Otherwise, the system shows that the course is full."/><button className="primary w-full mt-5" onClick={generate} disabled={busy}>{busy?<LoaderCircle className="animate-spin"/>:<Sparkles size={17}/>} {busy?'Generating with Gemini...':'Generate diagram'}</button><p className="text-xs text-muted mt-3">The AI is instructed to generate the selected diagram type from your description. API errors are shown instead of silently replacing your prompt with a generic diagram.</p></section>
    <section className="surface p-6"><div className="flex justify-between mb-5"><h2 className="section-title">Diagram preview</h2>{result&&<span className="pill">AI generated</span>}</div>{result?<><Preview code={result.mermaid_code}/><div className="flex gap-2 mt-4 flex-wrap"><button className="primary" onClick={saveIt}><Save size={16}/>Save diagram</button><button className="secondary" disabled={exporting} onClick={()=>exportAs('png')}><Image size={16}/>PNG</button><button className="secondary" disabled={exporting} onClick={()=>exportAs('svg')}><FileImage size={16}/>SVG</button><button className="secondary" disabled={exporting} onClick={()=>exportAs('mmd')}><FileCode2 size={16}/>Mermaid</button></div><Log items={result.execution_log}/></>:<EmptyCanvas/>}</section></div>;
}


function parseFlowchart(code){
  const lines=(code||'').split(/\r?\n/);
  const direction=(lines.find(x=>/^\s*(flowchart|graph)\s+/i.test(x))||'flowchart TD').trim();
  const nodes=new Map(), edges=[];
  const nodePattern=/([A-Za-z][A-Za-z0-9_]*)\s*(\[[^\]]*\]|\{[^}]*\}|\([^)]*\))?/g;
  const edgePattern=/([A-Za-z][A-Za-z0-9_]*)\s*(-->|---|-.->|==>)\s*(?:\|([^|]*)\|\s*)?([A-Za-z][A-Za-z0-9_]*)/g;
  for(const line of lines){
    if(/^\s*(flowchart|graph)\s+/i.test(line)||!line.trim()) continue;
    let match;
    while((match=edgePattern.exec(line))!==null){
      const [,from,arrow,label,to]=match;
      edges.push({id:`e${edges.length+1}`,from,to,label:label||'',arrow});
    }
    let nodeMatch;
    while((nodeMatch=nodePattern.exec(line))!==null){
      const [,id,shapeText='']=nodeMatch;
      if(!nodes.has(id)){
        const shape=shapeText.startsWith('{')?'diamond':shapeText.startsWith('(')?'round':'rect';
        // Mermaid commonly stores labels as A["Label"]. Remove the
        // Mermaid wrapper quotes before putting the label in editor state.
        // Without this normalization, each drag serializes the label with
        // another pair of quotes, and the next pointer move parses them again.
        let label=shapeText ? shapeText.slice(1,-1).trim() : id;
        label=label.replace(/^\"+|\"+$/g,'').trim();
        const index=nodes.size;
        nodes.set(id,{id,label,shape,x:90+(index%3)*235,y:75+Math.floor(index/3)*145});
      }
    }
    edgePattern.lastIndex=0; nodePattern.lastIndex=0;
  }
  for(const edge of edges){
    if(!nodes.has(edge.from)) nodes.set(edge.from,{id:edge.from,label:edge.from,shape:'rect',x:90+nodes.size%3*235,y:75+Math.floor(nodes.size/3)*145});
    if(!nodes.has(edge.to)) nodes.set(edge.to,{id:edge.to,label:edge.to,shape:'rect',x:90+nodes.size%3*235,y:75+Math.floor(nodes.size/3)*145});
  }
  return {direction,nodes:[...nodes.values()],edges};
}
function safeNodeId(label,existing){
  let base=(label||'Node').replace(/[^A-Za-z0-9_]/g,'').slice(0,18)||'Node';
  if(!/^[A-Za-z]/.test(base)) base='N'+base;
  let id=base,n=2; while(existing.has(id)){id=base+n++;} return id;
}
function flowchartToMermaid(graph){
  const direction=(graph.direction.match(/\b(LR|RL|BT|TD|TB)\b/i)||[])[1]||'TD';
  const lines=[`flowchart ${direction}`];
  for(const n of graph.nodes){
    const label=(n.label||n.id).replace(/"/g,"'");
    const shape=n.shape==='diamond'?`{"${label}"}`:n.shape==='round'?`("${label}")`:`["${label}"]`;
    lines.push(`  ${n.id}${shape}`);
  }
  for(const e of graph.edges){
    const connector=e.arrow||'-->';
    lines.push(`  ${e.from} ${connector}${e.label?`|${e.label}|`:''} ${e.to}`);
  }
  return lines.join('\n');
}
function FlowchartCanvas({graph,onChange,selectedId,setSelectedId}){
  const [drag,setDrag]=useState(null),[connectFrom,ConnectFrom]=useState(null);
  const canvasRef=React.useRef(null);
  const updateNode=(id,patch)=>onChange({...graph,nodes:graph.nodes.map(n=>n.id===id?{...n,...patch}:n)});
  function addNode(){
    const id=safeNodeId(`Step${graph.nodes.length+1}`,new Set(graph.nodes.map(n=>n.id)));
    const node={id,label:'New step',shape:'rect',x:110+(graph.nodes.length%3)*235,y:90+Math.floor(graph.nodes.length/3)*145};
    onChange({...graph,nodes:[...graph.nodes,node]});setSelectedId(id);
  }
  function deleteNode(){
    if(!selectedId)return;
    onChange({...graph,nodes:graph.nodes.filter(n=>n.id!==selectedId),edges:graph.edges.filter(e=>e.from!==selectedId&&e.to!==selectedId)});
    setSelectedId(null);
  }
  function connectNode(id){
    if(!connectFrom){ConnectFrom(id);setSelectedId(id);return;}
    if(connectFrom!==id){
      const exists=graph.edges.some(e=>e.from===connectFrom&&e.to===id);
      if(!exists)onChange({...graph,edges:[...graph.edges,{id:`e${Date.now()}`,from:connectFrom,to:id,label:'',arrow:'-->'}]});
    }
    ConnectFrom(null);setSelectedId(id);
  }
  function startDrag(e,node){
    if(connectFrom)return;
    e.stopPropagation();setSelectedId(node.id);
    const rect=canvasRef.current.getBoundingClientRect();
    setDrag({id:node.id,dx:e.clientX-rect.left-node.x,dy:e.clientY-rect.top-node.y});
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function moveDrag(e){
    if(!drag)return;
    const rect=canvasRef.current.getBoundingClientRect();
    const x=Math.max(8,Math.min(rect.width-190,e.clientX-rect.left-drag.dx));
    const y=Math.max(8,Math.min(rect.height-85,e.clientY-rect.top-drag.dy));
    updateNode(drag.id,{x,y});
  }
  const byId=Object.fromEntries(graph.nodes.map(n=>[n.id,n]));
  return <div className="visual-editor-shell">
    <div className="visual-toolbar">
      <button className="secondary" onClick={addNode}><Plus size={15}/>Add node</button>
      <button className="secondary" onClick={()=>ConnectFrom(connectFrom?null:'')}><GitBranch size={15}/>{connectFrom?'Cancel connection':'Connect nodes'}</button>
      <button className="secondary" disabled={!selectedId} onClick={deleteNode}><Trash2 size={15}/>Delete selected</button>
      <span className="visual-hint">{connectFrom?'Select another node to connect it.':'Drag nodes to rearrange them. Select a node to edit it.'}</span>
    </div>
    <div className="visual-canvas" ref={canvasRef} onPointerMove={moveDrag} onPointerUp={()=>setDrag(null)} onPointerLeave={()=>setDrag(null)} onClick={()=>{if(connectFrom==='')ConnectFrom(null);}}>
      <svg className="visual-edges" width="100%" height="100%">
        <defs><marker id="df-arrow" markerWidth="9" markerHeight="9" refX="7" refY="3" orient="auto"><path d="M0,0 L0,6 L8,3 z" fill="#9a86ce"/></marker></defs>
        {graph.edges.map(e=>{const a=byId[e.from],b=byId[e.to];if(!a||!b)return null;const x1=a.x+86,y1=a.y+38,x2=b.x+86,y2=b.y+38;return <g key={e.id}><path d={`M ${x1} ${y1} L ${x2} ${y2}`} stroke="#9a86ce" strokeWidth="2" fill="none" markerEnd="url(#df-arrow)"/>{e.label&&<text x={(x1+x2)/2} y={(y1+y2)/2-7} className="edge-label">{e.label}</text>}</g>;})}
      </svg>
      {graph.nodes.map(n=><button key={n.id} className={`visual-node ${n.shape} ${selectedId===n.id?'selected':''}`} style={{left:n.x,top:n.y}} onPointerDown={e=>startDrag(e,n)} onPointerUp={()=>setDrag(null)} onClick={e=>{e.stopPropagation();if(connectFrom!==null)connectNode(n.id);else setSelectedId(n.id);}} title="Select and drag node"><span>{n.label}</span><small>{n.id}</small></button>)}
      {!graph.nodes.length&&<div className="canvas-empty">No nodes yet. Click Add node to begin.</div>}
    </div>
    <div className="visual-inspector">
      <div className="font-extrabold text-sm">Selected node</div>
      {selectedId&&byId[selectedId]?<div className="flex flex-wrap items-center gap-3 mt-3">
        <label className="flex-1 min-w-40"><span className="text-xs text-muted font-bold">Node label</span><input className="field mt-1" value={byId[selectedId].label} onChange={e=>updateNode(selectedId,{label:e.target.value})}/></label>
        <label><span className="text-xs text-muted font-bold">Shape</span><select className="field mt-1" value={byId[selectedId].shape} onChange={e=>updateNode(selectedId,{shape:e.target.value})}><option value="rect">Process</option><option value="round">Rounded</option><option value="diamond">Decision</option></select></label>
      </div>:<p className="text-xs text-muted mt-2">Select a node on the canvas to change its label or shape.</p>}
      {connectFrom&&connectFrom!==''&&<p className="text-xs text-lavender font-bold mt-2">Connecting from {connectFrom}. Click a destination node.</p>}
    </div>
  </div>;
}
function Editor({d,save,notify}){
  const [title,Title]=useState(d.title),[code,Code]=useState(d.mermaid_code),[busy,B]=useState(false),[exporting,X]=useState(false),[mode,Mode]=useState('visual'),[selectedId,SelectedId]=useState(null);
  const isFlowchart=/^\s*(flowchart|graph)\s+/im.test(code||'');
  const graph=useMemo(()=>parseFlowchart(code),[code]);
  function updateGraph(next){Code(flowchartToMermaid(next));}
  async function saveNow(){B(true);const updated=await save({...d,title,mermaid_code:code});if(updated)notify('Your diagram and a new version were saved.','success');B(false);}
  async function exportAs(format){try{X(true);await exportDiagram(code,title,format);}catch(e){notify(`Export failed: ${e.message}`,'error');}finally{X(false);}}
  return <div>
    <div className="flex flex-wrap items-center justify-between gap-3 mb-4"><div><h2 className="section-title">Diagram editor</h2><p className="text-xs text-muted mt-1">Open, edit and save your diagram. Type: <span className="font-bold">{d.diagram_type}</span></p></div><button className="secondary" onClick={()=>Mode(mode==='visual'?'source':'visual')}>{mode==='visual'?<><FileCode2 size={16}/>Edit Mermaid source</>:<><Workflow size={16}/>Visual editor</>}</button></div>
    <div className="surface p-5 mb-5"><div className="flex flex-wrap gap-2 items-center"><input className="field font-bold flex-1 min-w-48" value={title} onChange={e=>Title(e.target.value)} aria-label="Diagram title"/><button className="primary" onClick={saveNow} disabled={busy}>{busy?<LoaderCircle className="animate-spin"/>:<Save size={16}/>}Save changes</button><button className="secondary" disabled={exporting} onClick={()=>exportAs('png')}><Image size={16}/>PNG</button><button className="secondary" disabled={exporting} onClick={()=>exportAs('svg')}><FileImage size={16}/>SVG</button><button className="secondary" disabled={exporting} onClick={()=>exportAs('mmd')}><FileCode2 size={16}/>Mermaid</button></div></div>
    {mode==='visual'&&isFlowchart?<FlowchartCanvas graph={graph} onChange={updateGraph} selectedId={selectedId} setSelectedId={SelectedId}/>:mode==='visual'?<div className="surface p-5 mb-5"><div className="notice">Visual node editing is currently available for flowcharts. For this diagram type, use the Mermaid source editor to make precise edits.</div><button className="secondary mt-3" onClick={()=>Mode('source')}>Open Mermaid source editor</button></div>:<section className="surface p-6 mb-5"><label className="font-bold text-sm">Editable Mermaid source</label><textarea className="field code-area mt-2" spellCheck="false" value={code} onChange={e=>Code(e.target.value)}/></section>}
    <section className="surface p-6"><h2 className="section-title mb-4">Live preview</h2><Preview code={code}/><Log items={d.execution_log||[]}/></section>
  </div>;
}

function Preview({code}){const [svg,S]=useState(''),[error,E]=useState('');useEffect(()=>{let live=true;getSvg(code).then(x=>{if(live){S(x);E('');}}).catch(e=>{if(live){S('');E(e.message||'Invalid Mermaid syntax.');}});return()=>{live=false;};},[code]);return <div className="diagram-preview">{error?<p className="text-red-500 text-sm">{error}</p>:<div dangerouslySetInnerHTML={{__html:svg}}/>}</div>;}
function Log({items=[]}){return items.length?<div className="mt-6"><h3 className="font-extrabold text-sm mb-3">OS worker execution trace</h3><div className="space-y-2">{items.map((x,i)=><div key={i} className="log-row"><span className="w-7 h-7 bg-mint rounded-lg grid place-items-center text-xs font-bold">{i+1}</span><div className="flex-1"><div className="font-bold text-sm">{x.worker}</div><div className="text-xs text-muted">{x.action}</div></div><span className={`text-xs font-bold ${x.status==='Failed'?'text-red-600':'text-green-700'}`}>{x.status}</span></div>)}</div></div>:null;}

function HistoryPage({rows,session,notify,open}){
  const [items,Items]=useState([]),[loading,L]=useState(true),[selected,Sel]=useState(null);
  async function load(){L(true);const {data,error}=await supabase.from('diagram_versions').select('*').eq('user_id',session.user.id).order('created_at',{ascending:false});if(error)notify(`History error: ${error.message}`,'error');else Items(data||[]);L(false);}
  useEffect(()=>{load();},[]);
  async function restore(v){const parent=rows.find(x=>x.id===v.diagram_id);if(!parent){notify('Original diagram was deleted.','error');return;}const {data,error}=await supabase.from('diagrams').update({title:v.title,mermaid_code:v.mermaid_code}).eq('id',v.diagram_id).select().single();if(error)notify(error.message,'error');else{notify(`Restored version ${v.version_number}`,'success');open(data);}}
  return <div className="surface p-6"><div className="flex justify-between items-center mb-5"><div><h2 className="section-title">Version history</h2><p className="text-muted text-sm mt-1">Every successful save creates a recoverable snapshot.</p></div><button className="secondary" onClick={load}><RefreshCw size={15}/>Refresh</button></div>{loading?<Loading/>:items.length?<div className="space-y-3">{items.map(v=><div key={v.id} className="history-row"><div className="flex-1"><div className="font-extrabold">{v.title}</div><div className="text-xs text-muted">Version {v.version_number} · {new Date(v.created_at).toLocaleString()}</div></div><button className="secondary" onClick={()=>Sel(selected===v.id?null:v.id)}>Preview</button><button className="primary" onClick={()=>restore(v)}>Restore</button>{selected===v.id&&<div className="w-full"><Preview code={v.mermaid_code}/></div>}</div>)}</div>:<Empty create={()=>notify('Save a diagram to create its first history version.')}/>}</div>;
}
function ExecutionPage({rows}){return <div className="surface p-6"><h2 className="section-title">OS execution monitor</h2><p className="text-muted text-sm mt-1 mb-6">Worker traces captured during diagram generation. The trace is stored with each saved diagram.</p>{rows.length?rows.map(d=><div className="mb-6" key={d.id}><div className="font-extrabold mb-2">{d.title}</div><Log items={d.execution_log||[]}/></div>):<div className="text-muted text-sm">No execution traces yet. Generate a diagram to see worker activity.</div>}</div>;}
function Profile({session,notify}){const name=session.user.user_metadata?.full_name||'';return <div className="surface p-6 max-w-2xl"><h2 className="section-title">Profile & settings</h2><p className="text-muted text-sm mt-1 mb-6">Your DiagramForge account information.</p><div className="profile-row"><span className="text-muted">Name</span><strong>{name||'Not provided'}</strong></div><div className="profile-row"><span className="text-muted">Email</span><strong>{session.user.email}</strong></div><div className="profile-row"><span className="text-muted">Account ID</span><strong className="text-xs break-all">{session.user.id}</strong></div><button className="secondary mt-6" onClick={()=>notify('Account details are managed by Supabase authentication.')}>Account settings</button></div>;}
function Empty({create}){return <div className="empty p-10"><FolderOpen size={32} className="text-lavender"/><h3 className="font-extrabold mt-3">No diagrams yet</h3><p className="text-muted text-sm mt-1 mb-4">Your first idea deserves a diagram.</p><button className="primary" onClick={create}><Plus size={16}/>Create diagram</button></div>;}
function EmptyCanvas(){return <div className="empty min-h-80"><Workflow size={38} className="text-lavender"/><h3 className="font-extrabold mt-4">Your canvas is waiting</h3><p className="text-muted text-sm mt-2 max-w-xs">Choose a type, describe your system and generate your first diagram.</p></div>;}
function Loading(){return <div className="p-10 text-center text-muted"><LoaderCircle className="animate-spin inline mr-2"/>Loading...</div>;}
