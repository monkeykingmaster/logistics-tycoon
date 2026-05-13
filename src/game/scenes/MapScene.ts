import Phaser from 'phaser';

export class MapScene extends Phaser.Scene {
  constructor() {
    super('MapScene');
  }

  create() {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#FAF4E8');
    this.add
      .text(width / 2, height / 2, 'Карта России (заглушка)', {
        fontFamily: 'Manrope, sans-serif',
        fontSize: '32px',
        color: '#2B4570',
      })
      .setOrigin(0.5);
  }
}
