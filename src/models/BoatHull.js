import * as THREE from 'three';

/**
 * BoatHull - Weathered Rustic Wooden Ship Bow matching IMAGEM PRINCIPAL JOGO.png
 */
export class BoatHull {
    constructor() {
        this.group = new THREE.Group();
        this.createMaterials();
        this.createBowStructure();
    }

    createMaterials() {
        const textures = this.generateRealisticWoodTextures();
        
        // Assoalho e Casco da Proa (Madeira Rústica Envelhecida e Aquecida)
        this.hullMaterial = new THREE.MeshStandardMaterial({
            map: textures.deckColorMap,
            normalMap: textures.deckNormalMap,
            normalScale: new THREE.Vector2(0.32, 0.32),
            roughness: 0.61,
            metalness: 0.02,
            side: THREE.DoubleSide
        });

        // Molduras e Amuradas (Tábua de borda de madeira maciça envelhecida)
        this.trimMaterial = new THREE.MeshStandardMaterial({
            map: textures.trimColorMap,
            normalMap: textures.trimNormalMap,
            normalScale: new THREE.Vector2(0.22, 0.22),
            roughness: 0.55,
            metalness: 0.03
        });

        // Bloco de Madeira da Ponta da Proa (Stem Post)
        this.stemMaterial = new THREE.MeshStandardMaterial({
            map: textures.stemColorMap,
            normalMap: textures.trimNormalMap,
            roughness: 0.58,
            metalness: 0.03
        });
    }

    generateRealisticWoodTextures() {
        const width = 1024;
        const height = 1024;

        // --- 1. DECK COLOR MAP (Tábuas Rústicas Marrom Aquecido com marcas de sal) ---
        const deckCanvas = document.createElement('canvas');
        deckCanvas.width = width;
        deckCanvas.height = height;
        const ctx = deckCanvas.getContext('2d');

        // Gradiente de madeira rústica de barco marinho clássico
        const baseGrad = ctx.createLinearGradient(0, 0, width, 0);
        baseGrad.addColorStop(0.0, '#865e3b');
        baseGrad.addColorStop(0.25, '#9d734a');
        baseGrad.addColorStop(0.5, '#785333');
        baseGrad.addColorStop(0.75, '#956b44');
        baseGrad.addColorStop(1.0, '#7f5836');
        ctx.fillStyle = baseGrad;
        ctx.fillRect(0, 0, width, height);

        // Variação de grão / ruído
        const imgData = ctx.getImageData(0, 0, width, height);
        const data = imgData.data;
        for (let i = 0; i < data.length; i += 4) {
            const noise = (Math.random() - 0.5) * 20;
            data[i] = Math.min(255, Math.max(0, data[i] + noise * 1.15));
            data[i+1] = Math.min(255, Math.max(0, data[i+1] + noise * 0.9));
            data[i+2] = Math.min(255, Math.max(0, data[i+2] + noise * 0.68));
        }
        ctx.putImageData(imgData, 0, 0);

        // Veios orgânicos finos longitudinais (escuros)
        ctx.strokeStyle = 'rgba(32, 16, 6, 0.45)';
        for (let i = 0; i < 300; i++) {
            ctx.beginPath();
            const startY = Math.random() * height;
            const amp = 5 + Math.random() * 25;
            const freq = 0.004 + Math.random() * 0.008;

            ctx.moveTo(0, startY);
            for (let x = 0; x < width; x += 20) {
                const y = startY + Math.sin(x * freq) * amp + (Math.random() - 0.5) * 3;
                ctx.lineTo(x, y);
            }
            ctx.lineWidth = 0.7 + Math.random() * 3.2;
            ctx.stroke();
        }

        // Riscos e ranhuras de sal esbranquiçados sob o sol (sal marítimo seco)
        ctx.strokeStyle = 'rgba(225, 210, 185, 0.28)';
        for (let i = 0; i < 180; i++) {
            ctx.beginPath();
            const startY = Math.random() * height;
            ctx.moveTo(0, startY);
            for (let x = 0; x < width; x += 30) {
                const y = startY + (Math.random() - 0.5) * 5;
                ctx.lineTo(x, y);
            }
            ctx.lineWidth = 0.5 + Math.random() * 2.2;
            ctx.stroke();
        }

        // Nós na madeira
        for (let i = 0; i < 24; i++) {
            const kx = Math.random() * width;
            const ky = Math.random() * height;
            const kr = 8 + Math.random() * 35;
            const kGrad = ctx.createRadialGradient(kx, ky, 0, kx, ky, kr);
            kGrad.addColorStop(0, 'rgba(20, 10, 3, 0.94)');
            kGrad.addColorStop(0.5, 'rgba(60, 30, 12, 0.45)');
            kGrad.addColorStop(1, 'rgba(95, 60, 30, 0)');
            ctx.fillStyle = kGrad;
            ctx.beginPath();
            ctx.arc(kx, ky, kr, 0, Math.PI * 2);
            ctx.fill();
        }

        // Vincos longitudinais de calafetagem entre as tábuas do convés
        const plankCount = 12;
        const plankWidth = width / plankCount;
        ctx.strokeStyle = 'rgba(10, 5, 2, 0.96)';
        ctx.lineWidth = 9;

        for (let p = 1; p < plankCount; p++) {
            const x = p * plankWidth;
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, height);
            ctx.stroke();

            // Pregos de ferro/latão escuro nas cabeças das tábuas
            ctx.fillStyle = '#140d07';
            for (let y = 90; y < height; y += 220) {
                const nailX = x + (Math.random() - 0.5) * 5;
                const nailY = y + (Math.random() - 0.5) * 10;
                ctx.beginPath();
                ctx.arc(nailX - 16, nailY, 5.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.beginPath();
                ctx.arc(nailX + 16, nailY, 5.5, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Manchas marotas de desgaste marinho
        for (let i = 0; i < 30; i++) {
            const sx = Math.random() * width;
            const sy = Math.random() * height;
            const sr = 40 + Math.random() * 140;
            const sGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
            sGrad.addColorStop(0, 'rgba(15, 18, 22, 0.24)');
            sGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = sGrad;
            ctx.beginPath();
            ctx.arc(sx, sy, sr, 0, Math.PI * 2);
            ctx.fill();
        }

        const deckColorMap = new THREE.CanvasTexture(deckCanvas);
        deckColorMap.colorSpace = THREE.SRGBColorSpace;
        deckColorMap.wrapS = THREE.RepeatWrapping;
        deckColorMap.wrapT = THREE.RepeatWrapping;
        deckColorMap.repeat.set(1, 1.6);

        // --- 2. DECK NORMAL MAP ---
        const deckNCanvas = document.createElement('canvas');
        deckNCanvas.width = width;
        deckNCanvas.height = height;
        const dnCtx = deckNCanvas.getContext('2d');
        dnCtx.fillStyle = '#8080ff';
        dnCtx.fillRect(0, 0, width, height);

        dnCtx.strokeStyle = '#6677d9'; // subtle recessed seams between planks
        dnCtx.lineWidth = 7;
        for (let p = 1; p < plankCount; p++) {
            const x = p * plankWidth;
            dnCtx.beginPath();
            dnCtx.moveTo(x, 0);
            dnCtx.lineTo(x, height);
            dnCtx.stroke();
        }

        const deckNormalMap = new THREE.CanvasTexture(deckNCanvas);
        deckNormalMap.wrapS = THREE.RepeatWrapping;
        deckNormalMap.wrapT = THREE.RepeatWrapping;
        deckNormalMap.repeat.set(1, 1.6);

        // --- 3. TRIM COLOR MAP (Amuradas e Bordo em Carvalho Escuro) ---
        const trimCanvas = document.createElement('canvas');
        trimCanvas.width = 512;
        trimCanvas.height = 512;
        const tCtx = trimCanvas.getContext('2d');

        const trimGrad = tCtx.createLinearGradient(0, 0, 512, 0);
        trimGrad.addColorStop(0, '#543920');
        trimGrad.addColorStop(0.5, '#6a4a2d');
        trimGrad.addColorStop(1, '#4d321b');
        tCtx.fillStyle = trimGrad;
        tCtx.fillRect(0, 0, 512, 512);

        // Veios em textura de amurada
        tCtx.strokeStyle = 'rgba(20, 10, 3, 0.45)';
        for (let i = 0; i < 170; i++) {
            tCtx.beginPath();
            const y = Math.random() * 512;
            tCtx.moveTo(0, y);
            tCtx.lineTo(512, y + (Math.random() - 0.5) * 12);
            tCtx.lineWidth = 1 + Math.random() * 4;
            tCtx.stroke();
        }

        const trimColorMap = new THREE.CanvasTexture(trimCanvas);
        trimColorMap.colorSpace = THREE.SRGBColorSpace;
        trimColorMap.wrapS = THREE.RepeatWrapping;
        trimColorMap.wrapT = THREE.RepeatWrapping;

        // --- 4. STEM POST COLOR MAP (Bloco da ponta da proa) ---
        const stemCanvas = document.createElement('canvas');
        stemCanvas.width = 512;
        stemCanvas.height = 512;
        const stCtx = stemCanvas.getContext('2d');
        stCtx.fillStyle = '#4a301a';
        stCtx.fillRect(0, 0, 512, 512);

        stCtx.strokeStyle = 'rgba(15, 8, 2, 0.5)';
        for (let i = 0; i < 200; i++) {
            stCtx.beginPath();
            const x = Math.random() * 512;
            stCtx.moveTo(x, 0);
            stCtx.lineTo(x + (Math.random() - 0.5) * 8, 512);
            stCtx.lineWidth = 1 + Math.random() * 3;
            stCtx.stroke();
        }

        const stemColorMap = new THREE.CanvasTexture(stemCanvas);
        stemColorMap.colorSpace = THREE.SRGBColorSpace;

        const trimNCanvas = document.createElement('canvas');
        trimNCanvas.width = 512;
        trimNCanvas.height = 512;
        const tnCtx = trimNCanvas.getContext('2d');
        tnCtx.fillStyle = '#8080ff';
        tnCtx.fillRect(0, 0, 512, 512);
        const trimNormalMap = new THREE.CanvasTexture(trimNCanvas);

        return { deckColorMap, deckNormalMap, trimColorMap, trimNormalMap, stemColorMap };
    }

    createBowStructure() {
        const length = 4.6;       // Extensão pra frente
        const rearWidth = 2.45;   // Largura na base da visão
        const bowRise = 0.48;     // Subida sutil até a ponta
        const deckY = -0.32;      // Nível do assoalho em relação à câmera

        // 1. Assoalho do Convés (Tábuas em V convergindo para a proa)
        const deckGeom = new THREE.BufferGeometry();
        const deckSegs = 24;
        const deckPositions = [];
        const deckUVs = [];
        const deckIndices = [];

        for (let i = 0; i <= deckSegs; i++) {
            const t = i / deckSegs; // 0 = retaguarda, 1 = ponta da proa
            const z = -length * t;
            // Curvatura triangular de proa de barco de pesca
            const w = (rearWidth * 0.5) * Math.pow(1 - t, 0.72);
            const y = deckY + bowRise * Math.pow(t, 2.0);

            deckPositions.push(-w, y, z);
            deckPositions.push(w, y, z);

            deckUVs.push(0.05, t * 1.5);
            deckUVs.push(0.95, t * 1.5);
        }

        for (let i = 0; i < deckSegs; i++) {
            const a = i * 2;
            const b = a + 1;
            const c = (i + 1) * 2;
            const d = c + 1;

            deckIndices.push(a, b, c);
            deckIndices.push(b, d, c);
        }

        deckGeom.setAttribute('position', new THREE.Float32BufferAttribute(deckPositions, 3));
        deckGeom.setAttribute('uv', new THREE.Float32BufferAttribute(deckUVs, 2));
        deckGeom.setIndex(deckIndices);
        deckGeom.computeVertexNormals();

        const deckMesh = new THREE.Mesh(deckGeom, this.hullMaterial);
        this.group.add(deckMesh);

        // 2. Amuradas Chanfradas Rústicas (Gunwales & Inwales)
        this.createBowGunwales(deckSegs, length, rearWidth, bowRise, deckY);

        // 3. Tábua Central de Junção de Proa (Keelson / Central Deck Spine)
        const spineWidth = 0.22;
        const spineGeom = new THREE.BoxGeometry(spineWidth, 0.05, length);
        spineGeom.translate(0, deckY + 0.025, -length / 2);
        const spineMesh = new THREE.Mesh(spineGeom, this.trimMaterial);
        spineMesh.rotation.x = -bowRise / length * 0.55;
        this.group.add(spineMesh);

        // 4. Bloco Robusto da Ponta da Proa (Stempost Head exatamente como na IMAGEM PRINCIPAL JOGO.png)
        const stemWidth = 0.19;
        const stemHeight = 0.38; 
        const stemDepth = 0.26;
        const stemGeom = new THREE.BoxGeometry(stemWidth, stemHeight, stemDepth);
        const stemMesh = new THREE.Mesh(stemGeom, this.stemMaterial);
        stemMesh.position.set(0, deckY + bowRise + 0.15, -length + 0.08);
        stemMesh.rotation.x = -0.10;
        this.group.add(stemMesh);

        // Tampo ornamentado do poste da proa
        const capGeom = new THREE.BoxGeometry(0.23, 0.07, 0.30);
        const capMesh = new THREE.Mesh(capGeom, this.stemMaterial);
        capMesh.position.set(0, stemHeight / 2 + 0.035, 0);
        stemMesh.add(capMesh);

        // 5. Nervuras e Encaixes Internos de Madeira (Internal Framing Ribs)
        const numRibs = 4;
        for (let r = 1; r < numRibs; r++) {
            const t = r / numRibs;
            const z = -length * t;
            const w = (rearWidth * 0.5) * Math.pow(1 - t, 0.72);
            const y = deckY + bowRise * Math.pow(t, 2.0);

            const ribThickness = 0.07;
            const ribHeight = 0.12;

            // Rib Esquerdo
            const ribLeftGeom = new THREE.BoxGeometry(w * 0.92, ribHeight, ribThickness);
            ribLeftGeom.translate(-w * 0.46, ribHeight / 2, 0);
            const ribLeft = new THREE.Mesh(ribLeftGeom, this.trimMaterial);
            ribLeft.position.set(0, y, z);
            this.group.add(ribLeft);

            // Rib Direito
            const ribRightGeom = new THREE.BoxGeometry(w * 0.92, ribHeight, ribThickness);
            ribRightGeom.translate(w * 0.46, ribHeight / 2, 0);
            const ribRight = new THREE.Mesh(ribRightGeom, this.trimMaterial);
            ribRight.position.set(0, y, z);
            this.group.add(ribRight);
        }
    }

    createBowGunwales(segments, length, rearWidth, bowRise, deckY) {
        const positions = [];
        const uvs = [];
        const indices = [];

        const widthOut = 0.15; // Espessura da amurada
        const heightUp = 0.16; // Altura em relação ao deck

        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const z = -length * t;
            const w = (rearWidth * 0.5) * Math.pow(1 - t, 0.72);
            const y = deckY + bowRise * Math.pow(t, 2.0);

            // Perfil da amurada esquerda
            positions.push(
                -w, y, z,                          // 0: in-bot
                -w - widthOut, y + 0.03, z,        // 1: out-bot
                -w, y + heightUp, z,               // 2: in-top
                -w - widthOut * 0.85, y + heightUp, z// 3: out-top
            );

            // Perfil da amurada direita
            positions.push(
                w, y, z,                           // 4: in-bot
                w + widthOut, y + 0.03, z,         // 5: out-bot
                w, y + heightUp, z,                // 6: in-top
                w + widthOut * 0.85, y + heightUp, z // 7: out-top
            );

            const uvT = t * 4;
            uvs.push(
                0, uvT, 0.3, uvT, 0.7, uvT, 1, uvT,
                0, uvT, 0.3, uvT, 0.7, uvT, 1, uvT
            );
        }

        for (let i = 0; i < segments; i++) {
            const r1 = i * 8;
            const r2 = (i + 1) * 8;

            // Face superior esquerda
            indices.push(r1+2, r2+2, r1+3);
            indices.push(r1+3, r2+2, r2+3);

            // Face interna esquerda
            indices.push(r1+0, r2+0, r1+2);
            indices.push(r1+2, r2+0, r2+2);

            // Face externa esquerda
            indices.push(r1+1, r1+3, r2+1);
            indices.push(r2+1, r1+3, r2+3);

            // Face superior direita
            indices.push(r1+6, r1+7, r2+6);
            indices.push(r1+7, r2+7, r2+6);

            // Face interna direita
            indices.push(r1+4, r1+6, r2+4);
            indices.push(r1+6, r2+6, r2+4);

            // Face externa direita
            indices.push(r1+5, r2+5, r1+7);
            indices.push(r1+7, r2+5, r2+7);
        }

        const gunwaleGeom = new THREE.BufferGeometry();
        gunwaleGeom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        gunwaleGeom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        gunwaleGeom.setIndex(indices);
        gunwaleGeom.computeVertexNormals();

        const gunwales = new THREE.Mesh(gunwaleGeom, this.trimMaterial);
        this.group.add(gunwales);
    }
}
