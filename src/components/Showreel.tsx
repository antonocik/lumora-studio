import { useEffect, useMemo, useRef } from 'react';
import { styleById } from '../lib/director';
import { loadStockImage } from '../lib/images';
import { drawFrame } from '../lib/render';
import type { Move, Project, Scene, StyleId } from '../lib/types';

interface ReelItem {
  styleId: StyleId;
  title: string;
  caption: string;
  prompt: string;
  stockQuery: string;
  move: Move;
}

const REEL: ReelItem[] = [
  {
    styleId: 'cinematic',
    title: 'Cahaya',
    caption: 'Semua dimulai dari cahaya.',
    prompt: 'lone figure walking through a quiet old town at dawn, warm window light, 35mm anamorphic, deep shadows',
    stockQuery: 'Prague old town dawn',
    move: 'push-in',
  },
  {
    styleId: 'pixar',
    title: 'Terbuka',
    caption: 'Lalu dunia membuka pintunya.',
    prompt: 'stylised 3d animated hero standing on a hill above a vast valley, dramatic clouds, petals in the wind',
    stockQuery: 'cherry blossom Japan',
    move: 'pan-right',
  },
  {
    styleId: 'shinkai',
    title: 'Langit',
    caption: 'Dan kita mengejar langit.',
    prompt: 'two friends on a rooftop beneath a luminous twilight sky, city lights below, lens flare, emotional twilight film',
    stockQuery: 'sunset sky city',
    move: 'tilt-up',
  },
  {
    styleId: 'retro',
    title: 'Rumah',
    caption: 'Sampai rumah menemukan kita.',
    prompt: 'warm 1970s family home at golden hour, porch light on, nostalgic Kodachrome film still, soft halation',
    stockQuery: 'Joglo house',
    move: 'pull-out',
  },
];

const REEL_DURATION = 4.8;

function makeReelProject(item: ReelItem, index: number): Project {
  const style = styleById(item.styleId);
  const scene: Scene = {
    id: `reel-scene-${index}`,
    title: item.title,
    caption: item.caption,
    prompt: `${item.prompt}, ${style.prompt}, no text, no watermark`,
    duration: REEL_DURATION,
    shot: 'wide',
    move: item.move,
    seed: 742000 + index * 911,
    imageStatus: 'idle',
    stockQuery: item.stockQuery,
  };
  return {
    id: `reel-${index}`,
    name: 'Showreel',
    brief: 'film pendek tentang pulang',
    genre: 'drama',
    styleId: item.styleId,
    aspect: '16:9',
    mood: 'warm',
    lang: 'id',
    target: 20,
    seedBase: 742000,
    scenes: [scene],
    createdAt: 0,
    updatedAt: 0,
  };
}

export default function Showreel() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<Map<string, CanvasImageSource>>(new Map());
  const projects = useMemo(() => REEL.map(makeReelProject), []);

  useEffect(() => {
    const controllers = projects.map(() => new AbortController());
    const urls: string[] = [];
    let cancelled = false;

    projects.forEach((project, index) => {
      loadStockImage(project.scenes[0], project, controllers[index].signal)
        .then((stock) => {
          if (cancelled || !stock) return;
          const image = new Image();
          image.crossOrigin = 'anonymous';
          image.onload = () => imagesRef.current.set(project.scenes[0].id, image);
          image.src = stock.url;
        })
        .catch(() => undefined);
    });

    return () => {
      cancelled = true;
      controllers.forEach((controller) => controller.abort());
      imagesRef.current.clear();
    };
  }, [projects]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const startedAt = performance.now();
    let frame = 0;

    const render = (now: number) => {
      const elapsed = Math.max(0, (now - startedAt) / 1000);
      const index = reduceMotion ? 0 : Math.floor(elapsed / REEL_DURATION) % projects.length;
      const local = reduceMotion ? 1.6 : elapsed % REEL_DURATION;
      drawFrame(ctx, projects[index], imagesRef.current, local, { watermark: true, time: elapsed });
      if (!reduceMotion) frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frame);
  }, [projects]);

  return (
    <div className="reel-card rise" style={{ ['--d' as string]: '0.25s' }}>
      <div className="reel-top">
        <span className="reel-live">
          <span className="reel-dot" /> Pratinjau langsung
        </span>
        <span className="reel-title">LUMORA SHOWREEL · 04 GAYA</span>
        <span className="reel-time">00:19</span>
      </div>
      <div className="reel-canvas-wrap">
        <canvas ref={canvasRef} width={1280} height={720} aria-label="Pratinjau film yang dirender langsung di browser" />
        <div className="reel-corner reel-corner-tl" />
        <div className="reel-corner reel-corner-tr" />
        <div className="reel-corner reel-corner-bl" />
        <div className="reel-corner reel-corner-br" />
        <div className="reel-caption">
          <span className="mono">Brief</span>
          <span className="reel-brief">“film pendek tentang pulang”</span>
        </div>
      </div>
      <div className="reel-foot">
        <span>Dari brief ke 6 adegan · dalam hitungan detik</span>
        <span className="reel-foot-note">
          <span className="reel-dot" /> dirender di perangkatmu
        </span>
      </div>
    </div>
  );
}
