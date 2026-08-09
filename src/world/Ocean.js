import * as THREE from 'three';

export class Ocean {
    constructor({ tabletProfile = false } = {}) {
        this.group = new THREE.Group();
        this.tabletProfile = tabletProfile;

        // Carregar a textura de normais realista
        const textureLoader = new THREE.TextureLoader();
        const normalMapTexture = textureLoader.load(`${import.meta.env.BASE_URL}assets/waternormals.jpg`);
        normalMapTexture.wrapS = normalMapTexture.wrapT = THREE.RepeatWrapping;

        // Geometria do plano - resolução suficiente para as ondas
        const oceanSegments = tabletProfile ? 112 : 176;
        const geometry = new THREE.PlaneGeometry(1200, 1200, oceanSegments, oceanSegments);
        geometry.rotateX(-Math.PI / 2); // Rotacionar para ficar plano no eixo XZ

        // Cores exatas solicitadas
        const colorDeep = new THREE.Color(0x0a1e3d);
        const colorShallow = new THREE.Color(0x1a5e8a);
        const colorSky = new THREE.Color(0x6faed4);
        const colorSun = new THREE.Color(0xfffae6);

        // Direção do sol normalizada
        const sunDirection = new THREE.Vector3(120, 150, 80).normalize();

        // Uniforms do Shader
        this.uniforms = {
            uTime: { value: 0.0 },
            uNormalMap: { value: normalMapTexture },
            uColorDeep: { value: colorDeep },
            uColorShallow: { value: colorShallow },
            uColorSky: { value: colorSky },
            uColorSun: { value: colorSun },
            uSunDirection: { value: sunDirection },
            uCameraPosition: { value: new THREE.Vector3() },
            uBoatPos: { value: new THREE.Vector2(0, 0) },
            uBoatDir: { value: new THREE.Vector2(0, -1) }
        };

        const vertexShader = `
            uniform float uTime;
            uniform vec2 uBoatPos;
            uniform vec2 uBoatDir;
            
            varying vec2 vUv;
            varying vec3 vWorldPosition;
            varying vec3 vNormal;
            varying float vElevation;
            varying vec3 vViewPosition;

            void main() {
                vUv = uv;
                vec3 pos = position;
                vec2 gridPos = pos.xz + uBoatPos;

                // Ondas principais — EXATAMENTE sincronizadas com Navigation.js
                // Formula: sin((x * dirX + z * dirZ) * freq + time * speed) * amp
                float w1 = sin((gridPos.x * 0.8 + gridPos.y * 0.6) * 0.06 + uTime * 1.6) * 0.42;
                float w2 = sin((-gridPos.x * 0.6 + gridPos.y * 0.8) * 0.12 + uTime * 2.2) * 0.18;
                float w3 = sin((gridPos.x * 0.35 - gridPos.y * 0.92) * 0.24 + uTime * 3.1) * 0.08;
                
                // Ondas visuais extras (não afetam a física)
                float w4 = sin((gridPos.x * 0.5 + gridPos.y * 0.5) * 0.45 + uTime * 4.0) * 0.04;
                float w5 = sin((-gridPos.x * 0.4 + gridPos.y * 0.7) * 0.70 + uTime * 5.5) * 0.02;
                
                float totalHeight = w1 + w2 + w3 + w4 + w5;
                
                // Distância elíptica alinhada com a orientação do barco para rebaixar a água sob todo o casco
                float fwd = dot(pos.xz, uBoatDir);
                float side = length(pos.xz - uBoatDir * fwd);
                float fwdNorm = fwd > 0.0 ? (fwd / 6.0) : (-fwd / 4.2);
                float sideNorm = side / 2.6;
                float hullDist = sqrt(fwdNorm * fwdNorm + sideNorm * sideNorm);
                float boatMask = smoothstep(0.7, 1.3, hullDist);
                
                float adjustedHeight = totalHeight * boatMask - (1.0 - boatMask) * 0.75;
                pos.y += adjustedHeight;
                vElevation = totalHeight;
                
                // Normais derivadas das ondas
                float dwdx = cos((gridPos.x * 0.8 + gridPos.y * 0.6) * 0.06 + uTime * 1.6) * 0.42 * 0.8 * 0.06
                           + cos((-gridPos.x * 0.6 + gridPos.y * 0.8) * 0.12 + uTime * 2.2) * 0.18 * (-0.6) * 0.12
                           + cos((gridPos.x * 0.35 - gridPos.y * 0.92) * 0.24 + uTime * 3.1) * 0.08 * 0.35 * 0.24;
                float dwdz = cos((gridPos.x * 0.8 + gridPos.y * 0.6) * 0.06 + uTime * 1.6) * 0.42 * 0.6 * 0.06
                           + cos((-gridPos.x * 0.6 + gridPos.y * 0.8) * 0.12 + uTime * 2.2) * 0.18 * 0.8 * 0.12
                           + cos((gridPos.x * 0.35 - gridPos.y * 0.92) * 0.24 + uTime * 3.1) * 0.08 * (-0.92) * 0.24;
                
                vNormal = normalize(vec3(-dwdx, 1.0, -dwdz));

                vec4 modelPosition = modelMatrix * vec4(pos, 1.0);
                vWorldPosition = modelPosition.xyz;
                
                vec4 viewPosition = viewMatrix * modelPosition;
                vViewPosition = viewPosition.xyz;
                
                gl_Position = projectionMatrix * viewPosition;
            }
        `;

        const fragmentShader = `
            uniform float uTime;
            uniform sampler2D uNormalMap;
            uniform vec3 uColorDeep;
            uniform vec3 uColorShallow;
            uniform vec3 uColorSky;
            uniform vec3 uColorSun;
            uniform vec3 uSunDirection;
            
            varying vec2 vUv;
            varying vec3 vWorldPosition;
            varying vec3 vNormal;
            varying float vElevation;
            varying vec3 vViewPosition;

            // Função para blend de normais
            vec3 blendNormals(vec3 n1, vec3 n2) {
                return normalize(vec3(n1.xy + n2.xy, n1.z * n2.z));
            }

            void main() {
                // Configuração das camadas de Normal Map rolando (scrolling)
                float timeScale = uTime * 0.05;
                vec2 uvScroll1 = (vWorldPosition.xz * 0.02) + vec2(timeScale * 0.5, timeScale * 0.3);
                vec2 uvScroll2 = (vWorldPosition.xz * 0.04) + vec2(-timeScale * 0.4, timeScale * 0.6);
                vec2 uvScroll3 = (vWorldPosition.xz * 0.08) + vec2(timeScale * 0.8, -timeScale * 0.2);
                
                // Amostrar normais
                vec3 n1 = texture2D(uNormalMap, uvScroll1).xyz * 2.0 - 1.0;
                vec3 n2 = texture2D(uNormalMap, uvScroll2).xyz * 2.0 - 1.0;
#ifdef TABLET_PROFILE
                vec3 n3 = n2;
#else
                vec3 n3 = texture2D(uNormalMap, uvScroll3).xyz * 2.0 - 1.0;
#endif
                
                // Misturar as camadas de normais
                vec3 surfaceNormal = blendNormals(blendNormals(n1, n2), n3);
                
                // Combinar a normal da malha geométrica com a normal da textura
                vec3 viewDir = normalize(cameraPosition - vWorldPosition);
                
                // Precisamos criar um TBN base (rudimentar) para aplicar a normal map no espaço do mundo
                vec3 worldNormal = normalize(vNormal + surfaceNormal.xzy * 0.4);

                // --- Gradiente de Cor (Profundo vs Raso) ---
                // Baseado na altura da onda (vElevation)
                float colorMix = smoothstep(-0.4, 0.6, vElevation);
                vec3 waterColor = mix(uColorDeep, uColorShallow, colorMix);

                // --- Subsurface Scattering Aproximado (SSS) ---
                // Simula a luz passando pelas cristas das ondas quando o sol está atrás da onda
                float sssIntensity = max(0.0, dot(viewDir, -uSunDirection)) * 0.5;
                float sssMix = smoothstep(0.2, 0.8, vElevation) * sssIntensity;
                waterColor += uColorShallow * sssMix * 1.5;

                // --- Espuma nas cristas (Foam / Whitecaps) ---
                float foamFactor = smoothstep(0.5, 0.9, vElevation);
                // Usamos a variação do normal map para quebrar a espuma e torná-la natural
                float foamNoise = clamp(n3.x * 2.0, 0.0, 1.0);
                vec3 foamColor = vec3(0.9, 0.95, 1.0);
                waterColor = mix(waterColor, foamColor, foamFactor * foamNoise * 0.8);

                // --- Fresnel Effect (Aproximação Schlick) ---
                float fresnelTerm = dot(viewDir, worldNormal);
                fresnelTerm = clamp(1.0 - fresnelTerm, 0.0, 1.0);
                float fresnelPower = pow(fresnelTerm, 4.0);
                // Reflexo do céu com Fresnel
                vec3 reflectionColor = mix(waterColor, uColorSky, fresnelPower);

                // --- Efeito Sun Sparkles / Glint ---
                // Reflexo especular ultra forte com quebra baseada no normal map 
                vec3 halfVector = normalize(uSunDirection + viewDir);
                float specularDot = max(0.0, dot(worldNormal, halfVector));
                
                // Perturbação agressiva da especular para criar milhares de pontos pequenos
                float glintNoise = clamp((n1.x + n2.y) * 0.5 + 0.5, 0.0, 1.0);
                float specularPower = pow(specularDot, 250.0); // Brilho concentrado
                
                // Adicionando um threshold no glintNoise para que sejam faíscas distintas
                float sparkles = step(0.65, glintNoise) * specularPower * 3.0; 
                
                // Adiciona uma base especular suave também
                float softSpecular = pow(specularDot, 30.0) * 0.2;
                
                vec3 finalColor = reflectionColor + (uColorSun * (sparkles + softSpecular));

                // --- Fog Atmosférico de Distância ---
                float distanceToCamera = length(vViewPosition);
                // Ajuste os valores de 200.0 e 800.0 conforme necessário para a escala do mundo
                float fogFactor = smoothstep(150.0, 500.0, distanceToCamera); 
                
                finalColor = mix(finalColor, uColorSky, fogFactor);

                gl_FragColor = vec4(finalColor, 1.0);
            }
        `;

        this.material = new THREE.ShaderMaterial({
            vertexShader,
            fragmentShader,
            uniforms: this.uniforms,
            defines: tabletProfile ? { TABLET_PROFILE: 1 } : {},
            side: THREE.FrontSide,
            wireframe: false,
            transparent: true, 
            depthWrite: true
        });

        this.mesh = new THREE.Mesh(geometry, this.material);
        this.group.add(this.mesh);
    }

    update(time, boatX, boatZ, heading = 0) {
        this.uniforms.uTime.value = time;
        this.uniforms.uBoatPos.value.set(boatX, boatZ);
        this.uniforms.uBoatDir.value.set(-Math.sin(heading), -Math.cos(heading));
        
        // A malha do oceano segue o barco para simular um oceano infinito
        this.mesh.position.set(boatX, 0, boatZ);
    }
}
