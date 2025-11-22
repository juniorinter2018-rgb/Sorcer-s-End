// js/entities/Shockwave.js

import { EntityType } from '../constants.js';

export class Shockwave {
    constructor(x, y, radius, damage) {
        this.type = EntityType.PLAYER_EFFECT;
        this.x = x;
        this.y = y;
        this.damage = damage;
        this.startRadius = 10;
        this.endRadius = radius;
        this.duration = 0.3; // Duração da expansão em segundos
        this.lifeTimer = 0;
        this.markedForDeletion = false;
        
        // --- PROPRIEDADE ADICIONADA ---
        // Guarda os inimigos já atingidos para não causar dano múltiplo.
        this.enemiesHit = new Set();
    }

    update(deltaTime) {
        this.lifeTimer += deltaTime;
        if (this.lifeTimer >= this.duration) {
            this.markedForDeletion = true;
        }
    }

    getCurrentRadius() {
        return this.startRadius + (this.endRadius - this.startRadius) * (this.lifeTimer / this.duration);
    }

    draw(ctx) {
        const currentRadius = this.getCurrentRadius();
        const opacity = 1 - (this.lifeTimer / this.duration);

        ctx.strokeStyle = `rgba(255, 255, 100, ${opacity})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(this.x, this.y, currentRadius, 0, Math.PI * 2);
        ctx.stroke();
    }
}