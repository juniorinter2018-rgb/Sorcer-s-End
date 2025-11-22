// js/entities/items.js

import { PhysicsEntity } from './physicsEntity.js';
import { ITEMS_DB } from '../config/items.js'; // Importa a base de dados de itens

export class ItemDrop extends PhysicsEntity {
    constructor(x, y, itemId) {
        super(x, y, 32, 32);

        this.type = 'item_drop';
        this.itemId = itemId;
        this.itemData = ITEMS_DB[itemId];

        this.vy = -300;
        this.markedForDeletion = false;

        this.timer = 0;
        this.pickupDelay = 500;

        this.image = new Image();
        // --- CORREÇÃO APLICADA AQUI ---
        // Forçamos o item a usar sempre a imagem genérica 'itens.png' quando dropado no mundo,
        // ignorando a imagem específica definida no config/items.js.
        this.image.src = 'img/itens.png';
    }

    update(deltaTime, collidables) {
        this.timer += deltaTime * 1000;
        this.applyPhysics(deltaTime, collidables);
    }

    collect(player) {
        if (this.timer < this.pickupDelay) return;

        if (!player.stats.bag.includes(this.itemId)) {
            player.stats.bag.push(this.itemId);
            console.log(`Item "${this.itemData.name}" adicionado à bolsa.`);
        }
        
        player.activateItem(this.itemId);

        this.markedForDeletion = true;
        
        if (!player.hasShownBagTutorial) {
            player.scene.game.uiManager.toggleInventory();
            player.hasShownBagTutorial = true;
        }
    }

    draw(ctx) {
        if (!this.image.complete || this.image.naturalWidth === 0) return;

        ctx.save();
        ctx.shadowColor = '#ffd700';
        ctx.shadowBlur = 8;
        ctx.drawImage(this.image, this.x, this.y, this.w, this.h);
        ctx.restore();
    }
}