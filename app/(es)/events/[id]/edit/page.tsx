import Experience from '@/components/Experience';
import ClientRoute from '@/components/ClientRoute';
export default async function Page({params}:{params:Promise<{id:string}>}) {
  if(process.env.NEXT_PUBLIC_DEMO_BASE) return <ClientRoute locale="es" view="workspace" path="/events/_/edit/" mode="edit"/>;
  const {id}=await params;
  return <Experience locale="es" view="workspace" routeId={id} path={`/events/${encodeURIComponent(id)}/edit/`}/>;
}

export function generateStaticParams(){return process.env.NEXT_PUBLIC_DEMO_BASE?[{id:'_'}]:[]}
