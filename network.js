/* LingoLab v0.3. No network request without explicit opt-in. */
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
async function collectNetwork(sessionId){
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
      body:JSON.stringify({consent:true,includeIp,sessionId}),credentials:"omit",cache:"no-store",
      redirect:"error",signal:controller.signal});
    if(!response.ok)throw Error("HTTP "+response.status);
    const payload=await response.json();
    if(![1,2].includes(payload.version))throw Error("Version API inconnue");
    $("netStatus").textContent="Mesure réseau reçue.";
    return {...cleanNetwork({...payload,ip:includeIp?payload.ip:null,...browser,status:"ok"}),receipt:cleanReceipt(payload.receipt)};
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
  receiptControls(s,area);
}

function cleanReceipt(r){
  return r&&typeof r.payload==="string"&&r.payload.length<=8000&&typeof r.mac==="string"&&/^[0-9a-f]{64}$/.test(r.mac)?{payload:r.payload,mac:r.mac}:null;
}
function cleanImportedNetwork(v){
  const n=cleanNetwork(v);
  return n?{...n,receipt:cleanReceipt(v.receipt)}:null;
}
async function verifyReceipt(s,button,status){
  if(!s.network?.receipt){status.textContent="Aucun reçu signé.";return}
  button.disabled=true;status.textContent="Vérification en cours…";
  const ctl=new AbortController();const timeout=setTimeout(()=>ctl.abort(),8000);
  try{
    const url=new URL(endpoint($("workerUrl").value));url.pathname="/verify";
    const receipt=s.network.receipt;
    const r=await fetch(url.href,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({receipt,sessionId:s.id}),credentials:"omit",cache:"no-store",redirect:"error",signal:ctl.signal});
    if(!r.ok)throw Error("HTTP "+r.status);
    const result=await r.json();
    if(result.valid!==true){status.textContent="Reçu non validé par le Worker.";return}
    const signed=cleanNetwork({...JSON.parse(receipt.payload).observation,status:"ok"});
    const fields=["ip","ipVersion","asn","organization","country","userAgent","httpProtocol","signatureHeadersPresent","signedAgent","verifiedBot"];
    const same=fields.every(k=>signed[k]===s.network[k]);
    status.textContent=same?"Reçu valide ; valeurs réseau concordantes. Comportement et profil non authentifiés.":"Reçu valide, mais les valeurs réseau affichées diffèrent du reçu.";
  }catch(e){status.textContent="Vérification indisponible : "+e.message}
  finally{clearTimeout(timeout);button.disabled=false}
}
function receiptControls(s,area){
  const p=document.createElement("p");p.className="note";
  p.textContent=s.network?.receipt?"Reçu serveur présent, non vérifié. La vérification renvoie le reçu (IP éventuelle comprise) au Worker configuré.":"Pas de reçu signé (ancien export, absence de secret ou mesure désactivée).";
  area.append(p);
  if(s.network?.receipt){
    const b=document.createElement("button");b.textContent="Vérifier le reçu serveur";
    b.onclick=()=>verifyReceipt(s,b,p);area.append(b);
  }
}
