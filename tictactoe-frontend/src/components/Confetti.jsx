import React, { useEffect, useRef } from 'react';

export default function Confetti() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let animationFrameId;

    // Set canvas dimensions to viewport size
    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Particle settings
    const colors = [
      '#ff007f', // X Pink
      '#00f0ff', // O Cyan
      '#00ff87', // Success Green
      '#aa3bff', // Accent Purple
      '#ffb703', // Gold
      '#ff3366'  // Danger Crimson
    ];
    const particles = [];
    const particleCount = 120;

    class Particle {
      constructor(x, y, angle, spread) {
        this.x = x;
        this.y = y;
        this.size = Math.random() * 8 + 6;
        this.color = colors[Math.floor(Math.random() * colors.length)];
        
        // Convert angle to velocity
        const velocity = Math.random() * 15 + 15;
        const radAngle = (angle + (Math.random() * spread - spread / 2)) * (Math.PI / 180);
        this.vx = Math.cos(radAngle) * velocity;
        this.vy = Math.sin(radAngle) * velocity;
        
        this.gravity = 0.4;
        this.drag = 0.98;
        this.rotation = Math.random() * 360;
        this.rotationSpeed = Math.random() * 4 - 2;
        this.opacity = 1.0;
        this.fade = Math.random() * 0.01 + 0.008;
        this.shape = Math.random() > 0.5 ? 'circle' : 'rect';
      }

      update() {
        this.vx *= this.drag;
        this.vy *= this.drag;
        this.vy += this.gravity;
        this.x += this.vx;
        this.y += this.vy;
        this.rotation += this.rotationSpeed;
        this.opacity -= this.fade;
      }

      draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation * (Math.PI / 180));
        ctx.globalAlpha = this.opacity;
        ctx.fillStyle = this.color;

        if (this.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size / 1.5);
        }
        ctx.restore();
      }
    }

    // Launch particles from both bottom corners
    const init = () => {
      // Left side launcher (shoots up and right)
      for (let i = 0; i < particleCount / 2; i++) {
        particles.push(new Particle(0, canvas.height, -45, 30));
      }
      // Right side launcher (shoots up and left)
      for (let i = 0; i < particleCount / 2; i++) {
        particles.push(new Particle(canvas.width, canvas.height, -135, 30));
      }
    };
    init();

    // Loop
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.update();
        p.draw();
        
        if (p.opacity <= 0) {
          particles.splice(i, 1);
        }
      }

      if (particles.length > 0) {
        animationFrameId = requestAnimationFrame(animate);
      }
    };
    animate();

    // Cleanup
    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: 9999
      }}
    />
  );
}
