import Phaser from 'phaser';

const TILE_W = 64;
const TILE_H = 32;
const GRID = 10;

/**
 * Placeholder gameplay scene. Real warehouse/map rendering lands in Prompt 2.
 * Right now just a calm cream isometric grid + a wandering truck emoji to
 * hint at life beneath the HUD.
 */
export class GameScene extends Phaser.Scene {
  private grid!: Phaser.GameObjects.Graphics;
  private label!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private truck!: Phaser.GameObjects.Text;
  private t = 0;

  constructor() {
    super('GameScene');
  }

  create() {
    this.cameras.main.setBackgroundColor('#FAF4E8');

    this.grid = this.add.graphics();
    this.drawGrid();

    const { width, height } = this.scale;

    this.label = this.add
      .text(width / 2, height / 2 - 16, 'Москва, главный офис', {
        fontFamily: 'Manrope, system-ui, sans-serif',
        fontSize: '34px',
        color: '#2B4570',
        fontStyle: '700',
      })
      .setOrigin(0.5);

    this.hint = this.add
      .text(width / 2, height / 2 + 24, 'Здесь будет ваш склад (Промпт 2)', {
        fontFamily: 'Manrope, system-ui, sans-serif',
        fontSize: '15px',
        color: '#2B4570',
      })
      .setOrigin(0.5)
      .setAlpha(0.6);

    this.truck = this.add
      .text(60, height - 80, '🚚', {
        fontSize: '40px',
      })
      .setOrigin(0.5);

    this.scale.on('resize', this.handleResize, this);
  }

  override update(_time: number, delta: number) {
    this.t += delta / 1000;
    const { width, height } = this.scale;
    const baseX = width * 0.15;
    const baseY = height * 0.7;
    const amp = Math.min(width * 0.7, 600);
    this.truck.x = baseX + (Math.sin(this.t * 0.4) * 0.5 + 0.5) * amp;
    this.truck.y = baseY + Math.cos(this.t * 0.6) * 18;
  }

  private drawGrid() {
    const { width, height } = this.scale;
    const cx = width / 2;
    const cy = height / 2;
    const offset = (GRID * TILE_W) / 4;

    this.grid.clear();
    this.grid.lineStyle(1, 0x2b4570, 0.12);

    for (let row = 0; row < GRID; row++) {
      for (let col = 0; col < GRID; col++) {
        const isoX = cx + (col - row) * (TILE_W / 2);
        const isoY = cy + (col + row) * (TILE_H / 2) - offset;
        this.grid.strokePoints(
          [
            { x: isoX, y: isoY - TILE_H / 2 },
            { x: isoX + TILE_W / 2, y: isoY },
            { x: isoX, y: isoY + TILE_H / 2 },
            { x: isoX - TILE_W / 2, y: isoY },
            { x: isoX, y: isoY - TILE_H / 2 },
          ],
          true,
        );
      }
    }
  }

  private handleResize(gameSize: Phaser.Structs.Size) {
    const { width, height } = gameSize;
    this.label.setPosition(width / 2, height / 2 - 16);
    this.hint.setPosition(width / 2, height / 2 + 24);
    this.drawGrid();
  }
}
