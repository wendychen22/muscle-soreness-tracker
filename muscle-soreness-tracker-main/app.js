import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const $ = id => document.getElementById(id);
const STORE="muscleSorenessLogs_v1", CONFIG="muscleSorenessSupabase_v1";
let logs=JSON.parse(localStorage.getItem(STORE)||"[]"), selected=new Set(), severity=3, currentEdit=null, side="front", supabase=null, user=null;

const svgCache={front:null,back:null};
let mapRenderToken=0;
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function persist(){localStorage.setItem(STORE,JSON.stringify(logs));renderAll();}
async function loadMuscleSvg(which){
 if(svgCache[which])return svgCache[which];
 const response=await fetch(`./assets/muscle_${which}.svg`);
 if(!response.ok)throw new Error(`肌肉圖載入失敗（${response.status}）`);
 const source=await response.text();
 const doc=new DOMParser().parseFromString(source,"image/svg+xml");
 if(doc.querySelector("parsererror"))throw new Error("肌肉圖格式無法讀取");
 const svg=doc.documentElement;
 svg.setAttribute("role","group");
 svg.setAttribute("aria-label",which==="front"?"人體正面肌肉圖":"人體背面肌肉圖");
 svg.removeAttribute("width");svg.removeAttribute("height");
 svg.querySelectorAll("metadata").forEach(x=>x.remove());
 svg.querySelectorAll(".muscle[data-label]").forEach(el=>{
  const label=el.getAttribute("data-label");
  el.setAttribute("tabindex","0");el.setAttribute("role","button");
  el.setAttribute("aria-label",label);el.setAttribute("aria-pressed","false");
 });
 svgCache[which]=document.importNode(svg,true);
 return svgCache[which];
}
async function renderMaps(){
 const token=++mapRenderToken;
 const host=$("bodyMaps");
 host.innerHTML='<div class="bodycard map-loading">肌肉圖載入中…</div>';
 try{
  const svg=await loadMuscleSvg(side);
  if(token!==mapRenderToken)return;
  const card=document.createElement("div");card.className="bodycard";
  const heading=document.createElement("strong");heading.textContent=side==="front"?"正面肌肉圖":"背面肌肉圖";
  const clone=document.importNode(svg,true);
  clone.querySelectorAll(".muscle[data-label]").forEach(el=>{
   const key=el.getAttribute("data-label");
   const isSelected=selected.has(key);
   el.classList.toggle("selected",isSelected);el.setAttribute("aria-pressed",String(isSelected));
   const toggle=()=>{
    selected.has(key)?selected.delete(key):selected.add(key);
    renderMaps();renderSelected();
   };
   el.addEventListener("click",toggle);
   el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();toggle();}});
  });
  card.append(heading,clone);host.replaceChildren(card);
 }catch(error){
  if(token!==mapRenderToken)return;
  host.innerHTML=`<div class="notice">${esc(error.message)}。請確認 assets 資料夾與兩個 SVG 檔案有一起上傳。</div>`;
 }
}
function renderSelected(){
 $("selectedList").innerHTML=selected.size?[...selected].map(k=>`<button class="active" data-remove="${esc(k)}">${esc(k)} ×</button>`).join(""):"<span class='muted'>尚未選擇部位</span>";
 $("selectedList").querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{selected.delete(b.dataset.remove);renderMaps();renderSelected();});
}
function setView(id){
 ["homeView","editView","historyView","settingsView"].forEach(v=>$(v).classList.toggle("hidden",v!==id));
 document.querySelectorAll(".bottom button").forEach(b=>b.classList.toggle("active",b.dataset.view===id || (id==="editView"&&b.dataset.view==="editView")));
 if(id==="editView"){renderMaps();renderSelected();}
}
function startNew(){currentEdit=null;selected=new Set();severity=3;$("formTitle").textContent="新增酸痛紀錄";$("workoutDate").value=new Date().toISOString().slice(0,10);$("exercise").value="重量訓練";$("detail").value="";$("notes").value="";setSeverity();setView("editView");}
function setSeverity(){document.querySelectorAll("#severity button").forEach(b=>b.classList.toggle("active",Number(b.dataset.v)===severity));}
function saveLog(){
 if(!selected.size){alert("請至少選擇一個酸痛部位。");return;}
 const record={id:currentEdit||crypto.randomUUID(),date:$("workoutDate").value,exercise:$("exercise").value,detail:$("detail").value.trim(),areas:[...selected],pain:severity,notes:$("notes").value.trim(),updated_at:new Date().toISOString()};
 const i=logs.findIndex(x=>x.id===record.id);if(i>=0)logs[i]=record;else logs.unshift(record);
 persist();setView("homeView");if(user)syncOne(record);
}
function editLog(id){
 const r=logs.find(x=>x.id===id);if(!r)return;currentEdit=id;selected=new Set(r.areas||[]);severity=Number(r.pain)||3;
 $("formTitle").textContent="編輯紀錄";$("workoutDate").value=r.date;$("exercise").value=r.exercise;$("detail").value=r.detail||"";$("notes").value=r.notes||"";setSeverity();setView("editView");
}
function deleteLog(id){if(!confirm("確定刪除這筆紀錄？"))return;logs=logs.filter(x=>x.id!==id);persist();if(user)deleteCloud(id);}
function itemHtml(r){return `<div class="log"><div class="row between"><h3>${esc(r.date)} · ${esc(r.exercise)}</h3><span class="tag green">酸痛 ${r.pain}/5</span></div><div class="muted">${esc(r.detail||"未填運動內容")}</div><div>${(r.areas||[]).map(a=>`<span class="tag">${esc(a)}</span>`).join("")}</div>${r.notes?`<p class="muted">${esc(r.notes)}</p>`:""}<div class="row" style="margin-top:8px"><button class="btn secondary" data-edit="${r.id}">編輯</button><button class="btn danger" data-delete="${r.id}">刪除</button></div></div>`;}
function bindLogButtons(root){root.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editLog(b.dataset.edit));root.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>deleteLog(b.dataset.delete));}
function renderAll(){
 $("logCount").textContent=`${logs.length} 筆`;
 $("recentList").innerHTML=logs.length?logs.slice(0,3).map(itemHtml).join(""):"目前還沒有紀錄。";
 $("historyList").innerHTML=logs.length?logs.map(itemHtml).join(""):"<p class='muted'>尚無紀錄。</p>";
 bindLogButtons($("recentList"));bindLogButtons($("historyList"));
 const counts={};logs.forEach(r=>(r.areas||[]).forEach(a=>counts[a]=(counts[a]||0)+1));
 const top=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,5);
 $("topStats").innerHTML=top.length?top.map(([name,n])=>`<div style="margin:10px 0"><div class="row between"><span>${esc(name)}</span><b>${n} 次</b></div><div class="bar"><span style="width:${n/top[0][1]*100}%"></span></div></div>`).join(""):"累積幾筆紀錄後，這裡會顯示統計。";
}
function download(name,content,type="application/json"){const a=document.createElement("a");const u=URL.createObjectURL(new Blob([content],{type}));a.href=u;a.download=name;a.click();URL.revokeObjectURL(u);}
function exportLogs(){download("muscle-soreness-backup.json",JSON.stringify(logs,null,2));}
function loadConfig(){try{return JSON.parse(localStorage.getItem(CONFIG)||"{}")}catch{return {}}}
async function connect(){
 const url=$("supabaseUrl").value.trim(),key=$("supabaseKey").value.trim();
 if(!url||!key){alert("請填入 Supabase URL 和 anon/publishable key。");return;}
 localStorage.setItem(CONFIG,JSON.stringify({url,key}));initSupabase();alert("連線設定已儲存。接著請寄送登入連結。");
}
function initSupabase(){
 const c=loadConfig();if(!c.url||!c.key){supabase=null;return;}
 try{supabase=createClient(c.url,c.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});$("cloudBadge").textContent="☁ 已設定";supabase.auth.getSession().then(({data})=>{user=data.session?.user||null;updateAuth();if(user)syncAll();});supabase.auth.onAuthStateChange((_e,s)=>{user=s?.user||null;updateAuth();if(user)syncAll();});}catch(e){$("authStatus").textContent="連線設定錯誤："+e.message;}
}
function updateAuth(){$("authStatus").textContent=user?`已登入：${user.email}`:"尚未登入。";$("cloudBadge").textContent=user?"☁ 雲端已登入":"☁ 尚未登入";}
async function login(){if(!supabase){alert("請先設定 Supabase URL 和 key。");return;}const email=$("email").value.trim();if(!email){alert("請輸入 Email。");return;}const {error}=await supabase.auth.signInWithOtp({email,options:{emailRedirectTo:location.href}});$("authStatus").textContent=error?error.message:"登入連結已寄出，請查看 Email。";}
async function syncAll(){
 if(!supabase||!user)return;
 $("cloudBadge").textContent="☁ 同步中";
 const {data,error}=await supabase.from("soreness_logs").select("*").order("workout_date",{ascending:false});
 if(error){$("authStatus").textContent="雲端讀取失敗："+error.message;$("cloudBadge").textContent="☁ 同步失敗";return;}
 const cloud=(data||[]).map(x=>({id:x.id,date:x.workout_date,exercise:x.exercise,detail:x.detail||"",areas:x.areas||[],pain:x.pain,notes:x.notes||"",updated_at:x.updated_at}));
 const map=new Map(logs.map(x=>[x.id,x]));cloud.forEach(x=>{const old=map.get(x.id);if(!old||new Date(x.updated_at)>new Date(old.updated_at||0))map.set(x.id,x);});
 logs=[...map.values()].sort((a,b)=>b.date.localeCompare(a.date));localStorage.setItem(STORE,JSON.stringify(logs));renderAll();
 // 上傳尚未存在雲端的本機紀錄，完成首次登入時的雙向合併
 const cloudIds=new Set(cloud.map(x=>x.id));
 const pending=logs.filter(x=>!cloudIds.has(x.id));
 for(const r of pending){const row={id:r.id,user_id:user.id,workout_date:r.date,exercise:r.exercise,detail:r.detail||"",areas:r.areas||[],pain:r.pain,notes:r.notes||"",updated_at:r.updated_at||new Date().toISOString()};await supabase.from("soreness_logs").upsert(row);}
 $("cloudBadge").textContent="☁ 已同步";
}
async function syncOne(r){
 if(!supabase||!user)return;
 const row={id:r.id,user_id:user.id,workout_date:r.date,exercise:r.exercise,detail:r.detail,areas:r.areas,pain:r.pain,notes:r.notes,updated_at:r.updated_at};
 const {error}=await supabase.from("soreness_logs").upsert(row);if(error){$("authStatus").textContent="雲端同步失敗："+error.message;}else $("cloudBadge").textContent="☁ 已同步";
}
async function deleteCloud(id){if(!supabase||!user)return;const {error}=await supabase.from("soreness_logs").delete().eq("id",id);if(error)$("authStatus").textContent="雲端刪除失敗："+error.message;}
async function logout(){if(supabase)await supabase.auth.signOut();user=null;updateAuth();}
function restore(file){const reader=new FileReader();reader.onload=()=>{try{const arr=JSON.parse(reader.result);if(!Array.isArray(arr))throw Error("格式不正確");const m=new Map(logs.map(x=>[x.id,x]));arr.forEach(x=>{if(x.id&&x.date&&Array.isArray(x.areas))m.set(x.id,x)});logs=[...m.values()];persist();alert("備份匯入完成。");if(user)syncAll();}catch(e){alert("無法匯入："+e.message)}};reader.readAsText(file);}
$("newBtn").onclick=startNew;$("cancelBtn").onclick=()=>setView("homeView");$("saveBtn").onclick=saveLog;
document.querySelectorAll(".bottom button").forEach(b=>b.onclick=()=>b.dataset.view==="editView"?startNew():setView(b.dataset.view));
document.querySelectorAll(".tabs button").forEach(b=>b.onclick=()=>{side=b.dataset.side;document.querySelectorAll(".tabs button").forEach(x=>x.classList.toggle("active",x===b));renderMaps();});
document.querySelectorAll("#severity button").forEach(b=>b.onclick=()=>{severity=Number(b.dataset.v);setSeverity();});
$("exportBtn").onclick=exportLogs;$("backupBtn").onclick=exportLogs;$("restoreFile").onchange=e=>{if(e.target.files[0])restore(e.target.files[0]);};
$("connectBtn").onclick=connect;$("loginBtn").onclick=login;$("logoutBtn").onclick=logout;
const cfg=loadConfig();$("supabaseUrl").value=cfg.url||"";$("supabaseKey").value=cfg.key||"";
renderAll();initSupabase();
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
