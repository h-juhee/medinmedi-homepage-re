export const fragmentShader = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uImage;
uniform sampler2D uGlyphs;
uniform float uGlyphCount;
uniform vec2 planeSize;
uniform vec2 imgSize;
uniform float uProgress;
uniform float uCellScale;

float cellOrder(vec2 index) {
  return fract(sin(index.x * 41.37 + index.y * 117.19 + 9.23) * 18273.43);
}

void main() {
  float frameAspect = planeSize.x / planeSize.y;
  float imageAspect = imgSize.x / imgSize.y;
  vec2 cover = vec2(min(frameAspect / imageAspect, 1.0), min(imageAspect / frameAspect, 1.0));
  vec2 imageUv = .5 + (vUv - .5) * cover;
  vec4 original = texture2D(uImage, imageUv);

  vec2 grid = vUv * planeSize * uCellScale / vec2(22.5, 28.125);
  vec2 index = floor(grid);
  vec2 glyphUv = vec2((mod(index.x, uGlyphCount) + fract(grid.x)) / uGlyphCount, fract(grid.y));
  float glyph = texture2D(uGlyphs, glyphUv).a;
  float order = cellOrder(index);
  float luminance = dot(original.rgb, vec3(.2126, .7152, .0722));
  float strength = (.22 + .55 * luminance) * (.65 + .35 * order);
  float cleared = smoothstep(order * .72, order * .72 + .28, clamp(uProgress, 0.0, 1.0));
  vec3 background = mix(vec3(.055, .075, .06), original.rgb, smoothstep(0.0, 1.0, uProgress));
  vec3 result = mix(background, vec3(.055, .075, .06) + vec3(strength), glyph * (1.0 - cleared));
  gl_FragColor = vec4(result, 1.0);
}
`;
