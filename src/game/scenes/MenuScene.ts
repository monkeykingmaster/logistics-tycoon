import Phaser from 'phaser';

const ICON_GLYPHS = ['🚚', '📦', '🏭', '🗺️', '📊', '⚡', '🛣️', '⛽'];

interface LayerConfig {
  size: number;
  alpha: number;
  count: number;
  durationFactor: number;
}

const LAYERS: LayerConfig[] = [
  { size: 24, alpha: 0.15, count: 14, durationFactor: 10 },
  { size: 36, alpha: 0.25, count: 10, durationFactor: 6 },
  { size: 56, alpha: 0.4, count: 6, durationFactor: 3 },
];

export class MenuScene extends Phaser.Scene {
  private logo?: Phaser.GameObjects.Image;
  private tagline?: Phaser.GameObjects.Text;

  constructor() {
    super('MenuScene');
  }

  preload() {
    this.load.image('logo', '/assets/ui/logo.png');
  }

  create() {
    const { width, height } = this.scale;

    // Gradient background cream → soft orange
    const bg = this.add.graphics();
    bg.fillGradientStyle(0xfaf4e8, 0xfaf4e8, 0xffe5cc, 0xffd6b3, 1);
    bg.fillRect(0, 0, width, height);
    bg.setDepth(-100);

    // Parallax icon layers
    for (const layer of LAYERS) {
      for (let i = 0; i < layer.count; i++) {
        const glyph = ICON_GLYPHS[Phaser.Math.Between(0, ICON_GLYPHS.length - 1)] ?? '📦';
        const x = Phaser.Math.Between(0, width);
        const y = Phaser.Math.Between(0, height);
        const txt = this.add.text(x, y, glyph, { fontSize: `${layer.size}px` });
        txt.setAlpha(layer.alpha);
        txt.setDepth(-50);
        this.tweens.add({
          targets: txt,
          x: x + Phaser.Math.Between(-100, 100),
          y: y + Phaser.Math.Between(-50, 50),
          duration: Phaser.Math.Between(8000, 15000) * (LAYERS[0]?.durationFactor ?? 1) / layer.durationFactor,
          ease: 'Sine.easeInOut',
          yoyo: true,
          repeat: -1,
        });
      }
    }

    // Logo
    if (this.textures.exists('logo')) {
      const logo = this.add.image(width / 2, height * 0.32, 'logo');
      const targetWidth = Math.min(width * 0.4, 360);
      const ratio = logo.height / logo.width;
      logo.setDisplaySize(targetWidth, targetWidth * ratio);
      logo.setAlpha(0);
      logo.setScale(logo.scale * 0.9);
      this.tweens.add({
        targets: logo,
        alpha: 1,
        scaleX: logo.scaleX / 0.9,
        scaleY: logo.scaleY / 0.9,
        duration: 1200,
        ease: 'Back.easeOut',
      });
      this.tweens.add({
        targets: logo,
        y: logo.y - 8,
        duration: 3000,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
        delay: 1200,
      });
      this.logo = logo;
    }

    // Tagline
    const tagline = this.add
      .text(width / 2, height * 0.54, 'Где каждая фура — приключение', {
        fontFamily: 'Manrope, sans-serif',
        fontSize: '20px',
        color: '#2B4570',
        fontStyle: 'italic',
      })
      .setOrigin(0.5)
      .setAlpha(0);
    this.tweens.add({ targets: tagline, alpha: 0.85, duration: 1500, delay: 600 });
    this.tagline = tagline;

    this.scale.on('resize', this.handleResize, this);
  }

  private handleResize(gameSize: Phaser.Structs.Size) {
    const { width, height } = gameSize;
    if (this.logo) this.logo.setPosition(width / 2, height * 0.32);
    if (this.tagline) this.tagline.setPosition(width / 2, height * 0.54);
  }
}
