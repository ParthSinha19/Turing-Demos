/* Frontend/backend integration seam. The game only talks to the outside world through PSA_API.
   Default implementation: localStorage + a window event. A backend agent replaces these four
   functions (see HANDOVER.md, section "Integration contract") without touching game code. */
var PSA_API={
  loadProgress:function(){try{return JSON.parse(localStorage.getItem("psa_progress")||"{}")}catch(e){return{}}},
  saveProgress:function(done){try{localStorage.setItem("psa_progress",JSON.stringify(done))}catch(e){}},
  loadAdmiral:function(){try{return JSON.parse(localStorage.getItem("psa_admiral")||"{}")}catch(e){return{}}},
  saveAdmiral:function(cfg){try{localStorage.setItem("psa_admiral",JSON.stringify(cfg))}catch(e){}},
  /* Fire-and-forget analytics/events: mission_started, mission_completed, program_run,
     program_result, program_error, admiral_saved. */
  loadSettings:function(){try{return JSON.parse(localStorage.getItem("psa_settings")||"{}")}catch(e){return{}}},
  saveSettings:function(s){try{localStorage.setItem("psa_settings",JSON.stringify(s))}catch(e){}},
  emit:function(name,payload){try{window.dispatchEvent(new CustomEvent("psa:"+name,{detail:payload}))}catch(e){}}
};
