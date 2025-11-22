// js/entities/items/ConsumableDrop.js

import { PhysicsEntity } from '../physicsEntity.js';
import { CONSUMABLES_DB } from '../../config/consumables.js';

export class ConsumableDrop extends PhysicsEntity {
    constructor(x, y, consumableId) {
        super(x, y, 28, 28);

        this.type = 'consumable_drop';
        this.consumableId = consumableId;
        this.consumableData = CONSUMABLES_DB[consumableId];

        this.vy = -250; // Salta um pouco para cima
        this.markedForDeletion = false;

        this.timer = 0;
        this.pickupDelay = 500; // O item não pode ser apanhado por 0.5 segundos

        this.image = new Image();
        this.image.src = this.consumableData.image || 'img/itens.png';
    }

    update(deltaTime, collidables) {
        this.timer += deltaTime * 1000;
        this.applyPhysics(deltaTime, collidables);
    }

    collect(player) {
        if (this.timer < this.pickupDelay) return;

        // --- VOLUME AUMENTADO AQUI ---
        player.scene.game.audioManager.playSoundEffect('audio/potion_pickup.wav', 0.9);

        if (this.consumableData.applyEffect) {
            this.consumableData.applyEffect(player);
        }
        this.markedForDeletion = true;
    }

    draw(ctx) {
        if (!this.image.complete || this.image.naturalWidth === 0) return;

        ctx.save();
        ctx.shadowColor = '#FFFFFF';
        ctx.shadowBlur = 10;
        ctx.drawImage(this.image, this.x, this.y, this.w, this.h);
        ctx.restore();
    }
}