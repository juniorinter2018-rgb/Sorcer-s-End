// js/entities/SpectralBatProjectile.js

import { EntityType, HEIGHT } from '../constants.js';

class Particle {
    constructor(x, y, color) {
        this.x = x + (Math.random() - 0.5) * 5;
        this.y = y + (Math.random() - 0.5) * 5;
        this.size = Math.random() * 3 + 1;
        this.speedX = (Math.random() - 0.5) * 30;
        this.speedY = (Math.random() - 0.5) * 30;
        this.color = color;
        this.life = 0.5 + Math.random() * 0.5;
        this.fadeSpeed = Math.random() * 0.05 + 0.03;
    }

    update(deltaTime) {
        this.x += this.speedX * deltaTime;
        this.y += this.speedY * deltaTime;
        this.life -= this.fadeSpeed;
        if (this.size > 0.1) this.size -= 0.1;
    }

    draw(ctx) {
        if (this.life <= 0 || this.size <= 0.1) return;
        ctx.save();
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

export class SpectralBatProjectile {
    constructor(x, y, vx, vy, options = {}) {
        this.type = EntityType.ENEMY_PROJECTILE;
        this.x = x;
        this.y = y;
        this.vx = vx * (options.speedMultiplier || 1);
        this.vy = vy * (options.speedMultiplier || 1);
        this.radius = options.radius || 8;
        this.damage = options.damage || 10;
        this.markedForDeletion = false;
        this.duration = options.duration || 3000;
        this.lifeTimer = 0;

        this.coreColor = options.coreColor || '#c72c41';
        this.glowColor = options.glowColor || '#801336';
        this.particles = [];
        this.particleTimer = 0;
        this.particleInterval = 20;
        this.particleColor = options.particleColor || this.coreColor;

        this.applyPoison = options.applyPoison || false;
        this.poisonDuration = options.poisonDuration || 0;
        this.poisonDamage = options.poisonDamage || 0;

        this.applyGravity = options.applyGravity || false;
        this.gravityDuration = options.gravityDuration || 0;

        this.fragmentsOnExpire = options.fragmentsOnExpire || false;
        this.fragmentCount = options.fragmentCount || 0;
        this.fragmentDamage = options.fragmentDamage || 0;
        this.fragmentColors = options.fragmentColors || {};
        this.fragmentSpeed = options.fragmentSpeed || 150;

        this.ownerBatType = options.ownerBatType;
    }

    update(deltaTime, collidables, player, scene) {
        this.lifeTimer += deltaTime * 1000;
        if (this.lifeTimer > this.duration) {
            if (this.fragmentsOnExpire) {
                this.shatter(scene);
            }
            this.markedForDeletion = true;
            return;
        }

        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;

        if (this.x < -50 || this.x > scene.levelWidth + 50 || this.y < -50 || this.y > HEIGHT + 50) {
           if (this.fragmentsOnExpire) {
                this.shatter(scene);
            }
            this.markedForDeletion = true;
            return;
        }

        this.updateParticles(deltaTime);
    }

    updateParticles(deltaTime) {
        this.particleTimer += deltaTime * 1000;
        if (this.particleTimer > this.particleInterval) {
            this.particleTimer = 0;
            for (let i = 0; i < 2; i++) {
                this.particles.push(new Particle(this.x, this.y, this.particleColor));
            }
        }

        for (let i = this.particles.length - 1; i >= 0; i--) {
            this.particles[i].update(deltaTime);
            if (this.particles[i].life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }

    onImpact(player, scene) {
        if (this.applyPoison && player && typeof player.applyPoison === 'function') {
            player.applyPoison(this.poisonDuration, this.poisonDamage);
        }
        if (this.applyGravity && player && typeof player.applyGravityDebuff === 'function') {
            player.applyGravityDebuff(this.gravityDuration);
        }
        this.markedForDeletion = true;
    }

    shatter(scene) {
        if (!scene || this.fragmentCount <= 0) return;
        scene.game.audioManager.playSoundEffect('audio/magic_shatter.wav', 0.3);
        const baseAngle = Math.atan2(this.vy, this.vx);
        const angleIncrement = (Math.PI * 2) / this.fragmentCount;

        for (let i = 0; i < this.fragmentCount; i++) {
            const angle = baseAngle + i * angleIncrement + (Math.random() - 0.5) * 0.5;
            const speed = this.fragmentSpeed * (0.8 + Math.random() * 0.4);
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;

            const fragmentOptions = {
                damage: this.fragmentDamage,
                radius: this.radius * 0.6,
                duration: 1000,
                speedMultiplier: 1.0,
                coreColor: this.fragmentColors.coreColor || '#FFFFFF',
                glowColor: this.fragmentColors.glowColor || '#CCCCCC',
                particleColor: this.fragmentColors.particleColor || '#FFFFFF',
            };

            const fragment = new SpectralBatProjectile(this.x, this.y, vx, vy, fragmentOptions);
            scene.addEntity(fragment);
        }
    }

    draw(ctx) {
        for (const particle of this.particles) {
            particle.draw(ctx);
        }

        ctx.save();
        ctx.fillStyle = this.coreColor;
        ctx.shadowColor = this.glowColor;
        ctx.shadowBlur = 15 + Math.sin(this.lifeTimer / 100) * 5;

        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}