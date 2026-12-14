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
      if(Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')!=='dbc67b4a89d19fa3857ab93441f2eb4cb00ff6f88645af2e781fc6efd7ba89b5')return new Response(null,{status:403,headers});
      return Response.json({day,rows:(await env.DB!.prepare('SELECT * FROM hits ORDER BY day DESC,code').all()).results},{headers});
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
