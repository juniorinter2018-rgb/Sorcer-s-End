import { EntityType } from '../../constants.js';
import { FloatingNumber } from '../floatingNumber.js';

export class GreyFuryBlade {
    constructor(player, path, damage) {
        this.type = EntityType.PLAYER_EFFECT;
        this.player = player;
        this.path = path;
        this.damage = damage;
        this.color = player.selectedCharacter.color || '#ff4500';
        this.markedForDeletion = false;

        // Velocidade reduzida para 1000 para dar mais impacto visual
        this.speed = 2800;
        this.currentPointIndex = 1;
        
        // Dimensões do Losango (Longo e afiado)
        this.w = 40;
        this.h = 20;
        
        this.x = path[0] ? path[0].x - this.w / 2 : player.x;
        this.y = path[0] ? path[0].y - this.h / 2 : player.y;
        
        this.vx = 0;
        this.vy = 0;

        this.enemiesHitThisSegment = new Set();
        
        this.particles = [];
    }

    update(deltaTime) {
        if (this.currentPointIndex >= this.path.length) {
            this.markedForDeletion = true;
            return;
        }

        const target = this.path[this.currentPointIndex];
        // Centraliza o alvo para que o centro do losango viaje na linha
        const targetX = target.x - this.w / 2;
        const targetY = target.y - this.h / 2;

        const dx = targetX - this.x;
        const dy = targetY - this.y;
        const distance = Math.hypot(dx, dy);
        const moveDistance = this.speed * deltaTime;

        if (distance < moveDistance) {
            this.x = targetX;
            this.y = targetY;
            this.checkCollisionAtCurrentPosition();
            
            this.currentPointIndex++;
            this.enemiesHitThisSegment.clear();
        } else {
            this.vx = (dx / distance) * this.speed;
            this.vy = (dy / distance) * this.speed;
            
            this.x += this.vx * deltaTime;
            this.y += this.vy * deltaTime;
            
            this.checkCollisionAtCurrentPosition();
        }
        
        // Calcula o ângulo para rotação e para o rastro
        const angle = Math.atan2(this.vy, this.vx);
        const centerX = this.x + this.w / 2;
        const centerY = this.y + this.h / 2;
        
        // O rastro sai da ponta de trás (cauda)
        const tailX = centerX - Math.cos(angle) * (this.w / 2);
        const tailY = centerY - Math.sin(angle) * (this.w / 2);

        // Gera rastro de fogo
        const particlesPerFrame = 8;
        for(let i = 0; i < particlesPerFrame; i++) {
            this.particles.push({
                x: tailX + (Math.random() - 0.5) * 15,
                y: tailY + (Math.random() - 0.5) * 15,
                // Partículas são empurradas para trás
                vx: -Math.cos(angle) * (Math.random() * 150 + 50), 
                vy: -Math.sin(angle) * (Math.random() * 150 + 50),
                life: 1.0,
                decay: 2.5 + Math.random() * 2,
                size: Math.random() * 4 + 2,
                color: Math.random() < 0.4 ? this.color : (Math.random() < 0.7 ? '#ff8800' : '#ffffff')
            });
        }
        
        // Atualiza partículas
        for (let i = this.particles.length - 1; i >= 0; i--) {
            let p = this.particles[i];
            p.x += p.vx * deltaTime;
            p.y += p.vy * deltaTime;
            p.life -= p.decay * deltaTime;
            if (p.life <= 0) this.particles.splice(i, 1);
        }
    }

    checkCollisionAtCurrentPosition() {
        const scene = this.player.scene;
        if (!scene) return;

        for (const entity of scene.entities) {
            if (entity.type === EntityType.ENEMY && !entity.markedForDeletion) {
                // Colisão simples retangular ajustada para o centro
                if (this.collidesWith(entity) && !this.enemiesHitThisSegment.has(entity)) {
                    
                    const damageDealt = entity.takeDamage(this.damage, false, this.player);
                    
                    scene.addEntity(new FloatingNumber(entity.x + entity.w / 2, entity.y, damageDealt, this.color));
                    this.enemiesHitThisSegment.add(entity);
                    
                    if (this.player.stats.isGlacialEraActive) {
                        const glacialDamage = entity.takeDamage(2, false, this.player);
                        if (glacialDamage > 0) {
                            scene.addEntity(new FloatingNumber(entity.x + entity.w / 2, entity.y + 25, glacialDamage, '#00ced1'));
                        }
                    }
                }
            }
        }
    }

    collidesWith(entity) {
        // Hitbox um pouco menor que o sprite para ser mais justa (focar no centro/corte)
        const hitPadding = 10;
        return (
            this.x + hitPadding < entity.x + entity.w &&
            this.x + this.w - hitPadding > entity.x &&
            this.y + hitPadding < entity.y + entity.h &&
            this.y + this.h - hitPadding > entity.y
        );
    }

    draw(ctx) {
        if (this.path.length === 0) return;

        // Desenha rastro de partículas
        this.particles.forEach(p => {
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI*2);
            ctx.fill();
        });
        ctx.globalAlpha = 1.0;

        if (this.markedForDeletion) return;

        ctx.save();
        
        // Rotaciona o contexto para que a ponta aponte para a direção do movimento
        const angle = Math.atan2(this.vy, this.vx);
        
        ctx.translate(this.x + this.w / 2, this.y + this.h / 2);
        ctx.rotate(angle);
        
        // Efeitos de brilho
        ctx.fillStyle = this.color;
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 30;
        
        // Desenha o Losango (Ponta sempre em w/2 devido à rotação)
        ctx.beginPath();
        ctx.moveTo(-this.w / 2, 0); // Trás
        ctx.lineTo(-this.w / 4, -this.h / 2); 
        ctx.lineTo(this.w / 2, 0);  // Frente (Ponta de ataque)
        ctx.lineTo(-this.w / 4, this.h / 2);  
        ctx.closePath();
        ctx.fill();
        
        // Núcleo branco brilhante
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.moveTo(-this.w / 2 + 10, 0); 
        ctx.lineTo(-this.w / 4 + 5, -this.h / 2 + 4); 
        ctx.lineTo(this.w / 2 - 5, 0);  
        ctx.lineTo(-this.w / 4 + 5, this.h / 2 - 4);  
        ctx.closePath();
        ctx.fill();
        
        ctx.restore();
    }
}