const gap = 4;
const margin = 8;

/** Pin a popover under its trigger, flipping above and clamping to the viewport. */
export function placePopover(trigger: HTMLElement, panel: HTMLElement): void {
  const rect = trigger.getBoundingClientRect();
  const box = panel.getBoundingClientRect();
  const width = box.width || 192;
  const height = box.height || 40;
  const below = window.innerHeight - rect.bottom;
  const top = below < height + gap && rect.top > below
    ? Math.max(margin, rect.top - height - gap)
    : rect.bottom + gap;
  const left = Math.max(margin, Math.min(rect.left, window.innerWidth - width - margin));
  panel.style.top = `${top}px`;
  panel.style.left = `${left}px`;
}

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
