import { EntityType, WIDTH, HEIGHT, PROJECTILE_SPEED } from '../constants.js'; 
import { Shockwave } from './Shockwave.js';
import { MAGICS_DB } from '../config/magics.js';

export class Projectile {
    constructor(x, y, vx, vy, damage, options = {}) {
        this.id = `proj_${Date.now()}_${Math.random()}`;
        this.type = options.type || EntityType.PLAYER_PROJECTILE;
        this.startX = x;
        this.startY = y;
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.baseDamage = damage;
        this.damage = damage;
        this.radius = options.radius || 7;
        this.angle = Math.atan2(vy, vx);
        this.markedForDeletion = false;
        
        this.pierceLeft = options.pierceCount !== undefined ? options.pierceCount : 0;
        
        this.enemiesHit = new Set();
        this.color = options.color || 'white';
        this.isExplosive = options.isExplosive || false;
        this.explosionRadius = options.explosionRadius || 0;
        this.explosionSound = options.explosionSound || null;
        this.isBoomerang = options.isBoomerang || false;
        this.duration = options.duration || 5000;
        this.lifeTimer = 0;
        this.returning = false;

        this.loopSound = options.loopSound || null;
        this.loopSoundInterval = options.loopSoundInterval || 0;
        this.loopSoundTimer = 0;

        this.bounceSound = options.bounceSound || null;

        this.onUpdate = options.onUpdate || null;
        this.isCritical = false;
        
        this.animation = options.animationData || null;
        this.image = null;
        this.frameTimer = 0;
        
        this.frameX = 0;
        // Verifica se existe configuração de animação reversa
        if (this.animation && this.animation.reverse) {
            this.frameX = this.animation.maxFrame - 1;
        }

        this.bouncesLeft = options.bounces || 0;
        this.speedOnBounce = options.speedOnBounce || 1.0;

        this.damageOnPierce = options.damageOnPierce || 1.0;
        this.sizeOnPierce = options.sizeOnPierce || 1.0;
        this.spriteSize = this.animation ? this.animation.spriteSize : 40;

        this.shatterOnHitChance = options.shatterOnHitChance || 0;
        this.shatterOnKillChance = options.shatterOnKillChance || 0;
        this.shatterOnExpireChance = options.shatterOnExpireChance || 0;
        this.shatterCount = options.shatterCount || 0;
        this.shatterMagicId = options.shatterMagicId || null;

        this.isSticky = options.isSticky || false;
        this.detonationTime = options.detonationTime || 0;
        this.attachedTo = null;
        this.offsetX = 0;
        this.offsetY = 0;

        this.state = 'FLYING'; // Estado inicial
    }

    loadSprite() {
        if (this.animation && !this.image) {
            this.image = new Image();
            this.image.src = `img/${this.animation.src}`;
        }
    }

    updateAnimation(deltaTime) {
        if (!this.animation) return;
        const frameInterval = 1000 / this.animation.fps;
        this.frameTimer += deltaTime * 1000;
        
        if (this.frameTimer > frameInterval) {
            this.frameTimer = 0;

            if (this.state === 'FLYING') {
                // Lógica de Loop Personalizado (ex: Camica frames 3-5)
                if (this.animation.loopStart !== undefined && this.animation.loopEnd !== undefined) {
                    this.frameX++;
                    if (this.frameX > this.animation.loopEnd) {
                        this.frameX = this.animation.loopStart;
                    }
                } else {
                    // Comportamento padrão
                    if (this.animation.reverse) {
                        if (this.frameX > 0) this.frameX--;
                        else this.frameX = this.animation.maxFrame - 1;
                    } else {
                        if (this.frameX < this.animation.maxFrame - 1) this.frameX++;
                        else this.frameX = 0;
                    }
                }
            } else if (this.state === 'IMPACTING') {
                // Animação de impacto (não entra em loop, termina e deleta)
                this.frameX++;
                if (this.frameX >= this.animation.maxFrame) {
                    this.markedForDeletion = true;
                }
            }
        }
    }

    update(deltaTime, collidables, player, allEntities, camera) {
        const scene = player.scene;
        this.loadSprite();
        this.updateAnimation(deltaTime);

        // Se estiver a explodir (impacto), não se move nem colide mais
        if (this.state === 'IMPACTING') {
            return;
        }

        this.lifeTimer += deltaTime * 1000;
        
        if (this.attachedTo) {
            if (this.attachedTo.markedForDeletion) {
                this.onHit(scene, true);
                return;
            }
            this.x = this.attachedTo.x + this.offsetX;
            this.y = this.attachedTo.y + this.offsetY;
            if (this.lifeTimer >= this.detonationTime) {
                this.onHit(scene, false);
            }
            return;
        }

        if (this.lifeTimer > this.duration) {
            if (Math.random() < this.shatterOnExpireChance) {
                scene.addEntities(this.shatter(player));
            }
            this.markedForDeletion = true;
            return;
        }

        if (this.onUpdate) {
            this.onUpdate(this, scene);
        }
        
        const prevX = this.x;
        const prevY = this.y;

        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;
        
        const arenaLeft = camera.x;
        const arenaRight = camera.x + WIDTH;
        const arenaTop = camera.y;
        const arenaBottom = camera.y + HEIGHT;

        let hasBounced = false;
        for (const platform of collidables) {
            if (platform.isSolid === false) continue;

            if (this.type === EntityType.PLAYER_PROJECTILE && platform.type === 'thin' && this.bouncesLeft === 0) continue;

            const projLeft = this.x - this.radius;
            const projRight = this.x + this.radius;
            const projTop = this.y - this.radius;
            const projBottom = this.y + this.radius;

            if (projRight > platform.x && projLeft < platform.x + platform.w && projBottom > platform.y && projTop < platform.y + platform.h) {
                 // Lógica específica para Vexian (inimigo)
                 if (this.type === EntityType.ENEMY_PROJECTILE && platform.type === 'thin' && scene.vexian) {
                    const vexianPhase = scene.vexian.phase;
                    if (vexianPhase < 3) {
                        platform.isFading = true;
                    } else {
                        platform.isVisible = false;
                    }
                    this.markedForDeletion = true;
                    return;
                }

                if (this.bouncesLeft > 0) {
                    const prevProjRight = prevX + this.radius;
                    const prevProjLeft = prevX - this.radius;
                    const prevProjBottom = prevY + this.radius;
                    const prevProjTop = prevY - this.radius;

                    if ((prevProjRight <= platform.x && projRight > platform.x) || (prevProjLeft >= platform.x + platform.w && projLeft < platform.x + platform.w)) {
                        this.vx *= -1;
                        hasBounced = true;
                    }

                    if ((prevProjBottom <= platform.y && projBottom > platform.y) || (prevProjTop >= platform.y + platform.h && projTop < platform.y + platform.h)) {
                        this.vy *= -1;
                        hasBounced = true;
                    }
                    
                    if(hasBounced) break;
                } else {
                    // Colisão normal: Explode/Impacta
                    this.onHit(scene, false);
                    return;
                }
            }
        }
        
        // Colisão com as bordas da arena
        if(!hasBounced && this.bouncesLeft > 0) {
            if ((this.x - this.radius <= arenaLeft && this.vx < 0) || (this.x + this.radius >= arenaRight && this.vx > 0)) {
                this.vx *= -1;
                hasBounced = true;
            }
            if ((this.y - this.radius <= arenaTop && this.vy < 0) || (this.y + this.radius >= arenaBottom && this.vy > 0)) {
                this.vy *= -1;
                hasBounced = true;
            }
        }
        
        if(hasBounced) {
            this.bouncesLeft--;
            this.vx *= this.speedOnBounce;
            this.vy *= this.speedOnBounce;
            this.angle = Math.atan2(this.vy, this.vx);
            if (this.bounceSound) {
                scene.game.audioManager.playSoundEffect(this.bounceSound, 0.4);
            }
        }
        
        if (this.bouncesLeft <= 0 && this.type !== EntityType.ENEMY_PROJECTILE) {
            if (this.x < arenaLeft - 50 || this.x > arenaRight + 50 || this.y < arenaTop - 50 || this.y > arenaBottom + 50) {
                this.markedForDeletion = true;
            }
        }
    }
    
    onHit(scene, isKill, target = null) {
        if (this.loopSound) {
            scene.game.audioManager.stopLoopingSoundEffect(this.id);
        }

        if (this.isExplosive) {
            if (this.explosionSound) {
                scene.game.audioManager.playSoundEffect(this.explosionSound, 0.4);
            }
            scene.addEntity(new Shockwave(this.x, this.y, this.explosionRadius, this.damage));
        }
        
        let shatterChance = isKill ? this.shatterOnKillChance : this.shatterOnHitChance;
        if (Math.random() < shatterChance) {
            scene.addEntities(this.shatter(scene.player, this.attachedTo || target));
        }
        
        // Se tiver animação de impacto definida (ex: Camica), muda de estado
        if (this.animation && this.animation.impactStart !== undefined) {
            this.state = 'IMPACTING';
            this.vx = 0;
            this.vy = 0;
            this.frameX = this.animation.impactStart;
        } else {
            this.markedForDeletion = true;
        }
    }

    stickTo(target, scene) {
        this.attachedTo = target;
        this.offsetX = this.x - target.x;
        this.offsetY = this.y - target.y;
        this.vx = 0;
        this.vy = 0;
        this.lifeTimer = 0;

        if (this.loopSound) {
            scene.game.audioManager.playLoopingSoundEffect(this.loopSound, 0.4, this.id);
        }
    }

    shatter(player, ignoreTarget = null) {
        if (!this.shatterMagicId || this.shatterCount <= 0) return [];

        const activeMagicSound = player.activeMagic?.attackSound;
        if (activeMagicSound) {
            player.scene.game.audioManager.playSoundEffect(activeMagicSound, 0.4);
        }
        
        const newProjectiles = [];
        const shardMagic = MAGICS_DB[this.shatterMagicId];
        if (!shardMagic) return [];
        let count = 0;
        if (Array.isArray(this.shatterCount)) {
            count = Math.floor(Math.random() * (this.shatterCount[1] - this.shatterCount[0] + 1)) + this.shatterCount[0];
        } else {
            count = this.shatterCount;
        }
        if (count <= 0) return [];
        const isBelowHalf = this.y > HEIGHT / 2;
        for (let i = 0; i < count; i++) {
            let angle;
            if (isBelowHalf) {
                angle = -Math.PI / 4 - (Math.random() * Math.PI / 2);
            } else {
                angle = Math.random() * Math.PI * 2;
            }
            const projectileConfig = shardMagic.projectileConfig;
            const speedMultiplier = projectileConfig.speedMultiplier || 1.0;
            const damageMultiplier = projectileConfig.damageMultiplier || 1.0;
            const vx = Math.cos(angle) * PROJECTILE_SPEED * player.stats.projectileSpeedMultiplier * speedMultiplier;
            const vy = Math.sin(angle) * PROJECTILE_SPEED * player.stats.projectileSpeedMultiplier * speedMultiplier;
            let damage = (10 * player.stats.power) * damageMultiplier;
            const animationData = projectileConfig.animations[player.scene.selectedCharacter.id];
            const projectileOptions = { ...projectileConfig, animationData: animationData };
            const shard = new Projectile(this.x, this.y, vx, vy, damage, projectileOptions);
            
            if (ignoreTarget) {
                shard.enemiesHit.add(ignoreTarget.id || ignoreTarget);
            }
            
            newProjectiles.push(shard);
        }
        return newProjectiles;
    }

    draw(ctx) {
        ctx.save();
        
        if (!this.isSticky) {
            ctx.translate(this.x, this.y);
            ctx.rotate(this.angle);
        } else {
            ctx.translate(this.x, this.y);
        }

        if (this.animation && this.image && this.image.complete) {
            if (this.animation.flipX) {
                ctx.scale(-1, 1);
            }
            if (this.isCritical) {
                ctx.shadowColor = '#FFD700';
                ctx.shadowBlur = 15;
            }
            const frameW = this.animation.frameWidth;
            const frameH = this.animation.frameHeight;
            const sourceX = this.frameX * frameW;
            ctx.drawImage(this.image, sourceX, 0, frameW, frameH, -this.spriteSize / 2, -this.spriteSize / 2, this.spriteSize, this.spriteSize);
        } else {
            // fallback
        }
        ctx.restore();
    }
}