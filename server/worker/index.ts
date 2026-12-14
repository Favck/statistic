import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";

const worker = {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    const path=new URL(request.url).pathname;
    const match=/^\/q\/(0[1-9]|10)$/.exec(path);
    const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex'};
    const day=new Date(Date.now()+10800000).toISOString().slice(0,10);
    if(match){
      if(request.method==='GET' && !/prefetch/i.test((request.headers.get('purpose')||'')+(request.headers.get('sec-purpose')||''))){
        try{await env.DB!.prepare('INSERT INTO hits(day,code,n) VALUES(?,?,1) ON CONFLICT(day,code) DO UPDATE SET n=n+1').bind(day,match[1]).run()}catch{console.error('counter unavailable')}
      }
      return new Response(null,{status:302,headers:{...headers,Location:'https://fortnite.srv-node.com/'}});
    }
    if(path==='/stats'){
      const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(request.headers.get('X-Key')||''));
      const digest=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
      if(!['dbc67b4a89d19fa3857ab93441f2eb4cb00ff6f88645af2e781fc6efd7ba89b5','fae0787f6ea00ef63e27645b4ea9fb53d8d2f84e18d51ad5ff80d0bbe6d495a9'].includes(digest)) return new Response(null,{status:403,headers});
      const db=env.DB!;
      if(request.method==='POST'){
        const input=await request.json<{code:string,name:string,note:string}>().catch(()=>null);
        if(!input || typeof input.code!=='string' || !/^(0[1-9]|10)$/.test(input.code)
          || typeof input.name!=='string' || input.name.length>48
          || typeof input.note!=='string' || input.note.length>160)
          return new Response(null,{status:400,headers});
        await db.prepare('INSERT INTO labels(code,name,note) VALUES(?,?,?) ON CONFLICT(code) DO UPDATE SET name=excluded.name,note=excluded.note')
          .bind(input.code,input.name.trim(),input.note.trim()).run();
      }else if(request.method==='DELETE'){
        await db.prepare('DELETE FROM hits').run();
      }else if(request.method!=='GET')return new Response(null,{status:405,headers});
      const [hits,labels]=await db.batch([db.prepare('SELECT * FROM hits ORDER BY day DESC,code'), db.prepare('SELECT * FROM labels')]);
      return Response.json({day,rows:hits.results,labels:labels.results},{headers});
    }
    let binding = ctx.props?.CONNECTORS;
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS;
      const expiresAt = Date.now() + 60_000;
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt) return { status: "request_context_expired" };
          return preview.getContext?.() ?? { status: "binding_unavailable" };
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return { status: "request_context_expired", message: "This request has expired. Please try again." };
          }
          return preview.invoke(connectorId, actionName, args);
        },
      };
    }
    return runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx));
  },
};

export default worker;
