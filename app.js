import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const $ = id => document.getElementById(id);
const STORE="muscleSorenessLogs_v1", CONFIG="muscleSorenessSupabase_v1";
let logs=JSON.parse(localStorage.getItem(STORE)||"[]"), selected=new Set(), severity=3, currentEdit=null, side="front", supabase=null, user=null;

const muscleDefs=[
 ["前側三角肌","front","M"],["中束三角肌","front","L"],["胸大肌","front","M"],["肱二頭肌","front","L"],["前臂屈肌群","front","L"],["腹直肌","front","M"],["腹斜肌","front","L"],["股四頭肌","front","L"],["內收肌群","front","M"],["脛前肌","front","L"],
 ["上斜方肌","back","M"],["中斜方肌","back","M"],["下斜方肌","back","M"],["後束三角肌","back","L"],["菱形肌","back","M"],["背闊肌","back","L"],["豎脊肌","back","M"],["肱三頭肌","back","L"],["前臂伸肌群","back","L"],["臀大肌","back","M"],["臀中肌","back","L"],["腿後肌群","back","L"],["腓腸肌","back","L"],["比目魚肌","back","L"]
];
const positions={
 front:[
  [120,45,18,16,"前側三角肌"],[80,63,14,20,"中束三角肌"],[160,63,14,20,"中束三角肌"],[120,78,28,22,"胸大肌"],[89,111,11,23,"肱二頭肌"],[151,111,11,23,"肱二頭肌"],[78,151,9,25,"前臂屈肌群"],[162,151,9,25,"前臂屈肌群"],[120,125,17,28,"腹直肌"],[98,145,10,18,"腹斜肌"],[142,145,10,18,"腹斜肌"],[103,205,12,37,"股四頭肌"],[137,205,12,37,"股四頭肌"],[120,218,10,26,"內收肌群"],[104,277,8,24,"脛前肌"],[136,277,8,24,"脛前肌"]
 ],
 back:[
  [120,45,18,15,"上斜方肌"],[120,70,22,13,"中斜方肌"],[120,92,17,14,"下斜方肌"],[80,65,14,18,"後束三角肌"],[160,65,14,18,"後束三角肌"],[99,100,12,29,"背闊肌"],[141,100,12,29,"背闊肌"],[120,125,9,37,"豎脊肌"],[80,112,9,23,"肱三頭肌"],[160,112,9,23,"肱三頭肌"],[70,151,8,24,"前臂伸肌群"],[170,151,8,24,"前臂伸肌群"],[98,188,17,20,"臀中肌"],[142,188,17,20,"臀中肌"],[100,207,14,20,"臀大肌"],[140,207,14,20,"臀大肌"],[102,244,11,30,"腿後肌群"],[138,244,11,30,"腿後肌群"],[103,282,9,20,"腓腸肌"],[137,282,9,20,"腓腸肌"],[113,286,6,18,"比目魚肌"],[127,286,6,18,"比目魚肌"]
 ]
};
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function persist(){localStorage.setItem(STORE,JSON.stringify(logs));renderAll();}
function bodySvg(which){
 const pts=positions[which], label=which==="front"?"正面":"背面";
 let shapes=`<svg viewBox="0 0 240 320" role="img" aria-label="${label}肌肉選擇圖">
 <g fill="#e5e7e2" stroke="#9ca69e" stroke-width="1.5">
 <circle cx="120" cy="23" r="14"/><path d="M107 39 Q92 42 82 52 L67 88 L75 98 L88 76 L92 130 L86 177 L95 190 L102 162 L105 184 L99 226 L93 267 L103 272 L115 226 L120 194 L125 226 L137 272 L147 267 L141 226 L135 184 L138 162 L145 190 L154 177 L148 130 L152 76 L165 98 L173 88 L158 52 Q148 42 133 39 Z"/>
 <path d="M106 39 Q120 47 134 39 L139 53 L130 68 L110 68 L101 53Z"/>
 <path d="M101 183 L139 183 L143 222 L137 272 L126 274 L120 228 L114 274 L103 272 L97 222Z"/>
 </g>`;
 pts.forEach(([x,y,rx,ry,name],i)=>{
  const left = x<120 ? "左側" : x>120 ? "右側" : "中線";
  const key=`${left} ${name}`;
  const is=selected.has(key);
  shapes+=`<ellipse class="muscle ${is?"selected":""}" tabindex="0" role="button" aria-label="${key}" data-key="${key}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"><title>${key}</title></ellipse>`;
 });
 return shapes+"</svg>";
}
function renderMaps(){
 $("bodyMaps").innerHTML=`<div class="bodycard"><strong>${side==="front"?"正面肌肉圖":"背面肌肉圖"}</strong>${bodySvg(side)}</div>`;
 document.querySelectorAll(".muscle").forEach(el=>{
  const fn=()=>{const k=el.dataset.key;selected.has(k)?selected.delete(k):selected.add(k);renderMaps();renderSelected();};
  el.addEventListener("click",fn);el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();fn();}});
 });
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
