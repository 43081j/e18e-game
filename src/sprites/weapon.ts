// Offsets are relative to the player centre before mirroring and walking bob.
export interface WeaponPose {
  left: number;
  top: number;
  muzzleX: number;
  muzzleY: number;
  rows: string[];
}

export type WeaponSprites = Record<
  'right' | 'down' | 'up' | 'downRight' | 'upRight',
  WeaponPose
>;

export function weaponPose(
  sprites: WeaponSprites,
  { x, y }: { x: number; y: number },
): WeaponPose {
  if (!y) return sprites.right;
  if (y < 0) return x ? sprites.upRight : sprites.up;
  return x ? sprites.downRight : sprites.down;
}
