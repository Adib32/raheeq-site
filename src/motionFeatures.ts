// Animation features for <LazyMotion> in App.tsx. Loaded after the first paint, so the
// animation engine stays out of the main bundle (m.* components render statically until then).
export { domAnimation as default } from "motion/react";
