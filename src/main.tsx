/**
 * Standalone harness only; the host imports `./manifest` through federation.
 * It exists so `vite preview` has something to serve and the remote can build.
 */
document.getElementById("root")!.textContent = "vg_annotation_fe remote";
