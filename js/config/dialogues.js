// js/config/dialogues.js

import { PlayerClassType } from '../constants.js';

/**
 * Banco de dados de todos os diálogos de introdução.
 * A chave de cada entrada corresponde ao 'id' do personagem.
 */
export const DIALOGUES = {
    [PlayerClassType.ARCHMAGE]: [
        { speaker: "Vexian", text: "Eu vejo uma falha. Uma criação aleatória que se agarra a uma existência sem propósito. A Entidade oferece a solução." },
        { speaker: "Azrael", text: "O nosso propósito nasce da nossa liberdade, algo que a sua tirania jamais vai entender. Este mundo não será corrigido." },
        { speaker: "Vexian", text: "Liberdade... é só o nome que vocês dão para a bagunça de vocês. Avancem. Matem esse imbecil." }
    ],
    [PlayerClassType.PYROMANCER]: [
        { speaker: "Vexian", text: "Eu vejo uma falha. Uma criação aleatória que se agarra a uma existência sem propósito. A Entidade oferece a correção." },
        { speaker: "Camica", text: "A única falha que eu vejo aqui é você. E o único propósito que importa é o meu: te apagar da existência." },
        { speaker: "Vexian", text: "Fúria... a mais previsível das emoções. Avancem. Mostrem a esta chama insolente como o seu calor é passageiro." }
    ],
    [PlayerClassType.CRYOMANCER]: [
        { speaker: "Vexian", text: "Eu vejo uma falha. Uma criação aleatória que se agarra a uma existência sem propósito. A Entidade oferece a solução." },
        { speaker: "Zek", text: "Esse papo todo de 'solução', 'propósito'... Tá achando que isso aqui é um jogo indie com narrativa filosófica? Porque meus objetivos na missão são bem mais simples." },
        { speaker: "Vexian", text: "...jogo? Indie? A sua insanidade é mais complexa do que eu imaginava. Avancem. Apaguem este erro da existência." }
    ]
};