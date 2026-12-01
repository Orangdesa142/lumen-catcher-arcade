// Masukan pemain: keyboard + pointer, dengan flag sekali-pakai.
// Loop utama membaca arah tiap frame, lalu mengambil flag aksi
// (confirm / pause) yang terkumpul sejak pengambilan terakhir.

// Bit untuk flag aksi sekali-pakai.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

// Tombol keyboard yang kita tangani.
const LEFT_KEYS = new Set(['ArrowLeft', 'KeyA']);
const RIGHT_KEYS = new Set(['ArrowRight', 'KeyD']);
const CONFIRM_KEYS = new Set(['Space', 'Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  const held = new Set();
  let pendingActions = 0;
  let pointerX = null;
  let pointerDown = false;

  // Diisi loop utama dengan fungsi () => { left, width, ... }
  // yang dipakai untuk mengubah x pointer (piksel CSS) menjadi
  // koordinat lapangan. Awalnya belum ada.
  const input = {
    rect: null,
    direction() {
      const left = held.has('ArrowLeft') || held.has('KeyA');
      const right = held.has('ArrowRight') || held.has('KeyD');
      if (left && right) return 0;
      if (left) return -1;
      if (right) return 1;
      return 0;
    },
    pointer() {
      return pointerDown ? pointerX : null;
    },
    takeActions() {
      const actions = pendingActions;
      pendingActions = 0;
      return actions;
    },
  };

  function isHandled(code) {
    return (
      LEFT_KEYS.has(code) ||
      RIGHT_KEYS.has(code) ||
      CONFIRM_KEYS.has(code) ||
      PAUSE_KEYS.has(code)
    );
  }

  function onKeyDown(event) {
    if (!isHandled(event.code)) return;
    event.preventDefault();
    // Tombol aksi hanya dicatat sekali per tekanan (abaikan auto-repeat).
    if (event.repeat) return;
    if (CONFIRM_KEYS.has(event.code)) pendingActions |= ACTION_CONFIRM;
    if (PAUSE_KEYS.has(event.code)) pendingActions |= ACTION_PAUSE;
    held.add(event.code);
  }

  function onKeyUp(event) {
    if (!isHandled(event.code)) return;
    event.preventDefault();
    held.delete(event.code);
  }

  function onPointerDown(event) {
    pointerDown = true;
    pointerX = event.clientX;
  }

  function onPointerMove(event) {
    if (!pointerDown) return;
    pointerX = event.clientX;
  }

  function releasePointer() {
    pointerDown = false;
    pointerX = null;
  }

  function onBlur() {
    held.clear();
    releasePointer();
  }

  const source = target || (typeof window !== 'undefined' ? window : null);
  if (source && source.addEventListener) {
    source.addEventListener('keydown', onKeyDown);
    source.addEventListener('keyup', onKeyUp);
    source.addEventListener('pointerdown', onPointerDown);
    source.addEventListener('pointermove', onPointerMove);
    source.addEventListener('pointerup', releasePointer);
    source.addEventListener('pointercancel', releasePointer);
  }
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('blur', onBlur);
  }

  return input;
}

export default createInput;
