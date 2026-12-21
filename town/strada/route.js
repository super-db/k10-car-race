// Free-roam reference frame. Map heading is integrated by the town adapter.
export const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),mix=(a,b,t)=>a+(b-a)*t,
 smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},
 grade=()=>0,bank=grade,curve=grade,heading=grade,tunnelShade=grade,altitude=()=>90,
 bridges=[],ranges=()=>null,LENGTH=1e9,noise=(x,y=0)=>.6*Math.sin(x+2*y)+.4*Math.sin(x*.7-y);
