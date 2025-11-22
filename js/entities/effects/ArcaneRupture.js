import { EntityType } from '../../constants.js';

class RuptureParticle {
    constructor(x, y, radius, color, type) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.type = type;
        this.life = Math.random() * 0.5 + 0.5;
        this.baseLife = this.life;
        this.radius = Math.random() * 2 + 1;

        if (this.type === 'in') {
            const angle = Math.random() * Math.PI * 2;
            const dist = Math.random() * radius + radius * 0.5;
            this.x = x + Math.cos(angle) * dist;
            this.y = y + Math.sin(angle) * dist;
            this.vx = (x - this.x) / (this.baseLife * 30);
            this.vy = (y - this.y) / (this.baseLife * 30);
        } else {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 15 + 5;
            this.vx = Math.cos(angle) * speed;
            this.vy = Math.sin(angle) * speed;
        }
    }

    update(deltaTime) {
        this.x += this.vx * deltaTime * 60;
        this.y += this.vy * deltaTime * 60;
        this.life -= deltaTime;
    }

    draw(ctx) {
        if (this.life <= 0) return;
        ctx.save();
        ctx.globalAlpha = this.life / this.baseLife;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

export class ArcaneRupture {
    constructor(x, y, radius, damage, scene, color, vortexDuration, explosionDuration) {
        this.type = EntityType.PLAYER_EFFECT;
        this.x = x;
        this.y = y;
        this.radius = radius;
        this.damage = damage;
        this.scene = scene;
        this.color = color || '#8a2be2';
        this.markedForDeletion = false;

        this.state = 'VORTEX';
        this.vortexDuration = vortexDuration;
        this.explosionDuration = explosionDuration;
        this.timer = 0;

        this.enemiesHit = new Set();
        this.pullForce = 15;

        this.coreSprite = new Image();
        this.coreSprite.src = 'img/azrael/magic.png';
        this.shockwaveSprite = new Image();
        this.shockwaveSprite.src = 'img/ghost/explosao.png';

        this.particles = [];
        this.coreRotation = 0;
        this.hasExploded = false;
    }

    update(deltaTime) {
        this.timer += deltaTime * 1000;

        if (this.state === 'VORTEX') {
            this.updateVortex(deltaTime);
            this.updateVortexParticles(deltaTime);
            this.coreRotation -= 20 * deltaTime;

            if (this.timer >= this.vortexDuration && !this.hasExploded) {
                this.state = 'EXPLOSION';
                this.timer = 0;
                this.triggerExplosionEffects();
                this.hasExploded = true;
            }
        } else if (this.state === 'EXPLOSION') {
            this.updateExplosion(deltaTime);
            this.updateExplosionParticles(deltaTime);
            if (this.timer >= this.explosionDuration) {
                this.markedForDeletion = true;
            }
        }
    }

    triggerExplosionEffects() {
        this.spawnExplosionParticles(200);
    }

    updateVortexParticles(deltaTime) {
        if (Math.random() < 0.7) {
            this.particles.push(new RuptureParticle(this.x, this.y, this.radius * 1.5, this.color, 'in'));
        }
        for (let i = this.particles.length - 1; i >= 0; i--) {
            this.particles[i].update(deltaTime);
            if (this.particles[i].life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }

    spawnExplosionParticles(count) {
        for (let i = 0; i < count; i++) {
            this.particles.push(new RuptureParticle(this.x, this.y, this.radius, this.color, 'out'));
        }
    }

    updateExplosionParticles(deltaTime) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            this.particles[i].update(deltaTime);
            if (this.particles[i].life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }

    updateVortex(deltaTime) {
        const pullRadius = this.radius * 1.5;
        
        for (const entity of this.scene.entities) {
            const entityType = entity.type;
            const validPullType = entityType === EntityType.ENEMY || 
                                  entityType === EntityType.ENEMY_PROJECTILE || 
                                  entityType === 'essence' || 
                                  entityType === 'magic_book_drop' || 
                                  entityType === 'consumable_drop';

            if (validPullType && entity !== this) {
                const dx = this.x - (entity.x + (entity.w || entity.radius) / 2);
                const dy = this.y - (entity.y + (entity.h || entity.radius) / 2);
                const distance = Math.hypot(dx, dy);

                if (distance < pullRadius && distance > 10) {
                    const pullFactor = 1 - (distance / pullRadius);
                    const force = this.pullForce * pullFactor * deltaTime * 50;

                    const normalizedDx = dx / distance;
                    const normalizedDy = dy / distance;
                    
                    
                    if (entity.vx !== undefined) {
                        entity.vx += normalizedDx * force * 0.2;
                        entity.vy += normalizedDy * force * 0.2;
                    }
                    
                    entity.x += normalizedDx * force * deltaTime;
                    entity.y += normalizedDy * force * deltaTime;
                    
                    if (entityType === EntityType.ENEMY_PROJECTILE && distance < 20) {
                        entity.markedForDeletion = true;
                    }
                }
            }
        }
    }

    updateExplosion(deltaTime) {
        const currentRadius = this.getCurrentRadius();

        for (const entity of this.scene.entities) {
            if (entity.type === EntityType.ENEMY && !this.enemiesHit.has(entity.id || entity)) {
                const dx = (entity.x + entity.w / 2) - this.x;
                const dy = (entity.y + entity.h / 2) - this.y;
                const distance = Math.hypot(dx, dy);

                if (distance < currentRadius + (entity.w / 2)) {
                    entity.takeDamage(this.damage, false, null);
                    this.enemiesHit.add(entity.id || entity);

                    const knockbackForce = 500 + (this.damage / 200) * 100;
                    const angle = Math.atan2(dy, dx);
                    if (entity.applyKnockback) {
                        entity.applyKnockback(Math.cos(angle) * knockbackForce, Math.sin(angle) * knockbackForce * 0.7 - 200);
                    } else {
                        entity.vx = Math.cos(angle) * knockbackForce;
                        entity.vy = Math.sin(angle) * knockbackForce * 0.7 - 200;
                    }
                }
            }
        }
    }

    getCurrentRadius() {
        return (this.radius) * (this.timer / this.explosionDuration);
    }

    draw(ctx) {
        ctx.save();
        this.particles.forEach(p => p.draw(ctx));

        if (this.state === 'VORTEX') {
            const opacity = 1 - (this.timer / this.vortexDuration);
            
            ctx.fillStyle = `rgba(0, 0, 0, ${0.7 * opacity})`;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius * 0.9, 0, Math.PI * 2);
            ctx.fill();

            if (this.coreSprite.complete) {
                ctx.save();
                ctx.translate(this.x, this.y);
                ctx.rotate(this.coreRotation);
                ctx.globalAlpha = opacity;
                ctx.drawImage(this.coreSprite, 0, 0, 459, 425, -this.radius * 0.7, -this.radius * 0.7, this.radius * 1.4, this.radius * 1.4);
                ctx.restore();
            }

            ctx.strokeStyle = `${this.color}${Math.floor(opacity * 255).toString(16)}`;
            ctx.lineWidth = 5 + (5 * (1-opacity));
            ctx.shadowColor = this.color;
            ctx.shadowBlur = 15;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius * 0.95, 0, Math.PI * 2);
            ctx.stroke();

        } else if (this.state === 'EXPLOSION') {
            const currentRadius = this.getCurrentRadius();
            const opacity = 1 - (this.timer / this.explosionDuration);

            if (this.shockwaveSprite.complete) {
                const animProgress = this.timer / this.explosionDuration;
                const frameX = Math.min(6, Math.floor(animProgress * 7));
                const frameW = this.shockwaveSprite.width / 7;
                const frameH = this.shockwaveSprite.height;
                
                ctx.save();
                ctx.globalAlpha = opacity;
                
                ctx.filter = `brightness(2)`;
                ctx.drawImage(this.shockwaveSprite, frameX * frameW, 0, frameW, frameH, this.x - currentRadius, this.y - currentRadius, currentRadius * 2, currentRadius * 2);
                
                ctx.globalCompositeOperation = 'color';
                ctx.fillStyle = this.color;
                ctx.beginPath();
                ctx.arc(this.x, this.y, currentRadius, 0, Math.PI * 2);
                ctx.fill();
                
                ctx.restore();
            }
        }
        
        ctx.restore();
    }
}