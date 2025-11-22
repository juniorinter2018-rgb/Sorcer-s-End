export class SceneManager {
    constructor(game) {
        this.game = game;
        this.currentScene = null;
    }

    /**
     * A função mais importante: faz a transição entre cenas.
     * @param {BaseScene} newScene - A nova instância da cena para a qual mudar.
     */
    goToScene(newScene) {
        // Se já houver uma cena ativa, chama o método de saída dela.
        if (this.currentScene && this.currentScene.exit) {
            this.currentScene.exit();
        }

        console.log(`Mudando para a cena: ${newScene.constructor.name}`);
        
        // Define a nova cena como a atual.
        this.currentScene = newScene;
        
        // Chama o método de entrada da nova cena.
        if (this.currentScene.enter) {
            this.currentScene.enter();
        }
    }

    /**
     * Delega o comando de update para a cena ativa.
     * @param {number} deltaTime - O tempo que passou desde o último frame.
     */
    update(deltaTime, unscaledDeltaTime) {
        if (this.currentScene && this.currentScene.update) {
            this.currentScene.update(deltaTime, unscaledDeltaTime);
        }
    }

    /**
     * Delega o comando de desenho para a cena ativa.
     * @param {CanvasRenderingContext2D} ctx - O contexto do canvas.
     */
    draw(ctx) {
        if (this.currentScene && this.currentScene.draw) {
            this.currentScene.draw(ctx);
        }
    }
}