// js/entities/physicsEntity.js

import { GRAVITY, WIDTH } from '../constants.js';

export class PhysicsEntity {
    constructor(x, y, w, h) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        
        this.vx = 0;
        this.vy = 0;
        this.onGround = false;
        this.currentSurface = null;
    }

    applyPhysics(deltaTime, collidables) {
        if (!this.onGround) {
            this.vy += GRAVITY * deltaTime;
        }

        this.x += this.vx * deltaTime;
        if (this.x < 0) {
            this.x = 0;
            this.vx *= -0.5;
        } else if (this.x + this.w > WIDTH) {
            this.x = WIDTH - this.w;
            this.vx *= -0.5;
        }
        
        this.y += this.vy * deltaTime;
        this.checkVerticalCollisions(collidables, deltaTime);
    }

    checkVerticalCollisions(collidables, deltaTime) {
        this.onGround = false;
        this.currentSurface = null;

        for (const platform of collidables) {
            // --- CORREÇÃO APLICADA AQUI ---
            // Ignora a plataforma se ela não for sólida (se for um buraco).
            if (platform.isSolid === false) continue;

            const isFalling = this.vy >= 0;
            const isHorizontallyAligned = this.x < platform.x + platform.w && this.x + this.w > platform.x;

            if (isFalling && isHorizontallyAligned) {
                const entityBottom = this.y + this.h;
                const prevEntityBottom = entityBottom - (this.vy * (deltaTime || 1/60));

                if (prevEntityBottom <= platform.y && entityBottom >= platform.y) {
                    if (platform.type === 'ground' || platform.type === 'thin') {
                        this.y = platform.y - this.h;
                        this.vy = 0;
                        this.onGround = true;
                        this.currentSurface = platform;
                        return;
                    }
                }
            }
        }
    }
}