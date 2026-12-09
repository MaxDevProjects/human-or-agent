// LingoLab: consent-based network observation, no database, no application logs.
const ORIGIN = "https://maxdevprojects.github.io";
export default {
  async fetch(request) {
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
    if (url.pathname === "/" && request.method === "GET") return reply({service:"LingoLab network",version:1});
    if (url.pathname !== "/observe" || origin !== ORIGIN) return reply({error:"Not allowed"},403);
    if (request.method === "OPTIONS") return new Response(null,{status:204,headers});
    if (request.method !== "POST") return reply({error:"Method not allowed"},405);
    let body;
    try {
      const raw = await request.text();
      if (raw.length > 512) return reply({error:"Invalid request"},400);
      body = JSON.parse(raw);
    } catch { return reply({error:"Invalid JSON"},400); }
    if (body?.consent !== true) return reply({error:"Consent required"},400);
    const cf = request.cf || {};
    const ip = request.headers.get("CF-Connecting-IP");
    const bot = cf.botManagement || {};
    return reply({
      version:1,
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
    });
  }
};
