// js/entities/ghost.js

import { EntityType, AnimationState, WIDTH } from '../constants.js';
import { ExplosionEffect } from './effects/ExplosionEffect.js';
import { VexianProjectile } from './effects/VexianProjectile.js';

const GHOST_TYPES = {
    STANDARD: {
        filter: '',
        stats: { hp: 25, damage: 20, speed: 80, chargeSpeed: 450, exp: 30 },
        behavior: { type: 'standard' }
    },
    GELIDO: {
        filter: 'hue-rotate(180deg) saturate(1.5) brightness(1.2)',
        stats: { hp: 30, damage: 5, speed: 70, chargeSpeed: 400, exp: 40 },
        behavior: { type: 'gelido', applySlow: true, slowDuration: 3000, slowMultiplier: 0.5 }
    },
    POLTERGEIST: {
        filter: 'grayscale(1) contrast(1.3) brightness(1.2)',
        stats: { hp: 60, damage: 40, speed: 50, chargeSpeed: 300, exp: 50 },
        behavior: { type: 'poltergeist', explosionRadius: 160 }
    },
    FASICO: {
        filter: 'hue-rotate(190deg) saturate(2) brightness(1.1)',
        stats: { hp: 25, damage: 20, speed: 90, chargeSpeed: 500, exp: 45 },
        behavior: { type: 'fasico', ignoreThinPlatforms: true }
    },
    ASSOMBRACAO: {
        filter: 'sepia(0.8) saturate(1.5)',
        stats: { hp: 20, damage: 15, speed: 80, chargeSpeed: 450, exp: 35 },
        behavior: { type: 'assombracao', cloneCount: 2 }
    },
    INSTAVEL: {
        filter: 'brightness(1)',
        stats: { hp: 40, damage: 10, speed: 60, chargeSpeed: 0, exp: 60 },
        behavior: {
            type: 'instavel',
            minChargeTime: 5000,
            maxChargeTime: 15000,
            minRadius: 50, maxRadius: 250,
            minDamage: 10, maxDamage: 60
        }
    },
    EMBOSCADOR: {
        filter: 'sepia(0.6) hue-rotate(40deg) brightness(1.1)',
        stats: { hp: 20, damage: 25, speed: 85, chargeSpeed: 480, exp: 45 },
        behavior: { type: 'emboscador', attackPrepTime: 0.1 }
    }
};

class GhostStats {
    constructor() {
        this.maxHp = 25;
        this.currentHp = 25;
        this.damage = 20;
        this.moveSpeed = 80;
        this.chargeSpeed = 450;
        this.expValue = 30;
        this.explosionRadius = 80;
    }
}


class DummyGhost {
    constructor(x, y, target, lookDir, scene) {
        this.type = EntityType.VISUAL_EFFECT;
        this.x = x;
        this.y = y;
        this.w = 50;
        this.h = 50;
        this.scene = scene;
        this.target = target;
        this.lastLookDirection = lookDir;
        this.markedForDeletion = false;

        this.stats = { chargeSpeed: 450 };
        this.vx = 0;
        this.vy = 0;

        this.animations = {
            [AnimationState.ATTACK]: { spriteSheet: new Image(), src: 'img/ghost/ataque.png', maxFrame: 7, fps: 15, loop: false },
        };
        for (const key in this.animations) {
            this.animations[key].spriteSheet.src = this.animations[key].src;
        }
        this.currentState = AnimationState.ATTACK;
        this.frameX = 0;
        this.frameTimer = 0;
        this.aiState = 'ATTACKING';
    }

    update(deltaTime) {
        if (this.aiState === 'ATTACKING') {
            if (this.frameX >= this.animations[AnimationState.ATTACK].maxFrame - 1) {
                this.aiState = 'CHARGING';
                const dx = this.target.x - (this.x + this.w / 2);
                const dy = this.target.y - (this.y + this.h / 2);
                const chargeDist = Math.hypot(dx, dy);
                if (chargeDist > 0) {
                    this.vx = (dx / chargeDist) * this.stats.chargeSpeed;
                    this.vy = (dy / chargeDist) * this.stats.chargeSpeed;
                }
            }
        } else if (this.aiState === 'CHARGING') {
            this.x += this.vx * deltaTime;
            this.y += this.vy * deltaTime;

            const dx = this.target.x - (this.x + this.w / 2);
            const dy = this.target.y - (this.y + this.h / 2);
            const chargeDist = Math.hypot(dx, dy);
            if (chargeDist < 20) {
                this.markedForDeletion = true;
            }
        }
        this.updateAnimation(deltaTime);
    }

    updateAnimation(deltaTime) {
        const anim = this.animations[this.currentState];
        if (!anim) return;

        this.frameTimer += deltaTime * 1000;
        if (this.frameTimer > 1000 / anim.fps) {
            this.frameTimer = 0;
            if (this.frameX < anim.maxFrame - 1) {
                this.frameX++;
            } else if (this.aiState !== 'CHARGING') {
                this.frameX = anim.maxFrame - 1;
            }
        }
    }

    draw(ctx) {
        const anim = this.animations[this.currentState];
        if (!anim || !anim.spriteSheet.complete || anim.spriteSheet.naturalWidth === 0) return;

        ctx.save();
        ctx.globalAlpha = 0.4;
        ctx.filter = 'sepia(0.8) saturate(1.5)';

        const frameW = anim.spriteSheet.width / anim.maxFrame;
        const frameH = anim.spriteSheet.height;
        const drawX = this.x;

        if (this.lastLookDirection === 1) {
            ctx.scale(-1, 1);
            ctx.drawImage(anim.spriteSheet, this.frameX * frameW, 0, frameW, frameH, -drawX - this.w, this.y, this.w, this.h);
        } else {
            ctx.drawImage(anim.spriteSheet, this.frameX * frameW, 0, frameW, frameH, drawX, this.y, this.w, this.h);
        }

        ctx.restore();
    }
}


export class Ghost {
    constructor(startX, startY, ghostType = 'STANDARD') {
        this.type = EntityType.ENEMY;
        this.ghostTypeName = GHOST_TYPES[ghostType] ? ghostType : 'STANDARD';
        this.typeData = GHOST_TYPES[this.ghostTypeName];

        this.stats = new GhostStats();
        const baseStats = this.typeData.stats;
        this.stats.maxHp = baseStats.hp;
        this.stats.currentHp = baseStats.hp;
        this.stats.damage = baseStats.damage;
        this.stats.moveSpeed = baseStats.speed;
        this.stats.chargeSpeed = baseStats.chargeSpeed;
        this.stats.expValue = baseStats.exp;
        this.stats.explosionRadius = this.typeData.behavior.explosionRadius || 80;

        this.scene = null;
        this.w = 50;
        this.h = 50;
        this.x = startX;
        this.y = startY;
        this.vx = 0;
        this.vy = 0;
        
        this.markedForDeletion = false;
        
        this.aiState = 'SPAWNING';
        this.playerDetectionRange = 450;
        this.attackRange = 150; 
        this.wanderTimer = 3000 + Math.random() * 2000;
        this.wanderDirectionTimer = 1500;
        this.chargeTarget = null;
        
        this.attackPrepTimer = 0.5;
        if (this.typeData.behavior.type === 'emboscador') {
            this.attackPrepTimer = this.typeData.behavior.attackPrepTime;
        }

        this.chargeUpTimer = 0;
        if (this.typeData.behavior.type === 'instavel') {
            this.aiState = 'CHARGING_UP';
            this.stats.moveSpeed = this.typeData.stats.speed;
            this.wanderTimer = 1500 + Math.random() * 1000;
        }

        this.animations = {
            [AnimationState.SPAWN]: { spriteSheet: new Image(), src: 'img/ghost/MiniGhost_Spawn.png', maxFrame: 12, fps: 12, loop: false },
            [AnimationState.IDLE]: { spriteSheet: new Image(), src: 'img/ghost/MiniGhost_Idle.png', maxFrame: 9, fps: 10, loop: true },
            [AnimationState.HURT]: { spriteSheet: new Image(), src: 'img/ghost/MiniGhost_hurt.png', maxFrame: 4, fps: 10, loop: false },
            [AnimationState.ATTACK]: { spriteSheet: new Image(), src: 'img/ghost/ataque.png', maxFrame: 7, fps: 15, loop: false },
            [AnimationState.DEATH]: { spriteSheet: new Image(), src: 'img/ghost/MiniGhost_Spawn.png', maxFrame: 12, fps: 12, loop: false },
        };
        for (const key in this.animations) {
            this.animations[key].spriteSheet.src = this.animations[key].src;
        }

        this.currentState = AnimationState.SPAWN;
        this.frameX = 0;
        this.frameTimer = 0;
        this.opacity = 1;
        this.lastLookDirection = 1;
    }

    setState(newState) {
        if (this.currentState !== newState) {
            this.currentState = newState;
            this.frameTimer = 0;
            if (newState === AnimationState.DEATH) {
                this.frameX = this.animations[AnimationState.DEATH].maxFrame - 1;
            } else {
                this.frameX = 0;
            }
        }
    }

    update(deltaTime, player, collidables) {
        if (this.aiState === 'DYING' || this.markedForDeletion) {
            this.updateAnimation(deltaTime);
            return;
        }
        
        if (this.currentState === AnimationState.HURT && this.frameX >= this.animations[AnimationState.HURT].maxFrame - 1) {
            this.setState(AnimationState.IDLE);
            this.aiState = this.typeData.behavior.type === 'instavel' ? 'CHARGING_UP' : 'CHASING'; 
        }
        
        const distanceToPlayer = Math.hypot(player.x - this.x, player.y - this.y);
        
        if (['CHASING', 'ATTACKING', 'CHARGING'].includes(this.aiState)) {
             this.lastLookDirection = Math.sign(player.x - this.x);
        } else if (this.vx !== 0) {
            this.lastLookDirection = Math.sign(this.vx);
        }

        switch (this.aiState) {
            case 'SPAWNING':
                this.vx = 0; this.vy = 0;
                if (this.frameX >= this.animations[AnimationState.SPAWN].maxFrame - 1) {
                    this.aiState = this.typeData.behavior.type === 'instavel' ? 'CHARGING_UP' : 'WANDERING';
                    this.setState(AnimationState.IDLE);
                }
                break;

            case 'WANDERING':
                this.setState(AnimationState.IDLE);
                this.wanderTimer -= deltaTime * 1000;
                this.wanderDirectionTimer -= deltaTime * 1000;

                if (this.wanderDirectionTimer <= 0) {
                    const wanderAngle = Math.random() * Math.PI * 2;
                    this.vx = Math.cos(wanderAngle) * (this.stats.moveSpeed / 2);
                    this.vy = Math.sin(wanderAngle) * (this.stats.moveSpeed / 2);
                    this.wanderDirectionTimer = 1500 + Math.random() * 1000;
                }
                
                if (this.wanderTimer <= 0) {
                    this.aiState = 'TELEPORTING_OUT';
                    this.vx = 0; this.vy = 0;
                }
                if (distanceToPlayer < this.playerDetectionRange) {
                    this.aiState = 'CHASING';
                }
                break;
            
            case 'TELEPORTING_OUT':
                this.opacity -= 4 * deltaTime;
                if (this.opacity <= 0) {
                    let teleportX = player.x + (Math.random() > 0.5 ? 1 : -1) * (300 + Math.random() * 200);
                    let teleportY = player.y - 100 + (Math.random() - 0.5) * 200;
                    
                    if (this.typeData.behavior.type === 'emboscador' && player.lastMoveDir) {
                        teleportX = player.x - (player.lastMoveDir * (100 + Math.random() * 50));
                    }
                    
                    this.x = teleportX;
                    this.y = teleportY;
                    this.opacity = 0;
                    this.aiState = 'TELEPORTING_IN';
                }
                break;
            
            case 'TELEPORTING_IN':
                this.opacity += 4 * deltaTime;
                if (this.opacity >= 1) {
                    this.opacity = 1;
                    this.aiState = this.typeData.behavior.type === 'instavel' ? 'CHARGING_UP' : 'WANDERING';
                    this.wanderTimer = 2000 + Math.random() * 2000;
                }
                break;
            
            case 'CHASING':
                this.setState(AnimationState.IDLE);
                if (distanceToPlayer <= this.attackRange) {
                    this.aiState = 'ATTACKING';
                    this.setState(AnimationState.ATTACK);
                    this.attackTimer = this.attackPrepTimer;
                } else {
                    const angle = Math.atan2(player.y - this.y, player.x - this.x);
                    this.vx = Math.cos(angle) * this.stats.moveSpeed;
                    this.vy = Math.sin(angle) * this.stats.moveSpeed;
                }
                break;

            case 'ATTACKING':
                this.vx = 0; this.vy = 0;
                this.lastLookDirection = Math.sign(player.x - this.x);
                this.attackTimer -= deltaTime;
                
                if (this.attackTimer <= 0 && this.frameX >= this.animations[AnimationState.ATTACK].maxFrame - 1) {
                    this.aiState = 'CHARGING';
                    this.chargeTarget = { x: player.x + player.w / 2, y: player.y + player.h / 2 };
                    
                    if (this.typeData.behavior.type === 'assombracao') {
                        for (let i = 0; i < this.typeData.behavior.cloneCount; i++) {
                            const dummy = new DummyGhost(this.x + (Math.random() - 0.5) * 60, this.y + (Math.random() - 0.5) * 60, this.chargeTarget, this.lastLookDirection, this.scene);
                            this.scene.addEntity(dummy);
                        }
                    }
                }
                break;

            case 'CHARGING':
                const dx = this.chargeTarget.x - (this.x + this.w / 2);
                const dy = this.chargeTarget.y - (this.y + this.h / 2);
                const chargeDist = Math.hypot(dx, dy);
                
                if (chargeDist > 20) {
                    this.vx = (dx / chargeDist) * this.stats.chargeSpeed;
                    this.vy = (dy / chargeDist) * this.stats.chargeSpeed;
                } else {
                    this.explode();
                }
                
                if (this.typeData.behavior.type === 'fasico' && this.typeData.behavior.ignoreThinPlatforms) {
                    // Lógica de ignorar plataformas já é tratada por não verificar colisões
                }
                break;

            case 'CHARGING_UP':
                this.chargeUpTimer += deltaTime * 1000;
                this.wanderDirectionTimer -= deltaTime * 1000;

                if (this.wanderDirectionTimer <= 0) {
                    const wanderAngle = Math.random() * Math.PI * 2;
                    this.vx = Math.cos(wanderAngle) * (this.stats.moveSpeed / 2);
                    this.vy = Math.sin(wanderAngle) * (this.stats.moveSpeed / 2);
                    this.wanderDirectionTimer = 1500 + Math.random() * 1000;
                }

                if (this.chargeUpTimer >= this.typeData.behavior.minChargeTime && distanceToPlayer < 300) {
                    this.aiState = 'TELEPORTING_OUT_FOR_EXPLOSION';
                    this.vx = 0; this.vy = 0;
                }
                break;
            
            case 'TELEPORTING_OUT_FOR_EXPLOSION':
                this.opacity -= 5 * deltaTime;
                if (this.opacity <= 0) {
                    this.x = player.x + (Math.random() - 0.5) * 100;
                    this.y = player.y + (Math.random() - 0.5) * 100;
                    this.opacity = 1;
                    this.explode();
                }
                break;
        }

        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;

        if (this.typeData.behavior.type === 'fasico' && this.aiState === 'CHARGING') {
            const ground = collidables.find(p => p.type === 'ground' && p.isSolid);
            if (ground && this.y + this.h > ground.y) {
                this.y = ground.y - this.h;
                this.explode();
            }
        }

        if (this.aiState === 'CHARGING' && distanceToPlayer < (this.w / 2 + player.w / 2)) {
            this.explode();
        }

        this.updateAnimation(deltaTime);
        return null;
    }
    
    explode() {
        if (this.markedForDeletion || this.aiState === 'DYING' || this.aiState === 'TELEPORTING_OUT') return;
        
        let explosionOptions = {
            damage: this.stats.damage,
            radius: this.stats.explosionRadius
        };

        if (this.typeData.behavior.type === 'gelido') {
            explosionOptions.damage = this.stats.damage;
            explosionOptions.applySlow = true;
            explosionOptions.slowDuration = this.typeData.behavior.slowDuration;
            explosionOptions.slowMultiplier = this.typeData.behavior.slowMultiplier;
        } else if (this.typeData.behavior.type === 'poltergeist') {
            explosionOptions.radius = this.typeData.behavior.explosionRadius;
        } else if (this.typeData.behavior.type === 'instavel') {
            const chargePercent = Math.min(1, this.chargeUpTimer / this.typeData.behavior.maxChargeTime);
            explosionOptions.damage = this.typeData.behavior.minDamage + (this.typeData.behavior.maxDamage - this.typeData.behavior.minDamage) * chargePercent;
            explosionOptions.radius = this.typeData.behavior.minRadius + (this.typeData.behavior.maxRadius - this.typeData.behavior.minRadius) * chargePercent;
            this.chargeUpTimer = 0;
        }

        const explosion = new ExplosionEffect(this.x + this.w / 2, this.y + this.h / 2, explosionOptions);
        this.scene.addEntity(explosion);
        
        this.aiState = 'TELEPORTING_OUT';
        this.vx = 0;
        this.vy = 0;
        this.opacity = 1;
    }

    takeDamage(amount, sourceIsProjectile = false, attacker = null) {
        if (this.aiState === 'SPAWNING' || this.aiState === 'DYING' || this.markedForDeletion) return 0;
        
        this.stats.currentHp -= amount;
        
        if (this.stats.currentHp <= 0) {
            this.scene.game.audioManager.playSoundEffect('audio/ghost_death.wav', 0.3);
            this.aiState = 'DYING';
            this.setState(AnimationState.DEATH);
            this.vx = 0;
            this.vy = 0;
        } else {
            this.scene.game.audioManager.playSoundEffect('audio/ghost_hurt.wav', 0.3);
            this.setState(AnimationState.HURT);
            this.aiState = 'HURT';
            const nextState = this.typeData.behavior.type === 'instavel' ? 'CHARGING_UP' : 'CHASING';
            setTimeout(() => { if (this.aiState === 'HURT') this.aiState = nextState; }, 300);
        }
        return amount;
    }
    
    updateAnimation(deltaTime) {
        const anim = this.animations[this.currentState];
        if (!anim) return;

        this.frameTimer += deltaTime * 1000;
        if (this.frameTimer > 1000 / anim.fps) {
            this.frameTimer = 0;

            if (this.currentState === AnimationState.DEATH) {
                if (this.frameX > 0) {
                    this.frameX--;
                } else {
                    this.markedForDeletion = true;
                }
                return;
            }

            if (this.frameX < anim.maxFrame - 1) {
                this.frameX++;
            } else if (anim.loop) {
                this.frameX = 0;
            }
        }
    }

    draw(ctx) {
        const anim = this.animations[this.currentState];
        if (!anim || !anim.spriteSheet.complete || anim.spriteSheet.naturalWidth === 0) return;
        
        ctx.save();
        
        let filter = this.typeData.filter || '';
        if (this.typeData.behavior.type === 'instavel') {
            const chargePercent = Math.min(1, this.chargeUpTimer / (this.typeData.behavior.maxChargeTime * 0.8));
            const brightness = 1 - (chargePercent * 1);
            filter = `brightness(${brightness})`;
        }
        ctx.filter = filter;
        ctx.globalAlpha = this.opacity;
        
        const frameW = anim.spriteSheet.width / anim.maxFrame;
        const frameH = anim.spriteSheet.height;
        const drawX = this.x;

        if (this.lastLookDirection === 1) {
            ctx.scale(-1, 1);
            ctx.drawImage(anim.spriteSheet, this.frameX * frameW, 0, frameW, frameH, -drawX - this.w, this.y, this.w, this.h);
        } else {
            ctx.drawImage(anim.spriteSheet, this.frameX * frameW, 0, frameW, frameH, drawX, this.y, this.w, this.h);
        }
        
        ctx.restore();
        
        if (this.aiState !== 'SPAWNING' && this.aiState !== 'DYING' && !this.markedForDeletion) {
            const healthBarY = this.y - 10;
            ctx.fillStyle = '#333';
            ctx.fillRect(this.x, healthBarY, this.w, 5);
            ctx.fillStyle = 'red';
            ctx.fillRect(this.x, healthBarY, this.w * (this.stats.currentHp / this.stats.maxHp), 5);
        }
    }
}