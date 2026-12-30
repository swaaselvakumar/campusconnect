import { useEffect, useRef } from 'react';

export default function NetworkBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId = null;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const nodeCount = width < 640 ? 34 : width < 1024 ? 54 : 74;
    const maxDist = width < 640 ? 120 : 165;

    const nodes = Array.from({ length: nodeCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.34,
      vy: (Math.random() - 0.5) * 0.34,
      r: 1.5 + Math.random() * 2.2,
      hue: i % 5 === 0 ? 'electric' : i % 7 === 0 ? 'purple' : 'cyan',
      phase: Math.random() * Math.PI * 2,
    }));

    const drawFrame = (t = 0) => {
      ctx.clearRect(0, 0, width, height);

      // Update positions
      if (!prefersReduced) {
        for (const n of nodes) {
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < -20) n.x = width + 20;
          if (n.x > width + 20) n.x = -20;
          if (n.y < -20) n.y = height + 20;
          if (n.y > height + 20) n.y = -20;
        }
      }

      // Draw interconnected lines
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.32;
            const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
            grad.addColorStop(0, `rgba(34, 211, 238, ${alpha.toFixed(3)})`);
            grad.addColorStop(0.5, `rgba(59, 130, 246, ${(alpha * 0.9).toFixed(3)})`);
            grad.addColorStop(1, `rgba(168, 85, 247, ${(alpha * 0.65).toFixed(3)})`);
            ctx.strokeStyle = grad;
            ctx.lineWidth = dist < maxDist * 0.55 ? 1.15 : 0.7;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Draw glowing particles / nodes
      for (const n of nodes) {
        const pulse = prefersReduced ? 1 : 0.8 + 0.25 * Math.sin(t * 0.002 + n.phase);
        const radius = n.r * pulse;

        let coreColor = 'rgba(103, 232, 249, 0.95)';
        let glowColor = 'rgba(34, 211, 238, 0.38)';
        if (n.hue === 'electric') {
          coreColor = 'rgba(147, 197, 253, 0.95)';
          glowColor = 'rgba(59, 130, 246, 0.40)';
        } else if (n.hue === 'purple') {
          coreColor = 'rgba(232, 121, 249, 0.85)';
          glowColor = 'rgba(192, 132, 252, 0.32)';
        }

        const radial = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, radius * 5.2);
        radial.addColorStop(0, glowColor);
        radial.addColorStop(1, 'rgba(4, 11, 26, 0)');
        ctx.fillStyle = radial;
        ctx.beginPath();
        ctx.arc(n.x, n.y, radius * 5.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(n.x, n.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        animId = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame(0);
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      if (animId) cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
      style={{
        background:
          'linear-gradient(145deg, #040B1A 0%, #071630 42%, #0A2040 78%, #050E22 100%)',
      }}
    >
      {/* Subtle purple & pink edge lighting + electric blue ambient glow */}
      <div className="absolute -left-36 top-[-6rem] h-[30rem] w-[30rem] rounded-full bg-purple-600/20 blur-[110px]" />
      <div className="absolute -right-32 top-[8%] h-[28rem] w-[28rem] rounded-full bg-pink-500/14 blur-[120px]" />
      <div className="absolute -bottom-32 left-[12%] h-[26rem] w-[26rem] rounded-full bg-blue-600/20 blur-[110px]" />
      <div className="absolute bottom-[10%] -right-28 h-[24rem] w-[24rem] rounded-full bg-cyan-400/16 blur-[110px]" />

      {/* Subtle perspective tech grid */}
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(56,189,248,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.5) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />

      {/* Interactive neural network canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full opacity-90" />
    </div>
  );
}
