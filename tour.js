// All examples run locally. Timers count visible reading time only.
const reduceMotion=matchMedia('(prefers-reduced-motion:reduce)');
document.addEventListener('keydown',()=>document.documentElement.classList.add('keyboard'),true);
document.addEventListener('pointerdown',()=>document.documentElement.classList.remove('keyboard'),true);
const instant=()=>reduceMotion.matches||document.documentElement.classList.contains('keyboard');

function walkthrough(root,control,steps,reset){
  let index=0,mode=reduceMotion.matches?'manual':'play',seen=false;
  let remaining=steps[0][0],timer=null,start;
  function sync(){
    if(timer!==null){
      clearTimeout(timer);
      remaining=Math.max(0,remaining-(performance.now()-start));
      timer=null;
    }
    control.hidden=reduceMotion.matches;
    control.textContent=mode==='play'?'Ⅱ 일시정지':mode==='pause'?'▶ 계속 보기':'↻ 다시 보기';
    const running=mode==='play'&&seen&&!document.hidden;
    root.classList.toggle('waiting',mode==='pause'||(mode==='play'&&!running));
    if(!running)return;
    start=performance.now();
    timer=setTimeout(()=>{
      timer=null;
      steps[index++][1]();
      if(index===steps.length)mode='done';
      else remaining=steps[index][0];
      sync();
    },remaining);
  }
  function manual(){mode='manual';sync();}
  control.addEventListener('click',()=>{
    if(mode==='manual'||mode==='done'){
      index=0;remaining=steps[0][0];mode='play';reset();
    }else mode=mode==='play'?'pause':'play';
    sync();
  });
  root.addEventListener('focusin',e=>{if(e.target!==control&&e.target.matches(':focus-visible'))manual()});
  new IntersectionObserver(([entry])=>{
    seen=entry.isIntersecting&&entry.intersectionRatio>=.4;sync();
  },{threshold:[0,.4]}).observe(root);
  document.addEventListener('visibilitychange',sync);
  reduceMotion.addEventListener('change',manual);
  sync();
  return manual;
}

function chapters(root,dwell,render){
  const buttons=[...root.querySelectorAll('.chapters button')];
  function show(i){
    buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
    root.dataset.step=i;
    render(i);
  }
  const manual=walkthrough(root,root.querySelector('.tour-play'),
    dwell.map((ms,i)=>[ms,()=>show(i+1)]),()=>show(0));
  buttons.forEach((b,i)=>b.addEventListener('click',()=>{manual();show(i)}));
  show(0);
}
const lesson=document.querySelector('.lesson');
chapters(lesson,[3000,3500],i=>{
  lesson.querySelector('.sum').setAttribute('aria-hidden',String(i!==0));
  lesson.querySelector('.plot').setAttribute('aria-hidden',String(i===0));
  lesson.querySelector('.export').setAttribute('aria-hidden',String(i!==2));
});

{
  const root=document.querySelector('.try'),rows=[...root.querySelectorAll('.revision')];
  const status=root.querySelector('output'),again=root.querySelector('#again');
  function draw(index,choice){
    const row=rows[index];
    row.dataset.choice=choice;
    const buttons=row.querySelectorAll('button');
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(choice===['keep','cancel'][i])));
    row.querySelector('small').textContent=choice==='keep'?'수정 반영':choice==='cancel'?'원문 유지':index?'기간 변경':'표현 변경';
    const kept=rows.filter(r=>r.dataset.choice==='keep').length;
    const rejected=rows.filter(r=>r.dataset.choice==='cancel').length;
    status.textContent=kept+rejected===2?'수정 반영 '+kept+'개 · 원문 유지 '+rejected+'개':'확인할 곳 '+(2-kept-rejected)+'개';
  }
  function start(original){
    rows.forEach((_,i)=>draw(i,''));
    root.classList.toggle('original',original);
    if(original)status.textContent='수정 전 원문';
  }
  const manual=walkthrough(root,root.querySelector('.tour-play'),[
    [2500,()=>start(false)],[3000,()=>draw(0,'keep')],[2500,()=>draw(1,'cancel')]
  ],()=>start(true));
  rows.forEach((row,n)=>row.querySelectorAll('button').forEach((button,i)=>{
    button.setAttribute('aria-label',row.querySelector('b').textContent+' 수정 '+(i?'취소':'유지'));
    button.addEventListener('click',()=>{
      manual();root.classList.remove('original');
      const choice=i?'cancel':'keep';
      draw(n,row.dataset.choice===choice?'':choice);
    });
  }));
  document.querySelector('.suggestion a').addEventListener('click',()=>{manual();start(false)});
  again.addEventListener('click',()=>{manual();start(false);rows[0].querySelector('button').focus({preventScroll:true})});
  reduceMotion.addEventListener('change',()=>{if(root.classList.contains('original'))start(false)});
  start(!reduceMotion.matches);
}

{
  const root=document.querySelector('.routes');
  const descriptions=[
    '문서를 열고 편집하거나 전화번호와 날짜를 점검할 때는 AI 연결이 필요 없습니다.',
    'AI에 요청하면 질문과 답변에 필요한 문서 내용이 OpenAI로 전송됩니다.',
    '내 컴퓨터의 Ollama에 연결하면 로컬 AI가 문서 내용을 처리합니다.'
  ];
  chapters(root,[4000,4400],i=>{
    root.querySelector('.endpoint span').textContent=['내 컴퓨터','OpenAI','내 컴퓨터의 Ollama'][i];
    root.querySelector('p').textContent=descriptions[i];
    const line=root.querySelector('.route-line i');
    line.getAnimations().forEach(a=>a.cancel());
    if(!instant())line.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],
      {duration:600,easing:getComputedStyle(root).getPropertyValue('--inout')});
  });
}
