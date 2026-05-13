import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    // Заглушка: загрузка ассетов будет добавлена в следующих промптах.
  }

  create() {
    this.scene.start('MenuScene');
  }
}
