// js/entities/items/DamageOrb.js

import { PhysicsEntity } from '../physicsEntity.js';

export class DamageOrb extends PhysicsEntity {
    constructor(x, y) {
        super(x, y, 20, 20);
        this.type = 'consumable_drop'; // Alterado para ser consistente com outros orbes
        this.vy = -200;
        this.markedForDeletion = false;
        this.lifeSpan = 8000; // Desaparece após 8 segundos
        this.timer = 0;
        
        // Adicionado atraso de recolha para garantir que o item aparece
        this.pickupDelay = 500; // 0.5 segundos
    }

    // --- CORREÇÃO APLICADA AQUI ---
    // A assinatura foi corrigida para (deltaTime, collidables), igual aos outros itens.
    update(deltaTime, collidables) {
        this.applyPhysics(deltaTime, collidables);
        this.timer += deltaTime * 1000;
        if (this.timer > this.lifeSpan) {
            this.markedForDeletion = true;
        }
    }

    collect(player) {
        // Adicionada a verificação do atraso de recolha
        if (this.timer < this.pickupDelay) return;
        
        player.applyTemporaryDamageBuff(0.05, 10000); // +5% de dano por 10 segundos
        this.markedForDeletion = true;
    }

    draw(ctx) {
        ctx.save();
        ctx.fillStyle = '#FF4500'; // Laranja avermelhado
        ctx.shadowColor = 'red';
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(this.x + this.w / 2, this.y + this.h / 2, this.w / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}