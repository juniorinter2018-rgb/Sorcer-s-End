import { PhysicsEntity } from './physicsEntity.js';
import { EntityType, AnimationState } from '../constants.js';

export class Errante extends PhysicsEntity {
    constructor(x, y, direction = 0) {
        super(x, y, 60, 90);
        this.type = EntityType.ENEMY;
        
        // Flag para saber se conta para a onda ou não
        this.isAmbient = false;

        this.stats = {
            maxHp: 180,
            currentHp: 180,
            damage: 25,
            speed: 140,
            expValue: 45
        };

        this.animations = {
            [AnimationState.IDLE]: { src: 'img/errante/idle.png', maxFrame: 4, fps: 6 },
            [AnimationState.RUN]: { src: 'img/errante/idle.png', maxFrame: 4, fps: 8 }, // Reutilizando idle por enquanto se não tiver run
            [AnimationState.ATTACK_FORWARD]: { src: 'img/errante/idle.png', maxFrame: 4, fps: 10 },
            [AnimationState.HURT]: { src: 'img/errante/hurt.png', maxFrame: 2, fps: 5, loop: false },
            [AnimationState.DEATH]: { src: 'img/errante/dead.png', maxFrame: 4, fps: 6, loop: false }
        };

        // Carregar imagens
        Object.values(this.animations).forEach(anim => {
            anim.spriteSheet = new Image();
            anim.spriteSheet.src = anim.src;
        });

        this.currentState = AnimationState.IDLE;
        this.frameX = 0;
        this.frameTimer = 0;
        
        // Direção inicial (passada pelo Spawner)
        this.lastMoveDir = direction !== 0 ? direction : (Math.random() < 0.5 ? 1 : -1);
        
        this.attackCooldown = 2000;
        this.lastAttackTime = 0;
        this.aggroRange = 600;
        this.attackRange = 80;
        
        this.isGlacialSlowed = false;
    }

    update(deltaTime, player, collidables) {
        if (this.currentState === AnimationState.DEATH) {
            this.updateAnimation(deltaTime);
            return;
        }

        const distToPlayer = player ? Math.hypot(player.x - this.x, player.y - this.y) : Infinity;
        
        // Lógica de IA
        if (this.currentState !== AnimationState.HURT) {
            if (player && !player.markedForDeletion && distToPlayer < this.aggroRange) {
                // Persegue o jogador
                const dx = (player.x + player.w/2) - (this.x + this.w/2);
                this.lastMoveDir = dx > 0 ? 1 : -1;
                
                if (Math.abs(dx) > this.attackRange - 10) {
                    this.vx = this.lastMoveDir * this.stats.speed;
                    this.setState(AnimationState.RUN);
                } else {
                    this.vx = 0;
                    // Tenta atacar
                    if (performance.now() - this.lastAttackTime > this.attackCooldown) {
                        this.setState(AnimationState.ATTACK_FORWARD);
                        this.lastAttackTime = performance.now();
                    } else if (this.currentState !== AnimationState.ATTACK_FORWARD) {
                        this.setState(AnimationState.IDLE);
                    }
                }
            } else {
                // Comportamento passivo (se for ambiente e estiver longe, continua andando na direção inicial)
                if (this.isAmbient) {
                    this.vx = this.lastMoveDir * (this.stats.speed * 0.5);
                    this.setState(AnimationState.RUN);
                } else {
                    this.vx = 0;
                    this.setState(AnimationState.IDLE);
                }
            }
        }

        // Aplica Gravidade
        if (!this.onGround) {
            this.vy += 1500 * deltaTime;
        }

        // Aplica Movimento Horizontal
        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;

        // Colisões
        this.checkVerticalCollisions(collidables, deltaTime);
        this.checkHorizontalCollisions(collidables);

        // Animação
        this.updateAnimation(deltaTime);
    }

    // Métodos de física herdados ou repetidos para garantir funcionamento independente
    checkVerticalCollisions(collidables, deltaTime) {
        this.onGround = false;
        for (const platform of collidables) {
            if (!platform.isSolid) continue;
            if (this.x < platform.x + platform.w && this.x + this.w > platform.x) {
                const entityBottom = this.y + this.h;
                const prevEntityBottom = entityBottom - (this.vy * deltaTime);
                if (prevEntityBottom <= platform.y && entityBottom >= platform.y) {
                    this.y = platform.y - this.h;
                    this.vy = 0;
                    this.onGround = true;
                }
            }
        }
    }

    checkHorizontalCollisions(collidables) {
        for (const platform of collidables) {
            if (!platform.isSolid || platform.type === 'thin') continue;
            if (this.x < platform.x + platform.w && this.x + this.w > platform.x && 
                this.y < platform.y + this.h && this.y + this.h > platform.y) {
                
                if (this.vx > 0) this.x = platform.x - this.w;
                else if (this.vx < 0) this.x = platform.x + platform.w;
                this.vx = 0;
            }
        }
    }

    updateAnimation(deltaTime) {
        const anim = this.animations[this.currentState];
        if (!anim) return;
        this.frameTimer += deltaTime * 1000;
        if (this.frameTimer >= 1000 / anim.fps) {
            this.frameTimer = 0;
            if (this.frameX < anim.maxFrame - 1) {
                this.frameX++;
            } else {
                if (this.currentState === AnimationState.DEATH) {
                    this.markedForDeletion = true; // Remove após morte
                } else if (anim.loop !== false) {
                    this.frameX = 0;
                } else {
                    this.setState(AnimationState.IDLE); // Volta pra idle após ataque/hurt
                }
            }
        }
    }

    setState(newState) {
        if (this.currentState !== newState) {
            this.currentState = newState;
            this.frameX = 0;
            this.frameTimer = 0;
        }
    }

    takeDamage(amount, isCritical = false, attacker = null) {
        if (this.currentState === AnimationState.DEATH) return 0;
        
        this.stats.currentHp -= amount;
        this.setState(AnimationState.HURT);
        
        if (this.stats.currentHp <= 0) {
            this.stats.currentHp = 0;
            this.setState(AnimationState.DEATH);
        }
        return amount;
    }

    draw(ctx) {
        const anim = this.animations[this.currentState];
        if (anim && anim.spriteSheet.complete) {
            // Assumindo sprites de 128x128 ou similar, ajusta o desenho centralizado
            const spriteSize = 128; 
            const drawX = this.lastMoveDir === 1 ? this.x - (spriteSize - this.w)/2 : -(this.x - (spriteSize - this.w)/2) - spriteSize;
            const drawY = this.y - (spriteSize - this.h); // Alinha pé com chão

            ctx.save();
            if (this.lastMoveDir === -1) ctx.scale(-1, 1);
            
            // Filtro de gelo
            if (this.isGlacialSlowed) {
                ctx.filter = 'hue-rotate(180deg) saturate(200%) brightness(1.2)';
            }

            ctx.drawImage(
                anim.spriteSheet,
                this.frameX * spriteSize, 0,
                spriteSize, spriteSize,
                drawX, drawY,
                spriteSize, spriteSize
            );
            
            ctx.restore();
        }
        
        // Barra de vida simples
        if (this.stats.currentHp < this.stats.maxHp && this.currentState !== AnimationState.DEATH) {
            ctx.fillStyle = 'red';
            ctx.fillRect(this.x, this.y - 10, this.w, 5);
            ctx.fillStyle = '#00ff00';
            ctx.fillRect(this.x, this.y - 10, this.w * (this.stats.currentHp / this.stats.maxHp), 5);
        }
    }
}