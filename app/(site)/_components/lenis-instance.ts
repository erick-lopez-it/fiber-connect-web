import type Lenis from "lenis";

let activeLenis: Lenis | null = null;

export function getLenis(): Lenis | null {
  return activeLenis;
}

export function setLenis(instance: Lenis | null): void {
  activeLenis = instance;
}
