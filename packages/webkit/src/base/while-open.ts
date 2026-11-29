/** Resize and capture-phase scroll listeners that exist only while `open` is true. */
export type OverlayWatch = {
  sync: () => void;
  stop: () => void;
};

export function watchOverlay(reposition: () => void, open: () => boolean): OverlayWatch {
  let attached = false;
  const detach = () => {
    if (!attached) return;
    attached = false;
    window.removeEventListener("resize", reposition);
    window.removeEventListener("scroll", reposition, true);
  };
  return {
    sync() {
      if (open() === attached) return;
      if (!open()) {
        detach();
        return;
      }
      attached = true;
      window.addEventListener("resize", reposition);
      window.addEventListener("scroll", reposition, true);
    },
    stop: detach,
  };
}
