import Experience from '@/components/Experience';
import ClientRoute from '@/components/ClientRoute';
export default async function Page({searchParams}:{searchParams:Promise<{draft?:string|string[];guest?:string|string[]}>}) {
  if(process.env.NEXT_PUBLIC_DEMO_BASE) return <ClientRoute locale="es" view="guest" path="/i/demo/" mode="query"/>;
  const {draft,guest}=await searchParams;
  const id=typeof draft==='string'?draft:draft===undefined?undefined:'invalid-route';
  return <Experience locale="es" view="guest" routeId={id} guestId={typeof guest==='string'?guest:guest===undefined?undefined:'invalid-guest'} path="/i/demo/"/>;
}
