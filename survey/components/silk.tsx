'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { OGLRenderingContext } from 'ogl';

export interface SilkProps {
  speed?: number;
  scale?: number;
  color?: string;
  noiseIntensity?: number;
  rotation?: number;
  className?: string;
}

function hexToNormalizedRGB(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [r, g, b];
}

function subscribeReducedMotion(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  mediaQuery.addEventListener('change', callback);
  return () => mediaQuery.removeEventListener('change', callback);
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getReducedMotionServerSnapshot(): boolean {
  return false;
}

const VERT = /* glsl */ `
attribute vec2 position;
attribute vec2 uv;
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;

uniform float uTime;
uniform vec3  uColor;
uniform float uSpeed;
uniform float uScale;
uniform float uRotation;
uniform float uNoiseIntensity;

const float e = 2.71828182845904523536;

float noise(vec2 texCoord) {
  float G = e;
  vec2  r = (G * sin(G * texCoord));
  return fract(r.x * r.y * (1.0 + texCoord.x));
}

vec2 rotateUvs(vec2 uv, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  mat2  rot = mat2(c, -s, s, c);
  return rot * uv;
}

void main() {
  float rnd        = noise(gl_FragCoord.xy);
  vec2  uv         = rotateUvs(vUv * uScale, uRotation);
  vec2  tex        = uv * uScale;
  float tOffset    = uSpeed * uTime;

  tex.y += 0.03 * sin(8.0 * tex.x - tOffset);

  float pattern = 0.6 +
                  0.4 * sin(5.0 * (tex.x + tex.y +
                                   cos(3.0 * tex.x + 5.0 * tex.y) +
                                   0.02 * tOffset) +
                           sin(20.0 * (tex.x + tex.y - 0.1 * tOffset)));

  vec4 col = vec4(uColor, 1.0) * vec4(pattern) - rnd / 15.0 * uNoiseIntensity;
  col.a = 1.0;
  gl_FragColor = col;
}
`;

export default function Silk({
  speed = 0.5,
  scale = 1,
  color = '#ECEAE4',
  noiseIntensity = 1.5,
  rotation = 0,
  className,
}: SilkProps) {
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const programRef = useRef<InstanceType<typeof import('ogl').Program> | null>(null);
  const rendererRef = useRef<InstanceType<typeof import('ogl').Renderer> | null>(null);
  const glRef = useRef<OGLRenderingContext | null>(null);
  const colorRef = useRef(color);

  useEffect(() => {
    colorRef.current = color;
    if (programRef.current && glRef.current) {
      const [r, g, b] = hexToNormalizedRGB(color);
      programRef.current.uniforms.uColor.value = [r, g, b];
      glRef.current.clearColor(r, g, b, 1);
    }
  }, [color]);

  useEffect(() => {
    if (prefersReducedMotion) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let contextLost = false;
    let ro: ResizeObserver | null = null;
    let resizeHandler: (() => void) | null = null;
    let visibilityHandler: (() => void) | null = null;
    let contextLostHandler: ((e: Event) => void) | null = null;
    let contextRestoredHandler: (() => void) | null = null;

    const initialColor = colorRef.current;
    const [r, g, b] = hexToNormalizedRGB(initialColor);

    import('ogl').then(({ Renderer, Program, Mesh, Triangle }) => {
      if (disposed) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const renderer = new Renderer({ canvas, alpha: false, antialias: true, dpr });
      rendererRef.current = renderer;
      const gl = renderer.gl;
      glRef.current = gl;
      gl.clearColor(r, g, b, 1);

      const resize = () => {
        if (disposed || contextLost) return;
        const parent = canvas.parentElement;
        const width = parent ? parent.clientWidth : window.innerWidth;
        const height = parent ? parent.clientHeight : window.innerHeight;

        renderer.setSize(width, height);
        canvas.style.width = '100%';
        canvas.style.height = '100%';
      };
      resizeHandler = resize;

      const program = new Program(gl, {
        vertex: VERT,
        fragment: FRAG,
        uniforms: {
          uTime: { value: 0 },
          uSpeed: { value: speed },
          uScale: { value: scale },
          uColor: { value: [r, g, b] },
          uNoiseIntensity: { value: noiseIntensity },
          uRotation: { value: rotation },
        },
      });
      programRef.current = program;

      resize();

      const parent = canvas.parentElement;
      if (parent) {
        ro = new ResizeObserver(resize);
        ro.observe(parent);
      } else {
        window.addEventListener('resize', resize);
      }

      const geo = new Triangle(gl);
      const mesh = new Mesh(gl, { geometry: geo, program });

      let elapsedTime = 0;
      let lastTimestamp = performance.now();

      const loop = (now: number) => {
        if (disposed || contextLost || document.hidden) {
          rafRef.current = 0;
          return;
        }
        const dt = Math.min(now - lastTimestamp, 100) * 0.0004;
        lastTimestamp = now;
        elapsedTime += dt;
        program.uniforms.uTime.value = elapsedTime;
        renderer.render({ scene: mesh });
        rafRef.current = requestAnimationFrame(loop);
      };

      const startLoop = () => {
        if (disposed || contextLost || document.hidden || rafRef.current) return;
        lastTimestamp = performance.now();
        rafRef.current = requestAnimationFrame(loop);
      };

      const stopLoop = () => {
        if (rafRef.current) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = 0;
        }
      };

      visibilityHandler = () => {
        if (document.hidden) {
          stopLoop();
        } else {
          startLoop();
        }
      };
      document.addEventListener('visibilitychange', visibilityHandler);

      contextLostHandler = (event: Event) => {
        event.preventDefault();
        contextLost = true;
        stopLoop();
      };
      contextRestoredHandler = () => {
        contextLost = false;
        resize();
        startLoop();
      };
      canvas.addEventListener('webglcontextlost', contextLostHandler);
      canvas.addEventListener('webglcontextrestored', contextRestoredHandler);

      // Paint initial frame synchronously, then start RAF if tab is active
      renderer.render({ scene: mesh });
      if (!document.hidden) {
        startLoop();
      }
    });

    return () => {
      disposed = true;
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      if (visibilityHandler) {
        document.removeEventListener('visibilitychange', visibilityHandler);
      }
      if (contextLostHandler) {
        canvas.removeEventListener('webglcontextlost', contextLostHandler);
      }
      if (contextRestoredHandler) {
        canvas.removeEventListener('webglcontextrestored', contextRestoredHandler);
      }
      if (ro) {
        ro.disconnect();
      }
      if (resizeHandler) {
        window.removeEventListener('resize', resizeHandler);
      }
      if (glRef.current) {
        glRef.current.getExtension('WEBGL_lose_context')?.loseContext();
      }
      programRef.current = null;
      rendererRef.current = null;
      glRef.current = null;
    };
  }, [prefersReducedMotion, speed, scale, noiseIntensity, rotation]);

  if (prefersReducedMotion) {
    return (
      <div
        aria-hidden="true"
        className={className}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          backgroundColor: color,
        }}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{
        display: 'block',
        width: '100%',
        height: '100%',
        position: 'absolute',
        inset: 0,
        backgroundColor: color,
      }}
    />
  );
}
