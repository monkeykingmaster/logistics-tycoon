import Phaser from 'phaser';

interface FloatingIcon {
  obj: Phaser.GameObjects.Text;
  baseY: number;
  speed: number;
  phase: number;
}

export class MenuScene extends Phaser.Scene {
  private title!: Phaser.GameObjects.Text;
  private subtitle!: Phaser.GameObjects.Text;
  private icons: FloatingIcon[] = [];

  constructor() {
    super('MenuScene');
  }

  create() {
    const { width, height } = this.scale;

    this.cameras.main.setBackgroundColor('#FAF4E8');

    // Заголовок
    this.title = this.add
      .text(width / 2, height * 0.32, 'LOGISTICS TYCOON', {
        fontFamily: 'Manrope, system-ui, sans-serif',
        fontSize: this.titleFontSize(width),
        color: '#FF8B3D',
        fontStyle: '800',
      })
      .setOrigin(0.5)
      .setShadow(0, 6, 'rgba(43, 69, 112, 0.18)', 12, false, true);

    // Подпись внизу
    this.subtitle = this.add
      .text(width / 2, height - 36, 'Симулятор управления цепями поставок', {
        fontFamily: 'Manrope, system-ui, sans-serif',
        fontSize: '14px',
        color: '#2B4570',
      })
      .setOrigin(0.5)
      .setAlpha(0.7);

    this.spawnFloatingIcons();

    this.scale.on('resize', this.handleResize, this);
  }

  override update(_time: number, delta: number) {
    const t = this.time.now / 1000;
    for (const icon of this.icons) {
      icon.obj.y = icon.baseY + Math.sin(t * icon.speed + icon.phase) * 16;
      icon.obj.x += (delta / 1000) * 10;
      if (icon.obj.x > this.scale.width + 40) {
        icon.obj.x = -40;
        icon.baseY = Phaser.Math.Between(80, this.scale.height - 120);
      }
    }
  }

  private titleFontSize(width: number): string {
    const size = Phaser.Math.Clamp(Math.floor(width / 12), 48, 110);
    return `${size}px`;
  }

  private spawnFloatingIcons() {
    const glyphs = ['🚚', '📦', '🏭', '🛣️', '⚓', '✈️'];
    for (let i = 0; i < 14; i++) {
      const glyph = glyphs[i % glyphs.length] ?? '📦';
      const x = Phaser.Math.Between(0, this.scale.width);
      const y = Phaser.Math.Between(80, this.scale.height - 120);
      const obj = this.add
        .text(x, y, glyph, {
          fontSize: `${Phaser.Math.Between(28, 56)}px`,
        })
        .setAlpha(0.18)
        .setOrigin(0.5);
      this.icons.push({
        obj,
        baseY: y,
        speed: Phaser.Math.FloatBetween(0.4, 1.2),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }
  }

  private handleResize(gameSize: Phaser.Structs.Size) {
    const { width, height } = gameSize;
    this.title.setPosition(width / 2, height * 0.32);
    this.title.setFontSize(this.titleFontSize(width));
    this.subtitle.setPosition(width / 2, height - 36);
  }
}
