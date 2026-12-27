const $ = id => document.getElementById(id);
const DB_NAME = "sardhi-local-v1";
let db, watchId = null, startedAt = 0, timer = null, points = [], metres = 0, lastPoint = null;
let active = false;

function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=()=>{req.result.createObjectStore("walks",{keyPath:"id",autoIncrement:true});};req.onsuccess=()=>{db=req.result;resolve(db)};req.onerror=()=>reject(req.error)});}
function storeWalk(walk){return new Promise((resolve,reject)=>{const tx=db.transaction("walks","readwrite");tx.objectStore("walks").add(walk);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});}
function getWalks(){return new Promise((resolve,reject)=>{const req=db.transaction("walks").objectStore("walks").getAll();req.onsuccess=()=>resolve(req.result.reverse());req.onerror=()=>reject(req.error)});}
function clearWalks(){return new Promise((resolve,reject)=>{const tx=db.transaction("walks","readwrite");tx.objectStore("walks").clear();tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});}
function haversine(a,b){const R=6371000,toRad=x=>x*Math.PI/180;const dLat=toRad(b.lat-a.lat),dLon=toRad(b.lon-a.lon);const q=Math.sin(dLat/2)**2+Math.cos(toRad(a.lat))*Math.cos(toRad(b.lat))*Math.sin(dLon/2)**2;return 2*R*Math.atan2(Math.sqrt(q),Math.sqrt(1-q));}
function fmtTime(sec){const m=Math.floor(sec/60),s=sec%60;return String(m).padStart(2,"0")+":"+String(s).padStart(2,"0");}
function update(){const elapsed=Math.floor((Date.now()-startedAt)/1000);$("distance").textContent=(metres/1000).toFixed(2);$("steps").textContent=Math.round(metres/(Number($("stepLength").value)/100||.7)).toLocaleString();$("duration").textContent=fmtTime(elapsed);$("pace").textContent=metres>30?(elapsed/60/(metres/1000)).toFixed(1)+" min/km":"—";}
function message(t){$("notice").textContent=t;}
function renderHistory(){getWalks().then(walks=>{const el=$("history");if(!walks.length){el.innerHTML='<div class="empty">Your completed walks will appear here.</div>';return;}el.innerHTML=walks.map(w=>`<article class="walk"><div><strong>${new Date(w.date).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"})}</strong><small>${fmtTime(w.seconds)} · ${Math.round(w.steps).toLocaleString()} estimated steps</small></div><div class="km">${(w.metres/1000).toFixed(2)} km</div></article>`).join("");});}
function start(){if(!("geolocation" in navigator)){message("This browser does not support GPS location.");return;}if(!window.isSecureContext){message("GPS requires a secure HTTPS website (or localhost during testing).");return;}const step=Number($("stepLength").value);if(!Number.isFinite(step)||step<20||step>150){message("Enter a step length between 20 and 150 cm.");return;}
  points=[];metres=0;lastPoint=null;startedAt=Date.now();active=true;$("status").textContent="TRACKING";$("startBtn").disabled=true;$("stopBtn").disabled=false;$("stepLength").disabled=true;message("Waiting for a GPS fix. Keep the app open while walking.");update();timer=setInterval(update,1000);
  watchId=navigator.geolocation.watchPosition(pos=>{const p={lat:pos.coords.latitude,lon:pos.coords.longitude,accuracy:pos.coords.accuracy,time:pos.timestamp};$("gpsMessage").textContent=`GPS accuracy: about ${Math.round(p.accuracy)} m · ${points.length+1} location readings`;
    // Ignore poor-accuracy fixes and implausibly large jumps to reduce GPS drift.
    if(p.accuracy>35)return;
    if(lastPoint){const d=haversine(lastPoint,p);if(d>0.8&&d<40){metres+=d;points.push(p);update();}}
    else points.push(p);
    lastPoint=p;
  },err=>{const msgs={1:"Location permission was denied. Enable it in browser settings.",2:"GPS location is unavailable. Try outdoors.",3:"GPS request timed out. Keep the app open and try again."};message(msgs[err.code]||"GPS error. Please try again.");},{enableHighAccuracy:true,maximumAge:1000,timeout:20000});
}
async function stop(){if(!active)return;active=false;if(watchId!==null)navigator.geolocation.clearWatch(watchId);clearInterval(timer);const seconds=Math.max(1,Math.floor((Date.now()-startedAt)/1000));const walk={date:new Date().toISOString(),metres,seconds,steps:metres/(Number($("stepLength").value)/100),stepLengthCm:Number($("stepLength").value),points};if(metres>=5){await storeWalk(walk);message("Walk saved on this device.");}else message("Session ended. Not saved because the recorded distance was very short.");$("status").textContent="READY";$("startBtn").disabled=false;$("stopBtn").disabled=true;$("stepLength").disabled=false;$("gpsMessage").textContent="GPS session ended.";renderHistory();update();}
$("startBtn").addEventListener("click",start);$("stopBtn").addEventListener("click",stop);$("stepLength").addEventListener("input",()=>{if(!active)update();});
$("exportBtn").addEventListener("click",async()=>{const walks=await getWalks();const blob=new Blob([JSON.stringify(walks,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="sardhi-walking-history.json";a.click();URL.revokeObjectURL(url);});
$("clearBtn").addEventListener("click",async()=>{if(confirm("Permanently clear all walking history stored on this device?")){await clearWalks();renderHistory();}});
openDB().then(renderHistory).catch(()=>message("Local database could not be opened. Try a modern browser with site storage enabled."));
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
