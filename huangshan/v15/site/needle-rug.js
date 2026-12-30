// Cold winter moss, crushed pine needles and exposed roots. Colours are
// procedural. The local shoulder blend never displaces a point in the DSM.
export const winterMoss=String.raw`
    if(r<64.){
       float flatSoil=(1.-smoothstep(.38,.83,stone))*(1.-smoothstep(12.,61.,r));
       vec2 fibreUV=mat2(.673,-.739,.739,.673)*(xz+vec2(.013,-.093)*p.y);
       vec3 straws=texture2D(uFloor,fibreUV/3.429+vec2(.012,.009)*(lit.gb-.5)).rgb;
       vec3 shifted=texture2D(uFloor,(xz+vec2(-.258,.594)*p.y)/1.924).rgb;
       float pink=smoothstep(.51,.703,.41*weather.g+.59*shifted.g);
       float damp=smoothstep(.38,.651,.383*lit.g+.262*mottled+.355*straws.g);
       float wash=clamp(.985+1.59*(straws.r-.5)+.543*(shifted.r-.5),.59,1.25);
       float layer=smoothstep(.393,.791,.381*straws.b+.38*shifted.b+.216*lit.b);
       vec3 humus=mix(vec3(.244,.194,.138),vec3(.195,.231,.139),damp);
       humus=mix(humus,vec3(.302,.256,.201),pink*.821);
       humus=mix(humus,vec3(.525,.449,.351),layer);
       humus*=wash;
       humus+=vec3(.061,.064,.051)*(straws.g-.52);
       base=mix(base,humus,flatSoil*.521);
    }
`

