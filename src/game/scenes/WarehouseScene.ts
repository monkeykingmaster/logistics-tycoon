import Phaser from 'phaser';

export class WarehouseScene extends Phaser.Scene {
  constructor() {
    super('WarehouseScene');
  }

  create() {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#FAF4E8');
    this.add
      .text(width / 2, height / 2, 'Склад (заглушка)', {
        fontFamily: 'Manrope, sans-serif',
        fontSize: '32px',
        color: '#2B4570',
      })
      .setOrigin(0.5);
  }
}
