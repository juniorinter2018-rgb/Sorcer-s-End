// js/entities/effects/ExplosionEffect.js

import { EntityType } from '../../constants.js';

export class ExplosionEffect {
    constructor(x, y, options = {}) {
        this.type = 'enemy_effect';
        this.x = x;
        this.y = y;
        
        this.damage = options.damage !== undefined ? options.damage : 20;
        this.radius = options.radius !== undefined ? options.radius : 80;
        this.applySlow = options.applySlow || false;
        this.slowDuration = options.slowDuration || 0;
        this.slowMultiplier = options.slowMultiplier || 0.5;

        this.markedForDeletion = false;
        
        this.animation = {
            spriteSheet: new Image(),
            src: 'img/ghost/explosao.png', 
            maxFrame: 7,
            fps: 20,
            loop: false
        };
        this.animation.spriteSheet.src = this.animation.src;
        
        this.frameX = 0;
        this.frameTimer = 0;
        this.alreadyDamaged = false;
    }

    update(deltaTime, allEntities, player) {
        if (!this.alreadyDamaged && player) {
            const distanceToPlayer = Math.hypot(player.x + player.w/2 - this.x, player.y + player.h/2 - this.y);
            if(distanceToPlayer < this.radius + player.w/2) {
                if (this.damage > 0) {
                    player.takeDamage(this.damage);
                }
                if (this.applySlow && typeof player.applySlow === 'function') {
                    player.applySlow(this.slowDuration, this.slowMultiplier);
                }
            }
            this.alreadyDamaged = true;
        }
        
        this.updateAnimation(deltaTime);
    }
    
    updateAnimation(deltaTime) {
        const anim = this.animation;
        this.frameTimer += deltaTime * 1000;
        if (this.frameTimer > 1000 / anim.fps) {
            this.frameTimer = 0;
            if (this.frameX < anim.maxFrame - 1) {
                this.frameX++;
            } else {
                this.markedForDeletion = true;
            }
        }
    }

    draw(ctx) {
        const anim = this.animation;
        if (!anim.spriteSheet.complete || anim.spriteSheet.naturalWidth === 0) return;
        
        const frameW = anim.spriteSheet.width / anim.maxFrame;
        const frameH = anim.spriteSheet.height;
        
        const drawSize = this.radius * 2.5; 

        ctx.drawImage(
            anim.spriteSheet,
            this.frameX * frameW, 0, frameW, frameH,
            this.x - drawSize / 2, this.y - drawSize / 2, drawSize, drawSize
        );
    }
}