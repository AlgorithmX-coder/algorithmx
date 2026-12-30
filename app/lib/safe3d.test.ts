import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { canShow3D, rendererOrNull } from "./safe3d";

/** A canvas in a browser that cannot draw 3D: every context comes back null. */
const canvasWithout3D = () =>
  ({
    addEventListener() {},
    removeEventListener() {},
    setAttribute() {},
    style: {},
    getContext: () => null,
  }) as unknown as HTMLCanvasElement;

afterEach(() => vi.restoreAllMocks());

describe("lessons without 3D", () => {
  it("three.js really does throw without 3D, and rendererOrNull turns that into null", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const make = () => new THREE.WebGLRenderer({ canvas: canvasWithout3D() });
    expect(make).toThrow(/WebGL context/);
    expect(rendererOrNull(make)).toBeNull();
  });

  it("hands back what was built when 3D works", () => {
    const renderer = { ok: true };
    expect(rendererOrNull(() => renderer)).toBe(renderer);
  });

  it("canShow3D says no when the context is missing or refused", () => {
    expect(canShow3D(canvasWithout3D)).toBe(false);
    expect(
      canShow3D(() => ({ getContext: () => { throw new Error("blocked"); } }) as unknown as HTMLCanvasElement),
    ).toBe(false);
  });

  it("canShow3D says yes when 3D works, and gives the test context back", () => {
    const loseContext = vi.fn();
    const canvas = { getContext: () => ({ getExtension: () => ({ loseContext }) }) } as unknown as HTMLCanvasElement;
    expect(canShow3D(() => canvas)).toBe(true);
    expect(loseContext).toHaveBeenCalledOnce();
  });

  it("the Heroes 3D pieces go through the guards", () => {
    const src = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
    expect(src("app/components/game/LessonArena3D.tsx")).toMatch(/rendererOrNull\(\s*\(\) =>\s*new THREE\.WebGLRenderer/);
    expect(src("app/components/BossEnergyCore.tsx")).toContain("canShow3D");
  });
});
