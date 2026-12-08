// The app's static markup, ported from the reference mockup's <body> (minus
// the removed "regs" layer hooks and the Explore-workspace side panel, which
// are not part of v4). Filled in and wired up by main.js.
export const APP_HTML = `
<nav aria-label="Coral-lytics">
  <a class="logo" href="#/" aria-label="Coral-lytics home">Coral-lytics</a>
  <div class="links"><a id="cite-link" role="button" tabindex="0">Citations</a></div>
</nav>
<h1 class="sr">Explore coral bleaching surveys and ocean temperature by eco-region</h1>
<div class="app global" id="app">
 <div class="mapwrap" id="mapwrap">
  <div id="map" role="region" aria-label="Map. Use Ctrl or Command and scroll to zoom, or the zoom buttons. Drag to pan."></div>
  <div class="fl" id="fl">
   <div class="fc lcard glob-only" id="lcard">
    <h2>Global Coral Bleaching</h2>
    <div class="lsub" id="lsub"></div>
    <p>Click an eco-region to begin or search below</p>
    <div class="search" role="combobox" aria-expanded="false" aria-haspopup="listbox">
     <input id="q" type="text" placeholder="Search..." aria-label="Search eco-regions or countries" aria-autocomplete="list" autocomplete="off">
     <svg class="sg" width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="7" cy="7" r="5"/><path d="M11 11l3.5 3.5"/></svg>
     <div id="results" role="listbox" aria-label="Eco-regions"></div>
    </div>
   </div>
   <div class="fc rcard reg-only" id="rcard">
    <div class="rname" id="rname"></div>
    <div class="rstat" id="rstat"></div>
    <button class="back" id="back"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="10" r="8.2"/><path d="M11.5 6.5L8 10l3.5 3.5"/></svg>Back to Global View</button>
   </div>
   <div class="fc tcard reg-only" id="tcard">
    <div class="trow"><span class="l">Temperature vs normal <span class="info" id="tinfo" tabindex="0" aria-label="About this layer">i<span class="pop">How much warmer or cooler the sea surface is than normal for the time of year, as a monthly average from NOAA Coral Reef Watch. White is normal. Blue is cooler. Brown-red is warmer. Seasons are removed, so a hot summer only shows as warm if it beats a normal summer.</span></span></span><button class="switch" id="tTemp" role="switch" aria-checked="true" aria-label="Temperature layer"></button></div>
    <div class="ramp" id="ramp"></div><div class="rampl"><span>-3 °C</span><span>normal</span><span>+3 °C</span></div>
   </div>
   <div class="fc legend reg-only" id="legend">
    <h4>Coral bleached</h4>
    <div class="it"><i class="dot" style="background:var(--d0)"></i>None</div>
    <div class="it"><i class="dot" style="background:var(--d1)"></i>Mild</div>
    <div class="it"><i class="dot" style="background:var(--d2)"></i>Moderate</div>
    <div class="it"><i class="dot" style="background:var(--d3)"></i>Severe</div>
    <div class="grpnote"><span class="cl" style="width:22px;height:22px;background:var(--d3);color:#fff;font-size:10px">3</span>Nearby sites grouped. Colour shows the worst.</div>
    <hr>
    <div class="chk" id="chkAll" role="checkbox" aria-checked="false" tabindex="0"><i></i>Show all surveys for this eco-region</div>
   </div>
  </div>
  <div class="card glegend glob-only" id="glegend"><h4>Severity Aggregation</h4>
   <div class="it"><i class="dot" style="background:var(--d0)"></i>None</div>
   <div class="it"><i class="dot" style="background:var(--d1)"></i>Mild</div>
   <div class="it"><i class="dot" style="background:var(--d2)"></i>Moderate</div>
   <div class="it"><i class="dot" style="background:var(--d3)"></i>Severe</div>
   <div class="gnote">Number = surveys in that eco-region this year. Colour = most common bleaching class. Bubble size compares regions within this year.</div></div>
  <div class="pbar glob-only" id="pbar"><button class="play" id="play" aria-label="Play years"><svg viewBox="0 0 20 20"><path d="M4 2l14 8-14 8z"/></svg></button>
   <div class="pscr"><svg id="gsv" viewBox="0 0 1000 64" preserveAspectRatio="none" role="slider" aria-label="Year" tabindex="0"></svg><div class="pax" id="pax"></div></div>
   <div class="yr" id="yr">2016</div></div>
  <button class="learnmore glob-only" id="lm">Learn More<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6l5 5 5-5"/></svg></button>
  <div id="status" class="reg-only" role="status"></div>
  <div class="rtop"><div class="mctl"><button id="zin" aria-label="Zoom in">+</button><button id="zout" aria-label="Zoom out">−</button><button class="txt reg-only" id="zreg">Region</button><button class="txt reg-only" id="zworld">World</button></div></div>
  <div id="tip"></div>
  <aside class="drawer reg-only" id="drawer" aria-label="Survey details"><div id="dbody"></div></aside>
 </div>
 <section class="time reg-only" id="time" aria-label="Timeline"><svg id="tl" role="slider" tabindex="0" aria-label="Month"></svg></section>
</div>
<section class="learn" id="learn">
<div class="chap"><div><div class="k">Corals</div><h2>What is a coral?</h2></div><div><p>Corals are animals. Most have tiny algae living inside their tissue. The algae give them food and often their colour.</p></div></div>
<div class="chap"><div><div class="k">Bleaching</div><h2>What is bleaching?</h2></div><div><p>Under stress, mostly heat, corals push out their algae and turn white. A bleached coral is still alive but starving. It can recover if conditions improve. It can die if they don't.</p></div></div>
<div class="chap"><div><div class="k">Heat</div><h2>Why heat causes it</h2></div><div><p>Corals bleach when the water stays too warm for them. "Temperature vs normal" is how much warmer or cooler the sea is than usual for that time of year. "Heat stress" is heat that builds up over weeks, measured in °C-weeks. NOAA says bleaching is a risk from 4&nbsp;°C-weeks. At 8&nbsp;°C-weeks, widespread bleaching and some coral deaths are likely.</p></div></div>
<div class="chap"><div><div class="k">This map</div><h2>How to read this map</h2></div><div><p>Each bubble is an eco-region. The number is the surveys there that year. The colour is the most common bleaching class. Size compares regions within that year. The year bar plays through time. Surveys measured bleaching in different ways. So only the four classes can be compared.</p></div></div>
</section>
<div class="modal" id="cite-modal" role="dialog" aria-modal="true" aria-label="Citations">
  <div class="cmodal" style="position:relative">
    <button class="nbtn cclose" id="cite-close" aria-label="Close citations">×</button>
    <h2>Citations</h2>
    <div id="cite-body"></div>
  </div>
</div>
`;
