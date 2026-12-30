// Depth-aware air for a perspective lens. The valley cloud uses the
// original mountain art field, integrated in world metres up to the face
// visible at this pixel. It does not change shape when the camera rotates.
import {T,vec} from './craft.mjs'
import {locations,smooth} from './routes.mjs'
export function atmosphere(scene,land,canvas){
 const [x,z]=locations.get('西海大峡谷').xz
 const air={value:vec()},tint={value:vec(.633,.738,.807)}
 const valley={value:new T.Vector4()},axes={value:new T.Matrix4()},shift={value:new T.Vector2()}
 const datum={value:vec(x,land.height(x,z)+4.8,z)}
 const patched=new WeakSet(),scale=vec()
 function coat(m){
   if(!m||patched.has(m)||m.depthTest===false||m.transparent||m.isMeshDepthMaterial)return
   patched.add(m)
   const before=m.onBeforeCompile,key=m.customProgramCacheKey()
   m.customProgramCacheKey=()=>key+'-haze'
   m.onBeforeCompile=(s,r)=>{
     before.call(m,s,r)
     if(s.uniforms.hsWindAxes)return
     Object.assign(s.uniforms,{hsDistance:air,hsAirTint:tint,hsGorge:valley,
       hsWindAxes:axes,hsMountainEye:datum,hsShift:shift})
     const entry=/void\s+main\s*\(\s*(?:void)?\s*\)\s*\{/
     if(!entry.test(s.fragmentShader))throw Error('Missing air entry')
     s.fragmentShader=s.fragmentShader.replace(entry,'void hsAirSurface(){')+`
        uniform vec3 hsDistance,hsAirTint,hsMountainEye;
        uniform vec2 hsShift;
        uniform vec4 hsGorge;
        uniform mat4 hsWindAxes;
        float hsCloudCell(vec2 k){
          vec3 h=fract(k.xyx*vec3(.1031,.103,.0973));
          h+=dot(h,h.yzx+33.33);
          return fract((h.x+h.y)*h.z);
        }
        float hsCloud(vec2 x){
          vec2 i=floor(x),f=fract(x);
          f=f*f*(3.-2.*f);
          return mix(mix(hsCloudCell(i),hsCloudCell(i+vec2(1.,0.)),f.x),
            mix(hsCloudCell(i+vec2(0.,1.)),hsCloudCell(i+vec2(1.)),f.x),f.y);
        }

        void main(){
          hsAirSurface();
          float depth=1./max(.00001,gl_FragCoord.w);
          float behind=max(0.,depth-hsDistance.x);
          float amount=(1.-exp2(-behind*hsDistance.y))*hsDistance.z;
          amount*=1.-smoothstep(2450.,9760.,behind);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,hsAirTint,amount);
          if(hsGorge.w>.001 && behind>0.){
            vec2 pixel=gl_FragCoord.xy*hsGorge.xy-1.;
            vec3 ray=mat3(hsWindAxes)*vec3(pixel-hsShift,1.);
            vec3 origin=cameraPosition-hsMountainEye;
            vec3 xyz=origin+ray*depth;
            float through=length(ray)*depth;
            ray=normalize(ray);
            float optical=0.,lit=0.,begin=4.;
            for(int l=0;l<7;l++){
              float stop=begin+9.+6.*float(l);
              float span=min(stop,through)-begin;
              if(span<=0.)break;
              vec3 air=origin+ray*(begin+.48*span);
              vec2 p=air.xz+vec2(.15,-.34)*air.y-vec2(.126,.288)*hsGorge.z;
              float roll=hsCloud(p*.022+.93);
              float curl=hsCloud(mat2(.67,.742,-.742,.67)*p*.061+.46*roll);
              float folds=roll*.67+curl*.33;
              float bed=air.y-(folds-.48)*36.;
              float mist=1.-smoothstep(-12.,11.,bed);
              float bank=smoothstep(.42,.78,folds)*(1.-smoothstep(2.,16.,abs(bed-4.)));
              float tau=span*(mist*.0087+bank*.019);
              optical+=tau;
              lit+=tau*clamp(.53+folds*.63+air.y*.014,.21,1.);
              begin=stop;
            }
            float amount=hsGorge.w*(1.-exp(-optical))*.76;
            vec3 haze=mix(vec3(.286,.447,.607),vec3(.701,.811,.884),lit/max(.001,optical));
            float shelter=(1.-smoothstep(74.,205.,length(xyz.xz)))*(1.-smoothstep(-19.,18.,xyz.y));
            gl_FragColor.rgb*=mix(vec3(1.),vec3(.58,.71,.86),hsGorge.w*shelter);
            gl_FragColor.rgb=mix(gl_FragColor.rgb,haze,amount);
          }
        }`
   }
   m.needsUpdate=true
 }
 function apply(node){
   if(!node.isMesh&&!node.isPoints)return
   if(Array.isArray(node.material))node.material.forEach(coat)
   else coat(node.material)
 }
 // Exclude the sky, cloud layer and extreme horizon from double scattering.
 return {apply,coat,frame(camera,time,view){
   const over=view.over,sky=land.clouds.visible
   const above=smooth((camera.position.y-700)/860)
   air.value.set(over?300:30,over?.00034:.00177+above*.00042,over?.17:sky?.117:.42+.13*above)
   const light=view.weather
   if(light==='dawn'||light==='dusk')tint.value.set(.925,.762,.637)
   else if(light==='winter')tint.value.set(.826,.884,.911)
   else tint.value.set(.625,.743,.821)
   const dist=Math.hypot(camera.position.x-x,camera.position.z-z)
   valley.value.w=0
   if(!over&&dist<224){
     const f=camera.projectionMatrix.elements
     valley.value.set(2/canvas.width,2/canvas.height,time,smooth((224-dist)/118))
     shift.value.set(-f[8],-f[9])
     axes.value.copy(camera.matrixWorld).scale(scale.set(1/f[0],1/f[5],-1))
   }
 }}
}
