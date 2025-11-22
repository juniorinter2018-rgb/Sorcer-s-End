import { WIDTH, HEIGHT } from '../constants.js';

const levelData = {
    levelName: "Arena da Floresta",
    playerStart: { "x": 150, "y": 590 }, 
    
    width: WIDTH,

    backgroundLayers: [
        { "image": "Layer_0009_2.png", "scrollSpeed": 0.1 }, 
        { "image": "Layer_0008_3.png", "scrollSpeed": 0.2 },
        { "image": "Layer_0007_Lights.png", "scrollSpeed": 0.3 },
        { "image": "Layer_0006_4.png", "scrollSpeed": 0.4 },
        { "image": "Layer_0005_5.png", "scrollSpeed": 0.5 },
        { "image": "Layer_0004_Lights.png", "scrollSpeed": 0.6 },
        { "image": "Layer_0003_6.png", "scrollSpeed": 0.7 },
        { "image": "Layer_0002_7.png", "scrollSpeed": 0.8 },
        { "image": "Layer_0001_8.png", "scrollSpeed": 0.9 },
        { "image": "Layer_0000_9.png", "scrollSpeed": 1.0 }
    ],

    decorationProps: [],

    patrolPoints: [
        { x: 150, y: 680 - 70 },
        { x: 1100, y: 680 - 70 },
        { x: 275, y: 350 - 70 },
        { x: 675, y: 450 - 70 },
        { x: 1075, y: 350 - 70 }
    ],

    terrain: function() {
        const groundQuadrantWidth = WIDTH / 9;
        const groundQuadrants = Array.from({ length: 9 }, (_, i) => ({
            x: i * groundQuadrantWidth,
            y: 670,
            w: groundQuadrantWidth,
            h: 70,
            id: `a${i + 1}`
        }));

        const platformLeftQuadrantWidth = 250 / 3;
        const platformLeftQuadrants = Array.from({ length: 3 }, (_, i) => ({
            x: 150 + i * platformLeftQuadrantWidth,
            y: 350,
            w: platformLeftQuadrantWidth,
            h: 45,
            id: `b1_${i}`
        }));
        
        const platformCenterQuadrantWidth = 250 / 3;
        const platformCenterQuadrants = Array.from({ length: 3 }, (_, i) => ({
            x: 550 + i * platformCenterQuadrantWidth,
            y: 450,
            w: platformCenterQuadrantWidth,
            h: 45,
            id: `b2_${i}`
        }));

        const platformRightQuadrantWidth = 250 / 3;
        const platformRightQuadrants = Array.from({ length: 3 }, (_, i) => ({
            x: 950 + i * platformRightQuadrantWidth,
            y: 350,
            w: platformRightQuadrantWidth,
            h: 45,
            id: `b3_${i}`
        }));

        return [
            { x: 0, y: 670, w: WIDTH, h: 70, type: 'ground', id: 'ground', quadrants: groundQuadrants, image: 'Layer_0000_9.png' },
            { x: 150, y: 350, w: 250, h: 45, type: 'thin', id: 'platform_left', image: 'plataforma.png', quadrants: platformLeftQuadrants },
            { x: 550, y: 450, w: 250, h: 45, type: 'thin', id: 'platform_center', image: 'plataforma.png', quadrants: platformCenterQuadrants },
            { x: 950, y: 350, w: 250, h: 45, type: 'thin', id: 'platform_right', image: 'plataforma.png', quadrants: platformRightQuadrants }
        ];
    },
    
    triggers: function() {
        return [];
    },
};

export default levelData;