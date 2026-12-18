/* Read-only 2027/2028 shift calendar UI */
(function(){
'use strict';
function boot(){
 const data=window.CC_SHIFT_CALENDAR;if(!data)return;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const groupOpts=data.groups.map(g=>'<option value="'+esc(g.key)+'">'+esc(g.label)+'</option>').join('');
 const style=document.createElement('style');
 style.textContent=[
 '#ccShiftCalendarBtn{white-space:nowrap}',
 '#ccShiftCalendarPanel{position:fixed;inset:0;z-index:10050;background:rgba(15,23,42,.55);display:none;overflow:auto;padding:18px}',
 '#ccShiftCalendarPanel.open{display:block}',
 '.ccsc-shell{max-width:1120px;margin:18px auto;background:#fff;border:1px solid #dbe3ef;border-radius:18px;box-shadow:0 24px 70px rgba(15,23,42,.25);overflow:hidden}',
 '.ccsc-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:20px 22px;background:linear-gradient(120deg,#eff6ff,#f8fafc);border-bottom:1px solid #e2e8f0}',
 '.ccsc-head h2{margin:0;font-size:21px;color:#14213d}.ccsc-head p{margin:5px 0 0;color:#64748b;font-size:12px}',
 '.ccsc-close{border:0;border-radius:9px;background:#e2e8f0;padding:8px 12px;font-weight:800;cursor:pointer}',
 '.ccsc-controls{display:flex;flex-wrap:wrap;gap:9px;align-items:end;padding:15px 20px}',
 '.ccsc-controls label{display:grid;gap:4px;font-size:11px;font-weight:800;color:#64748b}',
 '.ccsc-controls select,.ccsc-controls button{height:38px;border:1px solid #d7e0ec;border-radius:9px;padding:6px 10px;background:#fff;color:#1e293b;font:inherit}',
 '.ccsc-month{font-weight:850;font-size:17px;color:#172b4d;margin-right:auto;align-self:center}',
 '.ccsc-legend{display:flex;gap:9px;flex-wrap:wrap;padding:0 20px 13px}',
 '.ccsc-legend span{display:inline-flex;align-items:center;gap:6px;font-size:11px;color:#52627b}',
 '.ccsc-swatch{width:13px;height:13px;border:1px solid #cbd5e1;border-radius:4px;display:inline-block}',
 '.ccsc-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;padding:0 20px 18px}',
 '.ccsc-week{font-size:11px;text-align:center;font-weight:850;color:#64748b;padding:7px 2px}',
 '.ccsc-day{min-height:82px;border:1px solid #dbe3ed;border-radius:10px;padding:8px;display:flex;flex-direction:column;gap:5px;background:#fff;color:#172033}',
 '.ccsc-day.out{border:0;background:transparent;min-height:0}',
 '.ccsc-daynum{font-size:12px;font-weight:850}.ccsc-code{font-size:11px;font-weight:900;line-height:1.25;overflow-wrap:anywhere}.ccsc-label{font-size:9px;line-height:1.25;opacity:.85}',
 '.ccsc-day.night{background:#171717;color:#fff;border-color:#171717}.ccsc-day.off{background:#fff2a8;color:#684f00;border-color:#f1d76b}.ccsc-day.holiday{background:#ffe0e0;color:#9f1d28;border-color:#f3a4a8}.ccsc-day.sub{background:#d9f7df;color:#176534;border-color:#9bd9a7}.ccsc-day.work{background:#fff;color:#334155}',
 '.ccsc-foot{padding:0 20px 18px;color:#64748b;font-size:11px;line-height:1.5}',
 '.ccsc-shift-chip{display:inline-flex;align-items:center;justify-content:center;margin:4px 2px 0;padding:2px 5px;border-radius:5px;border:1px solid #d4dbe5;font-size:9px;font-weight:900;line-height:1.2;vertical-align:middle;white-space:nowrap}',
 '.ccsc-shift-chip.night{background:#171717;color:#fff;border-color:#171717}.ccsc-shift-chip.off{background:#fff2a8;color:#684f00;border-color:#f1d76b}.ccsc-shift-chip.holiday{background:#ffe0e0;color:#9f1d28;border-color:#f3a4a8}.ccsc-shift-chip.sub{background:#d9f7df;color:#176534;border-color:#9bd9a7}.ccsc-shift-chip.day,.ccsc-shift-chip.work{background:#fff;color:#334155}',
 '.ccsc-cal-group{display:inline-flex;align-items:center;gap:6px;margin-left:10px;font-size:11px;color:#64748b}.ccsc-cal-group select{height:30px;border:1px solid #dbe3ed;border-radius:8px;padding:3px 7px;background:#fff;color:#334155}',
 '@media(max-width:640px){#ccShiftCalendarPanel{padding:5px}.ccsc-shell{margin:5px auto;border-radius:12px}.ccsc-head{padding:14px}.ccsc-controls{padding:10px}.ccsc-grid{gap:3px;padding:0 8px 12px}.ccsc-day{min-height:64px;padding:5px 4px;border-radius:7px}.ccsc-code{font-size:9px}.ccsc-label{font-size:8px}.ccsc-legend{padding:0 10px 10px}.ccsc-foot{padding:0 10px 12px}}'
 ].join('\n');
 document.head.appendChild(style);
 const btn=document.createElement('button');btn.type='button';btn.id='ccShiftCalendarBtn';btn.className='btn btn-outline';btn.textContent='📅 Lịch ca làm việc';
 const actions=document.querySelector('.topbar-actions');if(actions)actions.insertBefore(btn,actions.firstChild);
 const panel=document.createElement('div');panel.id='ccShiftCalendarPanel';panel.setAttribute('aria-hidden','true');
 panel.innerHTML=[
 '<div class="ccsc-shell" role="dialog" aria-modal="true" aria-labelledby="ccscTitle">',
 '<div class="ccsc-head"><div><h2 id="ccscTitle">📅 Lịch ca làm việc 2027–2028</h2><p>Lịch tra cứu chỉ xem, không chỉnh sửa. Màu sắc theo Workcalendar2027_UTF8.</p></div><button class="ccsc-close" type="button" id="ccscClose">✕ Đóng</button></div>',
 '<div class="ccsc-controls"><label>Nhóm ca<select id="ccscGroup">'+groupOpts+'</select></label><label>Năm<select id="ccscYear"><option value="2027">2027 · lịch gốc</option><option value="2028">2028 · dự kiến</option></select></label><label>Tháng<select id="ccscMonth">'+Array.from({length:12},(_,i)=>'<option value="'+i+'">'+new Intl.DateTimeFormat('vi-VN',{month:'long'}).format(new Date(2027,i,1))+'</option>').join('')+'</select></label><span class="ccsc-month" id="ccscMonthTitle"></span><button type="button" id="ccscPrev">‹ Tháng trước</button><button type="button" id="ccscNext">Tháng sau ›</button></div>',
 '<div class="ccsc-legend"><span><i class="ccsc-swatch" style="background:#fff"></i>Ca ngày / làm việc</span><span><i class="ccsc-swatch" style="background:#171717;border-color:#171717"></i>Ca đêm</span><span><i class="ccsc-swatch" style="background:#fff2a8"></i>Nghỉ tuần</span><span><i class="ccsc-swatch" style="background:#ffe0e0"></i>Nghỉ lễ</span><span><i class="ccsc-swatch" style="background:#d9f7df"></i>Nghỉ bù</span></div>',
 '<div class="ccsc-grid" id="ccscGrid"></div><div class="ccsc-foot" id="ccscFoot"></div></div>'
 ].join('');
 document.body.appendChild(panel);
 const group=document.getElementById('ccscGroup'),year=document.getElementById('ccscYear'),month=document.getElementById('ccscMonth'),grid=document.getElementById('ccscGrid');
 const monthTitle=document.getElementById('ccscMonthTitle'),foot=document.getElementById('ccscFoot');
 const names=['CN','T2','T3','T4','T5','T6','T7'];
 function typeOf(s){if(!s)return'work';if(s.startsWith('Ca đêm'))return'night';if(s.startsWith('Ngày nghỉ'))return'off';if(s.startsWith('Nghỉ lễ'))return'holiday';if(s.startsWith('Nghỉ bù'))return'sub';return'day';}
 function codeOf(s){if(!s)return'';if(s.startsWith('Ca đêm'))return'NIGHT';if(s.startsWith('Ngày nghỉ'))return'OFF';if(s.startsWith('Nghỉ lễ'))return'LỄ';if(s.startsWith('Nghỉ bù'))return'BÙ';if(s.startsWith('Ca ngày'))return'DAY';return'WORK';}
 function render(){
  const y=Number(year.value),m=Number(month.value),first=new Date(y,m,1),last=new Date(y,m+1,0);
  monthTitle.textContent=new Intl.DateTimeFormat('vi-VN',{month:'long',year:'numeric'}).format(first);
  let html=names.map(n=>'<div class="ccsc-week">'+n+'</div>').join('');
  for(let i=0;i<first.getDay();i++)html+='<div class="ccsc-day out"></div>';
  for(let d=1;d<=last.getDate();d++){
   const key=y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0'),entry=data.get(key,group.value),typ=typeOf(entry?.status),code=codeOf(entry?.status),label=entry?.label||'Chưa có lịch';
   html+='<div class="ccsc-day '+typ+'" title="'+esc(label)+'"><span class="ccsc-daynum">'+d+'</span><span class="ccsc-code">'+esc(code)+'</span><span class="ccsc-label">'+esc(label)+'</span></div>';
  }
  const tail=(7-((first.getDay()+last.getDate())%7))%7;for(let i=0;i<tail;i++)html+='<div class="ccsc-day out"></div>';
  grid.innerHTML=html;
  foot.textContent=y===2027?'Lịch 2027 lấy trực tiếp từ 365 ngày trong Workcalendar2027_UTF8.csv. VN68/VN69/VN70 lần lượt lấy từ sheet VN168/VN169/VN170.':'Lịch 2028 là lịch dự kiến: lặp theo ngày/tháng tương ứng của 2027 (ngày 29/2 lấy mẫu 28/2) và đánh dấu ngày lễ/nghỉ bù theo lịch tham khảo. Chưa phải lịch nghỉ chính thức hoặc lịch phân ca được công ty xác nhận.';
 }
 function step(delta){let m=Number(month.value)+delta;if(m<0){m=11;year.value=String(Math.max(2027,Number(year.value)-1));}else if(m>11){m=0;year.value=String(Math.min(2028,Number(year.value)+1));}month.value=String(m);render();}
 btn.addEventListener('click',()=>{panel.classList.add('open');panel.setAttribute('aria-hidden','false');render();});
 document.getElementById('ccscClose').addEventListener('click',()=>{panel.classList.remove('open');panel.setAttribute('aria-hidden','true');});
 panel.addEventListener('click',e=>{if(e.target===panel){panel.classList.remove('open');panel.setAttribute('aria-hidden','true');}});
 group.addEventListener('change',render);year.addEventListener('change',render);month.addEventListener('change',render);
 document.getElementById('ccscPrev').addEventListener('click',()=>step(-1));document.getElementById('ccscNext').addEventListener('click',()=>step(1));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel.classList.contains('open')){panel.classList.remove('open');panel.setAttribute('aria-hidden','true');}});
 const calHead=document.querySelector('#attendanceCalendar .attendance-calendar-head');
 if(calHead&&!document.getElementById('ccscAttendanceGroup')){
  const wrap=document.createElement('label');wrap.className='ccsc-cal-group';wrap.innerHTML='Nhóm lịch <select id="ccscAttendanceGroup">'+groupOpts+'</select>';
  calHead.querySelector('.calendar-controls')?.appendChild(wrap);
 }
 const calSelect=document.getElementById('ccscAttendanceGroup');if(calSelect)calSelect.value='VN68';
 function decorateAttendanceDays(){
  const selected=calSelect?.value||'VN68';
  document.querySelectorAll('#calendarDays [data-calendar-day]').forEach(el=>{
   const entry=data.get(el.getAttribute('data-calendar-day'),selected);if(!entry)return;
   const typ=typeOf(entry.status),code=codeOf(entry.status),label=entry.label;
   let chip=el.querySelector('.ccsc-shift-chip');
   if(!chip){chip=document.createElement('span');const num=el.querySelector('.day-num');if(num)num.appendChild(chip);}
   const cls='ccsc-shift-chip '+typ;if(chip.className!==cls)chip.className=cls;
   if(chip.textContent!==code)chip.textContent=code;
   if(chip.title!==label)chip.title=label;
  });
 }
 calSelect?.addEventListener('change',decorateAttendanceDays);
 const days=document.getElementById('calendarDays');if(days){new MutationObserver(decorateAttendanceDays).observe(days,{childList:true,subtree:true});decorateAttendanceDays();}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();