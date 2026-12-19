/* ChamCong V15.9 - Role-based navigation visibility.
   UI visibility is convenience only; Worker authorization remains authoritative. */
(()=>{'use strict';
const KEY='CHAMCONG_AUTH_USER_V143';
const $=id=>document.getElementById(id);
function currentRole(){try{return String(JSON.parse(sessionStorage.getItem(KEY)||'null')?.role||'').toLowerCase();}catch(_){return '';}}
function apply(){
 const role=currentRole(),admin=role==='admin',user=role==='user',viewer=role==='viewer';
 const set=(id,allowed)=>{const n=$(id);if(n)n.classList.toggle('cc-role-hidden',!allowed);};
 set('btnUserList',admin||user);
 set('btnSaveData',admin||user);
 set('btnBackupData',admin);
 set('btnRestoreData',admin);
 set('backupInput',admin);
 set('btnToggleUpload',admin||user);
 set('uploadPanel',admin||user);
 set('btnLoadSample',admin);
 set('ccV14Fab',admin||user);
 set('ccV14Panel',admin||user);
 set('ccV14CloudUpload',admin||user);
 ['ccAdminFab','ccSecFab','cc147Fab','cc148Fab'].forEach(id=>set(id,admin));
 ['ccAdminPanel','ccSecPanel','cc147Panel','cc148Panel'].forEach(id=>{const n=$(id);if(n&&!admin)n.hidden=true;});
 document.querySelectorAll('[data-role="admin-only"]').forEach(n=>{n.hidden=!admin;});
 // Dashboard summaries are read-only and available to Admin, User and Viewer.
 document.querySelectorAll('[data-role="all-view"]').forEach(n=>{n.hidden=false;n.classList.remove('cc-role-hidden');});
 document.body.classList.toggle('cc-role-viewer',viewer);
 document.body.classList.toggle('cc-role-user',user);
 document.body.classList.toggle('cc-role-admin',admin);
}
function init(){
 const style=document.createElement('style');style.id='ccRoleUiStyle';style.textContent='.cc-role-hidden{display:none!important}';
 document.head.appendChild(style);
 apply();
 const observer=new MutationObserver(()=>apply());observer.observe(document.body,{childList:true,subtree:true});
 setInterval(apply,700);
 window.addEventListener('storage',apply);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)apply();});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();