// js/entities/effects/VexianProjectile.js

import { EntityType, HEIGHT } from '../../constants.js';

// Enum para os tipos de projéteis do Vexian
export const VexianProjectileType = {
    ARCANE_BARRAGE: 'arcane_barrage',
    PLATFORM_CORRUPTION: 'platform_corruption',
    GROUND_CORRUPTION: 'ground_corruption'
};

export class VexianProjectile {
    constructor(x, y, angle, damage, type = VexianProjectileType.ARCANE_BARRAGE) {
        this.type = EntityType.ENEMY_PROJECTILE;
        this.projectileType = type;
        this.x = x;
        this.y = y;
        this.w = 40;
        this.h = 40;
        this.damage = damage;
        this.speed = 300;
        this.vx = Math.cos(angle) * this.speed;
        this.vy = Math.sin(angle) * this.speed;
        this.markedForDeletion = false;
        this.owner = 'Vexian';
        this.scene = null;

        this.animation = {
            spriteSheet: new Image(),
            src: 'img/vexian/827.png',
            maxFrame: 10,
            fps: 7,
            loop: false
        };
        this.animation.spriteSheet.src = this.animation.src;
        
        this.frameX = 0;
        this.frameTimer = 0;
        
        this.state = 'FLYING';
    }

    onImpact() {
        if (this.state === 'FLYING') {
            this.state = 'IMPACTING';
            this.vx = 0;
            this.vy = 0;
            this.frameX = 5;
            this.frameTimer = 0;
        }
    }

    update(deltaTime, collidables, player) {
        if (this.state === 'FLYING') {
            this.x += this.vx * deltaTime;
            this.y += this.vy * deltaTime;

            switch (this.projectileType) {
                case VexianProjectileType.PLATFORM_CORRUPTION:
                    this.handlePlatformCollision(this.scene.terrain.filter(p => p.type === 'thin'));
                    break;
                case VexianProjectileType.GROUND_CORRUPTION:
                    this.handleGroundCollision(this.scene.terrain.find(p => p.type === 'ground'), player);
                    break;
            }

            if (this.scene && (this.x < 0 || this.x > this.scene.levelWidth || this.y > this.scene.camera.y + HEIGHT)) {
                this.markedForDeletion = true;
            }
        }
        
        this.updateAnimation(deltaTime);
    }
    
    handlePlatformCollision(platforms) {
        for (const platform of platforms) {
            for (const quadrant of platform.quadrants) {
                if (this.x > quadrant.x && this.x < quadrant.x + quadrant.w && this.y > quadrant.y && this.y < quadrant.y + quadrant.h) {
                    if (quadrant.corruptionState === this.scene.CORRUPTION_STATE.NONE) {
                        quadrant.corruptionState = this.scene.CORRUPTION_STATE.CORRUPTING;
                        quadrant.corruptionTimer = 0;
                    }
                    this.markedForDeletion = true;
                    return;
                }
            }
        }
    }

    handleGroundCollision(ground, player) {
        if (!ground) return;
        for (const quadrant of ground.quadrants) {
            if (this.x > quadrant.x && this.x < quadrant.x + quadrant.w && this.y > quadrant.y && this.y < quadrant.y + quadrant.h) {
                if (quadrant.corruptionState === this.scene.CORRUPTION_STATE.NONE) {
                    quadrant.corruptionState = this.scene.CORRUPTION_STATE.CORRUPTING;
                    quadrant.corruptionTimer = 0;
                    this.scene.spreadCorruption(quadrant, ground.quadrants, player);
                }
                this.markedForDeletion = true;
                return;
            }
        }
    }

    updateAnimation(deltaTime) {
        const anim = this.animation;
        this.frameTimer += deltaTime * 1000;
        
        if (this.frameTimer > 1000 / anim.fps) {
            this.frameTimer = 0;

            switch (this.state) {
                case 'FLYING':
                    if (this.frameX < 2) {
                        this.frameX++;
                    } else {
                        this.frameX = ((this.frameX - 2 + 1) % 3) + 2;
                    }
                    break;
                case 'IMPACTING':
                    if (this.frameX < anim.maxFrame - 1) {
                        this.frameX++;
                    } else {
                        this.markedForDeletion = true;
                    }
                    break;
            }
        }
    }

    draw(ctx) {
        const anim = this.animation;
        if (!anim.spriteSheet.complete || anim.spriteSheet.naturalWidth === 0) return;

        ctx.save();
        
        // --- DIMENSÕES DO SPRITE CORRIGIDAS ---
        const frameW = 64; // 640px / 10 frames
        const frameH = 67; // <<< ALTURA CORRIGIDA
        const drawW = 64;  // Tamanho do desenho (largura)
        const drawH = 67;  // Tamanho do desenho (altura)

        const angle = Math.atan2(this.vy, this.vx);
        ctx.translate(this.x, this.y);
        ctx.rotate(angle);
        ctx.translate(-this.x, -this.y);
        
        ctx.shadowColor = '#8b0000';
        ctx.shadowBlur = 15;
        
        ctx.drawImage(
            anim.spriteSheet,
            this.frameX * frameW, 0, frameW, frameH,
            this.x - drawW / 2, this.y - drawH / 2, drawW, drawH
        );
        ctx.restore();
    }
}