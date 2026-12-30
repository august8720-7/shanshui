// Display-linear surface response from the same DEM normal, sky exposure
// and horizon masks. Small-range brush detail and satellite remain intact.
export const mountainFinish=String.raw`
   if(uLayer<.5){
     float boundary=1.-smoothstep(8420.,11020.,max(abs(p.x),abs(p.z)));
     float contrast=smoothstep(40.,452.,r)*(1.-smoothstep(4480.,7960.,r));
     float exposure=clamp(.77*rad.g+.23*rad.b,.0,1.);
     float shelter=(1.-smoothstep(.151,.622,exposure))*(1.-.511*oblique);
     float crest=smoothstep(.521,.829,exposure);
     float face=smoothstep(.022,.764,illum);
     float limestone=smoothstep(.17,.499,stone+.343*bare);
     float slopeHighlight=limestone*face*(.35+.65*crest);
     vec3 linear=max(col,vec3(.008));
     linear*=linear;
     vec3 indirect=mix(vec3(.837,.924,1.043),vec3(1.043,.97,.883),face);
     vec3 ochre=mix(indirect,vec3(1.08,1.027,.944),.462*slopeHighlight);
     vec3 shadow=linear*ochre*(1.-.194*shelter+.076*crest);
     float scattered=.052+.129*exposure;
     shadow+=vec3(.022,.035,.041)*scattered*(1.-face);
     vec3 grain=sqrt(max(vec3(.0),shadow));
     float tendril=pow(clamp(1.-dot(n,-normalize(v)),0.,1.),2.31);
     grain+=vec3(.053,.037,.018)*slopeHighlight*tendril;
     grain+=vec3(.035,.023,.011)*crest*face*contrast*(.31+.69*limestone);
     float silver=clamp(.51+.31*patinaHint+.123*nearR.r-.136*face,0.,1.);
     float desat=contrast*limestone*.183;
     float grey=dot(grain,vec3(.24,.69,.07));
     grain=mix(grain,grey*vec3(.964+silver*.045,.983+silver*.023,1.021),desat);
     // Canopy areas stay olive in light, spruce-slate in shadow. This is a
     // solar geometry-dependent color, not a temperature filter on the image.
     float spruce=(1.-limestone)*smoothstep(.019,.189,col.g-min(col.r,col.b));
     vec3 fir=grain*mix(vec3(.924,.964,1.02),vec3(1.021,1.011,.935),face);
     grain=mix(grain,fir,.457*spruce*contrast);
     float soft=(1.-uDawn)*(.517+.483*contrast)*boundary;
     col=mix(col,grain,soft);
     if(uDawn>.021){
        // A narrow amber edge instead of an image-wide orange grade. The
        // azimuth/elevation and the measured ridge horizon stay untouched.
        vec3 towardSlope=normalize(v);
        float glancing=pow(clamp(1.-dot(n,-towardSlope),.0,1.),2.85);
        float backlight=pow(max(0.,dot(towardSlope,uSun)),5.7);
        float over=oblique*smoothstep(-.052,.079,uSun.y);
        float saddleSun=smoothstep(-.037,.442,dot(n,uSun)+.124*crest);
        float exposed=crest*glancing*saddleSun*(.416+.584*backlight);
        float canopyLit=(1.-limestone)*smoothstep(.331,.758,rad.g)*(.23+.77*backlight);
        float halo=boundary*over*(.681*exposed+.268*canopyLit)*uDawn;
        float shadowAir=(1.-face)*smoothstep(91.,2520.,r)*uDawn;
        col*=mix(vec3(1.),vec3(.951,1.012,1.073),shadowAir*.765);
        col+=vec3(.209,.115,.049)*halo;
        col+=over*uDawn*vec3(.036,.041,.036)*crest*(.433+.567*limestone)*saddleSun;
     }
   }
`

