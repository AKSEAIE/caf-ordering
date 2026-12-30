// The address on one line, as a rider or a map search would want it. Orders from
// before the area box, and some phone orders, have no area.
export function fullAddress({ building_flat, area }: { building_flat: string; area: string | null }): string {
  return area ? `${building_flat}, ${area}` : building_flat;
}
