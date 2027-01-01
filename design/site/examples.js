// Examples that the reference page and the demo share. Not part of the design system.
(function(){
var C=window.MaComponents,SVG='http://www.w3.org/2000/svg';
function button(kind,label,onClick){var b=document.createElement('button');b.type='button';b.className='ma-button ma-button--'+kind;b.textContent=label;b.onclick=onClick;return b}
function shape(svg,name,attrs){var e=document.createElementNS(SVG,name);for(var k in attrs)e.setAttribute(k,attrs[k]);svg.appendChild(e);return e}

// A small network map. nodes: [{name,text,x,y}], with x and y from 0 to 1.
function networkMap(box,nodes){
  var svg=box.querySelector('svg'),text=box.querySelector('p'),now=0;
  function draw(animate){
    var w=box.clientWidth,h=box.clientHeight,n=nodes[now],x=n.x*w,y=n.y*h,side=x>w/2?-1:1,bend=x+side*40,end=bend+side*150,top=70;
    if(!w)return;
    svg.textContent='';
    nodes.slice(1).forEach(function(b,i){var a=nodes[i];shape(svg,'line',{x1:a.x*w,y1:a.y*h,x2:b.x*w,y2:b.y*h})});
    var angle=Math.atan2(top-y,bend-x),line=shape(svg,'path',{'class':'ma-leader',d:'M'+(x+9*Math.cos(angle))+' '+(y+9*Math.sin(angle))+'L'+bend+' '+top+'H'+end});
    text.style.left=Math.min(bend,end)+'px';text.style.top=top-27+'px';text.textContent='';
    var name=document.createElement('b');name.textContent=n.name;text.append(name,n.text);
    box.querySelectorAll('button').forEach(function(b,i){b.setAttribute('aria-pressed',i===now)});
    if(animate)C.drawLeader(line);
  }
  nodes.forEach(function(n,i){var b=document.createElement('button');b.style.left=n.x*100+'%';b.style.top=n.y*100+'%';b.setAttribute('aria-label',n.name);b.onclick=function(){if(i!==now){now=i;draw(true)}};box.appendChild(b)});
  new ResizeObserver(function(){draw(false)}).observe(box);
}

// A card that asks before it does something that cannot be undone.
function riskyCard(card,o){
  function show(title,count,text,buttons,focus){
    card.innerHTML='<div class="ma-card__head"><h3 class="ma-card__name"></h3><span class="ma-card__count"></span></div><p></p><div class="ma-card__foot" style="justify-content:flex-start"></div>';
    card.querySelector('h3').textContent=title;card.querySelector('span').textContent=count;card.querySelector('p').textContent=text;
    card.lastChild.append.apply(card.lastChild,buttons);if(focus)buttons[0].focus();
  }
  function idle(focus){card.onkeydown=null;show(o.name,o.count,o.text,[button('danger',o.action,ask)],focus)}
  function ask(){show(o.action+' '+o.name+'?','',o.warning,[button('secondary','Cancel',function(){idle(true)}),button('danger',o.action+' for good',done)],true);card.onkeydown=function(e){if(e.key==='Escape')idle(true)}}
  function done(){card.onkeydown=null;show(o.done,'','This is only an example, so you can bring it back.',[button('secondary','Start again',function(){idle(true)})],true)}
  idle(false);
}

function slot(state){var s=document.createElement('span');s.className='ma-slot ma-slot--'+state;return s}
// Fill a ma-grid with one button per slot.
function slotGrid(grid,slots){slots.forEach(function(s){var b=document.createElement('button'),t=document.createElement('span');b.type='button';t.textContent=s.name;b.append(slot(s.state),t);grid.appendChild(b)})}

// The theme switch in the page header. onChange runs after every switch.
function themeSwitch(btn,onChange){
  function now(){return document.documentElement.getAttribute('data-theme')||(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark')}
  function label(){btn.textContent=now()==='dark'?'Switch to light':'Switch to dark'}
  btn.addEventListener('click',function(){document.documentElement.setAttribute('data-theme',now()==='dark'?'light':'dark');label();if(onChange)onChange()});label();
}
window.MaExamples={button:button,networkMap:networkMap,riskyCard:riskyCard,slot:slot,slotGrid:slotGrid,themeSwitch:themeSwitch};
})();
