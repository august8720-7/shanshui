export const nightStyles=`
  #wl-overview-controls[hidden],#wl-overview-bar[hidden],#wl-overview-target[hidden],#wl-story-prompt[hidden],#wl-story-card[hidden],#wl-dock-cue[hidden]{display:none!important}
  #wl-overview-controls{position:absolute;inset:0;pointer-events:none;z-index:3}
  #wl-overview-toggle{
   position:absolute;right:var(--side);top:calc(var(--top) + 57px);padding:0 12px;
   min-height:42px;display:inline-flex;align-items:center;gap:7px;white-space:nowrap;
   border-radius:24px;color:#23473c;font-size:13px;letter-spacing:.02em;
   box-shadow:0 4px 15px #17342526;pointer-events:auto
  }
  #wl-overview-toggle kbd{border-color:#5a746648;color:#426556}
  [data-arrival] #wl-overview-toggle{display:none}
  html:has(.arrival-fine:not([hidden])) #wl-overview-toggle{top:calc(var(--top) + 98px)}
  #app.immersion #wl-overview-toggle{top:calc(var(--top) + 59px)}
  #app.clean #wl-overview-toggle,.wl-overview-active #wl-overview-toggle{display:none}
  .wl-overview-active :is(#extra,#walker-focus,#joystick,#footsteps,#mode-area,.right-controls,.quick,.voyage){display:none!important}
  .wl-overview-active #markers .marker{opacity:.76}
  .wl-overview-active #lake{cursor:crosshair}
  #wl-overview-bar{
   pointer-events:auto;position:absolute;left:50%;bottom:calc(var(--bottom) + 6px);transform:translateX(-50%);
   display:flex;align-items:center;gap:9px;max-width:calc(100% - 32px);min-width:360px;
   padding:8px 9px 8px 15px;border-radius:15px;background:#f7f2e4f5;color:#214236;
   border:1px solid #ffffffa3;box-shadow:0 8px 25px #192f2e38
  }
  .wl-air-message{flex:1 1 auto;min-width:0;display:flex;gap:3px;align-items:flex-start;flex-direction:column;font-weight:500;font-size:12px;line-height:1.26;word-break:normal}
  .wl-air-message strong{font-size:13px;font-weight:700}
  .wl-air-message span{color:#345c4e}
  #wl-air-origin{margin-left:5px;font-size:10px;font-weight:500;color:#587164}
  .wl-overview-active #lake-overview{width:auto}
  .wl-overview-active #lake-overview :is(canvas,.atlas-state,.atlas-zoom-toggle,.atlas-next){display:none!important}
  .wl-overview-active .atlas-detail-open{min-height:44px;padding:2px 6px}
  .wl-air-zoom{display:flex;gap:3px;white-space:nowrap}
  .wl-air-zoom button,.wl-air-return{
   padding:0 10px;min-width:44px;min-height:44px;border-radius:10px;border:1px solid #2d4b4030;
   background:#fcf9ed;color:#20463a;font-size:13px;font-weight:550;white-space:nowrap
  }
  .wl-air-zoom button{font-size:18px;font-weight:normal}
  .wl-air-return{background:#215448;color:#fff8ea;border-color:transparent}
  #wl-overview-veil{position:absolute;inset:0;pointer-events:none;opacity:0;background:#19392f;z-index:-1}
  #wl-overview-target{position:absolute;inset:0 auto auto 0;width:1px;height:1px;pointer-events:none}
  #wl-overview-target::after{
   content:'';position:absolute;inset:0 auto auto 0;width:18px;height:18px;
   border-radius:50%;border:1px dashed #ffeac8;background:#93513b40;
   box-shadow:0 0 0 1px #162c2660;transform:translate(-50%,-50%)
  }
  #wl-overview-target[data-valid]::after{border-style:solid;background:#1b6d4d4f;border-color:#fffdf0;box-shadow:0 0 0 3px #2b635d6b}
  @media (pointer:coarse),(max-width:740px){
   #wl-overview-toggle{min-height:44px;top:calc(var(--top) + 65px);padding-inline:9px;font-size:12px}
   #wl-overview-toggle kbd{display:none}
   #wl-overview-bar{min-width:0;width:calc(100% - 30px);bottom:calc(var(--bottom) + 1px);gap:5px;padding-inline:9px}
   .wl-air-zoom{gap:2px}
   .wl-air-zoom button{padding:0}
   .wl-air-return{font-size:12px;padding:0 7px}
  }
  @media(max-width:370px){.wl-air-message{font-size:11px}#wl-air-origin{display:none}}
  @media(max-height:420px){
   #wl-overview-bar{padding:4px 6px 4px 9px;gap:5px;left:auto;right:var(--side);transform:none}
   #wl-overview-toggle{top:calc(var(--top) + 51px)}
  }
`
export const shoreStyles=`
 #wl-dock-cue{
  position:absolute;left:50%;transform:translateX(-50%);bottom:calc(var(--bottom) + 54px);
  padding:8px 12px;display:flex;align-items:center;gap:8px;min-width:220px;width:max-content;
  max-width:calc(100vw - 35px);pointer-events:none;z-index:4;
  background:#173c32ed;color:#fff8e9;border:1px solid #fbf3d85f;border-radius:12px;
  box-shadow:0 7px 17px #152b2c33;font-size:12px;line-height:1.3
 }
 #wl-dock-cue i{font:normal 20px/1 system-ui;color:#f0d094}
 #wl-dock-cue strong,#wl-dock-cue span{display:block}
 #wl-dock-cue strong{font-size:13px;margin-bottom:3px}
 #wl-dock-cue span{color:#ecf4e4}
 #wl-dock-marker{
  position:absolute;min-height:34px;padding:0 8px;border-radius:19px;
  display:flex;align-items:center;gap:4px;pointer-events:auto;z-index:4;
  transform:translate(-50%,-65%);background:#f6ead0eb;color:#2f4d39;
  border:1px solid #f9f4df;font-size:11px;white-space:nowrap
 }
 #wl-dock-marker[hidden]{display:none!important}
 @media (pointer:coarse){#wl-dock-marker{min-height:44px}}
 .wl-overview-active #wl-dock-cue,#app.clean #wl-dock-cue{display:none!important}
 @media(pointer:coarse),(max-width:740px){
  #wl-dock-cue{bottom:calc(var(--bottom) + 105px);font-size:11px}
 }
 @media (max-height:440px){
  #wl-dock-cue{bottom:calc(var(--bottom) + 55px);padding-block:5px}
 }
`
export const storyStyles=`
 #wl-story{position:absolute;inset:0;pointer-events:none;z-index:5}
 #wl-story [hidden]{display:none!important}
 #wl-story-prompt,#wl-story-archive,#wl-story-card{pointer-events:auto}
 #wl-story-prompt{
  position:absolute;transform:translate(-50%,-50%);min-height:38px;
  display:flex;align-items:center;gap:6px;padding:0 9px;border-radius:22px;white-space:nowrap;
  border:1px solid #f8f3dbdf;background:#fcf7e8;color:#254a3d;font-size:12px;
  box-shadow:0 4px 14px #193c3340
 }
 #wl-story-prompt kbd{color:#355f51;border-color:#789588;padding-inline:4px}
 #wl-story-archive{
  position:absolute;right:var(--side);top:calc(var(--top) + 102px);min-height:42px;
  display:flex;align-items:center;gap:6px;padding:0 10px;border-radius:24px;color:#23483a;font-size:12px
 }
 html:has(.arrival-fine:not([hidden])) #wl-story-archive{top:calc(var(--top) + 143px)}
 #wl-story-card{
  position:absolute;right:var(--side);bottom:calc(var(--bottom) + 17px);
  width:min(350px,calc(100vw - 28px));max-height:calc(100dvh - 78px);overflow:auto;color:#234739;
  background:#f9f3e2f5;border:1px solid #ffffffbf;padding:14px 17px 15px;border-radius:18px;
  box-shadow:0 7px 30px #122a2d3d
 }
 .wl-story-kicker,.wl-story-actions{display:flex;align-items:center;gap:7px}
 .wl-story-kicker{justify-content:space-between;font-size:11px;letter-spacing:.14em;color:#557264}
 #wl-story-close{
  width:41px;min-height:41px;padding:0;border-radius:50%;font:22px/1 system-ui;
  border:1px solid #68897737;background:#f7f5e7;color:#305448;flex-shrink:0
 }
 #wl-story-title{
  margin:0 0 9px;color:#24483a;font:600 clamp(19px,2.2vw,24px)/1.26 'Songti SC','Noto Serif CJK SC',serif;
  letter-spacing:.034em
 }
 #wl-story-line,#wl-story-action{font-size:14px;line-height:1.59;margin:7px 0}
 #wl-story-action{font-size:12px;color:#587565;border-top:1px solid #6f906249;padding-top:8px}
 .wl-story-actions{margin-top:12px;justify-content:flex-end}
 .wl-story-actions button{
  min-height:44px;padding:0 11px;border-radius:9px;border:1px solid #58776852;color:#264e40;
  font-size:12px;white-space:nowrap;background:#fdf9eb
 }
 #wl-story-take{background:#245a4b;color:#fff9e7;border-color:transparent}
 #wl-story-folds{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:13px 0 2px}
 #wl-story-folds div{
  display:flex;align-items:center;flex-direction:column;justify-content:center;min-height:58px;
  color:var(--wl-stamp,#587060);border:1px solid currentColor;background:#f8efda;border-radius:5px
 }
 #wl-story-folds b{font:600 17px/1.1 serif}
 #wl-story-folds small{font-size:10px;padding-top:4px}
 #wl-story-folds div.wl-stamp-empty{opacity:.47;border-style:dashed;font-size:11px}
 #app.clean #wl-story,#app.wl-overview-active #wl-story,html:has(#map-layer:not([hidden]),#help-layer:not([hidden])) #wl-story{display:none!important}
 @media(max-width:740px),(pointer:coarse){
  #wl-story-prompt{min-height:44px}
  #wl-story-prompt kbd{display:none}
  #wl-story-prompt.wl-prompt-fixed{top:auto;bottom:calc(var(--bottom) + 111px);transform:translateX(-50%)}
  #wl-story-archive{top:calc(var(--top) + 114px);min-height:44px}
  html:has(.arrival-fine:not([hidden])) #wl-story-archive{top:calc(var(--top) + 147px)}
  #wl-story-card{right:14px;bottom:calc(var(--bottom) + 17px);padding:10px 13px 13px}
  #wl-story-close{width:44px;min-height:44px}
  .wl-talking :is(#joystick,.right-controls,#extra){display:none!important}
 }
 @media(max-height:420px){
  #wl-story-card{max-height:calc(100dvh - 35px);bottom:calc(var(--bottom) + 1px)}
  #wl-story-archive{top:calc(var(--top) + 104px)}
 }
`
