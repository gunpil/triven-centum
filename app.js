(() => {
  "use strict";
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const menu = $(".menu-toggle"), nav = $("#nav");
  const closeMenu = () => { menu.setAttribute("aria-expanded","false"); nav.classList.remove("open"); };
  menu.addEventListener("click", () => {
    const open = menu.getAttribute("aria-expanded") !== "true";
    menu.setAttribute("aria-expanded",String(open)); nav.classList.toggle("open",open);
  });
  all("#nav a").forEach(a => a.addEventListener("click", closeMenu));
  document.addEventListener("keydown", e => { if(e.key === "Escape") closeMenu(); });
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if(e.isIntersecting) all("#nav a").forEach(a => a.classList.toggle("active",a.hash === "#" + e.target.id));
      });
    }, {rootMargin:"-20% 0px -60% 0px"});
    all("main section[id]").forEach(s => observer.observe(s));
  }
  const imageDialog = $("#image-dialog");
  function showImage(src,title) {
    $("#dialog-image").src = src; $("#dialog-image").alt = title;
    $("#dialog-title").textContent = title; imageDialog.showModal();
  }
  all("[data-image]").forEach(b => b.addEventListener("click",()=>showImage(b.dataset.image,b.dataset.title)));
  all("[data-close]").forEach(b => b.addEventListener("click",()=>document.getElementById(b.dataset.close).close()));
  all("dialog").forEach(d => d.addEventListener("click",e=>{ if(e.target===d) d.close(); }));
  $("#privacy-open").addEventListener("click",()=>$("#privacy-dialog").showModal());
  const labels = {"75":"75㎡","84a":"84㎡ A","84b":"84㎡ B","84c":"84㎡ C","114":"114㎡"};
  let selectedPlan = "75";
  all("[data-plan]").forEach(b => b.addEventListener("click",()=>{
    selectedPlan=b.dataset.plan;
    all("[data-plan]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
    const img=$("#plan-image"); img.src="./plan-"+selectedPlan+".webp"; img.alt=labels[selectedPlan]+" 타입 평면 참고도";
    $("#plan-title").textContent=labels[selectedPlan]+" 타입";
  }));
  $("#plan-zoom").addEventListener("click",()=>showImage($("#plan-image").src,labels[selectedPlan]+" 타입 평면 참고도"));
  $("#plan-book").addEventListener("click",()=>{ $("#booking-form").elements.type.value=labels[selectedPlan]; });

  const form=$("#booking-form"), status=$(".form-status"), config=window.BOOKING_CONFIG || {};
  const dateInput=form.elements.date, timeInput=form.elements.time;
  function koreaNow() {
    const parts = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date());
    const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));
    return {date:p.year+"-"+p.month+"-"+p.day,time:p.hour+":"+p.minute};
  }
  function refreshTimes() {
    const now=koreaNow(); dateInput.min=now.date;
    const last=new Date(now.date+"T00:00:00Z"); last.setUTCDate(last.getUTCDate()+90);
    dateInput.max=last.toISOString().slice(0,10);
    const prev=timeInput.value;
    timeInput.replaceChildren(new Option("시간 선택",""));
    for(let m=(config.startHour||10)*60;m<=(config.endHour||17)*60;m+=30){
      const t=String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");
      if(dateInput.value===now.date && t<=now.time) continue;
      timeInput.add(new Option(t,t));
    }
    if([...timeInput.options].some(o=>o.value===prev)) timeInput.value=prev;
  }
  refreshTimes(); dateInput.addEventListener("change",refreshTimes);
  let requestId = "";
  form.addEventListener("input",()=>{requestId="";});
  function message(t,error=false){status.textContent=t;status.classList.toggle("error",error);}
  form.addEventListener("submit",async e=>{
    e.preventDefault(); refreshTimes();
    const phone=form.elements.phone.value.replace(/\D/g,"");
    if(!/^01[016789]\d{7,8}$/.test(phone)){message("휴대폰 번호를 확인해 주세요.",true);return;}
    if(!timeInput.value || !form.reportValidity()) return;
    if(!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(config.endpoint||"")){
      message("온라인 예약 연결을 준비 중입니다. 전화 상담을 이용해 주세요.",true);return;
    }
    const submit=form.querySelector('[type="submit"]');
    requestId=requestId || (crypto.randomUUID ? crypto.randomUUID() : Date.now()+"-"+Math.random().toString(36).slice(2));
    const data={id:requestId,name:form.elements.name.value.trim(),phone,type:form.elements.type.value,date:dateInput.value,time:timeInput.value,consent:form.elements.consent.checked,website:form.elements.website.value};
    submit.disabled=true; message("예약 신청을 전송하고 있습니다.");
    const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),30000);
    try {
      const response=await fetch(config.endpoint,{method:"POST",headers:{"Content-Type":"text/plain;charset=UTF-8"},body:JSON.stringify(data),signal:controller.signal});
      if(!response.ok) throw new Error("network");
      const result=await response.json();
      if(!result.ok) {message(result.message || "접수하지 못했습니다. 다시 시도해 주세요.",true);return;}
      form.reset(); requestId=""; refreshTimes();
      message("방문예약 신청이 접수되었습니다. 담당자가 확인 후 연락드립니다.");
    } catch(err) {
      message("접수 결과를 확인하지 못했습니다. 같은 내용으로 다시 시도하거나 전화로 문의해 주세요.",true);
    } finally {clearTimeout(timer);submit.disabled=false;}
  });
})();
