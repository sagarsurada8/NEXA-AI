// Nexa AI — Three.js Spatial Neural Field & Holographic Core
(function () {
    const canvas = document.getElementById("three-bg-canvas");
    if (!canvas || typeof THREE === "undefined") {
        window.NexaThreeScene = {
            setState: () => {},
            setTheme: () => {},
            setHasMessages: () => {},
            toggleEnabled: () => false,
            isEnabled: () => false,
        };
        return;
    }

    let renderer, scene, camera;
    let particleSystem, particleGeometry, particleMaterial;
    let lineSegments, lineGeometry, lineMaterial;
    let coreGroup, coreWire, coreInner, ringOne, ringTwo;
    let animationFrameId = null;

    const state = {
        enabled: true,
        mode: "idle", // "idle" | "thinking" | "recording"
        theme: document.documentElement.getAttribute("data-theme") || "dark",
        hasMessages: false,
        mouseX: 0,
        mouseY: 0,
        targetMouseX: 0,
        targetMouseY: 0,
        energy: 1.0,
        targetEnergy: 1.0,
    };

    const PARTICLE_COUNT = 90;
    const BOUNDS = 34;
    const CONNECTION_DIST = 9.2;
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const velocities = [];
    const maxLines = (PARTICLE_COUNT * (PARTICLE_COUNT - 1)) / 2;
    const linePositions = new Float32Array(maxLines * 6);
    const lineColors = new Float32Array(maxLines * 6);

    function createGlowSpriteTexture() {
        const size = 64;
        const c = document.createElement("canvas");
        c.width = size;
        c.height = size;
        const ctx = c.getContext("2d");
        const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        grad.addColorStop(0, "rgba(255, 255, 255, 1)");
        grad.addColorStop(0.28, "rgba(180, 235, 255, 0.85)");
        grad.addColorStop(0.65, "rgba(99, 102, 241, 0.25)");
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);
        const texture = new THREE.CanvasTexture(c);
        return texture;
    }

    function getThemePalette() {
        if (state.theme === "light") {
            return {
                particle: new THREE.Color(0x4f46e5),
                lineA: new THREE.Color(0x4f46e5),
                lineB: new THREE.Color(0x06b6d4),
                coreWire: 0x4f46e5,
                coreInner: 0x06b6d4,
                ringOne: 0x6366f1,
                ringTwo: 0xa855f7,
                wireOpacity: 0.2,
                lineOpacity: 0.18,
                particleOpacity: 0.6,
            };
        }
        return {
            particle: new THREE.Color(0x67e8f9),
            lineA: new THREE.Color(0x22d3ee),
            lineB: new THREE.Color(0xa855f7),
            coreWire: 0x6366f1,
            coreInner: 0x22d3ee,
            ringOne: 0x22d3ee,
            ringTwo: 0xc084fc,
            wireOpacity: 0.26,
            lineOpacity: 0.26,
            particleOpacity: 0.85,
        };
    }

    function initScene() {
        try {
            renderer = new THREE.WebGLRenderer({
                canvas: canvas,
                antialias: true,
                alpha: true,
                powerPreference: "high-performance",
            });
        } catch (err) {
            console.warn("WebGL unavailable, disabling 3D background:", err);
            state.enabled = false;
            return false;
        }

        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(window.innerWidth, window.innerHeight);

        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 120);
        camera.position.z = 26;

        const palette = getThemePalette();

        // 1. Floating 3D Neural Particles
        for (let i = 0; i < PARTICLE_COUNT; i++) {
            positions[i * 3] = (Math.random() - 0.5) * BOUNDS * 1.6;
            positions[i * 3 + 1] = (Math.random() - 0.5) * BOUNDS;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 18 - 4;
            velocities.push({
                x: (Math.random() - 0.5) * 0.028,
                y: (Math.random() - 0.5) * 0.028,
                z: (Math.random() - 0.5) * 0.018,
            });
        }

        particleGeometry = new THREE.BufferGeometry();
        particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

        particleMaterial = new THREE.PointsMaterial({
            size: 0.95,
            map: createGlowSpriteTexture(),
            color: palette.particle,
            transparent: true,
            opacity: palette.particleOpacity,
            depthWrite: false,
            blending: state.theme === "dark" ? THREE.AdditiveBlending : THREE.NormalBlending,
        });

        particleSystem = new THREE.Points(particleGeometry, particleMaterial);
        scene.add(particleSystem);

        // 2. Dynamic Synapse Connection Lines
        lineGeometry = new THREE.BufferGeometry();
        lineGeometry.setAttribute("position", new THREE.BufferAttribute(linePositions, 3));
        lineGeometry.setAttribute("color", new THREE.BufferAttribute(lineColors, 3));

        lineMaterial = new THREE.LineBasicMaterial({
            vertexColors: true,
            transparent: true,
            opacity: palette.lineOpacity,
            depthWrite: false,
            blending: state.theme === "dark" ? THREE.AdditiveBlending : THREE.NormalBlending,
        });

        lineSegments = new THREE.LineSegments(lineGeometry, lineMaterial);
        scene.add(lineSegments);

        // 3. Central Holographic Neural Core (Icosahedron + Dual Orbital Rings)
        coreGroup = new THREE.Group();
        coreGroup.position.set(0, 1.5, -10);

        const outerGeo = new THREE.IcosahedronGeometry(7.2, 1);
        const outerWireGeo = new THREE.WireframeGeometry(outerGeo);
        const outerMat = new THREE.LineBasicMaterial({
            color: palette.coreWire,
            transparent: true,
            opacity: palette.wireOpacity,
        });
        coreWire = new THREE.LineSegments(outerWireGeo, outerMat);
        coreGroup.add(coreWire);

        const innerGeo = new THREE.OctahedronGeometry(3.8, 0);
        const innerWireGeo = new THREE.WireframeGeometry(innerGeo);
        const innerMat = new THREE.LineBasicMaterial({
            color: palette.coreInner,
            transparent: true,
            opacity: palette.wireOpacity * 1.15,
        });
        coreInner = new THREE.LineSegments(innerWireGeo, innerMat);
        coreGroup.add(coreInner);

        const ringGeo1 = new THREE.TorusGeometry(9.6, 0.04, 8, 84);
        const ringMat1 = new THREE.MeshBasicMaterial({
            color: palette.ringOne,
            transparent: true,
            opacity: 0.24,
        });
        ringOne = new THREE.Mesh(ringGeo1, ringMat1);
        ringOne.rotation.x = Math.PI / 3;
        coreGroup.add(ringOne);

        const ringGeo2 = new THREE.TorusGeometry(11.4, 0.035, 8, 84);
        const ringMat2 = new THREE.MeshBasicMaterial({
            color: palette.ringTwo,
            transparent: true,
            opacity: 0.2,
        });
        ringTwo = new THREE.Mesh(ringGeo2, ringMat2);
        ringTwo.rotation.x = -Math.PI / 3.4;
        ringTwo.rotation.y = Math.PI / 5;
        coreGroup.add(ringTwo);

        scene.add(coreGroup);

        bindEvents();
        return true;
    }

    function bindEvents() {
        window.addEventListener("resize", onResize);
        window.addEventListener("pointermove", (e) => {
            state.targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
            state.targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
        });
    }

    function onResize() {
        if (!renderer || !camera) return;
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    }

    function applyPalette() {
        if (!particleMaterial || !coreWire) return;
        const p = getThemePalette();
        const blending = state.theme === "dark" ? THREE.AdditiveBlending : THREE.NormalBlending;

        particleMaterial.color.copy(p.particle);
        particleMaterial.opacity = p.particleOpacity;
        particleMaterial.blending = blending;
        particleMaterial.needsUpdate = true;

        lineMaterial.opacity = p.lineOpacity;
        lineMaterial.blending = blending;
        lineMaterial.needsUpdate = true;

        coreWire.material.color.setHex(p.coreWire);
        coreInner.material.color.setHex(p.coreInner);
        ringOne.material.color.setHex(p.ringOne);
        ringTwo.material.color.setHex(p.ringTwo);
    }

    function animate(time) {
        if (!state.enabled) return;
        animationFrameId = requestAnimationFrame(animate);

        const t = time * 0.001;

        // Smooth mouse parallax & energy transitions
        state.mouseX += (state.targetMouseX - state.mouseX) * 0.04;
        state.mouseY += (state.targetMouseY - state.mouseY) * 0.04;
        state.energy += (state.targetEnergy - state.energy) * 0.06;

        const speedBoost = state.energy;
        const posAttr = particleGeometry.attributes.position;
        const arr = posAttr.array;

        const halfW = BOUNDS * 0.85;
        const halfH = BOUNDS * 0.55;

        for (let i = 0; i < PARTICLE_COUNT; i++) {
            const idx = i * 3;
            arr[idx] += velocities[i].x * speedBoost;
            arr[idx + 1] += velocities[i].y * speedBoost;
            arr[idx + 2] += velocities[i].z * speedBoost;

            if (arr[idx] > halfW || arr[idx] < -halfW) velocities[i].x *= -1;
            if (arr[idx + 1] > halfH || arr[idx + 1] < -halfH) velocities[i].y *= -1;
            if (arr[idx + 2] > 6 || arr[idx + 2] < -16) velocities[i].z *= -1;
        }
        posAttr.needsUpdate = true;

        // Compute dynamic neural connections
        const palette = getThemePalette();
        const cA = palette.lineA;
        const cB = palette.lineB;
        let vertexIndex = 0;
        let colorIndex = 0;
        const distSqThreshold = CONNECTION_DIST * CONNECTION_DIST;

        for (let i = 0; i < PARTICLE_COUNT; i++) {
            const ax = arr[i * 3];
            const ay = arr[i * 3 + 1];
            const az = arr[i * 3 + 2];

            for (let j = i + 1; j < PARTICLE_COUNT; j++) {
                const bx = arr[j * 3];
                const by = arr[j * 3 + 1];
                const bz = arr[j * 3 + 2];

                const dx = ax - bx;
                const dy = ay - by;
                const dz = az - bz;
                const d2 = dx * dx + dy * dy + dz * dz;

                if (d2 < distSqThreshold) {
                    const alpha = 1 - Math.sqrt(d2) / CONNECTION_DIST;
                    linePositions[vertexIndex++] = ax;
                    linePositions[vertexIndex++] = ay;
                    linePositions[vertexIndex++] = az;
                    linePositions[vertexIndex++] = bx;
                    linePositions[vertexIndex++] = by;
                    linePositions[vertexIndex++] = bz;

                    lineColors[colorIndex++] = cA.r * alpha;
                    lineColors[colorIndex++] = cA.g * alpha;
                    lineColors[colorIndex++] = cA.b * alpha;
                    lineColors[colorIndex++] = cB.r * alpha;
                    lineColors[colorIndex++] = cB.g * alpha;
                    lineColors[colorIndex++] = cB.b * alpha;
                }
            }
        }

        lineGeometry.setDrawRange(0, vertexIndex / 3);
        lineGeometry.attributes.position.needsUpdate = true;
        lineGeometry.attributes.color.needsUpdate = true;

        // Animate holographic core
        const targetCoreScale = state.hasMessages ? 0.78 : 1.04;
        const pulse = 1 + Math.sin(t * (state.mode === "thinking" ? 5.2 : 1.6)) * (state.mode === "idle" ? 0.025 : 0.075);
        const s = coreGroup.scale.x + (targetCoreScale * pulse - coreGroup.scale.x) * 0.05;
        coreGroup.scale.set(s, s, s);

        const targetOpacityFactor = state.hasMessages ? 0.45 : 1.0;
        coreWire.material.opacity = palette.wireOpacity * targetOpacityFactor * (state.mode === "thinking" ? 1.4 : 1.0);
        coreInner.material.opacity = palette.wireOpacity * 1.15 * targetOpacityFactor;
        ringOne.material.opacity = 0.24 * targetOpacityFactor;
        ringTwo.material.opacity = 0.2 * targetOpacityFactor;

        coreWire.rotation.y += 0.0022 * speedBoost;
        coreWire.rotation.x += 0.0012 * speedBoost;
        coreInner.rotation.y -= 0.004 * speedBoost;
        coreInner.rotation.z += 0.0025 * speedBoost;
        ringOne.rotation.z += 0.003 * speedBoost;
        ringTwo.rotation.z -= 0.0025 * speedBoost;

        // Subtle camera parallax
        camera.position.x = state.mouseX * 1.8;
        camera.position.y = -state.mouseY * 1.2;
        camera.lookAt(0, 0, -4);

        renderer.render(scene, camera);
    }

    const ready = initScene();
    if (ready) {
        animationFrameId = requestAnimationFrame(animate);
    }

    window.NexaThreeScene = {
        setState(mode) {
            state.mode = mode || "idle";
            if (mode === "thinking") {
                state.targetEnergy = 2.9;
            } else if (mode === "recording") {
                state.targetEnergy = 2.2;
            } else {
                state.targetEnergy = 1.0;
            }
        },
        setTheme(theme) {
            state.theme = theme === "light" ? "light" : "dark";
            applyPalette();
        },
        setHasMessages(hasMessages) {
            state.hasMessages = Boolean(hasMessages);
        },
        toggleEnabled() {
            if (!renderer) return false;
            state.enabled = !state.enabled;
            canvas.style.opacity = state.enabled ? "1" : "0";
            if (state.enabled) {
                if (!animationFrameId) {
                    animationFrameId = requestAnimationFrame(animate);
                }
            } else if (animationFrameId) {
                cancelAnimationFrame(animationFrameId);
                animationFrameId = null;
            }
            return state.enabled;
        },
        isEnabled() {
            return state.enabled;
        },
    };
})();
