// The play-through, load, route and motion suites share the same physical
// framebuffer. Other sizes in the layout and legacy comparison tests are
// deliberate. Do not force a graphics preset or a synthetic rendering clock.
const viewport=Object.freeze({width:1920,height:1080})
const screencast={format:'jpeg',quality:92,maxWidth:viewport.width,maxHeight:viewport.height}
function pagePoint(page,x,y){
  const {width,height}=page.viewportSize()
  return [Math.round(width*x),Math.round(height*y)]
}
// Canvas clicks and the deck control use the same reachable, moored boat.
// Fractions identify a point on its real screen silhouette in the initial
// 16:9 view of Changqiao. No injected position, teleport or ride state.
const mooredBoat=page=>page.mouse.click(...pagePoint(page,.628125,.63))
module.exports={viewport,screencast,mooredBoat}
