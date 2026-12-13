import { useEffect, useRef } from 'react';

interface Star {
  x: number;
  y: number;
  radius: number;
  baseAlpha: number;
  twinkleSpeed: number;
  phase: number;
  tint: string;
}

interface GalaxyParticle {
  angle: number;
  distance: number;
  size: number;
  alpha: number;
  color: string;
  speedFactor: number;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  active: boolean;
}

const STAR_TINTS = [
  '255, 255, 255',
  '186, 230, 253',
  '254, 240, 138',
  '199, 210, 254',
];

const GALAXY_COLORS = [
  '165, 243, 252', // cyan arm stars
  '129, 140, 248', // indigo dust
  '192, 132, 252', // soft violet arm glow
  '254, 240, 138', // warm galactic core stars
  '226, 232, 240', // starlight white
];

export function CosmicBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let animationId = 0;

    const createStars = (w: number, h: number): Star[] => {
      const count = Math.min(180, Math.max(75, Math.floor((w * h) / 11000)));
      const stars: Star[] = [];
      for (let i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          radius: Math.random() * 1.55 + 0.45,
          baseAlpha: Math.random() * 0.55 + 0.25,
          twinkleSpeed: Math.random() * 0.0022 + 0.0008,
          phase: Math.random() * Math.PI * 2,
          tint: STAR_TINTS[i % STAR_TINTS.length],
        });
      }
      return stars;
    };

    const createGalaxyParticles = (maxRadius: number): GalaxyParticle[] => {
      const particles: GalaxyParticle[] = [];
      const armCount = 3;
      const total = 300;

      for (let i = 0; i < total; i++) {
        const arm = i % armCount;
        const t = Math.pow(Math.random(), 0.85); // denser near core
        const distance = 10 + t * maxRadius;
        const spiralTwist = t * 4.1;
        const scatter = (Math.random() - 0.5) * (0.5 + t * 0.6);
        const angle = (arm * ((Math.PI * 2) / armCount)) + spiralTwist + scatter;

        particles.push({
          angle,
          distance,
          size: Math.random() * 2.4 + 0.9,
          alpha: (1 - t * 0.55) * (Math.random() * 0.52 + 0.34),
          color:
            t < 0.22
              ? '254, 240, 138'
              : GALAXY_COLORS[(i + arm) % GALAXY_COLORS.length],
          speedFactor: 0.8 + (1 - t) * 0.65,
        });
      }
      return particles;
    };

    let stars = createStars(width, height);
    let galaxyRadius = Math.min(width, height) * 0.44;
    let galaxyParticles = createGalaxyParticles(galaxyRadius);

    const shootingStar: ShootingStar = {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      alpha: 0,
      active: false,
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = createStars(width, height);
      galaxyRadius = Math.min(width, height) * 0.44;
      galaxyParticles = createGalaxyParticles(galaxyRadius);
    };

    resize();
    window.addEventListener('resize', resize);

    let lastShotTime = performance.now();

    const drawGalaxy = (now: number) => {
      const cx = width * 0.72;
      const cy = height * 0.46;
      const baseRotation = prefersReducedMotion ? 0 : now * 0.00042;

      ctx.save();
      ctx.translate(cx, cy);
      // Slight cosmic tilt for realistic 3D disc perspective
      ctx.rotate(-0.34);
      ctx.scale(1, 0.58);

      // Soft rotating galactic core & halo
      const coreGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, galaxyRadius * 0.85);
      coreGrad.addColorStop(0, 'rgba(254, 243, 199, 0.34)');
      coreGrad.addColorStop(0.24, 'rgba(103, 232, 249, 0.2)');
      coreGrad.addColorStop(0.58, 'rgba(99, 102, 241, 0.12)');
      coreGrad.addColorStop(1, 'rgba(7, 9, 19, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(0, 0, galaxyRadius * 0.9, 0, Math.PI * 2);
      ctx.fill();

      // Rotating spiral star arms
      for (let i = 0; i < galaxyParticles.length; i++) {
        const p = galaxyParticles[i];
        const theta = p.angle + baseRotation * p.speedFactor;
        const px = Math.cos(theta) * p.distance;
        const py = Math.sin(theta) * p.distance;

        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${p.alpha.toFixed(3)})`;
        ctx.fill();
      }

      ctx.restore();
    };

    const drawFrame = (now: number) => {
      ctx.clearRect(0, 0, width, height);

      // 1. Background twinkling starfield
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const twinkle = prefersReducedMotion
          ? 0
          : Math.sin(now * s.twinkleSpeed + s.phase) * 0.35;
        const alpha = Math.max(0.12, Math.min(0.95, s.baseAlpha + twinkle));

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${s.tint}, ${alpha.toFixed(3)})`;
        ctx.fill();

        if (s.radius > 1.65 && alpha > 0.65) {
          ctx.strokeStyle = `rgba(${s.tint}, ${(alpha * 0.45).toFixed(3)})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(s.x - 4, s.y);
          ctx.lineTo(s.x + 4, s.y);
          ctx.moveTo(s.x, s.y - 4);
          ctx.lineTo(s.x, s.y + 4);
          ctx.stroke();
        }
      }

      // 2. Rotating spiral galaxy
      drawGalaxy(now);

      // 3. Occasional gentle shooting star
      if (!prefersReducedMotion) {
        if (!shootingStar.active && now - lastShotTime > 4800) {
          shootingStar.active = true;
          shootingStar.x = Math.random() * width * 0.65 + width * 0.1;
          shootingStar.y = Math.random() * height * 0.35;
          shootingStar.vx = 6.5;
          shootingStar.vy = 3.2;
          shootingStar.alpha = 0.85;
          lastShotTime = now;
        }

        if (shootingStar.active) {
          ctx.save();
          const tailX = shootingStar.x - shootingStar.vx * 11;
          const tailY = shootingStar.y - shootingStar.vy * 11;
          const grad = ctx.createLinearGradient(shootingStar.x, shootingStar.y, tailX, tailY);
          grad.addColorStop(0, `rgba(165, 243, 252, ${shootingStar.alpha.toFixed(2)})`);
          grad.addColorStop(1, 'rgba(165, 243, 252, 0)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(shootingStar.x, shootingStar.y);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();
          ctx.restore();

          shootingStar.x += shootingStar.vx;
          shootingStar.y += shootingStar.vy;
          shootingStar.alpha -= 0.018;
          if (shootingStar.alpha <= 0 || shootingStar.x > width || shootingStar.y > height) {
            shootingStar.active = false;
          }
        }
      }

      if (!prefersReducedMotion) {
        animationId = requestAnimationFrame(drawFrame);
      }
    };

    if (prefersReducedMotion) {
      drawFrame(performance.now());
    } else {
      animationId = requestAnimationFrame(drawFrame);
    }

    return () => {
      window.removeEventListener('resize', resize);
      if (animationId) cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#070913]">
      {/* Subtle deep-space nebula atmosphere */}
      <div
        className="absolute -top-40 -left-32 h-[520px] w-[520px] rounded-full opacity-35 blur-[120px]"
        style={{ background: 'radial-gradient(circle, rgba(30, 58, 138, 0.55), transparent 70%)' }}
      />
      <div
        className="absolute top-1/3 -right-40 h-[480px] w-[480px] rounded-full opacity-25 blur-[130px]"
        style={{ background: 'radial-gradient(circle, rgba(14, 116, 144, 0.45), transparent 70%)' }}
      />
      <div
        className="absolute -bottom-48 left-1/3 h-[420px] w-[420px] rounded-full opacity-20 blur-[120px]"
        style={{ background: 'radial-gradient(circle, rgba(67, 56, 202, 0.45), transparent 70%)' }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
    </div>
  );
}
