import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';

export interface SceneOverlayRegistry {
  setItem: (id: string, node: React.ReactNode, center: boolean) => void;
  removeItem: (id: string) => void;
  setDomElement: (id: string, el: HTMLDivElement | null) => void;
  getDomElement: (id: string) => HTMLDivElement | null;
  subscribe: (fn: () => void) => () => void;
  getSnapshot: () => Array<{ id: string; node: React.ReactNode; center: boolean }>;
}

export function createSceneOverlayRegistry(): SceneOverlayRegistry {
  const items = new Map<string, { id: string; node: React.ReactNode; center: boolean }>();
  const domElements = new Map<string, HTMLDivElement | null>();
  const listeners = new Set<() => void>();
  let snapshotCache: Array<{ id: string; node: React.ReactNode; center: boolean }> = [];

  const notify = () => {
    snapshotCache = Array.from(items.values());
    listeners.forEach((fn) => fn());
  };

  return {
    setItem: (id, node, center) => {
      items.set(id, { id, node, center });
      notify();
    },
    removeItem: (id) => {
      if (items.delete(id)) {
        domElements.delete(id);
        notify();
      }
    },
    setDomElement: (id, el) => {
      if (el) domElements.set(id, el);
      else domElements.delete(id);
    },
    getDomElement: (id) => domElements.get(id) ?? null,
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    getSnapshot: () => snapshotCache,
  };
}

export const SceneHtmlRegistryContext = createContext<SceneOverlayRegistry | null>(null);

export const SceneOverlayLayer: React.FC<{ registry: SceneOverlayRegistry }> = ({ registry }) => {
  const [items, setItems] = useState(() => registry.getSnapshot());

  useEffect(() => {
    setItems(registry.getSnapshot());
    return registry.subscribe(() => {
      setItems(registry.getSnapshot());
    });
  }, [registry]);

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {items.map((item) => (
        <div
          key={item.id}
          ref={(el) => registry.setDomElement(item.id, el)}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            opacity: 0,
            visibility: 'hidden',
            willChange: 'transform',
          }}
        >
          {item.node}
        </div>
      ))}
    </div>
  );
};

interface SceneHtmlProps {
  position?: [number, number, number];
  center?: boolean;
  distanceFactor?: number;
  zIndexRange?: [number, number];
  children: React.ReactNode;
}

/**
 * Pure THREE-side anchor that registers DOM badge content into an external sibling
 * overlay container (`SceneOverlayLayer`), avoiding R3F reconciler HTML conflicts and
 * `@react-three/drei` Html root unmount races in React 19.
 */
export const SceneHtml: React.FC<SceneHtmlProps> = ({
  position = [0, 0, 0],
  center = true,
  children,
}) => {
  const registry = useContext(SceneHtmlRegistryContext);
  const id = useId();
  const anchorRef = useRef<THREE.Group | null>(null);
  const { camera, size } = useThree();
  const worldVec = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    if (!registry) return;
    registry.setItem(id, children, center);
  }, [registry, id, children, center]);

  useEffect(() => {
    if (!registry) return;
    return () => {
      registry.removeItem(id);
    };
  }, [registry, id]);

  const hideIfNeeded = useCallback(
    (badge: HTMLDivElement) => {
      badge.style.opacity = '0';
      badge.style.visibility = 'hidden';
    },
    []
  );

  useFrame(() => {
    if (!registry) return;
    const anchor = anchorRef.current;
    const badge = registry.getDomElement(id);
    if (!anchor || !badge) return;

    anchor.getWorldPosition(worldVec);
    worldVec.project(camera);

    const outOfFrustum =
      worldVec.z > 1 ||
      worldVec.z < -1 ||
      Math.abs(worldVec.x) > 1.15 ||
      Math.abs(worldVec.y) > 1.15;

    if (outOfFrustum) {
      hideIfNeeded(badge);
      return;
    }

    const px = (worldVec.x * 0.5 + 0.5) * size.width;
    const py = (-worldVec.y * 0.5 + 0.5) * size.height;

    badge.style.opacity = '1';
    badge.style.visibility = 'visible';
    badge.style.transform = center
      ? `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%)`
      : `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
  });

  return <group ref={anchorRef} position={position} />;
};
