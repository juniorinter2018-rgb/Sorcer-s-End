// js/entities/MagicBookDrop.js

import { PhysicsEntity } from './physicsEntity.js';
import { MAGICS_DB } from '../config/magics.js';

export class MagicBookDrop extends PhysicsEntity {
    constructor(x, y, magicId) {
        super(x, y, 40, 40);

        this.type = 'magic_book_drop';
        this.magicId = magicId;
        this.magicData = MAGICS_DB[magicId];

        this.vy = -300;
        this.markedForDeletion = false;

        this.timer = 0;
        this.pickupDelay = 500;

        this.image = new Image();
        this.image.src = this.magicData.dropImage || 'img/drops/tome_of_homing.png';
    }

    update(deltaTime, collidables) {
        this.timer += deltaTime * 1000;
        this.applyPhysics(deltaTime, collidables);
    }

    collect(player) {
        if (this.timer < this.pickupDelay) return;

        // --- SOM DE APANHAR LIVRO ADICIONADO ---
        player.scene.game.audioManager.playSoundEffect('audio/magicbook_pickup.wav', 0.8);

        // Equipa a nova magia
        player.equipMagic(this.magicId);
        console.log(`Magia "${this.magicData.name}" equipada.`);

        this.markedForDeletion = true;
    }

    draw(ctx) {
        if (!this.image.complete || this.image.naturalWidth === 0) return;

        ctx.save();
        ctx.shadowColor = '#8a2be2'; // Sombra roxa para magias
        ctx.shadowBlur = 10;
        ctx.drawImage(this.image, this.x, this.y, this.w, this.h);
        ctx.restore();
    }
}