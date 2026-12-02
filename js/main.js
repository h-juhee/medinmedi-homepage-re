const menuButton=document.querySelector(".menu-button"),menu=document.querySelector(".menu"),menuClose=document.querySelector(".menu-close"),menuDim=document.querySelector(".menu-dim"),topButton=document.querySelector(".floating button");
menu.inert=true;
function setMenu(open){
  menu.inert=!open;
  menu.classList.toggle("open",open);
  document.body.classList.toggle("menu-open",open);
  menuButton.setAttribute("aria-expanded",String(open));
  document.body.style.overflow=open||document.body.classList.contains("projects-route-open")?"hidden":"";
  if(open){
    menu.setAttribute("aria-hidden","false");
    menuClose.focus({preventScroll:true});
  }else{
    menuButton.focus({preventScroll:true});
    menu.setAttribute("aria-hidden","true");
  }
}
menuButton.addEventListener("click",()=>setMenu(true));menuClose.addEventListener("click",()=>setMenu(false));menuDim.addEventListener("click",()=>setMenu(false));menu.querySelectorAll("a").forEach(link=>link.addEventListener("click",()=>setMenu(false)));
topButton.addEventListener("click",()=>{
  const projectsPage=document.getElementById("projects-page");
  const scroller=projectsPage&&!projectsPage.hidden?projectsPage:window;
  scroller.scrollTo({top:0,behavior:"smooth"});
});
window.addEventListener("keydown",event=>{if(event.key==="Escape"&&menu.classList.contains("open"))setMenu(false)});
menu.addEventListener("keydown",event=>{
  if(event.key!=="Tab")return;
  const items=[...menu.querySelectorAll("button, a[href]")];
  const first=items[0],last=items[items.length-1];
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
});

document.querySelectorAll("[data-modal-target]").forEach(button=>{
  const modal=document.getElementById(button.dataset.modalTarget);
  if(modal)button.addEventListener("click",()=>modal.showModal());
});
document.querySelectorAll(".policy-modal").forEach(modal=>{
  modal.querySelector(".policy-modal-close")?.addEventListener("click",()=>modal.close());
  modal.addEventListener("click",event=>{
    const rect=modal.getBoundingClientRect();
    const outside=event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom;
    if(outside)modal.close();
  });
});

document.querySelectorAll(".media-card-track").forEach(track=>{
  if(track.dataset.loopReady)return;
  [...track.children].forEach(card=>{
    const clone=card.cloneNode(true);
    clone.setAttribute("aria-hidden","true");
    clone.querySelectorAll("img").forEach(image=>image.setAttribute("alt",""));
    track.appendChild(clone);
  });
  track.dataset.loopReady="true";
});

const logoBannerGroup = document.querySelector('.logo-banner-group');
if (logoBannerGroup) {
  const duplicate = logoBannerGroup.cloneNode(true);
  duplicate.setAttribute('aria-hidden', 'true');
  duplicate.inert = true;
  logoBannerGroup.parentElement.appendChild(duplicate);
}

const typewriter=document.querySelector(".typewriter");
const typewriterText="We turn attention into trust,\nand trust into growth.";

if(typewriter&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches){
  typewriter.textContent="";
  typewriter.classList.add("is-typing");
  let characterIndex=0;
  const typeNextCharacter=()=>{
    typewriter.textContent=typewriterText.slice(0,characterIndex+=1);
    if(characterIndex<typewriterText.length){
      window.setTimeout(typeNextCharacter,typewriterText[characterIndex-1]===" "?45:85);
    }else{
      window.setTimeout(()=>typewriter.classList.remove("is-typing"),700);
    }
  };
  window.setTimeout(typeNextCharacter,300);
}

document.querySelectorAll(".about-video").forEach(container=>{
  const videos=[...container.querySelectorAll("video")];
  if(videos.length<2)return;

  const fadeDuration=.8;
  let activeIndex=0;
  let isCrossfading=false;

  const crossfade=()=>{
    if(isCrossfading)return;
    const current=videos[activeIndex];
    const nextIndex=1-activeIndex;
    const next=videos[nextIndex];
    isCrossfading=true;
    next.currentTime=0;
    next.play().then(()=>{
      next.style.opacity="1";
      current.style.opacity="0";
      window.setTimeout(()=>{
        current.pause();
        current.currentTime=0;
        activeIndex=nextIndex;
        isCrossfading=false;
      },fadeDuration*1000);
    }).catch(()=>{isCrossfading=false});
  };

  videos.forEach(video=>video.addEventListener("timeupdate",()=>{
    if(video===videos[activeIndex]&&video.duration-video.currentTime<=fadeDuration){
      crossfade();
    }
  }));
});

const aboutSection=document.querySelector(".about");
const aboutCopy=document.querySelector(".about-copy");
const aboutVideo=document.querySelector(".about-video");
const aboutVideoCopy=document.querySelector(".about-video-copy");
// Reveal the black section through an expanding circle, without a scroll hold.
const aboutEntrance=aboutSection?.querySelector(".about-content");
const aboutEntranceMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
let aboutEntranceReady=!aboutEntrance||aboutEntranceMotion.matches;
let aboutVideoStart=0;
if(aboutEntrance&&!aboutEntranceMotion.matches){
  let entranceAnimation;
  const finishEntrance=()=>{
    if(aboutEntranceReady)return;
    aboutEntranceReady=true;
    // Discard scroll consumed during the reveal; only subsequent scroll grows the video.
    aboutVideoStart=Math.max(0,-aboutSection.getBoundingClientRect().top);
    aboutSection.classList.remove("is-burst-pending");
    updateAboutVideo();
  };
  aboutSection.classList.add("is-burst-pending");
  const entranceObserver=new IntersectionObserver(entries=>{
    if(!entries.some(entry=>entry.isIntersecting))return;
    entranceObserver.disconnect();
    if(aboutEntranceMotion.matches){finishEntrance();return;}
    const radius=Math.hypot(aboutEntrance.clientWidth*.5,aboutEntrance.clientHeight*.65)+2;
    entranceAnimation=aboutEntrance.animate([
      {clipPath:"circle(0px at 50% 35%)"},
      {clipPath:`circle(${radius}px at 50% 35%)`}
    ],{duration:900,easing:"cubic-bezier(.42,0,.58,1)",fill:"forwards"});
    entranceAnimation.finished.then(()=>{
      finishEntrance();
      entranceAnimation.cancel();
    }).catch(finishEntrance);
  },{threshold:0,rootMargin:"0px 0px -45% 0px"});
  entranceObserver.observe(aboutEntrance);
  aboutEntranceMotion.addEventListener("change",()=>{
    if(aboutEntranceMotion.matches){
      entranceObserver.disconnect();
      entranceAnimation?.cancel();
      finishEntrance();
    }
  });
}
let targetAboutProgress=0;
let currentAboutProgress=0;
let aboutFrame=null;
let previousAboutFrameTime=0;

function readAboutTravel(){
  if(!aboutSection||!aboutEntranceReady||window.innerWidth<=900)return 0;
  const scroll=Math.max(0,-aboutSection.getBoundingClientRect().top-aboutVideoStart);
  const remaining=Math.max(1,aboutSection.offsetHeight-window.innerHeight-aboutVideoStart);
  return scroll/remaining*window.innerHeight*1.2;
}

function readAboutProgress(){
  const range=window.innerHeight*.64;
  return Math.min(1,readAboutTravel()/range);
}

function renderAboutVideo(progress){
  if(!aboutVideo||window.innerWidth<=900){
    if(aboutVideo){
      aboutVideo.style.removeProperty("width");
      aboutVideo.style.removeProperty("height");
      aboutVideo.style.removeProperty("top");
      aboutVideo.style.removeProperty("--video-brightness");
    }
    if(aboutVideoCopy){
      aboutVideoCopy.style.removeProperty("opacity");
      aboutVideoCopy.style.removeProperty("transform");
    }
    return;
  }
  const eased=1-(1-progress)*(1-progress);
  const startWidth=Math.min(795,window.innerWidth*.8);
  const startHeight=386;
  const contentSize=Math.min(window.innerHeight*.84,window.innerWidth*.9);
  const copyRect=aboutCopy?.getBoundingClientRect();
  const stageRect=aboutVideo.parentElement.getBoundingClientRect();
  const centerY=stageRect.top+stageRect.height/2;
  const endWidth=Math.max(contentSize,(aboutCopy?.scrollWidth||0)+48);
  const endHeight=Math.max(contentSize,copyRect?2*Math.max(centerY-copyRect.top,copyRect.bottom-centerY)+32:0);
  const width=startWidth+(endWidth-startWidth)*eased;
  const height=startHeight+(endHeight-startHeight)*eased;
  const top=74+(50-74)*eased;
  aboutVideo.style.width=`${width.toFixed(2)}px`;
  aboutVideo.style.height=`${height.toFixed(2)}px`;
  aboutVideo.style.top=`${top.toFixed(3)}%`;
  const sectionScroll=readAboutTravel();
  const copyProgress=Math.min(1,Math.max(0,(sectionScroll-window.innerHeight*.62)/(window.innerHeight*.30)));
  const copyEased=copyProgress*copyProgress*(3-2*copyProgress);
  aboutVideo.style.setProperty("--video-brightness",`${(1-copyEased*.58).toFixed(3)}`);
  if(aboutVideoCopy){
    aboutVideoCopy.style.opacity=copyEased.toFixed(3);
    aboutVideoCopy.style.transform=`translate(-50%,calc(-50% + ${(24*(1-copyEased)).toFixed(2)}px))`;
  }
}

function animateAboutVideo(frameTime){
  const difference=targetAboutProgress-currentAboutProgress;
  const elapsed=previousAboutFrameTime?Math.min(frameTime-previousAboutFrameTime,48):16.67;
  previousAboutFrameTime=frameTime;
  currentAboutProgress+=difference*(1-Math.exp(-elapsed/38));
  if(Math.abs(difference)<.00015){
    currentAboutProgress=targetAboutProgress;
    renderAboutVideo(currentAboutProgress);
    aboutFrame=null;
    previousAboutFrameTime=0;
    return;
  }
  renderAboutVideo(currentAboutProgress);
  aboutFrame=window.requestAnimationFrame(animateAboutVideo);
}

function updateAboutVideo(){
  targetAboutProgress=readAboutProgress();
  if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){
    currentAboutProgress=targetAboutProgress;
    renderAboutVideo(currentAboutProgress);
    return;
  }
  if(!aboutFrame){
    previousAboutFrameTime=0;
    aboutFrame=window.requestAnimationFrame(animateAboutVideo);
  }
}

window.addEventListener("scroll",updateAboutVideo,{passive:true});
window.addEventListener("resize",updateAboutVideo);
currentAboutProgress=targetAboutProgress=readAboutProgress();
renderAboutVideo(currentAboutProgress);

const servicesSection=document.querySelector(".services");
if(
  servicesSection&&
  window.gsap&&
  window.ScrollTrigger
){
  window.gsap.registerPlugin(window.ScrollTrigger);
  window.gsap.matchMedia().add("(min-width: 901px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",()=>{
  window.ScrollTrigger.create({
    id:"services-hover-hold",
    trigger:servicesSection,
    start:"top top",
    end:"+=900",
    pin:true,
    pinSpacing:true,
    anticipatePin:1,
    invalidateOnRefresh:true
  });
  });
}

const answerSection=document.querySelector(".answer-story");
if(answerSection){
  const reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
  const heading=answerSection.querySelector(".answer-heading");
  const typing=answerSection.querySelector(".answer-typing");
  const gallery=answerSection.querySelector(".answer-gallery");
  const hint=answerSection.querySelector(".answer-scroll-hint");
  const text="BE PART OF THE ANSWER.";
  const trimCapturedBar=image=>{
    if(!image.naturalWidth||!image.clientWidth)return;
    const scale=Math.min(image.clientWidth/image.naturalWidth,image.clientHeight/image.naturalHeight);
    const topGap=(image.clientHeight-image.naturalHeight*scale)/2;
    const sideGap=(image.clientWidth-image.naturalWidth*scale)/2;
    const top=image.dataset.trimTop?Math.ceil(topGap+Number(image.dataset.trimTop)*scale):0;
    const right=image.dataset.trimRight?Math.ceil(sideGap+Number(image.dataset.trimRight)*scale):0;
    image.style.clipPath=`inset(${top}px ${right}px 0 0)`;
  };
  const trimObserver=new ResizeObserver(entries=>entries.forEach(({target})=>trimCapturedBar(target)));
  answerSection.querySelectorAll("img[data-trim-top], img[data-trim-right]").forEach(image=>{
    image.addEventListener("load",()=>trimCapturedBar(image));
    trimObserver.observe(image);
    trimCapturedBar(image);
  });
  let started=false;
  let timer;
  const startTyping=()=>{
    if(started)return;
    started=true;
    let length=0;
    const type=()=>{
      typing.textContent=text.slice(0,++length);
      if(length<text.length)timer=window.setTimeout(type,45);
    };
    type();
  };
  if(window.Swiper){
    const slides=[...answerSection.querySelectorAll(".swiper-slide")];
    const updateCase=swiper=>{
      answerSection.querySelector("#answer-count").textContent=`${String(swiper.realIndex+1).padStart(2,"0")} / ${String(slides.length).padStart(2,"0")}`;
      swiper.slides.forEach(slide=>{
        slide.querySelector("a").tabIndex=slide.classList.contains("swiper-slide-active")?0:-1;
      });
    };
    new window.Swiper(".answer-carousel",{
      slidesPerView:"auto",centeredSlides:true,spaceBetween:24,loop:true,roundLengths:true,
      speed:reducedMotion.matches?0:450,slideToClickedSlide:true,
      navigation:{prevEl:".answer-prev",nextEl:".answer-next"},
      a11y:{prevSlideMessage:"이전 거래처 사례",nextSlideMessage:"다음 거래처 사례"},
      on:{init:updateCase,slideChangeTransitionStart:updateCase}
    });
  }
  const renderAnswer=()=>{
    if(reducedMotion.matches)return;
    const rect=answerSection.getBoundingClientRect();
    const height=answerSection.querySelector(".answer-scene").clientHeight;
    if(rect.top<height*.3&&rect.bottom>0)startTyping();
    const progress=Math.max(0,Math.min(1,(-rect.top/height-.2)/.75));
    const move=Math.min(1,progress/.55);
    const moveEase=move*move*(3-2*move);
    const reveal=Math.max(0,Math.min(1,(progress-.6)/.4));
    const revealEase=reveal*reveal*(3-2*reveal);
    const mobile=window.matchMedia("(max-width: 767px)").matches;
    if(mobile){
      const navigation=gallery.querySelector('.answer-navigation');
      const imageRoom=Math.max(80,height-heading.offsetHeight-32-navigation.offsetHeight-20-64);
      gallery.style.setProperty('--answer-image-height',`${imageRoom}px`);
    }
    const groupHeight=heading.offsetHeight+32+gallery.offsetHeight;
    const groupTop=Math.max(32,(height-groupHeight)/2);
    const settledCenter=mobile?groupTop+heading.offsetHeight/2:height*.13;
    heading.style.top=`${height*.5+(settledCenter-height*.5)*moveEase}px`;
    heading.style.transform=`translateY(-50%) scale(${mobile?1:1-.33*moveEase})`;
    const settledHeadingBottom=settledCenter+heading.offsetHeight*(mobile?1:.67)/2;
    const galleryTop=Math.ceil(mobile?settledHeadingBottom+32:Math.max(height*.22,settledHeadingBottom+28));
    gallery.style.top=`${galleryTop}px`;
    if(!mobile)gallery.style.setProperty("--answer-image-height",`${Math.max(80,height-galleryTop-100)}px`);
    gallery.style.opacity=revealEase;
    gallery.style.visibility=reveal===0?"hidden":"visible";
    gallery.style.transform=reveal===1?"none":`translateY(${Math.round(36*(1-revealEase))}px)`;
    gallery.inert=reveal<1;
    hint.style.opacity=1-Math.min(1,progress*3);
  };
  const configureAnswer=()=>{
    answerSection.classList.toggle("is-animated",!reducedMotion.matches);
    if(reducedMotion.matches){
      clearTimeout(timer);
      typing.textContent=text;
      heading.removeAttribute("style");
      gallery.removeAttribute("style");
      gallery.inert=false;
    }else{
      if(!started)typing.textContent="";
      renderAnswer();
    }
  };
  let frame;
  const requestAnswerFrame=()=>{
    if(frame)return;
    frame=requestAnimationFrame(()=>{frame=null;renderAnswer();});
  };
  window.addEventListener("scroll",requestAnswerFrame,{passive:true});
  window.addEventListener("resize",requestAnswerFrame);
  reducedMotion.addEventListener("change",configureAnswer);
  configureAnswer();
}

if(window.Swiper&&document.querySelector(".benefits-slider")){
  new window.Swiper(".benefits-slider",{
    slidesPerView:"auto",
    centeredSlides:true,
    spaceBetween:10,
    a11y:{nextSlideMessage:"다음 혜택",prevSlideMessage:"이전 혜택"},
    pagination:{el:".marketing-benefits .swiper-pagination",type:"fraction"},
    navigation:{nextEl:".marketing-benefits .swiper-button-next",prevEl:".marketing-benefits .swiper-button-prev"},
    breakpoints:{
      768:{
        slidesPerView:1,
        spaceBetween:0
      }
    }
  });
}

if(document.querySelector(".marketing-benefits")&&window.gsap&&window.ScrollTrigger&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches){
  const gsap=window.gsap;
  gsap.registerPlugin(window.ScrollTrigger);
  gsap.matchMedia().add("(min-width: 901px)",()=>{
  const splitDistance=()=>window.innerWidth>=1920?414:(window.innerWidth>1024?265:90);
  const benefitHold={progress:0};
  gsap.set(".marketing-benefits .swiper",{display:"none",height:0});
  const benefitsTimeline=gsap.timeline({
    defaults:{ease:"none"},
    scrollTrigger:{
      trigger:".marketing-benefits",
      scrub:.7,
      pin:true,
      start:"top top",
      end:"+=1400",
      invalidateOnRefresh:true
    }
  });
  benefitsTimeline
    .to(".benefits-heading-top",{x:()=>splitDistance(),duration:.55},0)
    .to(".benefits-heading-bottom",{x:()=>-splitDistance(),duration:.55},0)
    .set(".marketing-benefits .swiper",{display:"block"},.32)
    .to(".marketing-benefits .swiper",{height:426,duration:.58},.32)
    .to(".benefits-heading-top",{y:-194,duration:.58},.32)
    .to(".benefits-heading-bottom",{y:206,duration:.58},.32)
    .to(benefitHold,{progress:1,duration:.5},.9);
  });
}

const designRibbonSection=document.querySelector(".design-ribbon-section");
if(designRibbonSection&&window.gsap&&window.ScrollTrigger){
  const ribbons=[...designRibbonSection.querySelectorAll(".design-ribbon")];
  const reduceMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(!reduceMotion){
    ribbons.forEach((ribbon,index)=>{
      const from=ribbon.dataset.ribbonFrom==="left"?-1:1;
      gsap.fromTo(ribbon,
        {xPercent:-50+from*105,opacity:0},
        {
          xPercent:-50,
          opacity:1,
          duration:1.35,
          delay:index*.12,
          ease:"power3.out",
          scrollTrigger:{
            trigger:designRibbonSection,
            start:"top 72%",
            toggleActions:"play none none reverse"
          }
        }
      );
    });

    const projectCards=[...designRibbonSection.querySelectorAll(".design-project-card")];
    if(projectCards.length){
      gsap.matchMedia().add("(min-width: 901px)",()=>{
      gsap.set(projectCards,{
        x:()=>window.innerWidth/2+projectCards[0].offsetWidth,
        xPercent:-50,
        yPercent:-50,
        opacity:1
      });
      const cardTimeline=gsap.timeline({
        defaults:{ease:"none"},
        scrollTrigger:{
          trigger:designRibbonSection,
          start:"top top",
          end:()=>`+=${window.innerHeight*projectCards.length}`,
          pin:true,
          pinSpacing:true,
          anticipatePin:1,
          scrub:.75,
          invalidateOnRefresh:true
        }
      });
      projectCards.forEach((card,index)=>{
        const stepPosition=index*1.5;
        const overlapPosition=stepPosition+.45;
        if(index===0){
          cardTimeline.to(card,{x:0,duration:1},stepPosition);
        }else{
          cardTimeline
            .to(card,{x:()=>projectCards[0].offsetWidth,duration:.45},stepPosition)
            .to(card,{x:0,duration:.55},overlapPosition);
        }
        projectCards.slice(0,index).forEach((previousCard,previousIndex)=>{
          cardTimeline.to(previousCard,{
            x:()=>-(index-previousIndex)*Math.min(32,window.innerWidth*.025),
            opacity:.45,
            duration:.55
          },overlapPosition);
        });
        cardTimeline.to({},{duration:.5},stepPosition+1);
      });
      });
    }
  }
}

const projectsSection=document.querySelector(".projects");
const mediaContentsSection=document.querySelector(".media-contents");
if(mediaContentsSection&&window.ScrollTrigger){
  let mediaRefreshFrame;
  const refreshMediaLayout=()=>{
    window.cancelAnimationFrame(mediaRefreshFrame);
    mediaRefreshFrame=window.requestAnimationFrame(()=>window.ScrollTrigger.refresh());
  };
  new ResizeObserver(refreshMediaLayout).observe(mediaContentsSection);
  document.fonts.ready.then(refreshMediaLayout);
  window.addEventListener("load",refreshMediaLayout,{once:true});
}
const projectsHorizontal=document.querySelector(".projects-horizontal");
const projectTrack=document.querySelector(".project-track");
if(projectsSection&&projectsHorizontal&&projectTrack&&window.gsap&&window.ScrollTrigger&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches){
  const gsap=window.gsap;
  gsap.registerPlugin(window.ScrollTrigger);
  const projectMedia=gsap.matchMedia();

  projectMedia.add("(min-width: 901px)",()=>{
    const holdDistance=320;
    const horizontalDistance=()=>Math.max(0,projectsHorizontal.scrollWidth-window.innerWidth);

    gsap.set(projectsHorizontal,{x:0});
    const projectTimeline=gsap.timeline({
      defaults:{ease:"none"},
      scrollTrigger:{
        trigger:projectsSection,
        start:"top top",
        end:()=>`+=${holdDistance+horizontalDistance()}`,
        pin:true,
        scrub:.7,
        invalidateOnRefresh:true
      }
    });
    projectTimeline
      .to({}, {duration:holdDistance})
      .to(projectsHorizontal,{x:()=>-horizontalDistance(),duration:()=>horizontalDistance()});

    return()=>{gsap.set(projectsHorizontal,{clearProps:"transform"});};
  });
}

const geoSection=document.querySelector(".geo-steps");
const geoStage=document.querySelector(".geo-stage");
const geoCards=[...document.querySelectorAll(".geo-stage .step-grid article")];
const geoCovers=[...document.querySelectorAll(".geo-card-cover")];
const geoCopies=[...document.querySelectorAll(".geo-card-copy")];
const geoCanvas=document.querySelector(".geo-process-canvas");

if(geoSection&&geoStage&&geoCards.length&&geoCovers.length&&window.gsap&&window.ScrollTrigger){
  const gsap=window.gsap;
  gsap.registerPlugin(window.ScrollTrigger);
  const state={progress:0,target:0};
  const baseHeights=[.34,.26,.18,.10];
  geoCovers.forEach((cover,index)=>gsap.set(cover,{height:`${baseHeights[index]*100}%`}));
  gsap.set(geoCopies,{clipPath:"inset(100% 0 0 0)",webkitClipPath:"inset(100% 0 0 0)"});
  gsap.set(geoStage,{"--geo-line-opacity":0});

  window.ScrollTrigger.create({
    id:"geo-card-scroll",
    trigger:geoSection,
    start:"top top",
    end:"bottom bottom",
    invalidateOnRefresh:true,
    scrub:.8,
    onUpdate:self=>{
      state.target=self.progress;
      geoCovers.forEach((cover,index)=>{
        const ends=[.30,.45,.60,.75][index];
        const growth=Math.max(0,Math.min(1,self.progress/ends));
        const value=baseHeights[index]+(1-baseHeights[index])*growth;
        cover.style.height=`${value*100}%`;
        const copyProgress=Math.max(0,Math.min(1,(self.progress-.04)/(ends-.04)));
        const hidden=100-copyProgress*100;
        geoCopies[index].style.clipPath=`inset(${hidden}% 0 0 0)`;
        geoCopies[index].style.webkitClipPath=`inset(${hidden}% 0 0 0)`;
      });
      geoStage.style.setProperty("--geo-line-opacity",self.progress>.02?"1":"0");
    }
  });

  function drawGeoProcess(){
    if(!geoCanvas)return;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    const rect=geoStage.getBoundingClientRect();
    const width=Math.round(rect.width),height=Math.round(rect.height);
    if(geoCanvas.width!==width*dpr||geoCanvas.height!==height*dpr){
      geoCanvas.width=width*dpr;geoCanvas.height=height*dpr;
    }
    const ctx=geoCanvas.getContext("2d");
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
    const grid=geoStage.querySelector(".step-grid").getBoundingClientRect();
    const y=grid.top-rect.top+grid.height*.5;
    const travel=Math.min(1,state.progress/.94);
    const fall=Math.max(0,Math.min(1,(state.progress-.94)/.06));
    const radius=Math.min(90,width*.047);
    const angle=travel*Math.PI*7;
    ctx.globalAlpha=1;
    ctx.save();
    ctx.beginPath();
    geoCovers.forEach(cover=>{
      const coverRect=cover.getBoundingClientRect();
      if(coverRect.height>0){
        ctx.rect(coverRect.left-rect.left-6,coverRect.top-rect.top,coverRect.width+12,coverRect.height);
      }
    });
    ctx.clip();
    ctx.strokeStyle="rgba(255,255,255,.75)";ctx.lineWidth=1;

    const squarePoints=(cx,cy,size,rotation)=>{
      const points=[];
      for(let i=0;i<4;i++){
        const a=rotation-Math.PI/4+i*Math.PI/2;
        points.push([cx+Math.cos(a)*size,cy+Math.sin(a)*size]);
      }
      return points;
    };
    const drawClosed=(points,fill=false)=>{
      ctx.beginPath();
      points.forEach((point,index)=>index?ctx.lineTo(point[0],point[1]):ctx.moveTo(point[0],point[1]));
      ctx.closePath();
      ctx.stroke();
    };
    const cardCenters=geoCards.map(card=>{
      const cardRect=card.getBoundingClientRect();
      return (cardRect.left+cardRect.right)/2-rect.left;
    });
    const shapeEnd=grid.right-rect.left-radius*.72;
    const shapeX=cardCenters[0]+(shapeEnd-cardCenters[0])*travel;
    const shapeY=y+fall*fall*(height-y+radius*1.5);

    const smoothstep=value=>value*value*(3-2*value);
    const morphProgress=smoothstep(Math.max(0,Math.min(1,(travel-.08)/.52)));
    const cleanProgress=smoothstep(Math.max(0,Math.min(1,(travel-.48)/.20)));
    const cubeBlend=smoothstep(Math.max(0,Math.min(1,(travel-.68)/.16)));
    ctx.save();
    ctx.globalAlpha=1-cubeBlend;
    ctx.beginPath();
    for(let i=0;i<=112;i++){
      const baseAngle=-Math.PI/2+i*Math.PI*2/112;
      const worldAngle=baseAngle+angle;
      const rough=
        Math.sin(baseAngle*3+.7)*5.5+
        Math.sin(baseAngle*7-1.1)*3+
        Math.sin(baseAngle*17+.35)*1.5;
      const circleRadius=radius+rough*(1-cleanProgress);
      const squareRadius=radius/Math.max(Math.abs(Math.cos(baseAngle)),Math.abs(Math.sin(baseAngle)));
      const blendedRadius=circleRadius+(squareRadius-circleRadius)*morphProgress;
      const px=shapeX+Math.cos(worldAngle)*blendedRadius;
      const py=shapeY+Math.sin(worldAngle)*blendedRadius;
      i?ctx.lineTo(px,py):ctx.moveTo(px,py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    if(false){
      ctx.beginPath();
      for(let i=0;i<=112;i++){
        const a=-Math.PI/2+i*Math.PI*2/112;
        const localAngle=a-angle;
        const rough=
          Math.sin(localAngle*3+.7)*5.5+
          Math.sin(localAngle*7-1.1)*3+
          Math.sin(localAngle*17+.35)*1.5;
        const r=radius+rough;
        const px=shapeX+Math.cos(a)*r;
        const py=shapeY+Math.sin(a)*r;
        i?ctx.lineTo(px,py):ctx.moveTo(px,py);
      }
      ctx.closePath();ctx.stroke();
    }else if(false){
      const roughSquare=squarePoints(shapeX,shapeY,radius,angle);
      ctx.beginPath();
      roughSquare.forEach((start,edge)=>{
        const end=roughSquare[(edge+1)%4];
        const dx=end[0]-start[0],dy=end[1]-start[1];
        const length=Math.hypot(dx,dy),nx=-dy/length,ny=dx/length;
        for(let step=0;step<=18;step++){
          const t=step/18;
          const fade=Math.sin(t*Math.PI);
          const rough=(Math.sin(t*Math.PI*7+edge*2.3+angle)*3.2+Math.sin(t*Math.PI*13-edge*1.7)*1.4)*fade;
          const px=start[0]+dx*t+nx*rough,py=start[1]+dy*t+ny*rough;
          edge||step?ctx.lineTo(px,py):ctx.moveTo(px,py);
        }
      });
      ctx.closePath();ctx.stroke();
    }else if(false){
      drawClosed(squarePoints(shapeX,shapeY,radius,angle),false);
    }else if(false){
      if(fall===0){
        const cubeFront=squarePoints(shapeX-radius*.16,shapeY,radius*.82,angle);
        const cubeOffset=radius*.5;
        const cubeBack=squarePoints(shapeX+radius*.18,shapeY-cubeOffset,radius*.82,angle);
        drawClosed(cubeFront,false);
        drawClosed(cubeBack,false);
        ctx.beginPath();
        cubeFront.forEach((point,index)=>{
          ctx.moveTo(point[0],point[1]);
          ctx.lineTo(cubeBack[index][0],cubeBack[index][1]);
        });
        ctx.stroke();
      }else{
        const vertices=[];
        const ax=.62+fall*Math.PI*2.2;
        const ay=-.72+fall*Math.PI*1.65;
        const az=angle+fall*Math.PI*2.8;
        for(const vx of [-1,1])for(const vy of [-1,1])for(const vz of [-1,1]){
          let px=vx,py=vy,pz=vz;
          [py,pz]=[py*Math.cos(ax)-pz*Math.sin(ax),py*Math.sin(ax)+pz*Math.cos(ax)];
          [px,pz]=[px*Math.cos(ay)+pz*Math.sin(ay),-px*Math.sin(ay)+pz*Math.cos(ay)];
          [px,py]=[px*Math.cos(az)-py*Math.sin(az),px*Math.sin(az)+py*Math.cos(az)];
          const perspective=1/(1+pz*.16);
          vertices.push({x:shapeX+px*radius*.82*perspective,y:shapeY+py*radius*.82*perspective,z:pz});
        }
        const faces=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]]
          .map(indices=>({indices,depth:indices.reduce((sum,index)=>sum+vertices[index].z,0)/4}))
          .sort((a,b)=>a.depth-b.depth);
        faces.forEach((face,faceIndex)=>{
          const points=face.indices.map(index=>vertices[index]);
          ctx.beginPath();
          points.forEach((point,index)=>index?ctx.lineTo(point.x,point.y):ctx.moveTo(point.x,point.y));
          ctx.closePath();
          ctx.fillStyle=faceIndex%2?"#070707":"#111";
          ctx.fill();
          ctx.strokeStyle="rgba(255,255,255,.82)";
          ctx.stroke();
          if(faceIndex>=3){
            const centerX=points.reduce((sum,point)=>sum+point.x,0)/4;
            const centerY=points.reduce((sum,point)=>sum+point.y,0)/4;
            const textAngle=Math.atan2(points[1].y-points[0].y,points[1].x-points[0].x);
            ctx.save();
            ctx.clip();
            ctx.translate(centerX,centerY);
            ctx.rotate(textAngle);
            ctx.fillStyle="#fff";
            ctx.font=`700 ${Math.max(9,radius*.12)}px Pretendard, sans-serif`;
            ctx.textAlign="center";
            ctx.textBaseline="middle";
            ctx.fillText("MEDI & MEDI",0,0);
            ctx.restore();
          }
        });
      }
    }

    ctx.beginPath();
    const roughLineLeft=grid.left-rect.left;
    const roughLineRight=grid.right-rect.left;
    const roughLineStep=3;
    for(let px=roughLineLeft;px<=roughLineRight;px+=roughLineStep){
      const jitter=Math.sin(px*.63+angle*1.4)*1.15+Math.sin(px*1.37-angle)*.65;
      const py=y+jitter;
      px===roughLineLeft?ctx.moveTo(px,py):ctx.lineTo(px,py);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(shapeX,shapeY,3.5,0,Math.PI*2);
    ctx.fillStyle="#fff";
    ctx.fill();
    ctx.restore();
  }
  function animateGeoProcess(){
    const distance=state.target-state.progress;
    state.progress+=Math.abs(distance)<.0001?distance:distance*.075;
    window.geoVisualProgress=state.progress;
    drawGeoProcess();
    window.requestAnimationFrame(animateGeoProcess);
  }
  window.addEventListener("resize",drawGeoProcess,{passive:true});
  animateGeoProcess();
}

(()=>{
  const desktopPointer=window.matchMedia("(min-width: 901px) and (hover: hover) and (pointer: fine)");
  const reducedPointerMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
  const cursor=document.createElement("div");
  cursor.className="site-cursor";
  cursor.setAttribute("aria-hidden","true");
  document.body.appendChild(cursor);
  let x=0,y=0,targetX=0,targetY=0,frame=0,lastTime=0,visible=false;
  const hide=()=>{
    visible=false;
    cursor.classList.remove("is-visible");
    document.documentElement.classList.remove("has-custom-cursor");
    cancelAnimationFrame(frame);
    frame=0;
    lastTime=0;
  };
  const updateState=target=>{
    if(!(target instanceof Element))return;
    const webProjectLink=target.closest('.web-projects-stage.is-link-hovered, .web-projects-list a[href], .geo-start-link[href]');
    const projectLink=target.closest(".project-track a[href], .design-project-card a[href], a.design-project-card[href], .media-card a[href], a.media-card[href]");
    const interactive=target.closest("a[href], button, [role='button'], summary");
    const slider=target.closest(".benefits-slider")?.swiper;
    const draggable=slider&&!slider.isLocked&&slider.allowTouchMove&&slider.params.simulateTouch!==false;
    cursor.dataset.state=webProjectLink?"web-view":projectLink?"view":interactive?"link":draggable?"drag":target.closest(".hero h1")?"hero":"default";
    cursor.textContent=webProjectLink?"VIEW MORE ↗":projectLink?"VIEW ↗":!interactive&&draggable?"DRAG ↔":"";
  };
  const render=time=>{
    const elapsed=lastTime?Math.min(time-lastTime,48):16.67;
    lastTime=time;
    const amount=reducedPointerMotion.matches?1:1-Math.exp(-elapsed/35);
    x+=(targetX-x)*amount;
    y+=(targetY-y)*amount;
    cursor.style.left=`${x}px`;
    cursor.style.top=`${y}px`;
    if(Math.abs(targetX-x)+Math.abs(targetY-y)>.1){
      frame=requestAnimationFrame(render);
    }else{
      frame=0;
      lastTime=0;
    }
  };
  document.addEventListener("pointermove",event=>{
    if(!desktopPointer.matches||event.pointerType!=="mouse")return hide();
    if(event.target.closest("dialog, input, textarea, select, [contenteditable='true']"))return hide();
    targetX=event.clientX;
    targetY=event.clientY;
    if(!visible){
      x=targetX;y=targetY;
      cursor.style.left=`${x}px`;
      cursor.style.top=`${y}px`;
      visible=true;
      cursor.classList.add("is-visible");
      document.documentElement.classList.add("has-custom-cursor");
    }
    updateState(event.target);
    if(!frame)frame=requestAnimationFrame(render);
  },{passive:true});
  document.documentElement.addEventListener("pointerleave",hide);
  document.addEventListener('web-project-hover',()=>{
    if(visible)updateState(document.elementFromPoint(targetX,targetY));
  });
  window.addEventListener("blur",hide);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)hide()});
  document.addEventListener("keydown",event=>{if(event.key==="Tab")hide()});
  document.addEventListener("scroll",()=>{
    if(visible)updateState(document.elementFromPoint(targetX,targetY));
  },{passive:true,capture:true});
  desktopPointer.addEventListener("change",hide);
})();
