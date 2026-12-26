import Experience from '@/components/Experience';
import ClientRoute from '@/components/ClientRoute';
export default async function Page({searchParams}:{searchParams:Promise<{draft?:string|string[]}>}) {
  if(process.env.NEXT_PUBLIC_DEMO_BASE) return <ClientRoute locale="es" view="preview" path="/preview/" mode="query"/>;
  const {draft}=await searchParams;
  const id=typeof draft==='string'?draft:draft===undefined?undefined:'invalid-route';
  return <Experience locale="es" view="preview" routeId={id} path="/preview/"/>;
}
