import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    // Russia background for MapScene. Phaser rasterizes SVG at load time.
    this.load.svg('russia-map', '/assets/map/russia.svg', { width: 1600, height: 700 });
  }

  create() {
    this.scene.start('MenuScene');
  }
}
