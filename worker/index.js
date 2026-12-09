// LingoLab: consent-based network observation, no database, no application logs.
const ORIGIN = "https://maxdevprojects.github.io";
const enc = new TextEncoder();
const hex = bytes => Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2,"0")).join("");
async function key(env){
  return crypto.subtle.importKey("raw",enc.encode(env.RECEIPT_SECRET),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);
}
export default {
  async fetch(request, env = {}) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");
    const headers = {
      "Cache-Control": "no-store",
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Vary": "Origin"
    };
    if (origin === ORIGIN) {
      headers["Access-Control-Allow-Origin"] = ORIGIN;
      headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
      headers["Access-Control-Allow-Headers"] = "Content-Type";
    }
    const reply = (data, status=200) => new Response(JSON.stringify(data), {status, headers});
    if (url.pathname === "/" && request.method === "GET") return reply({service:"LingoLab network",version:2,receiptSigning:typeof env.RECEIPT_SECRET==="string"&&env.RECEIPT_SECRET.length>=32});
    if (!["/observe","/verify"].includes(url.pathname) || origin !== ORIGIN) return reply({error:"Not allowed"},403);
    if (request.method === "OPTIONS") return new Response(null,{status:204,headers});
    if (request.method !== "POST") return reply({error:"Method not allowed"},405);
    let body;
    try {
      const raw = await request.text();
      if (raw.length > 12000) return reply({error:"Invalid request"},400);
      body = JSON.parse(raw);
    } catch { return reply({error:"Invalid JSON"},400); }
    if (url.pathname === "/verify") {
      if (!env.RECEIPT_SECRET || env.RECEIPT_SECRET.length<32) return reply({error:"Signing unavailable"},503);
      const r=body?.receipt;
      if(typeof r?.payload!=="string"||r.payload.length>8000||typeof r.mac!=="string"||! /^[0-9a-f]{64}$/.test(r.mac)) return reply({valid:false},400);
      const bytes=Uint8Array.from(r.mac.match(/../g),x=>parseInt(x,16));
      const valid=await crypto.subtle.verify("HMAC",await key(env),bytes,enc.encode(r.payload));
      if(!valid)return reply({valid:false});
      try{
        const p=JSON.parse(r.payload);
        return reply({valid:p.issuer==="lingolab-network"&&p.schema===1&&typeof p.sessionId==="string"&&p.sessionId===body.sessionId});
      }catch{return reply({valid:false})}
    }
    if (body?.consent !== true) return reply({error:"Consent required"},400);
    const cf = request.cf || {};
    const ip = request.headers.get("CF-Connecting-IP");
    const bot = cf.botManagement || {};
    const observation = {
      version:2,
      ip:body.includeIp === true ? ip : null,
      ipVersion:ip ? (ip.includes(":") ? 6 : 4) : null,
      asn:cf.asn ?? null,
      organization:cf.asOrganization ?? null,
      country:cf.country ?? null,
      userAgent:request.headers.get("User-Agent"),
      httpProtocol:cf.httpProtocol ?? null,
      signatureHeadersPresent:request.headers.has("signature") && request.headers.has("signature-input"),
      signedAgent:typeof bot.signedAgent === "boolean" ? bot.signedAgent : null,
      verifiedBot:typeof bot.verifiedBot === "boolean" ? bot.verifiedBot : null
    };
    let receipt=null;
    if(typeof env.RECEIPT_SECRET==="string"&&env.RECEIPT_SECRET.length>=32&&typeof body.sessionId==="string"&&/^[a-zA-Z0-9.-]{1,150}$/.test(body.sessionId)){
      const payload=JSON.stringify({issuer:"lingolab-network",schema:1,sessionId:body.sessionId,observedAt:new Date().toISOString(),observation});
      const mac=hex(await crypto.subtle.sign("HMAC",await key(env),enc.encode(payload)));
      receipt={payload,mac};
    }
    return reply({...observation,receipt});
  }
};
