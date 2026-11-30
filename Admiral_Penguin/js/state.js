/* Global game state and DOM helper. */
var $=function(i){return document.getElementById(i)},CL=["#e4572e","#ffc933","#3fb68b","#4a90e2","#9b6bd6","#ef7fb0","#2bb3c0"];
var N=7,FL=0,IDS=[],order=[],els={},sel=[],swaps=0,spd=700,timer,playing=0,queue=[],work=[],onEnd=null,mode="none",L,li=0,targ=0,seen={},DONE={};
DONE=PSA_API.loadProgress();
