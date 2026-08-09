import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

export class Sky {
    constructor(scene, renderer) {
        this.scene = scene;
        this.renderer = renderer;
        
        this.setupLights();
        this.setupFallbackSky();
        this.loadHDRI();
    }
    
    setupLights() {
        // HemisphereLight: sky color 0x87CEEB, ground color 0x0a2e4a, intensity 0.5
        this.hemiLight = new THREE.HemisphereLight(0x87ceeb, 0x0a2e4a, 0.5);
        this.scene.add(this.hemiLight);
        
        // DirectionalLight: color 0xfffaeb, intensity 1.8, position (120, 150, 80)
        this.dirLight = new THREE.DirectionalLight(0xfffaeb, 1.8);
        this.dirLight.position.set(120, 150, 80);
        this.scene.add(this.dirLight);
    }
    
    setupFallbackSky() {
        const geometry = new THREE.SphereGeometry(900, 32, 16);
        
        // Simple gradient vertex colors for fallback
        const colors = [];
        const positions = geometry.attributes.position;
        const colorTop = new THREE.Color(0x3a7bd5); // deeper blue zenith
        const colorBottom = new THREE.Color(0x87ceeb); // light horizon
        
        for (let i = 0; i < positions.count; i++) {
            const y = positions.getY(i);
            const normalizedY = Math.max(0, Math.min(1, (y + 900) / 1800)); // Map -900..900 to 0..1
            
            const color = colorBottom.clone().lerp(colorTop, normalizedY);
            colors.push(color.r, color.g, color.b);
        }
        
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        
        const material = new THREE.MeshBasicMaterial({
            vertexColors: true,
            side: THREE.BackSide,
            fog: false
        });
        
        this.fallbackSky = new THREE.Mesh(geometry, material);
        this.scene.add(this.fallbackSky);
    }
    
    loadHDRI() {
        if (!this.renderer) return;
        
        const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
        pmremGenerator.compileEquirectangularShader();
        
        new HDRLoader().load(
            `${import.meta.env.BASE_URL}assets/sky.hdr`,
            (texture) => {
                const envMap = pmremGenerator.fromEquirectangular(texture).texture;
                
                this.scene.background = envMap;
                this.scene.environment = envMap;
                
                texture.dispose();
                pmremGenerator.dispose();
                
                // Remove fallback sky once HDRI loads
                if (this.fallbackSky) {
                    this.scene.remove(this.fallbackSky);
                    this.fallbackSky.geometry.dispose();
                    this.fallbackSky.material.dispose();
                    this.fallbackSky = null;
                }
            },
            undefined,
            (error) => {
                console.error('Error loading HDRI:', error);
            }
        );
    }
    
    update(boatX, boatZ) {
        // Only move the fallback sky. The HDRI environment map works infinitely from any position.
        if (this.fallbackSky) {
            this.fallbackSky.position.set(boatX, 0, boatZ);
        }
    }
}
