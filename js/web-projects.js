import { setupTextScramble } from './text-scramble.js';
import * as THREE from './vendor/three.module.min.js';

const section = document.querySelector('.web-projects');
const stage = section.querySelector('.web-projects-stage');
const page = document.querySelector('#projects-page');
const cards = [...section.querySelectorAll('.web-projects-list li')];
// Give Yedam the same landscape frame as its neighbor; the shader crops without stretching.
const cardRatios = [2048/1172, 2048/1204, 1250/720, 2048/1114, 3360/2200, 1196/720, 1196/720, 1162/720];
const cardWidths = [], cardCenters = [];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
setupTextScramble({
  targets: [section.querySelector('h2'), ...section.querySelectorAll('.web-projects-intro > span')],
  trigger: stage, page
});
let renderer;
try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }); }
catch { /* The native horizontal list remains available without WebGL. */ }

if (renderer) {
  section.querySelector('.web-projects-canvas').append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, 1, 1, 20000);
  const meshes = cards.map(card => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 64, 8),
      new THREE.ShaderMaterial({
        uniforms: { label: { value: null }, picture: { value: null }, pictureSize: { value: new THREE.Vector2(1, 1) }, hasPicture: { value: 0 }, color: { value: new THREE.Color(card.dataset.color) }, size: { value: new THREE.Vector2(1, 1) }, radius: { value: 20 } },
        vertexShader: `varying vec2 vUv; varying vec3 vNormal;
          void main(){ vUv=uv; vNormal=normalize(normalMatrix*normal);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
        fragmentShader: `uniform sampler2D label; uniform sampler2D picture; uniform vec2 pictureSize; uniform float hasPicture; uniform vec3 color; uniform vec2 size; uniform float radius;
          varying vec2 vUv; varying vec3 vNormal;
          void main(){
            vec2 q=abs((vUv-.5)*size)-(size*.5-radius);
            float d=length(max(q,0.0))+min(max(q.x,q.y),0.0)-radius;
            if(d>0.0) discard;
            float light=.62+.38*max(0.0,dot(normalize(vNormal),normalize(vec3(-.45,.55,1.0))));
            light*=mix(.65,1.08,smoothstep(0.0,.9,vUv.y));
            float ink=texture2D(label,vUv).a;
            vec2 crop=vec2(min((size.x/size.y)/(pictureSize.x/pictureSize.y),1.0),min((size.y/size.x)/(pictureSize.y/pictureSize.x),1.0));
            vec3 base=color;
            if(hasPicture>.5) base=texture2D(picture,(vUv-.5)*crop+.5).rgb;
            gl_FragColor=vec4(mix(base*light,vec3(1.0),ink),1.0);
            #include <colorspace_fragment>
          }`,
        side: THREE.DoubleSide
      }));
    scene.add(mesh);
    return mesh;
  });
  let width = 0, height = 0, cardWidth = 0, cardHeight = 0, gap = 0, distance = 0;
  let current = 0, frame = 0, lastTime = 0;
  const loader = new THREE.TextureLoader();
  cards.forEach((card, index) => {
    const img = card.querySelector('img');
    if (!img) return;
    loader.load(img.getAttribute('src'), texture => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      const uniforms = meshes[index].material.uniforms;
      uniforms.picture.value = texture;
      uniforms.pictureSize.value.set(texture.image.width, texture.image.height);
      uniforms.hasPicture.value = 1;
      requestDraw();
    });
  });
  const point = new THREE.Vector3();
  const hoverStates = meshes.map(() => ({ value: 0 }));
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hovered = -1;
  function setHovered(index) {
    if (hovered === index) return;
    hovered = index;
    hoverStates.forEach((state, i) => {
      window.gsap.to(state, { value: i === index ? 1 : 0, duration: .5,
        ease: 'expo', overwrite: true, onUpdate: requestDraw });
    });
  }
  function pickCard(event) {
    if (event.pointerType === 'touch' || reduced.matches || drag) return;
    const index = cardAt(event);
    setHovered(index);
    updateLinkCursor(!!cards[index]?.querySelector('a'));
  }
  function updateLinkCursor(active) {
    if (stage.classList.contains('is-link-hovered') === active) return;
    stage.classList.toggle('is-link-hovered', active);
    document.dispatchEvent(new Event('web-project-hover'));
  }
  function cardAt(event) {
    const rect = stage.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1,
      -(event.clientY - rect.top) / rect.height * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(meshes).find(hit => {
      const r = hit.object.material.uniforms.radius.value;
      const hitWidth = hit.object.material.uniforms.size.value.x;
      const x = Math.abs((hit.uv.x - .5) * hitWidth) - (hitWidth * .5 - r);
      const y = Math.abs((hit.uv.y - .5) * cardHeight) - (cardHeight * .5 - r);
      return Math.hypot(Math.max(x, 0), Math.max(y, 0)) + Math.min(Math.max(x, y), 0) <= r;
    });
    return hit ? meshes.indexOf(hit.object) : -1;
  }

  function surface(x, y, hover = 0, u = 0, v = 0) {
    // Keep tablets planar; desktop retains the curved surface and hover depth.
    if (width >= 768 && width <= 1024) return point.set(x, y - height * .045, 0);
    const halfWidth = width * .5;
    const mobile = width <= 767;
    const q = x / halfWidth * (mobile ? 1 : 1.15) - .2;
    const tail = Math.exp(-q * q);
    const shape = mobile ? 1 - q * q : Math.sin(Math.PI * q);
    const slope = (Math.PI * Math.cos(Math.PI * q) - 2 * q * Math.sin(Math.PI * q)) * tail;
    const bank = mobile ? 0 : -.08 * slope / Math.PI;
    const lean = Math.max(-1, Math.min(1, x / halfWidth));
    const door = mobile ? 0 : -.12 * halfWidth * lean * (1.5 - .5 * lean * lean);
    const dome = (1 - (u * 2 - 1) ** 2) * (1 - (v * 2 - 1) ** 2);
    const z = -halfWidth * (mobile ? .09 : .1) * shape * tail
      + y * Math.sin(bank) + door - hover * .1 * cardHeight * dome;
    return point.set(x, y * Math.cos(bank) + x * .03 - height * (mobile ? .055 : .045), z);
  }
  function draw(time) {
    frame = 0;
    if (page.hidden || reduced.matches || document.hidden) return;
    const top = section.offsetTop;
    // Warm shaders and upload textures one viewport before the cards enter view.
    if (page.scrollTop + page.clientHeight * 2 < top || page.scrollTop > top + section.offsetHeight) {
      lastTime = 0;
      return;
    }
    const target = Math.max(0, Math.min(distance, page.scrollTop - top));
    const dt = lastTime ? Math.min(64, time - lastTime) : 16;
    lastTime = time;
    current += (target - current) * (1 - Math.exp(-dt / 65));
    if (Math.abs(target - current) < .1) current = target;
    meshes.forEach((mesh, index) => {
      const cardWidth = cardWidths[index];
      const centerX = cardCenters[index] - current;
      const positions = mesh.geometry.attributes.position;
      const uv = mesh.geometry.attributes.uv;
      for (let i = 0; i < positions.count; i++) {
        surface(centerX + (uv.getX(i) - .5) * cardWidth, (uv.getY(i) - .5) * cardHeight,
          hoverStates[index].value, uv.getX(i), uv.getY(i));
        positions.setXYZ(i, point.x, point.y, point.z);
      }
      positions.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
      mesh.geometry.computeBoundingSphere();
      mesh.frustumCulled = false;

    });
    renderer.render(scene, camera);
    if (current !== target) requestDraw();
  }
  function requestDraw() { if (!frame) frame = requestAnimationFrame(draw); }
  function updateLabels() {
    if (!cardWidth || !cardHeight) return;
    meshes.forEach((mesh, index) => {
      const cardWidth = cardWidths[index];
      const canvas = document.createElement('canvas');
      const resolution = Math.min(3, 2048 / cardWidth);
      canvas.width = Math.ceil(cardWidth * resolution);
      canvas.height = Math.ceil(cardHeight * resolution);
      const ctx = canvas.getContext('2d');
      ctx.scale(resolution, resolution);
      const style = getComputedStyle(cards[index].querySelector('span'));
      const text = cards[index].textContent.trim();
      let fontSize = parseFloat(style.fontSize);
      ctx.font = `${style.fontWeight} ${fontSize}px ${style.fontFamily}`;
      const available = cardWidth * .92;
      if (ctx.measureText(text).width > available) {
        fontSize *= available / ctx.measureText(text).width;
        ctx.font = `${style.fontWeight} ${fontSize}px ${style.fontFamily}`;
      }
      ctx.fillStyle = '#fff';
      ctx.textBaseline = 'bottom';
      ctx.fillText(text, cardWidth * .04, cardHeight * .91);
      const texture = new THREE.CanvasTexture(canvas);
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      mesh.material.uniforms.label.value?.dispose();
      mesh.material.uniforms.label.value = texture;
    });
    requestDraw();
  }
  function resize() {
    if (page.hidden) return;
    section.classList.toggle('is-curved', !reduced.matches);
    if (reduced.matches) {
      section.style.height = '';
      renderer.domElement.hidden = true;
      cards.forEach(card => { card.style.transform = ''; card.style.visibility = ''; });
      return;
    }
    renderer.domElement.hidden = false;
    width = stage.clientWidth; height = stage.clientHeight;
    const rem = Math.max(5, Math.min(20, 10 * width / (width > 767 ? 1500 : 390)));
    cardHeight = width > 767 ? Math.min(height * .435, rem * 55) : Math.min(380, height * .4);
    gap = rem;
    cardRatios.forEach((ratio, index) => {
      cardWidths[index] = cardHeight * ratio;
      cardCenters[index] = index === 0 ? 0 : cardCenters[index - 1]
        + cardWidths[index - 1] * .5 + gap + cardWidths[index] * .5;
    });
    cardWidth = cardWidths[0];
    meshes.forEach((mesh, index) => {
      mesh.material.uniforms.size.value.set(cardWidths[index], cardHeight);
      mesh.material.uniforms.radius.value = rem * (width > 767 ? 2 : 1.5);
    });
    updateLabels();
    camera.aspect = width / height;
    camera.position.z = height / (2 * Math.tan(75 * Math.PI / 360));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // Align the first curved card's visible left edge with the WEB heading.
    const inset = section.querySelector('h2').getBoundingClientRect().left
      - stage.getBoundingClientRect().left;
    let startLeft = -width, startRight = width;
    for (let iteration = 0; iteration < 32; iteration++) {
      const center = (startLeft + startRight) * .5;
      let projectedLeft = Infinity;
      for (let row = 0; row <= 8; row++) {
        surface(center - cardWidth * .5, (row / 8 - .5) * cardHeight).project(camera);
        projectedLeft = Math.min(projectedLeft, (point.x + 1) * width * .5);
      }
      if (projectedLeft < inset) startLeft = center;
      else startRight = center;
    }
    const startCenter = (startLeft + startRight) * .5;
    cardCenters.forEach((center, index) => { cardCenters[index] = center + startCenter; });
    // End at the visible right edge, accounting for the curved perspective.
    let left = 0, right = width * 2;
    for (let iteration = 0; iteration < 32; iteration++) {
      const x = (left + right) * .5;
      let projectedRight = -Infinity;
      for (let row = 0; row <= 8; row++) {
        surface(x, (row / 8 - .5) * cardHeight).project(camera);
        projectedRight = Math.max(projectedRight, (point.x + 1) * width * .5);
      }
      if (projectedRight < width - gap) left = x;
      else right = x;
    }
    const last = cards.length - 1;
    distance = Math.max(0, cardCenters[last] + cardWidths[last] * .5 - (left + right) * .5);
    section.style.height = `${height + distance}px`;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    current = Math.max(0, Math.min(distance, page.scrollTop - section.offsetTop));
    requestDraw();
  }
  page.addEventListener('scroll', () => { setHovered(-1); updateLinkCursor(false); requestDraw(); }, { passive: true });
  stage.addEventListener('pointermove', pickCard);
  stage.addEventListener('pointerleave', () => { setHovered(-1); updateLinkCursor(false); });
  window.addEventListener('resize', resize);
  window.addEventListener('hashchange', () => requestAnimationFrame(resize));
  reduced.addEventListener('change', resize);
  document.addEventListener('visibilitychange', requestDraw);
  stage.addEventListener('keydown', event => {
    if (reduced.matches || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    page.scrollTo({ top: section.offsetTop + Math.max(0, Math.min(distance,
      page.scrollTop - section.offsetTop + (event.key === 'ArrowRight' ? 1 : -1) * cardWidth)), behavior: 'smooth' });
  });
  let drag;
  cards.forEach((card, index) => card.querySelector('a')?.addEventListener('focus', () => {
    if (reduced.matches) return;
    page.scrollTo({ top: section.offsetTop + Math.min(distance, cardCenters[index] - cardCenters[0]), behavior: 'instant' });
    requestDraw();
  }));
  stage.addEventListener('pointerdown', event => {
    if (reduced.matches || event.button !== 0 || event.target.closest('a')) return;
    setHovered(-1);
    drag = { x: event.clientX, y: event.clientY, scroll: page.scrollTop, index: cardAt(event), moved: false };
    updateLinkCursor(false);
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('is-dragging');
  });
  stage.addEventListener('pointermove', event => {
    if (!drag) return;
    if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 8) drag.moved = true;
    if (!drag.moved || event.pointerType === 'touch') return;
    page.scrollTo({ top: Math.max(section.offsetTop, Math.min(section.offsetTop + distance,
      drag.scroll + drag.x - event.clientX)), behavior: 'instant' });
  });
  const stopDrag = () => { drag = null; stage.classList.remove('is-dragging'); };
  stage.addEventListener('pointerup', event => {
    const press = drag;
    stopDrag();
    if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    if (press && !press.moved && Math.hypot(event.clientX - press.x, event.clientY - press.y) <= 8
      && Math.abs(page.scrollTop - press.scroll) < 8 && press.index === cardAt(event)) {
      cards[press.index]?.querySelector('a')?.click();
    }
  });
  stage.addEventListener('pointercancel', stopDrag);
  document.fonts.ready.then(updateLabels);
  document.fonts.addEventListener("loadingdone", updateLabels);
  resize();
}
