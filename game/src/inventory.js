// Inventory: five small stacks, nothing more. Wood is the contested
// resource — fuel for the fire or food on the fire — so its count is the
// decision the player makes every minute.
export function makeInventory() {
  return { wood: 0, stone: 0, berry: 0, fish: 0, cooked: 0 };
}

export function invHas(inv, cost) {
  for (const k of Object.keys(cost)) {
    if ((inv[k] || 0) < cost[k]) return false;
  }
  return true;
}

export function invPay(inv, cost) {
  if (!invHas(inv, cost)) return false;
  for (const k of Object.keys(cost)) inv[k] -= cost[k];
  return true;
}

export function invAdd(inv, kind, n) {
  inv[kind] = (inv[kind] || 0) + n;
}

export const INV_ORDER = ['wood', 'stone', 'berry', 'fish', 'cooked'];
export const INV_LABEL = { wood: 'Kayu', stone: 'Batu', berry: 'Beri', fish: 'Ikan', cooked: 'Ikan Masak' };
