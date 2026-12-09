/* LingoLab v0.2. No network request without explicit opt-in. */
const DEFAULT_WORKER = ""; // Optional: set deployed https://....workers.dev URL here.
const netKey = "lingolab.worker.v1";
function cleanNetwork(v) {
  if (!v || typeof v !== "object") return null;
  const str=(x,n=300)=>typeof x==="string"?x.slice(0,n):null;
  const num=x=>Number.isSafeInteger(x)&&x>=0?x:null;
  const bool=x=>typeof x==="boolean"?x:null;
  return {status:["ok","unavailable"].includes(v.status)?v.status:"unavailable",
    ip:str(v.ip,64),ipVersion:[4,6].includes(v.ipVersion)?v.ipVersion:null,
    asn:num(v.asn),organization:str(v.organization),country:str(v.country,8),
    userAgent:str(v.userAgent,500),httpProtocol:str(v.httpProtocol,40),
    signatureHeadersPresent:bool(v.signatureHeadersPresent),signedAgent:bool(v.signedAgent),
    verifiedBot:bool(v.verifiedBot),platform:str(v.platform,100),
    screenWidth:num(v.screenWidth),screenHeight:num(v.screenHeight),
    maxTouchPoints:num(v.maxTouchPoints),webdriver:bool(v.webdriver)};
}
function endpoint(value) {
  const u=new URL(value.trim());
  if(u.protocol!=="https:"||!u.hostname.endsWith(".workers.dev")||u.username||u.password||u.port) throw Error("Adresse workers.dev HTTPS requise.");
  return u.origin+"/observe";
}
function setupNetwork(){
  let saved="";try{saved=localStorage.getItem(netKey)||""}catch{}
  $("workerUrl").value=saved||DEFAULT_WORKER;
  $("netConsent").onchange=()=>{
    $("netFields").hidden=!$("netConsent").checked;
    if(!$("netConsent").checked)$("rawIp").checked=false;
  };
}
async function collectNetwork(){
  if(!$("netConsent").checked)return null;
  const includeIp=$("rawIp").checked;
  const browser={platform:navigator.userAgentData?.platform||navigator.platform,
    screenWidth:screen.width,screenHeight:screen.height,maxTouchPoints:navigator.maxTouchPoints,
    webdriver:navigator.webdriver};
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),8000);
  try{
    const url=endpoint($("workerUrl").value);
    try{localStorage.setItem(netKey,new URL(url).origin)}catch{}
    const response=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({consent:true,includeIp}),credentials:"omit",cache:"no-store",
      redirect:"error",signal:controller.signal});
    if(!response.ok)throw Error("HTTP "+response.status);
    const payload=await response.json();
    if(payload.version!==1)throw Error("Version API inconnue");
    $("netStatus").textContent="Mesure réseau reçue.";
    return cleanNetwork({...payload,ip:includeIp?payload.ip:null,...browser,status:"ok"});
  }catch(e){
    $("netStatus").textContent="Mesure réseau indisponible : "+e.message+". La leçon peut continuer.";
    return cleanNetwork({...browser,status:"unavailable"});
  }finally{clearTimeout(timer)}
}
function networkLabel(n){
  if(!n)return "Non mesuré";
  if(n.status!=="ok")return "Indisponible";
  return [n.country,n.asn!==null?"AS"+n.asn:null,n.organization].filter(Boolean).join(" / ")||"Non renseigné";
}
function showNetwork(s){
  const area=$("networkResult");area.replaceChildren();
  const n=s.network;
  const h=document.createElement("h2");h.textContent="Observation réseau";area.append(h);
  const fields=n?[
    ["Statut",n.status],["Adresse IP (si consentie)",n.ip],["Version IP",n.ipVersion],
    ["ASN",n.asn],["Organisation",n.organization],["Pays de sortie",n.country],
    ["User-Agent HTTP",n.userAgent],["Plateforme déclarée",n.platform],
    ["Écran",n.screenWidth&&n.screenHeight?n.screenWidth+" × "+n.screenHeight:null],
    ["Points tactiles",n.maxTouchPoints],["WebDriver déclaré",n.webdriver],
    ["Protocole HTTP",n.httpProtocol],["En-têtes de signature présents (non vérifiés)",n.signatureHeadersPresent],
    ["Agent signé (signal Cloudflare)",n.signedAgent],["Bot vérifié (signal Cloudflare)",n.verifiedBot]
  ]:[["Statut","Non mesuré"]];
  for(const [key,value] of fields){const p=document.createElement("p");p.className="note";p.textContent=key+" : "+(value===null||value===undefined?"Non disponible":String(value));area.append(p)}
}
