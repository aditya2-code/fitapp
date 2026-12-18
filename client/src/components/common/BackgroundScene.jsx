import { useEffect, useRef } from 'react';
import {
    Scene, PerspectiveCamera, WebGLRenderer, Group, Mesh,
    CylinderGeometry, MeshStandardMaterial,
    AmbientLight, DirectionalLight,
} from 'three';

// Olympic plate colours, muted so the scene stays in the background
const PLATES = [
    { color: 0x9b4132, radius: 1.0,  thick: 0.2  },   // red
    { color: 0x2f55a8, radius: 0.9,  thick: 0.18 },   // blue
    { color: 0x9a7a20, radius: 0.75, thick: 0.16 },   // yellow
    { color: 0x3f7d57, radius: 0.55, thick: 0.14 },   // green
];

// Tweak these if the scene looks too dark or too bright
const AMBIENT_LIGHT = 1.1;
const KEY_LIGHT     = 2.2;

const buildBarbell = (disposables) => {
    const group = new Group();

    // Cylinder with its axis along X
    const geo = (radius, length, segments = 48) => {
        const g = new CylinderGeometry(radius, radius, length, segments);
        g.rotateZ(Math.PI / 2);
        disposables.push(g);
        return g;
    };
    const mat = (color, roughness, metalness) => {
        const m = new MeshStandardMaterial({ color, roughness, metalness });
        disposables.push(m);
        return m;
    };

    const steel = mat(0x7a7d80, 0.45, 0.5);

    group.add(new Mesh(geo(0.07, 6.4, 24), steel));            // the bar

    [-1, 1].forEach((side) => {
        let x = 0.9;                                           // centre to first plate
        PLATES.forEach((p) => {
            const plate = new Mesh(geo(p.radius, p.thick), mat(p.color, 0.7, 0.1));
            plate.position.x = side * (x + p.thick / 2);
            group.add(plate);

            const hub = new Mesh(geo(p.radius * 0.28, p.thick + 0.04, 24), steel);
            hub.position.x = plate.position.x;
            group.add(hub);

            x += p.thick + 0.03;
        });

        const collar = new Mesh(geo(0.16, 0.14, 24), steel);
        collar.position.x = side * (x + 0.08);
        group.add(collar);
    });

    return group;
};

const BASE_X = 0.25;     // resting tilt
const BASE_Y = -0.55;    // resting turn

const BackgroundScene = () => {
    const mountRef = useRef(null);

    useEffect(() => {
        const mount = mountRef.current;
        if (!mount) return undefined;

        let renderer;
        try {
            renderer = new WebGLRenderer({
                antialias: true,
                alpha: true,
                powerPreference: 'low-power',
            });
        } catch {
            return undefined;   // no WebGL: skip the effect, the site still works
        }

        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const disposables  = [];

        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.domElement.style.display = 'block';
        mount.appendChild(renderer.domElement);

        const scene  = new Scene();
        const camera = new PerspectiveCamera(40, 1, 0.1, 50);
        camera.position.set(0, 0, 10);

        scene.add(new AmbientLight(0xffffff, AMBIENT_LIGHT));
        const key = new DirectionalLight(0xfff1e0, KEY_LIGHT);
        key.position.set(3, 4, 6);
        scene.add(key);
        const rim = new DirectionalLight(0x86a9f2, 1.2);
        rim.position.set(-4, -2, -3);
        scene.add(rim);

        const barbell = buildBarbell(disposables);
        scene.add(barbell);

        const target  = { x: 0, y: 0 };   // where the cursor wants it
        const current = { x: 0, y: 0 };   // eased toward the target
        let frame   = 0;
        let running = false;

        const draw = (t) => {
            barbell.rotation.y = BASE_Y + current.y + Math.sin(t * 0.0003) * 0.06;
            barbell.rotation.x = BASE_X + current.x;
            camera.position.x  = current.y * 0.5;           // small parallax
            camera.lookAt(0, 0, 0);
            renderer.render(scene, camera);
        };

        const loop = (now) => {
            current.x += (target.x - current.x) * 0.06;
            current.y += (target.y - current.y) * 0.06;
            draw(now);
            frame = requestAnimationFrame(loop);
        };

        const start = () => {
            if (running || reduceMotion) return;
            running = true;
            frame = requestAnimationFrame(loop);
        };
        const stop = () => {
            running = false;
            cancelAnimationFrame(frame);
        };

        const resize = () => {
            const w = window.innerWidth;
            const h = window.innerHeight;
            renderer.setSize(w, h);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();

            if (w >= 900) {
                barbell.position.set(3.4, -0.4, 0);
                barbell.scale.setScalar(0.9);
            } else {
                barbell.position.set(0, -2.2, 0);
                barbell.scale.setScalar(0.55);
            }
            if (reduceMotion) draw(0);       // one still frame
        };

        const onPointerMove = (e) => {
            target.y = (e.clientX / window.innerWidth  - 0.5) * 1.2;
            target.x = (e.clientY / window.innerHeight - 0.5) * 0.7;
        };
        const onVisibility = () => (document.hidden ? stop() : start());

        resize();
        window.addEventListener('resize', resize);
        if (!reduceMotion) {
            window.addEventListener('pointermove', onPointerMove);
            document.addEventListener('visibilitychange', onVisibility);
            start();
        }

        return () => {
            stop();
            window.removeEventListener('resize', resize);
            window.removeEventListener('pointermove', onPointerMove);
            document.removeEventListener('visibilitychange', onVisibility);
            disposables.forEach((d) => d.dispose());
            renderer.dispose();
            if (renderer.domElement.parentNode === mount) {
                mount.removeChild(renderer.domElement);
            }
        };
    }, []);

    return (
        <div
            ref={mountRef}
            aria-hidden="true"
            className="fixed inset-0 -z-10 pointer-events-none opacity-60"
        />
    );
};

export default BackgroundScene;