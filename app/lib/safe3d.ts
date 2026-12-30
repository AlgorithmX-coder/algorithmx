/**
 * 3D in a lesson is decoration. Some browsers cannot draw it (old school
 * laptops, 3D switched off by the school's IT settings), and three.js throws
 * when that happens. These helpers turn that throw into a plain "no 3D here",
 * so the lesson carries on over its flat themed background.
 */

/** Runs `make` and returns what it built, or null when the browser cannot. */
export function rendererOrNull<T>(make: () => T): T | null {
  try {
    return make();
  } catch {
    return null;
  }
}

/** Whether this browser can open the WebGL 2 context three.js needs. */
export function canShow3D(
  makeCanvas: () => HTMLCanvasElement = () => document.createElement("canvas"),
): boolean {
  const gl = rendererOrNull(() => makeCanvas().getContext("webgl2"));
  if (!gl) return false;
  // Hand the test context straight back: browsers only allow a few at once.
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return true;
}
