// js/entities/essence.js

import { PhysicsEntity } from './physicsEntity.js';

export class Essence extends PhysicsEntity {
    constructor(x, y, value = 1) {
        super(x, y, 24, 24); // Passa as informações para a classe-mãe

        this.type = 'essence';
        this.value = value;
        
        this.vy = -250; 
        this.vx = (Math.random() * 100) - 50;
        this.markedForDeletion = false;
        
        this.lifeSpan = 10000;
        this.timer = 0;

        this.image = new Image();
        this.image.src = 'img/14.png';
    }

    update(deltaTime, collidables) {
        this.applyPhysics(deltaTime, collidables);

        if (this.onGround) {
            this.vx *= 0.95; 
        }
        
        this.timer += deltaTime * 1000;
        if (this.timer > this.lifeSpan) {
            this.markedForDeletion = true;
        }
    }
    
    collect(player) {
        // --- SOM DE COLETAR ESSÊNCIA ADICIONADO ---
        player.scene.game.audioManager.playSoundEffect('audio/essence_pickup.wav', 0.6);
        player.stats.essences += this.value;
        this.markedForDeletion = true;
    }

    draw(ctx) {
        if (!this.image.complete || this.image.naturalWidth === 0) return;

        ctx.save();
        ctx.shadowColor = '#00ffff';
        ctx.shadowBlur = 10;
        ctx.drawImage(this.image, this.x, this.y, this.w, this.h);
        ctx.restore();
    }
}