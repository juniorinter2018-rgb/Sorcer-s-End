// js/entities/bat.js

import { EntityType, HEIGHT, AnimationState, WIDTH } from '../constants.js';
import { SpectralBatProjectile } from './SpectralBatProjectile.js';
import { Projectile } from './projectile.js'; // Importação adicionada aqui

const BAT_TYPES = {
    STANDARD: {
        filter: '',
        statsMultiplier: { hp: 1.0, speed: 1.0, damage: 1.0 },
        behavior: { type: 'standard' },
        projectile: { coreColor: '#c72c41', glowColor: '#801336', particleColor: '#c72c41' }
    },
    SHADOW: {
        filter: 'hue-rotate(270deg) brightness(0.9)',
        statsMultiplier: { hp: 0.9, speed: 1.1, damage: 1.0 },
        behavior: { type: 'shadow', invisibilityDuration: 1500 },
        projectile: { coreColor: '#8a2be2', glowColor: '#4b0082', particleColor: '#8a2be2' }
    },
    ARTILLERY: {
        filter: 'hue-rotate(180deg) saturate(1.5)',
        statsMultiplier: { hp: 1.1, speed: 0.9, damage: 1.1 },
        behavior: { type: 'artillery', burstCount: 3, burstDelay: 150, preferredDistance: 350 },
        projectile: { coreColor: '#00ced1', glowColor: '#008b8b', particleColor: '#00ced1' }
    },
    ERRATIC: {
        filter: 'hue-rotate(90deg) saturate(1.2)',
        statsMultiplier: { hp: 1.0, speed: 1.15, damage: 0.9 },
        behavior: { type: 'erratic', zigzagForce: 150 },
        projectile: { coreColor: '#32cd32', glowColor: '#006400', particleColor: '#32cd32' }
    },
    TANK: {
        filter: 'grayscale(1) brightness(1.1)',
        statsMultiplier: { hp: 1.8, speed: 0.75, damage: 1.0 },
        behavior: { type: 'standard' },
        projectile: { coreColor: '#d3d3d3', glowColor: '#a9a9a9', particleColor: '#d3d3d3' }
    },
    SWARM: {
        filter: 'sepia(0.8) saturate(1.5)',
        statsMultiplier: { hp: 0.7, speed: 1.25, damage: 0.8 },
        behavior: { type: 'standard', spawnInGroups: true },
        projectile: { coreColor: '#ff8c00', glowColor: '#b86100', particleColor: '#ff8c00' }
    },
    FRAGMENTER: {
        filter: 'brightness(1.8) contrast(1.1)',
        statsMultiplier: { hp: 1.0, speed: 1.0, damage: 1.0 },
        behavior: { type: 'fragmenter' },
        projectile: {
            coreColor: '#ffffff', glowColor: '#cccccc', particleColor: '#ffffff',
            fragmentsOnExpire: true, fragmentCount: 2, fragmentDamage: 5,
            fragmentColors: { coreColor: '#aaaaaa', glowColor: '#888888', particleColor: '#aaaaaa'},
            fragmentSpeed: 200
        }
    },
    POISONOUS: {
        filter: 'hue-rotate(75deg) saturate(2.5)',
        statsMultiplier: { hp: 1.0, speed: 1.0, damage: 0.9 },
        behavior: { type: 'poisonous' },
        projectile: {
            coreColor: '#adff2f', glowColor: '#7cfc00', particleColor: '#adff2f',
            applyPoison: true, poisonDuration: 3000, poisonDamage: 2
        }
    },
    HEALER: {
        filter: 'sepia(0.4) brightness(1.3)',
        statsMultiplier: { hp: 0.8, speed: 0.9, damage: 0 },
        behavior: { type: 'healer', healAmount: 5, healRadius: 150, healCooldown: 4000 },
        projectile: {}
    },
    GRAVITATIONAL: {
        filter: 'hue-rotate(240deg) brightness(0.7)',
        statsMultiplier: { hp: 1.1, speed: 0.95, damage: 1.0 },
        behavior: { type: 'gravitational' },
        projectile: {
            coreColor: '#191970', glowColor: '#000080', particleColor: '#191970',
            speedMultiplier: 0.8, radius: 10,
            applyGravity: true, gravityDuration: 1500
        }
    },
    DEFLECTOR: {
        filter: 'grayscale(0.8) sepia(0.2) hue-rotate(340deg) brightness(1.1)',
        statsMultiplier: { hp: 1.2, speed: 1.0, damage: 1.0 },
        behavior: { type: 'deflector', deflectChance: 0.35 },
        projectile: { coreColor: '#dc143c', glowColor: '#8b0000', particleColor: '#dc143c' }
    }
};

class BatStats {
    constructor(typeData) {
        const multiplier = typeData.statsMultiplier;
        this.maxHp = Math.max(10, Math.round(20 * multiplier.hp));
        this.currentHp = this.maxHp;
        this.damage = Math.max(5, Math.round(8 * multiplier.damage));
        this.moveSpeed = Math.max(80, Math.round(120 * multiplier.speed));
        this.expValue = 25;
        this.shootCooldown = 3500;
    }
}

export class Bat {
    constructor(startX, startY, batType = 'STANDARD') {
        this.type = EntityType.ENEMY;
        this.batTypeName = BAT_TYPES[batType] ? batType : 'STANDARD';
        this.typeData = BAT_TYPES[this.batTypeName];

        this.stats = new BatStats(this.typeData);
        this.scene = null;

        this.w = 60;
        this.h = 60;
        this.x = startX;
        this.y = startY;

        this.aiState = 'ENTERING';
        this.entryPoint = { x: startX, y: startY };
        this.targetPoint = this.calculateTargetPoint();

        this.vx = 0;
        this.vy = 0;
        this.lastLookDirection = startX < WIDTH / 2 ? 1 : -1;

        this.strategicPoint = null;
        this.attackTimer = Math.random() * 1000;
        this.burstCounter = 0;

        this.markedForDeletion = false;

        this.angle = Math.random() * Math.PI * 2;
        this.amplitude = 20 + Math.random() * 20;
        this.verticalOscillationSpeed = 3 + Math.random() * 2;
        this.initialY = this.y;
        this.zigzagTimer = 0;
        this.zigzagDirection = 1;

        this.isInvisible = false;
        this.invisibilityTimer = 0;

        this.healTimer = this.typeData.behavior.healCooldown || 0;

        this.animations = {
            [AnimationState.FLYING]: { spriteSheet: new Image(), src: 'img/bat/flyingbat.png', maxFrame: 4, fps: 8, loop: true },
            [AnimationState.ATTACK]: { spriteSheet: new Image(), src: 'img/bat/attackbat.png', maxFrame: 8, fps: 12, loop: false },
            [AnimationState.HURT]: { spriteSheet: new Image(), src: 'img/bat/hurtbat.png', maxFrame: 4, fps: 10, loop: false },
            [AnimationState.DEATH]: { spriteSheet: new Image(), src: 'img/bat/deathbat.png', maxFrame: 5, fps: 8, loop: false }
        };
        for (const key in this.animations) {
            this.animations[key].spriteSheet.src = this.animations[key].src;
        }

        this.currentState = AnimationState.FLYING;
        this.frameX = 0;
        this.frameTimer = 0;
    }

    calculateTargetPoint(player) {
        const margin = 80;
        let targetX = margin + Math.random() * (WIDTH - margin * 2);
        let targetY = margin + Math.random() * (HEIGHT * 0.5);

        if (player && this.typeData.behavior.preferredDistance) {
            const angleToPlayer = Math.random() * Math.PI * 2;
            targetX = player.x + Math.cos(angleToPlayer) * this.typeData.behavior.preferredDistance;
            targetY = player.y + Math.sin(angleToPlayer) * this.typeData.behavior.preferredDistance * 0.5;
            targetY = Math.max(margin, Math.min(targetY, HEIGHT * 0.55));
            targetX = Math.max(margin, Math.min(targetX, WIDTH - margin));
        }

        return { x: targetX, y: targetY };
    }

    update(deltaTime, input, collidables, player, worldMouse, allEntities) {
        let newEntities = null;

        if (this.invisibilityTimer > 0) {
            this.invisibilityTimer -= deltaTime * 1000;
            if (this.invisibilityTimer <= 0) {
                this.isInvisible = false;
            }
        }

        if (this.currentState === AnimationState.DEATH || this.currentState === AnimationState.HURT) {

        } else {
            switch (this.aiState) {
                case 'ENTERING':
                    this.updateEntering(deltaTime);
                    break;
                case 'REPOSITIONING':
                    this.updateRepositioning(deltaTime, player, allEntities);
                    break;
                case 'ATTACKING':
                    newEntities = this.updateAttacking(deltaTime, player, allEntities);
                    break;
                case 'HEALING':
                    this.updateHealing(deltaTime, allEntities);
                    break;
            }
        }

        this.updateAnimation(deltaTime);
        this.updateVerticalOscillation(deltaTime);

        return newEntities;
    }

    updateVerticalOscillation(deltaTime) {
         this.angle += this.verticalOscillationSpeed * deltaTime;
         this.y = this.initialY + Math.sin(this.angle) * this.amplitude;
    }

    updateEntering(deltaTime) {
        const dx = this.targetPoint.x - this.x;
        const dy = this.targetPoint.y - this.initialY;
        const distance = Math.hypot(dx, dy);

        if (distance < 20) {
            this.aiState = 'REPOSITIONING';
            this.findNewStrategicPoint(this.scene.player);
        } else {
            const angleMove = Math.atan2(dy, dx);
            this.x += Math.cos(angleMove) * this.stats.moveSpeed * 1.5 * deltaTime;
            this.initialY += Math.sin(angleMove) * this.stats.moveSpeed * 1.5 * deltaTime * 0.5;
            this.lastLookDirection = Math.sign(dx);
        }
    }

    updateRepositioning(deltaTime, player, allEntities) {
        if (!player || this.markedForDeletion) return;
        if (!this.strategicPoint) {
            this.findNewStrategicPoint(player);
        }

        const dx = this.strategicPoint.x - this.x;
        const dy = this.strategicPoint.y - this.initialY;
        const distanceToTarget = Math.hypot(dx, dy);

        if (distanceToTarget < 30) {
             if (this.typeData.behavior.type === 'healer') {
                 this.aiState = 'HEALING';
                 this.healTimer = 0;
             } else {
                 this.aiState = 'ATTACKING';
                 this.attackTimer = 0.5 + Math.random() * 0.3;
                 this.burstCounter = 0;
             }

        } else {
            const moveAngle = Math.atan2(dy, dx);
            let moveSpeed = this.stats.moveSpeed;
            let horizontalSpeed = Math.cos(moveAngle) * moveSpeed;

            if (this.typeData.behavior.type === 'erratic') {
                this.zigzagTimer -= deltaTime * 1000;
                if (this.zigzagTimer <= 0) {
                    this.zigzagDirection *= -1;
                    this.zigzagTimer = 200 + Math.random() * 300;
                }
                const perpAngle = moveAngle + (Math.PI / 2) * this.zigzagDirection;
                horizontalSpeed += Math.cos(perpAngle) * this.typeData.behavior.zigzagForce * (distanceToTarget / 200);
                moveSpeed = Math.hypot(horizontalSpeed, Math.sin(moveAngle) * moveSpeed);
            }

            this.x += horizontalSpeed * deltaTime;
            this.initialY += Math.sin(moveAngle) * this.stats.moveSpeed * deltaTime * 0.6;
            this.lastLookDirection = Math.sign(horizontalSpeed);
        }
    }

    updateAttacking(deltaTime, player, allEntities) {
        if (!player || this.markedForDeletion) return null;
        let projectiles = null;

        this.attackTimer -= deltaTime;

        if (this.attackTimer <= 0) {
            if (this.typeData.behavior.type === 'artillery') {
                if (this.burstCounter < this.typeData.behavior.burstCount) {
                    projectiles = [this.attemptToShoot(player)];
                    this.burstCounter++;
                    this.attackTimer = this.typeData.behavior.burstDelay / 1000;
                } else {
                    this.aiState = 'REPOSITIONING';
                    this.strategicPoint = null;
                    if (this.typeData.behavior.type === 'shadow') {
                        this.startInvisibility();
                    }
                }
            } else {
                 projectiles = [this.attemptToShoot(player)];
                 this.aiState = 'REPOSITIONING';
                 this.strategicPoint = null;
                 if (this.typeData.behavior.type === 'shadow') {
                     this.startInvisibility();
                 }
            }
        }

        return projectiles;
    }

     updateHealing(deltaTime, allEntities) {
         this.healTimer -= deltaTime * 1000;
         if (this.healTimer <= 0) {
             this.performHealPulse(allEntities);
             this.healTimer = this.typeData.behavior.healCooldown;
             this.aiState = 'REPOSITIONING';
             this.strategicPoint = null;
         }
     }

     performHealPulse(allEntities) {
         if (!allEntities || this.typeData.behavior.healAmount <= 0) return;
         this.scene.game.audioManager.playSoundEffect('audio/heal.wav', 0.2);

         const healRadiusSq = this.typeData.behavior.healRadius * this.typeData.behavior.healRadius;
         allEntities.forEach(entity => {
             if (entity.type === EntityType.ENEMY && entity !== this && !entity.markedForDeletion) {
                 const dx = (entity.x + entity.w / 2) - (this.x + this.w / 2);
                 const dy = (entity.y + entity.h / 2) - (this.y + this.h / 2);
                 const distSq = dx * dx + dy * dy;
                 if (distSq < healRadiusSq && typeof entity.heal === 'function') {
                     entity.heal(this.typeData.behavior.healAmount);
                 } else if (distSq < healRadiusSq && entity.stats) {
                      entity.stats.currentHp = Math.min(entity.stats.maxHp, entity.stats.currentHp + this.typeData.behavior.healAmount);
                 }
             }
         });
     }

    findNewStrategicPoint(player) {
         if (!player) {
             this.strategicPoint = this.calculateTargetPoint(null);
             return;
         }
         this.strategicPoint = this.calculateTargetPoint(player);
    }

     startInvisibility() {
         this.isInvisible = true;
         this.invisibilityTimer = this.typeData.behavior.invisibilityDuration;
     }


    attemptToShoot(player) {
        if (!player || this.typeData.behavior.type === 'healer') return null;

        this.setState(AnimationState.ATTACK);
        this.scene.game.audioManager.playSoundEffect('audio/bat_shoot.wav', 0.3);

        const dx = (player.x + player.w / 2) - (this.x + this.w / 2);
        const dy = (player.y + player.h / 2) - (this.y + this.h / 2);

        const projectileSpeed = 280;
        const distance = Math.hypot(dx, dy);
        const pvx = (dx / distance) * projectileSpeed;
        const pvy = (dy / distance) * projectileSpeed;

        const projectileOptions = {
            ...this.typeData.projectile,
            damage: this.stats.damage,
            ownerBatType: this.batTypeName
        };

        return new SpectralBatProjectile(this.x + this.w / 2, this.y + this.h / 2, pvx, pvy, projectileOptions);
    }

    takeDamage(amount, sourceIsProjectile = false, attacker = null) {
        if (this.currentState === AnimationState.DEATH || this.isInvisible) return 0;

        let finalDamage = amount;


        if (this.typeData.behavior.type === 'deflector' && sourceIsProjectile && attacker instanceof Projectile && !attacker.activeMagic && Math.random() < this.typeData.behavior.deflectChance) {
             this.scene.game.audioManager.playSoundEffect('audio/deflect.wav', 0.4);


             attacker.vx *= -1 * (0.8 + Math.random() * 0.4);
             attacker.vy *= (0.8 + Math.random() * 0.4);
             attacker.type = EntityType.ENEMY_PROJECTILE;
             attacker.damage *= 0.5;
             attacker.enemiesHit.clear();
             return 0;
        }


        this.stats.currentHp -= finalDamage;

        if (this.stats.currentHp <= 0) {
            this.scene.game.audioManager.playSoundEffect('audio/bat_death.wav', 0.3);
            this.setState(AnimationState.DEATH);
        } else {
            this.scene.game.audioManager.playSoundEffect('audio/bat_hurt.wav', 0.3);
            this.setState(AnimationState.HURT);
            this.aiState = 'REPOSITIONING';
            this.strategicPoint = null;
        }
        return finalDamage;
    }

    heal(amount) {
         if (this.currentState !== AnimationState.DEATH) {
             this.stats.currentHp = Math.min(this.stats.maxHp, this.stats.currentHp + amount);
         }
    }


    setState(newState) {
        if (this.currentState !== newState) {
            this.currentState = newState;
            this.frameX = 0;
            this.frameTimer = 0;
        }
    }

    updateAnimation(deltaTime) {
        const anim = this.animations[this.currentState];
        if (!anim) return;
        const frameInterval = 1000 / anim.fps;
        this.frameTimer += deltaTime * 1000;
        if (this.frameTimer > frameInterval) {
            this.frameTimer = 0;
            if (this.frameX < anim.maxFrame - 1) {
                this.frameX++;
            } else if (anim.loop) {
                this.frameX = 0;
            } else {
                if (this.currentState === AnimationState.DEATH) {
                    this.markedForDeletion = true;
                } else {
                    this.setState(AnimationState.FLYING);
                }
            }
        }
    }

    draw(ctx) {
        if (this.isInvisible) return;

        const currentAnim = this.animations[this.currentState];
        if (!currentAnim || !currentAnim.spriteSheet.complete || currentAnim.spriteSheet.naturalWidth === 0) return;

        const frameWidth = 81;
        const frameHeight = 71;
        const drawW = this.w * 1.3;
        const drawH = this.h * 1.3;

        ctx.save();


        ctx.filter = this.typeData.filter || '';


        if (this.lastLookDirection > 0) {
            ctx.scale(-1, 1);
            ctx.drawImage(
                currentAnim.spriteSheet, this.frameX * frameWidth, 0, frameWidth, frameHeight,
                -this.x - drawW, this.y, drawW, drawH
            );
        } else {
            ctx.drawImage(
                currentAnim.spriteSheet, this.frameX * frameWidth, 0, frameWidth, frameHeight,
                this.x, this.y, drawW, drawH
            );
        }
        ctx.restore();


        if(this.aiState !== 'ENTERING' && this.currentState !== AnimationState.DEATH){
            const healthBarY = this.y - 10;
            ctx.fillStyle = '#333';
             ctx.fillRect(this.x, healthBarY, this.w, 5);
            ctx.fillStyle = 'red';
            ctx.fillRect(this.x, healthBarY, this.w * (this.stats.currentHp / this.stats.maxHp), 5);
        }
    }
}