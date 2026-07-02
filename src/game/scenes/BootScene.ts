import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    // Russia silhouette as SVG background. Cities are positioned via the EDCP
    // projection in mapProjection.ts. We rasterize at 2× the logical world
    // size (3200×1726) so the silhouette stays crisp under camera zoom — the
    // MapScene then displays the texture at scale 0.5 to land it at the
    // world's 1600×863 footprint.
    this.load.svg('russia-map', '/assets/map/russia.svg', { width: 3200, height: 1726 });
  }

  create() {
    this.scene.start('MenuScene');
  }
}
