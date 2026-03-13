"use client";

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from 'framer-motion';
import { Shield, Upload, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';

function cn(...classes: (string | undefined | null | boolean)[]): string {
    return classes.filter(Boolean).join(" ");
}

const BlockchainHero: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    // Stunning 3D OGL Blockchain Solar System Background
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        /* eslint-disable @typescript-eslint/no-explicit-any */
        let renderer: any, gl: any, camera: any, scene: any;
        const blocks: any[] = [];
        const links: any[] = [];
        const stars: any[] = [];
        let frame: number;

        const initOGL = async () => {
            const { Renderer, Camera, Transform, Box, Program, Mesh, Color } = await import('ogl');

            renderer = new Renderer({ canvas, antialias: true, alpha: true, dpr: window.devicePixelRatio });
            gl = renderer.gl;
            camera = new Camera(gl, { fov: 35 });
            camera.position.z = 15;

            scene = new Transform();

            const boxGeometry = new Box(gl);
            
            const isDark = document.documentElement.classList.contains('dark');
            const blockColor = isDark ? new Color('#60a5fa') : new Color('#2563eb');
            const sunColor = isDark ? new Color('#8b5cf6') : new Color('#4f46e5');
            const starColor = isDark ? new Color('#ffffff') : new Color('#000000');

            const vertex = /* glsl */ `
                attribute vec3 position;
                attribute vec3 normal;
                uniform mat4 modelViewMatrix;
                uniform mat4 projectionMatrix;
                uniform mat3 normalMatrix;
                varying vec3 vNormal;
                varying vec3 vPosition;
                void main() {
                    vNormal = normalize(normalMatrix * normal);
                    vPosition = position;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `;

            const fragment = /* glsl */ `
                precision highp float;
                varying vec3 vNormal;
                varying vec3 vPosition;
                uniform vec3 uColor;
                uniform float uOpacity;
                uniform float uTime;
                uniform float uPulseSpeed;
                
                void main() {
                    float lighting = dot(vNormal, normalize(vec3(5.0, 5.0, 10.0))) * 0.5 + 0.5;
                    float rim = pow(1.0 - max(dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0), 3.0);
                    float pulse = 0.8 + 0.2 * sin(uTime * uPulseSpeed);
                    
                    vec3 color = uColor * lighting;
                    color += uColor * rim * 1.0; // Glowing edges
                    
                    // Add some "data grid" effect
                    float grid = sin(vPosition.x * 15.0) * sin(vPosition.y * 15.0) * sin(vPosition.z * 15.0);
                    color += uColor * step(0.9, grid) * 0.4;

                    gl_FragColor.rgb = color * pulse;
                    gl_FragColor.a = uOpacity;
                }
            `;

            const sunProgram = new Program(gl, {
                vertex,
                fragment,
                transparent: true,
                uniforms: {
                    uColor: { value: sunColor },
                    uOpacity: { value: 0.85 },
                    uTime: { value: 0 },
                    uPulseSpeed: { value: 3.0 },
                },
            });

            const blockProgram = new Program(gl, {
                vertex,
                fragment,
                transparent: true,
                uniforms: {
                    uColor: { value: blockColor },
                    uOpacity: { value: 0.6 },
                    uTime: { value: 0 },
                    uPulseSpeed: { value: 1.5 },
                },
            });

            const wireframeProgram = new Program(gl, {
                vertex,
                fragment,
                transparent: true,
                uniforms: {
                    uColor: { value: blockColor },
                    uOpacity: { value: 0.4 },
                    uTime: { value: 0 },
                    uPulseSpeed: { value: 1.5 },
                },
            });

            const starProgram = new Program(gl, {
                vertex,
                fragment,
                transparent: true,
                uniforms: {
                    uColor: { value: starColor },
                    uOpacity: { value: 0.15 },
                    uTime: { value: 0 },
                    uPulseSpeed: { value: 1.0 },
                },
            });

            // Genesis Block (The Sun)
            const sunGroup = new Transform();
            const sunMesh = new Mesh(gl, { geometry: boxGeometry, program: sunProgram });
            const sunWire = new Mesh(gl, { geometry: boxGeometry, program: wireframeProgram, mode: gl.LINES });
            sunMesh.scale.set(1.5);
            sunWire.scale.set(1.55);
            sunMesh.setParent(sunGroup);
            sunWire.setParent(sunGroup);
            sunGroup.setParent(scene);
            (sunGroup as any).isSun = true;
            blocks.push(sunGroup);

            // Orbiting Blocks
            const numBlocks = 15;
            for (let i = 0; i < numBlocks; i++) {
                const group = new Transform();
                const mesh = new Mesh(gl, { geometry: boxGeometry, program: blockProgram });
                const wire = new Mesh(gl, { geometry: boxGeometry, program: wireframeProgram, mode: gl.LINES });
                
                const scale = 0.2 + Math.random() * 0.35;
                mesh.scale.set(scale);
                wire.scale.set(scale * 1.05);
                
                mesh.setParent(group);
                wire.setParent(group);
                group.setParent(scene);
                
                const orbitRadius = 3.5 + (i * 0.7) + Math.random() * 0.5;
                const orbitSpeed = (0.004 + Math.random() * 0.008) * (i % 2 === 0 ? 1 : -1);
                
                (group as any).orbitParams = {
                    radiusX: orbitRadius,
                    radiusZ: orbitRadius * (0.8 + Math.random() * 0.4),
                    speed: orbitSpeed,
                    angle: Math.random() * Math.PI * 2,
                    yOffset: (Math.random() - 0.5) * 4,
                    rotationSpeed: 0.01 + Math.random() * 0.02
                };

                blocks.push(group);
            }

            // Starfield
            for (let i = 0; i < 80; i++) {
                const star = new Mesh(gl, { geometry: boxGeometry, program: starProgram });
                star.position.set(
                    (Math.random() - 0.5) * 40,
                    (Math.random() - 0.5) * 40,
                    -15 - Math.random() * 20
                );
                star.scale.set(0.03 + Math.random() * 0.05);
                star.setParent(scene);
                stars.push(star);
            }

            // Chains (Connections)
            const chainProgram = new Program(gl, {
                vertex,
                fragment,
                transparent: true,
                uniforms: {
                    uColor: { value: blockColor },
                    uOpacity: { value: 0.2 },
                    uTime: { value: 0 },
                    uPulseSpeed: { value: 1.0 },
                },
            });

            for (let i = 1; i < blocks.length; i++) {
                const linkMesh = new Mesh(gl, { geometry: boxGeometry, program: chainProgram });
                linkMesh.setParent(scene);
                links.push({
                    mesh: linkMesh,
                    a: blocks[0], // Connect to sun
                    b: blocks[i]
                });
                
                if (i > 1 && Math.random() > 0.65) {
                    const extraLink = new Mesh(gl, { geometry: boxGeometry, program: chainProgram });
                    extraLink.setParent(scene);
                    links.push({
                        mesh: extraLink,
                        a: blocks[i],
                        b: blocks[i-1]
                    });
                }
            }

            const updateTheme = () => {
                const isDark = document.documentElement.classList.contains('dark');
                const newBlockColor = isDark ? new Color('#60a5fa') : new Color('#2563eb');
                const newSunColor = isDark ? new Color('#8b5cf6') : new Color('#4f46e5');
                const newStarColor = isDark ? new Color('#ffffff') : new Color('#000000');
                
                blockProgram.uniforms.uColor.value = newBlockColor;
                sunProgram.uniforms.uColor.value = newSunColor;
                wireframeProgram.uniforms.uColor.value = newBlockColor;
                chainProgram.uniforms.uColor.value = newBlockColor;
                starProgram.uniforms.uColor.value = newStarColor;
                
                blockProgram.uniforms.uOpacity.value = isDark ? 0.6 : 0.4;
                sunProgram.uniforms.uOpacity.value = isDark ? 0.85 : 0.7;
                starProgram.uniforms.uOpacity.value = isDark ? 0.2 : 0.1;
                
                renderer.gl.clearColor(0, 0, 0, 0);
            };

            const observer = new MutationObserver(updateTheme);
            observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

            const resize = () => {
                renderer.setSize(window.innerWidth, window.innerHeight);
                camera.perspective({ aspect: gl.canvas.width / gl.canvas.height });
            };

            window.addEventListener('resize', resize, false);
            resize();

            const mouse = { x: 0, y: 0 };
            const onMouseMove = (e: MouseEvent) => {
                mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
                mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
            };
            window.addEventListener('mousemove', onMouseMove);

            const animate = (t: number) => {
                frame = requestAnimationFrame(animate);
                const time = t * 0.001;

                sunProgram.uniforms.uTime.value = time;
                blockProgram.uniforms.uTime.value = time;
                wireframeProgram.uniforms.uTime.value = time;
                chainProgram.uniforms.uTime.value = time;
                starProgram.uniforms.uTime.value = time;

                blocks.forEach((block) => {
                    if (block.isSun) {
                        block.rotation.y += 0.005;
                        block.rotation.x += 0.003;
                    } else {
                        const p = block.orbitParams;
                        p.angle += p.speed;
                        block.position.x = Math.cos(p.angle) * p.radiusX;
                        block.position.z = Math.sin(p.angle) * p.radiusZ;
                        block.position.y = Math.sin(p.angle * 0.5) * p.yOffset;
                        
                        block.rotation.x += p.rotationSpeed;
                        block.rotation.y += p.rotationSpeed;
                    }
                });

                links.forEach(link => {
                    const { a, b, mesh } = link;
                    mesh.position.set(
                        (a.position.x + b.position.x) / 2,
                        (a.position.y + b.position.y) / 2,
                        (a.position.z + b.position.z) / 2
                    );
                    mesh.lookAt(b.position);
                    const dx = a.position.x - b.position.x;
                    const dy = a.position.y - b.position.y;
                    const dz = a.position.z - b.position.z;
                    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
                    mesh.scale.set(0.015, 0.015, dist);
                });

                scene.position.x += (mouse.x * 1.5 - scene.position.x) * 0.05;
                scene.position.y += (-mouse.y * 1.5 - scene.position.y) * 0.05;
                
                scene.rotation.y = Math.sin(time * 0.08) * 0.12;

                renderer.render({ scene, camera });
            };

            frame = requestAnimationFrame(animate);

            return () => {
                cancelAnimationFrame(frame);
                window.removeEventListener('resize', resize);
                window.removeEventListener('mousemove', onMouseMove);
                observer.disconnect();
            };
        };
        /* eslint-enable @typescript-eslint/no-explicit-any */

        const cleanup = initOGL();
        
        return () => {
            cleanup.then(fn => fn && fn());
        };
    }, []);

    return (
        <div className="relative bg-background min-h-screen flex flex-col overflow-x-hidden">
            <div className="blur-overlay"></div>
            <canvas ref={canvasRef} className="absolute inset-0 z-0 pointer-events-none opacity-80" />

            <main className="flex-grow flex flex-col items-center justify-center text-center px-4 pt-24 pb-16 relative z-10">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="max-w-4xl mx-auto"
                >
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: 0.2 }}
                        className="mb-8"
                    >
                        <span className="glass-effect text-primary px-4 py-2 rounded-full text-sm font-medium border border-primary/20">
                            ✨ AI-Powered Document Verification
                        </span>
                    </motion.div>

                    <motion.h1
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.4 }}
                        className="text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground leading-tight mb-6"
                    >
                        Blockchain Academic
                        <br />
                        <span className="blockchain-text-gradient">Verification System</span>
                    </motion.h1>

                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.6 }}
                        className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed"
                    >
                        Leverage AI-powered analysis and blockchain technology to verify academic documents.
                        Upload, verify, and securely store your certificates with immutable proof of authenticity.
                    </motion.p>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.8 }}
                        className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12"
                    >
                        <Link to="/upload">
                            <Button size="lg" className="w-full sm:w-auto glass-effect bg-primary/90 hover:bg-primary backdrop-blur-sm">
                                <Upload className="h-4 w-4 mr-2" />
                                Upload Document
                            </Button>
                        </Link>
                        <Link to="/verify">
                            <Button variant="outline" size="lg" className="w-full sm:w-auto glass-effect border-white/20">
                                <Search className="h-4 w-4 mr-2" />
                                Verify Hash
                            </Button>
                        </Link>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 1.0 }}
                        className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-2xl mx-auto"
                    >
                        <div className="glass-morphism p-6 rounded-lg">
                            <Shield className="h-8 w-8 text-primary mx-auto mb-3 animate-pulse-glow" />
                            <h3 className="font-semibold mb-2">Blockchain Security</h3>
                            <p className="text-sm text-muted-foreground">Immutable records on blockchain</p>
                        </div>

                        <div className="glass-morphism p-6 rounded-lg">
                            <Upload className="h-8 w-8 text-primary mx-auto mb-3 animate-bounce-soft" />
                            <h3 className="font-semibold mb-2">AI Analysis</h3>
                            <p className="text-sm text-muted-foreground">Smart authenticity detection</p>
                        </div>

                        <div className="glass-morphism p-6 rounded-lg">
                            <Search className="h-8 w-8 text-primary mx-auto mb-3 animate-float" />
                            <h3 className="font-semibold mb-2">Instant Verification</h3>
                            <p className="text-sm text-muted-foreground">Real-time document checking</p>
                        </div>
                    </motion.div>

                    <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.6, delay: 1.2 }}
                        className="text-xs text-muted-foreground mt-12"
                    >
                        AI Analysis • Blockchain Storage • Instant Verification
                    </motion.p>
                </motion.div>
            </main>
        </div>
    );
};

export default BlockchainHero;