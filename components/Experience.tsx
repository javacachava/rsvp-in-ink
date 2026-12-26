'use client';
/* Browser storage is read after hydration to keep the server and client markup consistent. */
/* eslint-disable react-hooks/set-state-in-effect */
/* The local SVG brand is deliberately served directly, without an image optimizer. */
/* eslint-disable @next/next/no-img-element */
import {useCallback,useEffect,useRef,useState} from 'react';
import {Plus, Download, Eye, PenLine, Trash2} from 'lucide-react';
import Invitation from './Invitation';
import GuestDialog from './GuestDialog';
import ReviewDialog from './ReviewDialog';
import {TemplateLibrary} from './TemplateLibrary';
import {Organizer} from './Organizer';
import {DesignEditor} from './DesignEditor';
import {Envelope} from './Envelope';
import {GuestWebsite} from './GuestWebsite';
import {Gallery} from './Gallery';
import {loadOrganizer,type AgendaItem,type Guest} from '@/lib/organizer-db';
import {loadGallery} from '@/lib/gallery-db';
import {discardCopy,duplicateEvent} from '@/lib/duplicate-event';
import {defaults,initialWorkspace,makeCsv,normalizedName,resolveTime,STORAGE_KEY,validateFields,workspaceSchema,type Fields,type Locale,type Response,type Workspace} from '@/lib/domain';

type View='workspace'|'preview'|'guest'|'dashboard';
type Result='saved'|'memory'|'conflict';
type Editing=Omit<Fields,'limit'> & {limit:number|''};
const stamp=()=>globalThis.crypto.randomUUID();
const same=(a:Editing,b:Fields)=>JSON.stringify(a)===JSON.stringify(b);

export default function Experience({locale,view='workspace',routeId,guestId,path='/'}:{locale:Locale;view?:View;routeId?:string;guestId?:string;path?:string}) {
  const en=locale==='en', t=(es:string,english:string)=>en?english:es, root=en?'/en':'';
  const [workspace,setWorkspace]=useState<Workspace|null>(null),[editing,setEditing]=useState<Editing>(defaults(locale));
  const [status,setStatus]=useState(''),[eventsStatus,setEventsStatus]=useState(''),[responseStatus,setResponseStatus]=useState('');
  const [volatile,setVolatile]=useState(false),[conflict,setConflict]=useState(false),[missing,setMissing]=useState(false);
  const [image,setImage]=useState<string|null>(null),[galleryCover,setGalleryCover]=useState<string|null>(null),[storyGuest,setStoryGuest]=useState<{guest:Guest;table:string}|null>(null),[storyLoaded,setStoryLoaded]=useState(false),[storyError,setStoryError]=useState(false),[guest,setGuest]=useState<Response|'new'|null>(null),[prefill,setPrefill]=useState<{name:string;allowed:number}|null>(null),[review,setReview]=useState(false),[duplicating,setDuplicating]=useState(false),[designDirty,setDesignDirty]=useState(false),[organizerBusy,setOrganizerBusy]=useState(false),[galleryBusy,setGalleryBusy]=useState(false),[now,setNow]=useState(0),[opened,setOpened]=useState(false),[eventAgenda,setEventAgenda]=useState<AgendaItem[]>([]);
  const imageRef=useRef<string|null>(null),fileRef=useRef<HTMLInputElement>(null);
  const approvedExit=useRef(false),alive=useRef(true),workspaceRef=useRef(workspace),editingRef=useRef(editing),duplicateBusy=useRef(false);
  useEffect(()=>{workspaceRef.current=workspace;editingRef.current=editing},[workspace,editing]);
  useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[]);
  const active=workspace?.drafts.find(d=>d.id===workspace.active);
  const dirty=duplicating||designDirty||organizerBusy||galleryBusy||!!active && (!same(editing,active.fields)||!!image||volatile);

  const clearImage=useCallback(()=>{
    if(imageRef.current)URL.revokeObjectURL(imageRef.current);
    imageRef.current=null;setImage(null);if(fileRef.current)fileRef.current.value='';
  },[]);
  useEffect(()=>{
    let data=initialWorkspace(locale),msg='';
    try {
      const raw=localStorage.getItem(STORAGE_KEY);
      if(raw){const parsed=workspaceSchema.safeParse(JSON.parse(raw));if(parsed.success)data=parsed.data;else{setConflict(true);msg=t('Hay datos locales incompatibles. No se sobrescribirán; revísalos antes de continuar.','Stored data is incompatible. It will not be overwritten; review it before continuing.')}}
    } catch {setVolatile(true);msg=t('No se pudo leer el almacenamiento; los cambios solo estarán disponibles durante esta sesión.','Storage could not be read; changes will only be available during this session.')}
    if(routeId){if(data.drafts.some(d=>d.id===routeId&&!d.archived))data={...data,active:routeId};else setMissing(true)}
    setWorkspace(data);setEditing(data.drafts.find(d=>d.id===data.active)!.fields);
    setStatus(msg||t('Borrador local. Nada está publicado.','Local draft. Nothing has been published.'));
    setNow(Date.now());const timer=window.setInterval(()=>setNow(Date.now()),60000);
    const leave=()=>{if(imageRef.current){URL.revokeObjectURL(imageRef.current);imageRef.current=null;setImage(null);if(fileRef.current)fileRef.current.value='';setStatus(t('La imagen temporal se descartó al salir.','The temporary image was discarded when leaving.'))}};
    window.addEventListener('pagehide',leave);
    return()=>{window.clearInterval(timer);window.removeEventListener('pagehide',leave);if(imageRef.current)URL.revokeObjectURL(imageRef.current);imageRef.current=null};
    // The page remounts on locale or route change; no data is read during server rendering.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[locale,routeId]);
  useEffect(()=>{
    const watch=(event:StorageEvent)=>{if(event.key===STORAGE_KEY && workspace){try{const incoming=event.newValue?workspaceSchema.safeParse(JSON.parse(event.newValue)):null;if(!incoming?.success || incoming.data.revision!==workspace.revision){setConflict(true);setStatus(t('Este borrador cambió en otra pestaña. Recarga antes de guardar para evitar sobrescribirlo.','This draft changed in another tab. Reload before saving to avoid overwriting it.'))}}catch{setConflict(true)}}};
    window.addEventListener('storage',watch);return()=>window.removeEventListener('storage',watch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[workspace]);
  useEffect(()=>{if(!active?.id)return;let live=true;setResponseStatus('');setEventAgenda([]);setGalleryCover(null);setStoryGuest(null);setStoryLoaded(false);setStoryError(false);loadOrganizer(active.id).then(value=>{if(live){setEventAgenda(value.agenda);const found=guestId?value.guests.find(g=>g.id===guestId):undefined;setStoryGuest(found?{guest:found,table:value.tables.find(table=>table.id===found.tableId)?.name??''}:null);setStoryLoaded(true)}}).catch(()=>{if(live){setStoryError(true);setStoryLoaded(true)}});if(view!=='workspace')loadGallery(active.id).then(value=>{if(live)setGalleryCover(value.referenceCover?null:value.photos[0]?.src??null)}).catch(()=>{});return()=>{live=false}},[active?.id,view,guestId]);
  useEffect(()=>{const warn=(event:BeforeUnloadEvent)=>{if(dirty&&!approvedExit.current){event.preventDefault();event.returnValue=''}};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn)},[dirty]);

  function persist(next:Workspace):Result {
    if(!workspace||conflict)return 'conflict';
    try{
      const raw=localStorage.getItem(STORAGE_KEY);
      if(!raw&&workspace.revision>0){setConflict(true);setStatus(t('El almacenamiento cambió en otra pestaña. Recarga antes de guardar.','Storage changed in another tab. Reload before saving.'));return 'conflict'}
      if(raw){const stored=workspaceSchema.safeParse(JSON.parse(raw));if(!stored.success||stored.data.revision!==workspace.revision){setConflict(true);setStatus(t('El contenido local cambió o no es válido. Recarga antes de guardar.','Local content changed or is invalid. Reload before saving.'));return 'conflict'}}
      const updated={...next,revision:workspace.revision+1};localStorage.setItem(STORAGE_KEY,JSON.stringify(updated));setWorkspace(updated);setVolatile(false);return 'saved';
    }catch{setWorkspace({...next,revision:workspace.revision});setVolatile(true);return 'memory'}
  }
  function memoryNotice(){return t('No se pudo guardar en este navegador; los cambios permanecen solo durante esta sesión.','Could not save in this browser; changes remain only for this session.')}
  function discard(){return !dirty||window.confirm(t('Hay cambios sin guardar o una imagen temporal. ¿Descartarlos para continuar?','There are unsaved changes or a temporary image. Discard them and continue?'))}
  function navigate(event:React.MouseEvent<HTMLAnchorElement>){if(!discard()){event.preventDefault();return}approvedExit.current=true;window.setTimeout(()=>{approvedExit.current=false},1000)}
  function changeField<K extends keyof Editing>(key:K,value:Editing[K]){setEditing(previous=>({...previous,[key]:value,...(['date','time','zone'].includes(key)?{occurrence:''}:{})}));}
  function selectDraft(id:string){
    if(!workspace||!active||id===active.id)return;
    if(!discard())return;
    const target=workspace.drafts.find(d=>d.id===id);if(!target)return;
    const result=persist({...workspace,active:id});if(result==='conflict')return;
    if(routeId)window.history.replaceState(window.history.state,'',`${root}/events/${encodeURIComponent(id)}/edit/`);
    clearImage();setEditing(target.fields);setEventsStatus(result==='memory'?memoryNotice():t('Borrador cambiado. Las respuestas pertenecen solo al borrador activo.','Draft changed. Responses belong only to the active draft.'));
    setStatus(result==='memory'?memoryNotice():t('Borrador recuperado en este navegador. Nada está publicado.','Draft restored in this browser. Nothing has been published.'));
  }
  function createDraft(){
    if(!workspace||!discard())return;
    if(workspace.drafts.length>=30){setEventsStatus(t('El límite de esta demostración es de 30 borradores.','This demonstration is limited to 30 drafts.'));return}
    const fields=defaults(locale),id=stamp(),next={...workspace,active:id,drafts:[...workspace.drafts,{id,fields,responses:[],archived:false}]};
    const result=persist(next);if(result==='conflict')return;
    if(routeId)window.history.replaceState(window.history.state,'',`${root}/events/${encodeURIComponent(id)}/edit/`);
    clearImage();setEditing(fields);setEventsStatus(result==='memory'?memoryNotice():t('Nuevo borrador de prueba creado en este navegador.','New sample draft created in this browser.'));
    setStatus(result==='memory'?memoryNotice():t('Borrador local. Nada está publicado.','Local draft. Nothing has been published.'));
  }
  async function duplicateDraft(){
    if(!workspace||!active||duplicateBusy.current||!discard())return;
    if(workspace.drafts.length>=30){setEventsStatus(t('El límite de esta demostración es de 30 borradores.','This demonstration is limited to 30 drafts.'));return}
    duplicateBusy.current=true;setDuplicating(true);const id=stamp(),source=active.id,baseRevision=workspace.revision,editingSnapshot=JSON.stringify(editing),fields={...active.fields,title:`${active.fields.title.slice(0,40)} ${t('copia','copy')}`};
    try{
      await duplicateEvent(source,id,active.fields);
      if(!alive.current||workspaceRef.current?.revision!==baseRevision||workspaceRef.current?.active!==source||JSON.stringify(editingRef.current)!==editingSnapshot){await discardCopy(id);if(alive.current)setEventsStatus(t('El borrador cambió durante la copia; vuelve a intentarlo.','The draft changed during duplication; please try again.'));return}
      const result=persist({...workspace,active:id,drafts:[...workspace.drafts,{id,fields,responses:[],archived:false}]});if(result==='conflict'){await discardCopy(id);return}
      if(routeId)window.history.replaceState(window.history.state,'',`${root}/events/${encodeURIComponent(id)}/edit/`);clearImage();setEditing(fields);setEventsStatus(result==='memory'?memoryNotice():t('Evento duplicado con diseño, galería, invitados y organización. Las respuestas y entradas empiezan vacías; las entregas también se reinician.','Event duplicated with design, gallery, guests and planning. Responses and check-ins start empty; deliveries are reset too.'));
    }catch{if(alive.current)setEventsStatus(t('No se pudo duplicar el evento. Los datos originales se conservan.','Could not duplicate the event. The original data remains unchanged.'))}
    finally{duplicateBusy.current=false;if(alive.current)setDuplicating(false)}
  }
  function archiveDraft(){
    if(!workspace||!active||!discard())return;const nextActive=workspace.drafts.find(d=>d.id!==active.id&&!d.archived);if(!nextActive){setEventsStatus(t('Conserva al menos un borrador activo antes de archivar este.','Keep at least one active draft before archiving this one.'));return}
    if(!window.confirm(t('¿Archivar este borrador? Podrás restaurarlo; sus datos locales se conservan.','Archive this draft? You can restore it; local data will be kept.')))return;
    const result=persist({...workspace,active:nextActive.id,drafts:workspace.drafts.map(d=>d.id===active.id?{...d,archived:true}:d)});if(result==='conflict')return;
    if(routeId)window.history.replaceState(window.history.state,'',`${root}/events/${encodeURIComponent(nextActive.id)}/edit/`);clearImage();setEditing(nextActive.fields);setEventsStatus(result==='memory'?memoryNotice():t('Borrador archivado. Puedes restaurarlo.','Draft archived. You can restore it.'));
  }
  function restoreDraft(id:string){if(!workspace)return;const result=persist({...workspace,drafts:workspace.drafts.map(d=>d.id===id?{...d,archived:false}:d)});if(result!=='conflict')setEventsStatus(result==='memory'?memoryNotice():t('Borrador restaurado.','Draft restored.'))}
  function commit(openReview=false){
    if(!workspace||!active)return;
    const checked=validateFields(editing);
    if(!checked.success){setStatus(t('Revisa el título y los campos del evento.','Check the event title and fields.'));return}
    const time=resolveTime(checked.data);
    if(time.kind==='gap'){setStatus(t('La hora no existe en esa zona por el cambio de horario. Elige otra hora.','That time does not exist in this zone due to a clock change. Choose another time.'));return}
    if(time.kind==='ambiguous'){setStatus(t('Esta hora ocurre dos veces. Elige cuál de las dos corresponde a tu evento.','This time occurs twice. Choose which occurrence belongs to your event.'));return}
    if(time.kind==='invalid'){setStatus(t('Revisa la fecha, la hora y la zona horaria.','Check the date, time and time zone.'));return}
    const next={...workspace,drafts:workspace.drafts.map(d=>d.id===active.id?{...d,fields:checked.data}:d)};
    const result=persist(next);if(result==='conflict')return;
    setEditing(checked.data);setStatus(result==='memory'?memoryNotice():t('Borrador guardado en este navegador. Nada está publicado.','Draft saved in this browser. Nothing has been published.'));
    if(openReview)setReview(true);
  }
  function submitEvent(event:React.FormEvent<HTMLFormElement>){event.preventDefault();if(event.currentTarget.reportValidity())commit()}
  function resetDraft(){
    if(!workspace||!active||!window.confirm(t('¿Restablecer los datos del borrador local?','Reset this local draft?')))return;
    const fields=defaults(locale),next={...workspace,drafts:workspace.drafts.map(d=>d.id===active.id?{...d,fields}:d)};
    const result=persist(next);if(result==='conflict')return;clearImage();setEditing(fields);
    setStatus(result==='memory'?memoryNotice():t('Borrador de ejemplo restablecido. Nada está publicado.','Sample draft reset. Nothing has been published.'));
  }
  function chooseImage(event:React.ChangeEvent<HTMLInputElement>){
    const file=event.currentTarget.files?.[0];if(imageRef.current)URL.revokeObjectURL(imageRef.current);imageRef.current=null;setImage(null);if(!file)return;
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5*1024*1024){event.currentTarget.value='';setStatus(t('Usa PNG, JPEG o WebP de hasta 5 MB.','Use PNG, JPEG or WebP up to 5 MB.'));return}
    const url=URL.createObjectURL(file);imageRef.current=url;setImage(url);setStatus(t('Imagen cargada solo para esta vista local; no se guarda.','Image loaded only for this local preview; it is not saved.'));
  }
  function saveResponse(name:string,answer:'yes'|'no',guests:number):string|null{
    if(!workspace||!active)return t('No hay un borrador activo.','No active draft is available.');
    const trimmed=name.trim();if(!trimmed)return t('Escribe un nombre de prueba.','Enter a sample name.');
    if(!Number.isInteger(guests)||guests<0||guests>(prefill?.allowed??Math.max(active.fields.limit,guest&&guest!=='new'?guest.guests:0)))return t('Revisa el número de acompañantes.','Check the number of guests.');
    if(active.responses.some(r=>r.id!==(guest==='new'?undefined:guest?.id)&&normalizedName(r.name)===normalizedName(trimmed)))return t('Ya existe una respuesta con ese nombre. Edítala desde la lista.','A response with that name already exists. Edit it from the list.');
    if(guest==='new'&&active.responses.length>=500)return t('La demo admite hasta 500 respuestas por borrador.','The demo supports up to 500 responses per draft.');
    const item:Response={id:guest==='new'?stamp():guest?.id||stamp(),name:trimmed,answer,guests:answer==='no'?0:guests};
    const responses=guest==='new'?[...active.responses,item]:active.responses.map(r=>r.id===item.id?item:r);
    const result=persist({...workspace,drafts:workspace.drafts.map(d=>d.id===active.id?{...d,responses}:d)});
    if(result==='conflict')return t('No se guardó: el contenido cambió en otra pestaña.','Not saved: content changed in another tab.');
    setResponseStatus(result==='memory'?memoryNotice():t('Respuesta de prueba guardada solo en este navegador.','Sample response saved only in this browser.'));return null;
  }
  function removeResponse(id:string){
    if(!workspace||!active||!window.confirm(t('¿Borrar esta respuesta de prueba?','Delete this sample response?')))return;
    const result=persist({...workspace,drafts:workspace.drafts.map(d=>d.id===active.id?{...d,responses:d.responses.filter(r=>r.id!==id)}:d)});
    if(result!=='conflict')setResponseStatus(result==='memory'?memoryNotice():t('Respuesta de prueba eliminada.','Sample response removed.'));
  }
  function clearResponses(){
    if(!workspace||!active||!window.confirm(t('¿Borrar todas las respuestas de prueba de este borrador?','Delete all sample responses for this draft?')))return;
    const result=persist({...workspace,drafts:workspace.drafts.map(d=>d.id===active.id?{...d,responses:[]}:d)});
    if(result!=='conflict')setResponseStatus(result==='memory'?memoryNotice():t('Respuestas de prueba borradas de este navegador.','Sample responses removed from this browser.'));
  }
  function exportCsv(){
    if(!active||!active.responses.length){setResponseStatus(t('No hay respuestas de prueba para exportar.','There are no sample responses to export.'));return}
    const url=URL.createObjectURL(new Blob([makeCsv(active.responses,locale)],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=en?'sample-responses.csv':'respuestas-de-prueba.csv';a.click();window.setTimeout(()=>URL.revokeObjectURL(url),5000);setResponseStatus(t('CSV de prueba preparado.','Sample CSV prepared.'));
  }
  const rawTime=resolveTime({...editing,occurrence:''});
  const currentPath=routeId&&view==='workspace'&&active?`/events/${encodeURIComponent(active.id)}/edit/`:path;
  const localeHref=(en?currentPath:`/en${currentPath}`)+((view==='preview'||view==='guest')&&active?`?draft=${encodeURIComponent(active.id)}${guestId?`&guest=${encodeURIComponent(guestId)}`:''}`:'');
  return <>
    <a className="skip" href="#main">{t('Saltar al contenido','Skip to content')}</a>
    <div className="review-bar" role="region" aria-label={t('Aviso de revisión local','Local review notice')}><span>{t('REVISIÓN LOCAL · EVENTO Y RESPUESTAS FICTICIAS','LOCAL REVIEW · FICTIONAL EVENT AND RESPONSES')}</span><div className="review-links">{process.env.NODE_ENV!=='production'&&<a href={`https://oliverascencio.com${root}/work/rsvp-in-ink/`} onClick={navigate}>{t('Caso en el portafolio','Portfolio case')}</a>}<a className="language-switch" href={localeHref} lang={en?'es':'en'} onClick={navigate} aria-label={en?'ES: Leer en español':'EN: Read in English'}>{en?'ES':'EN'}</a></div></div>
    {view!=='guest'&&<header className="header"><a className="brand" href={`${root}/`} onClick={navigate}><img src="/logo.svg" alt="" width="42" height="42"/><span>RSVP in Ink</span></a><nav aria-label={t('Navegación','Navigation')}>{(['events','templates','editor','organizer'] as const).map((id,index)=><a key={id} href={view==='workspace'?`#${id}`:`${root}/#${id}`} onClick={view==='workspace'?undefined:navigate}>{[t('Eventos','Events'),t('Plantillas','Templates'),t('Diseño','Design'),t('Organización','Organize')][index]}</a>)}<a href={`${root}/dashboard/`} onClick={navigate} aria-current={view==='dashboard'?'page':undefined}>{t('Panel','Dashboard')}</a></nav></header>}
    <main id="main">
      {view==='workspace'&&<section className="page-head"><span className="eyebrow">{t('ESTUDIO DE INVITACIONES / DEMOSTRACIÓN','INVITATION STUDIO / DEMONSTRATION')}</span><h1>{t('Cada momento','Every moment')}<br/><em>{t('merece su historia.','deserves its story.')}</em></h1><p>{t('Diseña, personaliza y organiza celebraciones de prueba desde un único espacio. Todo permanece en este navegador; no se publica ni se envía información.','Design, personalize and plan sample celebrations in one place. Everything stays in this browser; nothing is published or sent.')}</p><a className="head-link" href="#editor">{t('Crear una invitación','Create an invitation')}</a><figure className="editorial-photo"><img src="/assets/editorial-stationery.webp" alt={t('Sobres, una rosa blanca y papelería sobre una superficie clara.','Envelopes, a white rose and stationery on a light surface.')} width="1514" height="2660" fetchPriority="high"/><figcaption><a href="https://www.pexels.com/photo/two-envelopes-and-a-white-rose-18531994/" target="_blank" rel="noreferrer">DILARA HAZIROĞLU / PEXELS ↗</a></figcaption></figure></section>}
      {!workspace?<section className="loading-panel" role="status">{t('Preparando la demostración local…','Preparing the local demonstration…')}<noscript><p>{t('Esta demostración requiere JavaScript; no se envían datos.','This demonstration requires JavaScript; no data is sent.')}</p></noscript></section>:missing?<section className="loading-panel"><h1>{t('Borrador no encontrado','Draft not found')}</h1><p>{t('Este borrador no existe en este navegador.','This draft does not exist in this browser.')}</p><a href={`${root}/`}>{t('Volver al editor','Return to editor')}</a></section>:active&&<>
        {conflict&&<div className="conflict-banner" role="alert">{t('Los datos han cambiado o son incompatibles. Recarga o revisa el almacenamiento antes de guardar.','Data changed or is incompatible. Reload or review storage before saving.')}</div>}
        {view==='workspace'&&<section className="events-panel" id="events" aria-labelledby="events-title"><div><span className="eyebrow">{t('TUS INVITACIONES / DEMO LOCAL','YOUR INVITATIONS / LOCAL DEMO')}</span><h2 id="events-title">{t('Cada historia,','Every story,')} <em>{t('su espacio.','its own space.')}</em></h2><p>{t('Organiza varios borradores de prueba en este navegador. Sus respuestas permanecen separadas; ninguno se publica.','Organize sample drafts in this browser. Responses stay separate; nothing is published.')}</p></div><div className="events-controls"><label htmlFor="event-picker">{t('Borrador activo','Active draft')}</label><select id="event-picker" disabled={duplicating} value={active.id} onChange={e=>selectDraft(e.target.value)} aria-describedby="events-status">{workspace.drafts.filter(d=>!d.archived).map(d=><option value={d.id} key={d.id}>{d.fields.title}</option>)}</select><button id="new-event" type="button" disabled={duplicating} onClick={createDraft}><Plus size={17} aria-hidden="true"/> {t('Crear borrador de prueba','Create sample draft')}</button><div className="event-actions"><button type="button" onClick={()=>void duplicateDraft()} disabled={conflict||duplicating||designDirty||organizerBusy||galleryBusy}>{t('Duplicar invitación','Duplicate invitation')}</button><button type="button" onClick={archiveDraft} disabled={conflict||duplicating}>{t('Archivar borrador','Archive draft')}</button></div>{workspace.drafts.some(d=>d.archived)&&<details className="archived-events"><summary>{t('Borradores archivados','Archived drafts')}</summary>{workspace.drafts.filter(d=>d.archived).map(d=><div key={d.id}><span>{d.fields.title}</span><button type="button" disabled={conflict||duplicating} onClick={()=>restoreDraft(d.id)}>{t('Restaurar','Restore')}</button></div>)}</details>}<p id="events-status" role="status">{eventsStatus||t('Solo para datos ficticios.','For fictional data only.')}</p><a href={`${root}/events/${encodeURIComponent(active.id)}/edit`} onClick={navigate}>{t('Abrir editor de este borrador','Open this draft’s editor')}</a><a href={`${root}/dashboard/`} onClick={navigate}>{t('Abrir panel del evento','Open event dashboard')}</a><a href={`${root}/i/demo/?draft=${encodeURIComponent(active.id)}`} onClick={navigate}>{t('Ver sitio del evento','View event website')}</a></div></section>}
        {view==='workspace'&&<TemplateLibrary locale={locale} value={editing.theme} onChoose={theme=>{changeField('theme',theme);document.getElementById('editor')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}}/>}
        {view==='dashboard'&&<div className="dashboard-context"><div><span className="eyebrow">RSVP IN INK / {t('PANEL DEL EVENTO','EVENT DASHBOARD')}</span><h1>{active.fields.title}</h1><p>{t('Todo lo necesario para organizar tu celebración de prueba, en un solo lugar.','Everything you need to plan your sample celebration in one place.')}</p></div><div><label htmlFor="dashboard-event">{t('Evento activo','Active event')}</label><select id="dashboard-event" value={active.id} onChange={e=>selectDraft(e.target.value)}>{workspace.drafts.filter(d=>!d.archived).map(d=><option value={d.id} key={d.id}>{d.fields.title}</option>)}</select><a href={`${root}/#editor`} onClick={navigate}>{t('Editar invitación','Edit invitation')}</a><a href={`${root}/i/demo/?draft=${encodeURIComponent(active.id)}`} onClick={navigate}>{t('Ver sitio del evento','View event website')}</a></div></div>}
        {view==='guest'&&<div className="guest-entry">{guestId&&!storyLoaded?<section className="loading-panel" role="status">{t('Preparando la invitación…','Preparing your invitation…')}</section>:guestId&&storyError?<section className="loading-panel" role="alert"><h1>{t('No se pudo abrir la invitación','Could not open the invitation')}</h1><p>{t('No fue posible leer los datos locales. Recarga e inténtalo de nuevo.','Local data could not be read. Reload and try again.')}</p></section>:guestId&&!storyGuest?<section className="loading-panel"><h1>{t('Invitación no encontrada','Invitation not found')}</h1><p>{t('Este invitado no existe en el evento seleccionado de este navegador.','This guest was not found in the selected event in this browser.')}</p><a href={`${root}/dashboard/`}>{t('Volver al panel','Return to dashboard')}</a></section>:!opened?<><Envelope locale={locale} onOpen={()=>setOpened(true)}/><p className="publish-note">{t('La publicación y los enlaces públicos no están activos en esta demostración.','Publishing and public links are not available in this demonstration.')}</p></>:<GuestWebsite key={`${active.id}:${guestId??'general'}`} fields={active.fields} locale={locale} eventId={active.id} person={storyGuest} responseStatus={responseStatus} image={galleryCover} agenda={eventAgenda} now={now} onImageError={()=>setGalleryCover(null)} onRespond={()=>{if(storyGuest){setPrefill({name:storyGuest.guest.name,allowed:storyGuest.guest.allowed});setGuest(active.responses.find(r=>normalizedName(r.name)===normalizedName(storyGuest.guest.name))??'new')}else{setPrefill(null);setGuest('new')}}} editorHref={`${root}/events/${encodeURIComponent(active.id)}/edit/`}/>}</div>}
        {view!=='dashboard'&&view!=='guest'&&<div className={`workspace${view!=='workspace'?' workspace-preview-only':''}`}>
          {view==='workspace'&&<section className="editor" id="editor"><div className="section-head"><div><span className="eyebrow">{t('01 / EDITAR','01 / EDIT')}</span><h2>{t('Hazlo tuyo.','Make it yours.')}</h2></div><span className="tag">{t('BORRADOR LOCAL','LOCAL DRAFT')}</span></div><form id="event-form" onSubmit={submitEvent}><fieldset className="editor-fields" disabled={duplicating}>
            <label htmlFor="eventtitle">{t('Título del evento','Event title')}</label><input id="eventtitle" required maxLength={48} value={editing.title} onChange={e=>changeField('title',e.target.value)}/>
            <label htmlFor="subtitle">{t('Texto de bienvenida','Welcome text')}</label><input id="subtitle" maxLength={100} value={editing.subtitle} onChange={e=>changeField('subtitle',e.target.value)}/>
            <div className="field-grid"><div><label htmlFor="eventdate">{t('Fecha','Date')}</label><input type="date" id="eventdate" required value={editing.date} onChange={e=>changeField('date',e.target.value)}/></div><div><label htmlFor="eventtime">{t('Hora','Time')}</label><input type="time" id="eventtime" required value={editing.time} onChange={e=>changeField('time',e.target.value)}/></div></div>
            <label htmlFor="timezone">{t('Zona horaria','Time zone')}</label><select id="timezone" value={editing.zone} onChange={e=>changeField('zone',e.target.value as Fields['zone'])}><option value="America/El_Salvador">El Salvador</option><option value="America/Mexico_City">{t('Ciudad de México','Mexico City')}</option><option value="America/New_York">{t('Nueva York','New York')}</option><option value="UTC">UTC</option></select>
            {rawTime.kind==='ambiguous'&&<><label htmlFor="occurrence">{t('Esta hora ocurre dos veces. Elige cuál','This time occurs twice. Choose which one')}</label><select id="occurrence" value={editing.occurrence} required onChange={e=>changeField('occurrence',e.target.value as Fields['occurrence'])}><option value="">{t('Selecciona una opción','Select an option')}</option><option value="earlier">{t('Primera','First')} (UTC{rawTime.earlier})</option><option value="later">{t('Segunda','Second')} (UTC{rawTime.later})</option></select></>}
            <label htmlFor="location">{t('Lugar','Location')}</label><input id="location" maxLength={120} value={editing.location} onChange={e=>changeField('location',e.target.value)}/>
            <label htmlFor="eventnote">{t('Mensaje adicional (opcional)','Additional message (optional)')}</label><input id="eventnote" maxLength={160} value={editing.note} onChange={e=>changeField('note',e.target.value)}/>
            <label htmlFor="eventimage">{t('Imagen de prueba (opcional)','Sample image (optional)')}</label><input ref={fileRef} id="eventimage" type="file" accept="image/png,image/jpeg,image/webp" aria-describedby="image-help" onChange={chooseImage}/><p id="image-help" className="file-note">{t('Solo vista previa local; tiene prioridad sobre la portada de galería y no se guarda.','Local preview only; it takes priority over the gallery cover and is not saved.')}</p>{image&&<button type="button" className="temporary-clear" onClick={clearImage}>{t('Quitar imagen temporal','Remove temporary image')}</button>}
            <label htmlFor="theme">{t('Plantilla','Template')}</label><select id="theme" value={editing.theme} onChange={e=>changeField('theme',e.target.value as Fields['theme'])}><option value="linen">{t('Boda · lino clásico','Wedding · classic linen')}</option><option value="garden">{t('Cumpleaños · jardín','Birthday · garden')}</option><option value="rose">{t('Baby shower · rosa','Baby shower · rose')}</option><option value="graduation">{t('Graduación','Graduation')}</option><option value="anniversary">{t('Aniversario','Anniversary')}</option><option value="corporate">{t('Corporativo','Corporate')}</option><option value="private">{t('Celebración privada','Private gathering')}</option></select>
            <fieldset className="ink-picker"><legend>{t('Color de tinta','Ink color')}</legend>{([['umber',t('Tierra','Earth')],['sage',t('Salvia','Sage')],['berry',t('Ciruela','Plum')]] as const).map(([value,label])=><label key={value}><input type="radio" name="ink-color" value={value} checked={editing.accent===value} onChange={()=>changeField('accent',value)}/><span className={`ink-swatch swatch-${value}`} aria-hidden="true"></span>{label}</label>)}</fieldset>
            <label htmlFor="limit">{t('Máximo de acompañantes','Maximum additional guests')}</label><input id="limit" type="number" min="0" max="10" value={editing.limit} required onChange={e=>changeField('limit',e.target.value===''?'':e.target.valueAsNumber)}/>
            <div className="editor-actions"><button className="primary" type="submit" disabled={conflict}>{t('Actualizar vista previa','Update preview')}</button><a className="editor-preview-link" href="#preview">{t('Ver vista previa','View preview')}</a><a className="editor-preview-link" href="#design-studio">{t('Abrir editor visual','Open visual editor')}</a><button className="draft-reset" id="reset-draft" type="button" onClick={resetDraft} disabled={conflict}>{t('Restablecer borrador','Reset draft')}</button></div><p id="editor-status" role="status">{status}</p>
          </fieldset></form></section>}
          <section className="preview-panel" id="preview"><div className="preview-top"><span className="eyebrow">{t('02 / VISTA PREVIA MÓVIL','02 / MOBILE PREVIEW')}</span><span className="eyebrow">{t('CONTENIDO DE EJEMPLO','SAMPLE CONTENT')}</span></div>{<Invitation fields={active.fields} locale={locale} image={image||galleryCover} agenda={eventAgenda} onImageError={()=>{clearImage();setStatus(t('No se pudo leer la imagen. Prueba con otro archivo.','The image could not be read. Try another file.'))}} onRespond={()=>{setPrefill(null);setGuest('new')}} now={now}/>}
            {view==='workspace'?<><button type="button" className="review-draft" onClick={()=>commit(true)} disabled={conflict}><Eye size={17} aria-hidden="true"/> {t('Revisar borrador','Review draft')}</button><a className="preview-route" href={`${root}/preview/?draft=${encodeURIComponent(active.id)}`} onClick={navigate}>{t('Abrir vista previa completa','Open full preview')}</a><a className="preview-route" href={`${root}/i/demo/?draft=${encodeURIComponent(active.id)}`} onClick={navigate}>{t('Ver sitio del evento','View event website')}</a></>:<a className="review-draft preview-route" href={`${root}/events/${encodeURIComponent(active.id)}/edit/`} onClick={navigate}><PenLine size={17} aria-hidden="true"/> {t('Volver al editor','Return to editor')}</a>}
            <p className="publish-note">{t('La publicación y los enlaces públicos no están activos en esta demostración.','Publishing and public links are not available in this demonstration.')}</p>
            {view!=='workspace'&&<Gallery key={`gallery-preview-${active.id}`} locale={locale} eventId={active.id} readOnly/>}
            {view!=='workspace'&&<p className="publish-note" role="status">{responseStatus}</p>}
            {view==='preview'&&<a className="preview-route" href={`${root}/i/demo/?draft=${encodeURIComponent(active.id)}`} onClick={navigate}>{t('Probar vista de invitado','Try guest view')}</a>}
          </section>
        </div>}
        {view==='workspace'&&<div inert={duplicating}><Gallery key={`gallery-${active.id}`} locale={locale} eventId={active.id} onBusyChange={setGalleryBusy} onCoverChange={setGalleryCover}/></div>}
        {view==='workspace'&&<div inert={duplicating}><DesignEditor key={`design-${active.id}`} locale={locale} eventId={active.id} fields={active.fields} onDirtyChange={setDesignDirty}/></div>}
        {(view==='workspace'||view==='dashboard')&&<div inert={duplicating}><Organizer key={active.id} dashboard={view==='dashboard'} locale={locale} eventId={active.id} fields={active.fields} responses={active.responses} onAgendaChange={setEventAgenda} onBusyChange={setOrganizerBusy} onRespond={(name,allowed)=>{setPrefill({name,allowed});setGuest(active.responses.find(r=>normalizedName(r.name)===normalizedName(name))??'new')}}/></div>}
        {view==='workspace'&&<section className="responses" id="responses"><div className="section-head"><div><span className="eyebrow">{t('03 / RESPUESTAS DE PRUEBA','03 / SAMPLE RESPONSES')}</span><h2>{t('Tu lista local.','Your local list.')}</h2></div><button id="export" type="button" onClick={exportCsv}><Download size={16} aria-hidden="true"/> {t('Exportar CSV','Export CSV')}</button></div><p>{t('Usa solo nombres ficticios. Las respuestas se conservan en este navegador hasta que las elimines.','Use fictional names only. Responses remain in this browser until deleted.')}</p><p id="responses-status" role="status">{responseStatus||(active.responses.length?`${active.responses.length} ${t('respuesta(s) de prueba','sample response(s)')}`:t('Aún no hay respuestas de prueba.','No sample responses yet.'))}</p><ul id="response-list">{active.responses.map(item=><li key={item.id}><span>{item.name} · {item.answer==='yes'?t('Asistiré','Attending'):t('No asistiré','Not attending')} · {item.guests} {en?(item.guests===1?'guest':'guests'):(item.guests===1?'acompañante':'acompañantes')}</span><button type="button" aria-label={`${t('Editar respuesta de','Edit response from')} ${item.name}`} onClick={()=>{setPrefill(null);setGuest(item)}}><PenLine size={15} aria-hidden="true"/> {t('Editar','Edit')}</button><button type="button" aria-label={`${t('Borrar respuesta de','Delete response from')} ${item.name}`} onClick={()=>removeResponse(item.id)}><Trash2 size={15} aria-hidden="true"/> {t('Borrar','Delete')}</button></li>)}</ul><button id="clear" type="button" onClick={clearResponses} disabled={!active.responses.length||conflict}>{t('Borrar respuestas de prueba','Delete sample responses')}</button></section>}
        {guest!==null&&<GuestDialog locale={locale} limit={prefill?.allowed??Math.max(active.fields.limit,guest!=='new'?guest.guests:0)} entry={guest==='new'?null:guest} initialName={prefill?.name} lockName={!!prefill} close={()=>{setGuest(null);setPrefill(null)}} save={saveResponse}/>}
        {review&&<ReviewDialog fields={active.fields} locale={locale} close={()=>setReview(false)}/>}
      </>}
    </main>
  </>;
}
