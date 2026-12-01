// RNG berseed kecil (mulberry32) untuk simulasi yang bisa diulang.
// Seed yang sama selalu menghasilkan urutan bilangan yang sama,
// jadi adegan dan replay tetap deterministik.

// Mengembalikan fungsi penghasil angka acak dalam rentang [0, 1).
// Fungsinya juga membawa metode .next yang sama, supaya pemanggil yang
// memakai gaya objek (random.next()) dan yang memanggil langsung sama-sama jalan.
export function createRandom(seed) {
  let state = seed >>> 0;
  function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  }
  nextRandom.next = nextRandom;
  return nextRandom;
}

export default createRandom;
