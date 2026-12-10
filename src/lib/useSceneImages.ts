import { useEffect, useState } from 'react';
import { loadStockImage } from './images';
import type { Project, Scene } from './types';

export type ImageStatus = NonNullable<Scene['imageStatus']>;

export interface ImageSourceInfo {
  kind: 'stock' | 'upload';
  credit?: string;
  creditUrl?: string;
  license?: string;
}

export interface SceneImages {
  images: Map<string, HTMLImageElement>;
  statuses: Record<string, ImageStatus>;
  sources: Record<string, ImageSourceInfo>;
  ready: boolean;
}

function sceneSignature(scene: Scene): string {
  const source = scene.uploadId ?? (scene.uploadUrl ? 'upload' : 'none');
  return `${scene.id}:${scene.seed}:${source}:${scene.visualQuery ?? ''}:${scene.stockQuery ?? ''}`;
}

function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    if (/^https?:/i.test(url)) image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Gagal memuat visual'));
    image.src = url;
  });
}

export function useSceneImages(project: Project | null): SceneImages {
  const [images, setImages] = useState<Map<string, HTMLImageElement>>(new Map());
  const [statuses, setStatuses] = useState<Record<string, ImageStatus>>({});
  const [sources, setSources] = useState<Record<string, ImageSourceInfo>>({});
  const signature = project
    ? project.scenes.map(sceneSignature).join('|') + project.aspect
    : '';
  useEffect(() => {
    if (!project) {
      setImages(new Map());
      setStatuses({});
      setSources({});
      return;
    }
    let cancelled = false;
    const controllers: AbortController[] = [];

    setImages(new Map());
    setSources({});
    setStatuses(Object.fromEntries(project.scenes.map((scene) => [scene.id, 'loading' as const])));

    const apply = async (
      sceneId: string,
      url: string,
      source: ImageSourceInfo,
    ): Promise<boolean> => {
      try {
        const image = await loadImageElement(url);
        if (cancelled) return false;
        setImages((previous) => {
          const next = new Map(previous);
          next.set(sceneId, image);
          return next;
        });
        setStatuses((previous) => ({ ...previous, [sceneId]: 'ready' }));
        setSources((previous) => ({ ...previous, [sceneId]: source }));
        return true;
      } catch {
        return false;
      }
    };

    project.scenes.forEach((scene) => {
      const controller = new AbortController();
      controllers.push(controller);

      if (scene.uploadUrl) {
        void apply(scene.id, scene.uploadUrl, { kind: 'upload' }).then((ok) => {
          if (!ok && !cancelled) {
            setStatuses((previous) => ({ ...previous, [scene.id]: 'error' }));
          }
        });
        return;
      }

      void (async () => {
        try {
          const stock = await loadStockImage(scene, project, controller.signal);
          if (cancelled) return;
          if (stock) {
            await apply(scene.id, stock.url, {
              kind: 'stock',
              credit: stock.credit,
              creditUrl: stock.creditUrl,
              license: stock.license,
            });
            return;
          }
        } catch {
          /* stock is best-effort */
        }
        if (!cancelled) {
          setStatuses((previous) => ({ ...previous, [scene.id]: 'error' }));
        }
      })();
    });

    return () => {
      cancelled = true;
      controllers.forEach((controller) => controller.abort());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  const ready =
    project !== null &&
    project.scenes.length > 0 &&
    project.scenes.every((scene) => statuses[scene.id] === 'ready');

  return { images, statuses, sources, ready };
}
