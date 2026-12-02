import * as THREE from "./vendor/three.module.min.js";

const section = document.querySelector(".cube-fall-section");
const stage = document.querySelector(".cube-fall-stage");
const geoSection = document.querySelector(".geo-steps");
const geoStage = document.querySelector(".geo-stage");

if (section && stage && geoSection && geoStage) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x0a2d73, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = "cube-story-canvas";
  renderer.domElement.setAttribute("aria-hidden", "true");
  Object.assign(renderer.domElement.style, {
    position: "fixed", inset: "0", zIndex: "6", pointerEvents: "none"
  });
  document.body.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -1000, 1000);
  camera.position.z = 500;
  const labels = {
    discovery: ["DENTAL", "CONTEXT"],
    strategy: ["YOUR", "DIFFERENCE"],
    structure: ["CONNECTED", "EXECUTION"],
    visibility: ["CONTINUOUS", "IMPROVEMENT"],
    brand: ["MEDI", "& MEDI"]
  };
  function faceTexture(type) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1024;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#050505";
    ctx.fillRect(0, 0, 1024, 1024);
    ctx.strokeStyle = "#303030";
    ctx.lineWidth = 5;
    ctx.strokeRect(3, 3, 1018, 1018);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let fontSize = 128;
    ctx.font = `900 ${fontSize}px Arial, sans-serif`;
    while (labels[type].some(line => ctx.measureText(line).width > 900) && fontSize > 80) {
      fontSize -= 2;
      ctx.font = `900 ${fontSize}px Arial, sans-serif`;
    }
    labels[type].forEach((line, i) => ctx.fillText(line, 512, 435 + i * 165));
    ctx.font = "400 28px Arial, sans-serif";
    ctx.fillText("MEDI & MEDI", 512, 910);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }
  const textures = Object.fromEntries(Object.keys(labels).map(key => [key, faceTexture(key)]));
  const materials = ["strategy", "visibility", "brand", "brand", "discovery", "structure"]
    .map(key => new THREE.MeshBasicMaterial({ map: textures[key], transparent: true }));
  const cube = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 1.8), materials);
  scene.add(cube);
  const copies = [...stage.querySelectorAll(".cube-story-step")];
  const mobile = matchMedia("(max-width: 900px)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = n => Math.min(1, Math.max(0, n));
  const smooth = n => { n = clamp(n); return n * n * (3 - 2 * n); };
  const mix = (a, b, n) => a + (b - a) * n;
  let width = 0, height = 0, progress = 0, lastTime = 0, previousStep = -1;

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    renderer.setSize(width, height);
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
  }
  function setCopy(index, opacity = 1, offset = 0) {
    if (previousStep !== index) {
      copies.forEach((copy, i) => {
        copy.classList.toggle("is-active", i === index);
        copy.style.opacity = "";
        copy.style.transform = "";
      });
      previousStep = index;
      stage.dataset.face = ["discovery", "strategy", "structure", "visibility"][index];
    }
    copies[index].style.opacity = String(opacity);
    copies[index].style.transform = `translateY(${offset}px)`;
  }
  function draw(time) {
    const elapsed = lastTime ? Math.min(time - lastTime, 48) : 16.67;
    lastTime = time;
    const rect = section.getBoundingClientRect();
    const stageHeight = stage.getBoundingClientRect().height;
    const target = clamp(-rect.top / Math.max(1, section.offsetHeight - stageHeight));
    progress += (target - progress) * (1 - Math.exp(-elapsed / 85));
    if (Math.abs(target - progress) < .0001) progress = target;
    const geoRect = geoStage.getBoundingClientRect();
    const geoProgress = clamp(Number(window.geoVisualProgress) || 0);
    const travel = Math.min(1, geoProgress / .94);
    const fall = clamp((geoProgress - .94) / .06);
    const grid = geoStage.querySelector(".step-grid").getBoundingClientRect();
    const first = geoStage.querySelector(".step-grid article").getBoundingClientRect();
    const radius = Math.min(90, geoRect.width * .047);
    const startX = (first.left + first.right) / 2;
    const endX = grid.right - radius * .72;
    const sourceX = mix(startX, endX, travel);
    const sourceY = grid.top + grid.height * .5 + fall * fall * (geoRect.height - (grid.top - geoRect.top + grid.height * .5) - radius * .5);
    const blend = smooth((travel - .68) / .16);
    const sourceRotation = [blend * .62 + fall * Math.PI * 2.2, blend * -.72 + fall * Math.PI * 1.65, travel * Math.PI * 7 + fall * Math.PI * 2.8];
    const storyInView = rect.top < height && rect.bottom > 0;
    cube.visible = !reducedMotion.matches && (storyInView || (!mobile.matches && geoRect.bottom > 0 && blend > 0));
    if (storyInView && !reducedMotion.matches) {
      const stageRect = stage.getBoundingClientRect();
      const entry = smooth((height - rect.top) / height);
      const turnOne = smooth((progress - .18) / .1);
      const turnTwo = smooth((progress - .40) / .1);
      const turnThree = smooth((progress - .62) / .1);
      const exit = smooth((progress - .88) / .12);
      const size = mobile.matches ? Math.min(width * .56, stageHeight * .32) : Math.min(width * .23, height * .37);
      const finalX = width * (mobile.matches ? .5 : .74);
      const finalY = stageRect.top + stageHeight * (mobile.matches ? .43 : .56);
      const fromX = mobile.matches ? finalX : sourceX;
      const fromY = mobile.matches ? rect.top - size : sourceY;
      const cx = mix(fromX, finalX, entry) + exit * size * .35;
      const cy = mix(fromY, finalY, entry) + exit * (height + size);
      cube.position.set(cx - width / 2, height / 2 - cy, 0);
      cube.scale.setScalar(mix(radius * .9, size / 1.8, entry));
      const fullTurn = Math.PI * 2;
      const targetRotation = [
        .12 + fullTurn,
        -.18 + fullTurn - (turnOne + turnTwo + turnThree) * Math.PI / 2,
        -.025 + fullTurn * 5
      ];
      const entryRotation = mobile.matches
        ? [targetRotation[0] + .3, targetRotation[1], targetRotation[2] - .18]
        : sourceRotation;
      cube.rotation.set(
        mix(entryRotation[0], targetRotation[0], entry) + exit * Math.PI * 1.5,
        mix(entryRotation[1], targetRotation[1], entry) + exit * Math.PI,
        mix(entryRotation[2], targetRotation[2], entry) + exit * Math.PI * 1.2
      );
      materials.forEach(material => { material.opacity = 1; });
      const step = turnThree >= .5 ? 3 : turnTwo >= .5 ? 2 : turnOne >= .5 ? 1 : 0;
      const transition = [turnOne, turnTwo, turnThree].find(turn => turn > 0 && turn < 1) || 0;
      const visibility = (transition ? .7 + Math.abs(transition - .5) * .6 : 1) * (1 - exit);
      setCopy(step, visibility, (1 - visibility) * 12);
      const clipTop = mobile.matches ? Math.max(0, rect.top) : 0;
      const clipBottom = Math.max(0, height - rect.bottom);
      renderer.domElement.style.clipPath = `inset(${clipTop}px 0 ${clipBottom}px 0)`;
    } else {
      cube.position.set(sourceX - width / 2, height / 2 - sourceY, 0);
      cube.scale.setScalar(radius * .9);
      cube.rotation.set(...sourceRotation);
      materials.forEach(material => { material.opacity = blend; });
      renderer.domElement.style.clipPath = "none";
      if (reducedMotion.matches) {
        copies.forEach(copy => { copy.style.opacity = ""; copy.style.transform = ""; });
      }
    }
    renderer.render(scene, camera);
    requestAnimationFrame(draw);
  }
  resize();
  window.addEventListener("resize", resize, { passive: true });
  requestAnimationFrame(draw);
}
