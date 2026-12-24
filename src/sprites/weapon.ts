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
