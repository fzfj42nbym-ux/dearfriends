import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.49.8";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false, autoRefreshToken: false } });
const headers = { "Access-Control-Allow-Origin": "https://dearfriends.ru" };
const reply = (data: unknown, status=200) => Response.json(data, { headers, status });
async function keys() {
  const read = () => db.from("push_keys").select("pub,secret").eq("singleton",true).maybeSingle().throwOnError();
  const current = await read();
  if (current.data) return current.data;
  const pair = webpush.generateVAPIDKeys();
  const {error} = await db.from("push_keys").insert({pub:pair.publicKey,secret:pair.privateKey});
  if (error && error.code!=="23505") throw error;
  return (await read()).data!;
}
const trusted = /^(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)$/;
Deno.serve(async req => {
  try {
    if (req.method==="GET") return reply({publicKey:(await keys()).pub});
    if (req.method!=="POST") return reply({},405);
    // Only the database can mint a single-use job. No caller-supplied recipients or text.
    const {job} = await req.json();
    if (typeof job!=="string" || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(job)) return reply({},400);
    const {data} = await db.rpc("consume_push",{job}).throwOnError();
    if (!data?.length) return reply({},202);
    const {pub,secret}=await keys();
    const results=await Promise.allSettled(data.map(async (d:{endpoint:string,p256dh:string,auth_key:string,kind:string})=>{
      const url=new URL(d.endpoint);
      if (url.protocol!=="https:" || url.port || !trusted.test(url.hostname)) throw Error("endpoint");
      const details=webpush.generateRequestDetails({endpoint:d.endpoint,keys:{auth:d.auth_key,p256dh:d.p256dh}},
        JSON.stringify({kind:d.kind}),{TTL:300,vapidDetails:{subject:"https://dearfriends.ru/",publicKey:pub,privateKey:secret}});
      const res=await fetch(url,{method:"POST",headers:details.headers,body:details.body,redirect:"error",signal:AbortSignal.timeout(8000)});
      await res.body?.cancel();
      if ([404,410].includes(res.status)) await db.from("push_devices").delete().eq("endpoint",d.endpoint);
      else if (!res.ok) throw Error("provider");
    }));
    const failed=results.filter(r=>r.status==="rejected").length;
    if(failed) console.warn("Push failures",failed);
    return reply({failed},failed?502:200);
  } catch {return reply({error:"push unavailable"},500)}
});
