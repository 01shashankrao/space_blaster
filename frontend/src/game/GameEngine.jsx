import React, { useEffect, useRef, useState } from "react";


function rand(min, max) {
  return Math.random() * (max - min) + min;
}

export default function GameEngine() {
  const canvasRef = useRef(null);

 
  const [gameState, setGameState] = useState("START"); // START, NAME_PROMPT, PLAYING, GAMEOVER
  const [selectedShip, setSelectedShip] = useState(0); // Index of chosen ship
  const [playerName, setPlayerName] = useState("");
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(5); // Increased to 5 per request
  const [level, setLevel] = useState(1);
  const [running, setRunning] = useState(true);
  const [isSoundOn, setIsSoundOn] = useState(true);

  const ships = [
    { name: "Alpha Cruiser", color: "#ff3b3b", speed: 360, w: 44, h: 26 },
    { name: "Beta Interceptor", color: "#3b82f6", speed: 420, w: 32, h: 30 },
    { name: "Gamma Tank", color: "#10b981", speed: 280, w: 56, h: 40 }
  ];

  const keys = useRef(new Set());
  const bullets = useRef([]); // player and enemy bullets
  const enemies = useRef([]);
  const asteroids = useRef([]);
  const powerups = useRef([]);
  const particles = useRef([]);
  const soundEnabled = useRef(true);
  const boss = useRef({ active: false, x: 0, y: -200, hp: 0, phase: 0, laserCooldown: 0 });
  const planets = useRef([]); // Background planets

  const player = useRef({ x: 400, y: 540, w: 44, h: 26, speed: 360, shotTimer: 0, weaponLevel: 1, maxWeaponLevel: 5 });

  const spawnTimer = useRef(0);
  const asteroidTimer = useRef(0);
  const frames = useRef(0);
  const enemyId = useRef(1);

  const starfield = useRef(
    Array.from({ length: 500 }, () => ({
      x: Math.random() * 2000,
      y: Math.random() * 2000,
      speed: Math.random() * 0.6 + 0.2,
      size: Math.random() > 0.8 ? 2 : 1,
      color: `hsl(${Math.random() * 360},100%,80%)`
    }))
  );

  const startGame = () => {
    setScore(0);
    setLives(5);
    setLevel(1);
    const ship = ships[selectedShip];
    player.current = {
      x: canvasRef.current.clientWidth / 2,
      y: canvasRef.current.clientHeight - 80,
      w: ship.w,
      h: ship.h,
      speed: ship.speed,
      shotTimer: 0,
      weaponLevel: 1,
      maxWeaponLevel: 5,
      shield: 0
    };
    bullets.current = [];
    enemies.current = [];
    asteroids.current = [];
    powerups.current = [];
    particles.current = [];
    boss.current = { active: false, x: 0, y: -200, hp: 0, phase: 0, laserCooldown: 0 };
    frames.current = 0;
    
    planets.current = [
      { x: rand(0, canvasRef.current.clientWidth || 800), y: rand(-800, 0), r: rand(40, 120), color: `hsl(${rand(0, 360)}, 60%, 30%)`, speed: rand(10, 30) },
      { x: rand(0, canvasRef.current.clientWidth || 800), y: rand(-1600, -800), r: rand(60, 200), color: `hsl(${rand(0, 360)}, 40%, 20%)`, speed: rand(5, 15) }
    ];

    setGameState("NAME_PROMPT");
  };

  const confirmName = (e) => {
    if (e) e.preventDefault();
    if (!playerName.trim()) return;
    setGameState("PLAYING");
    setRunning(true);
  };

  function playTone(freq = 440, duration = 0.06, type = "sine") {
    if (!soundEnabled.current) return; // 🔇 mute safely
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.value = freq;
      o.connect(g);
      g.connect(ctx.destination);
      g.gain.value = 0.0001;
      const now = ctx.currentTime;
      g.gain.exponentialRampToValueAtTime(0.12, now + 0.01);
      o.start(now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      o.stop(now + duration + 0.02);
      setTimeout(() => ctx.close(), 500);
    } catch (e) {
    }
  }

  useEffect(() => {
    const down = (e) => {
      keys.current.add(e.key);
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Space"].includes(e.key)) {
        e.preventDefault();
      }
    };
    const up = (e) => {
      keys.current.delete(e.key);
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Space"].includes(e.key)) {
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", down, { passive: false });
    window.addEventListener("keyup", up, { passive: false });
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    function resize() {
      const w = canvas.clientWidth || 800;
      const h = canvas.clientHeight || 600;
      const dpr = Math.max(1, window.devicePixelRatio || 1);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    function spawnEnemy() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const en = {
        id: enemyId.current++,
        x: rand(40, w - 40),
        y: -40,
        r: rand(20, 36), 
        hp: Math.random() > 0.85 ? 3 : 1,
        speed: rand(30, 110),
        phase: Math.random() * Math.PI * 2,
        type: "meteor" 
      };
      enemies.current.push(en);
    }

    function spawnAsteroid() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const a = {
        id: Date.now() + Math.random(),
        x: rand(40, w - 40),
        y: -60,
        r: rand(28, 60),
        vx: rand(-40, 40),
        vy: rand(30, 140),
        hp: Math.ceil(rand(1, 3))
      };
      asteroids.current.push(a);
    }

    function spawnPower(x, y) {
      const types = ["health", "shield", "weapon", "weapon", "speed", "bomb"]; // More weapon drops
      const p = {
        id: Date.now() + Math.random(),
        x,
        y,
        vx: rand(-20, 20),
        vy: rand(20, 80),
        type: types[Math.floor(Math.random() * types.length)],
        ttl: 8 
      };
      powerups.current.push(p);
    }

    function spawnBoss() {
      const w = canvas.clientWidth;
      boss.current = { active: true, x: w / 2, y: -160, hp: 300, phase: 0, laserCooldown: 0 };
      playTone(120, 0.8, "square");
    }

    function createParticles(x, y, count = 12) {
      for (let i = 0; i < count; i++) {
        particles.current.push({
          x,
          y,
          vx: rand(-160, 160),
          vy: rand(-160, 160),
          life: rand(0.4, 1.2)
        });
      }
    }

    let last = performance.now();
    function update(dt) {
      frames.current += 1;
      const w = canvas.clientWidth, h = canvas.clientHeight;

      let mx = 0, my = 0;
      if (keys.current.has("ArrowLeft") || keys.current.has("a")) mx -= 1;
      if (keys.current.has("ArrowRight") || keys.current.has("d")) mx += 1;
      if (keys.current.has("ArrowUp") || keys.current.has("w")) my -= 1;
      if (keys.current.has("ArrowDown") || keys.current.has("s")) my += 1;

      const p = player.current;
      p.x += mx * p.speed * dt;
      p.y += my * p.speed * dt;

      p.x = Math.max(20, Math.min(w - 20, p.x));
      p.y = Math.max(20, Math.min(h - 20, p.y));


      p.shotTimer += dt;
      const shotDelay = Math.max(0.08, 0.2 - (p.weaponLevel * 0.02)); // faster with weapon upgrades
      if ((keys.current.has(" ") || keys.current.has("Space")) && p.shotTimer > shotDelay) {
        p.shotTimer = 0;
        
        const level = p.weaponLevel;
        
        if (level === 1) {
          bullets.current.push({ x: p.x, y: p.y - 12, vx: 0, vy: -520, owner: "player" });
        } else if (level === 2) {
          bullets.current.push({ x: p.x - 6, y: p.y - 12, vx: -15, vy: -520, owner: "player" });
          bullets.current.push({ x: p.x + 6, y: p.y - 12, vx: 15, vy: -520, owner: "player" });
        } else if (level === 3) {
          bullets.current.push({ x: p.x - 10, y: p.y - 12, vx: -40, vy: -520, owner: "player" });
          bullets.current.push({ x: p.x, y: p.y - 12, vx: 0, vy: -520, owner: "player" });
          bullets.current.push({ x: p.x + 10, y: p.y - 12, vx: 40, vy: -520, owner: "player" });
        } else if (level === 4) {
          bullets.current.push({ x: p.x - 12, y: p.y - 12, vx: -60, vy: -520, owner: "player" });
          bullets.current.push({ x: p.x - 6, y: p.y - 12, vx: -20, vy: -520, owner: "player" });
          bullets.current.push({ x: p.x + 6, y: p.y - 12, vx: 20, vy: -520, owner: "player" });
          bullets.current.push({ x: p.x + 12, y: p.y - 12, vx: 60, vy: -520, owner: "player" });
        } else {
          bullets.current.push({ x: p.x - 16, y: p.y - 12, vx: -90, vy: -520, owner: "player" });
          bullets.current.push({ x: p.x - 8, y: p.y - 12, vx: -40, vy: -520, owner: "player" });
          bullets.current.push({ x: p.x, y: p.y - 12, vx: 0, vy: -520, owner: "player" });
          bullets.current.push({ x: p.x + 8, y: p.y - 12, vx: 40, vy: -520, owner: "player" });
          bullets.current.push({ x: p.x + 16, y: p.y - 12, vx: 90, vy: -520, owner: "player" });
        }
        playTone(900, 0.04, "sine");
      }

      spawnTimer.current += dt;
      asteroidTimer.current += dt;
      const spawnRate = Math.max(0.5, 1.6 - frames.current * 0.002);
      if (spawnTimer.current > spawnRate && !boss.current.active) {
        spawnTimer.current = 0;
        const count = Math.random() > 0.8 ? 3 : Math.random() > 0.6 ? 2 : 1;
        for (let i = 0; i < count; i++) spawnEnemy();
      }
      if (asteroidTimer.current > 3.5) {
        asteroidTimer.current = 0;
        spawnAsteroid();
        if (Math.random() > 0.6) spawnAsteroid();
      }

      const nextLevel = 1 + Math.floor(score / 150);
      if (nextLevel !== level && !boss.current.active) {
        setLevel(nextLevel);
      }

      if (!boss.current.active && level === 10 && frames.current % 100 === 0) {
        spawnBoss();
      }

      bullets.current.forEach((b) => {
        b.x += (b.vx || 0) * dt;
        b.y += (b.vy || 0) * dt;
      });
      bullets.current = bullets.current.filter(
        (b) => b.y > -80 && b.y < h + 80 && b.x > -80 && b.x < w + 80
      );

      enemies.current.forEach((en) => {
        const difficulty = 1 + level * 0.1;
        
        const angle = Math.atan2(player.current.y - en.y, player.current.x - en.x);
        
        en.x += Math.cos(angle) * en.speed * difficulty * dt * 0.8; 
        en.y += Math.sin(angle) * en.speed * difficulty * dt * 0.8;
        
        en.y += en.speed * 0.2 * dt; 

        en.phase += dt;
      });
      enemies.current = enemies.current.filter((e) => e.y < h + 120);

      asteroids.current.forEach((a) => {
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        a.phase = (a.phase || 0) + dt * 0.5;
      });
      asteroids.current = asteroids.current.filter((a) => a.y < h + 200);

      powerups.current.forEach((pwr) => {
        pwr.x += pwr.vx * dt;
        pwr.y += pwr.vy * dt;
        pwr.ttl -= dt;
      });
      powerups.current = powerups.current.filter((pwr) => pwr.ttl > 0 && pwr.y < h + 120);

      particles.current.forEach((part) => {
        part.x += part.vx * dt;
        part.y += part.vy * dt;
        part.life -= dt;
      });
      particles.current = particles.current.filter((p) => p.life > 0);

      for (let i = enemies.current.length - 1; i >= 0; i--) {
        const en = enemies.current[i];
        for (let j = bullets.current.length - 1; j >= 0; j--) {
          const b = bullets.current[j];
          if (b.owner !== "player") continue;
          const dx = en.x - b.x;
          const dy = en.y - b.y;
          if (Math.hypot(dx, dy) <= en.r + 6) {
            // hit
            bullets.current.splice(j, 1);
            en.hp -= 1;
            createParticles(b.x, b.y, 6);
            playTone(600, 0.04, "square");
            if (en.hp <= 0) {
              // drop powerup sometimes
              enemies.current.splice(i, 1);
              setScore((s) => s + 15);
              if (Math.random() < 0.7) spawnPower(en.x, en.y);
              createParticles(en.x, en.y, 18);
            }
            break;
          }
        }
      }

      // Collisions: bullets vs asteroids
      for (let i = asteroids.current.length - 1; i >= 0; i--) {
        const a = asteroids.current[i];
        for (let j = bullets.current.length - 1; j >= 0; j--) {
          const b = bullets.current[j];
          if (b.owner !== "player") continue;
          if (Math.hypot(a.x - b.x, a.y - b.y) <= a.r + 6) {
            bullets.current.splice(j, 1);
            a.hp -= 1;
            playTone(320, 0.04, "sine");
            if (a.hp <= 0) {
              // big asteroid breaks into fragments
              if (a.r > 30) {
                for (let k = 0; k < 2; k++) {
                  asteroids.current.push({
                    id: Date.now() + Math.random(),
                    x: a.x + rand(-8, 8),
                    y: a.y + rand(-8, 8),
                    r: Math.max(12, a.r / 2),
                    vx: rand(-80, 80),
                    vy: rand(40, 160),
                    hp: 1
                  });
                }
              }
              asteroids.current.splice(i, 1);
              setScore((s) => s + 8);
              if (Math.random() < 0.4) spawnPower(a.x, a.y);
              createParticles(a.x, a.y, 12);
            }
            break;
          }
        }
      }

      // Enemy bullets vs player (we will allow enemy bullets later - here enemies rarely shoot)
      for (let i = bullets.current.length - 1; i >= 0; i--) {
        const b = bullets.current[i];
        if (b.owner === "enemy") {
          if (Math.hypot(b.x - player.current.x, b.y - player.current.y) < 20) {
            bullets.current.splice(i, 1);
            setLives((l) => {
              const nl = l - 1;
              if (nl <= 0) setRunning(false);
              return nl;
            });
            playTone(160, 0.18, "sine");
            createParticles(player.current.x, player.current.y, 20);
          }
        }
      }

      // Enemies colliding with player
      for (let i = enemies.current.length - 1; i >= 0; i--) {
        const e = enemies.current[i];
        if (Math.hypot(e.x - player.current.x, e.y - player.current.y) < e.r + player.current.w / 2) {
          enemies.current.splice(i, 1);
          setLives((l) => {
            const nl = l - 1;
            if (nl <= 0) setRunning(false);
            return nl;
          });
          createParticles(player.current.x, player.current.y, 30);
          playTone(180, 0.12, "sine");
        }
      }

      // Player picking up powerups
      for (let i = powerups.current.length - 1; i >= 0; i--) {
        const pw = powerups.current[i];
        if (Math.hypot(pw.x - player.current.x, pw.y - player.current.y) < 24) {
          applyPower(pw.type);
          powerups.current.splice(i, 1);
          playTone(1200, 0.06, "sine");
          createParticles(player.current.x, player.current.y, 6);
        }
      }

      // Boss behavior - Plasma Destroyer (powerful)
      if (boss.current.active) {
        const b = boss.current;

        // Entering the screen
        if (b.y < 120) {
          b.y += 60 * dt;
        } else {
          b.phase += dt;

          // Track player horizontally
          b.x += (player.current.x - b.x) * 0.5 * dt;

          // Boss spread shots
          if (Math.random() < 0.02) {
            const angle = Math.atan2(
              player.current.y - b.y,
              player.current.x - b.x
            );
            for (let k = -2; k <= 2; k++) {
              const spread = k * 0.12;
              bullets.current.push({
                x: b.x + k * 6,
                y: b.y + 10,
                vx: Math.cos(angle + spread) * 180,
                vy: Math.sin(angle + spread) * 180,
                owner: "enemy"
              });
            }
            playTone(520, 0.05, "square");
          }

          // 🔥 ADD THIS BLOCK — BOSS SPAWNS ENEMY FIGHTERS
          if (Math.random() < 0.01) {
            enemies.current.push({
              id: enemyId.current++,
              x: b.x + rand(-120, 120),
              y: b.y + 40,
              r: 20,
              hp: 2,
              speed: rand(80, 140),
              phase: Math.random() * Math.PI * 2
            });
          }
        }
      }

      // Laser attack: charge and then fire a long fast beam straight to player's current location
      if (boss.current.active) {
        const b = boss.current;
        b.laserCooldown -= dt;
        if (b.laserCooldown <= 0 && Math.random() < 0.008) {
          // charge visual (we create particles and a delay)
          const laserX = player.current.x; // target player's current x
          // indicate charging with many particles
          for (let i = 0; i < 30; i++) {
            particles.current.push({ x: laserX + rand(-20, 20), y: b.y, vx: rand(-30, 30), vy: rand(20, 100), life: rand(0.4, 1.2) });
          }
          // after short delay, fire a fast beam (we simulate as many bullets in a vertical line)
          setTimeout(() => {
            const beamCount = 20;
            for (let i = 0; i < beamCount; i++) {
              bullets.current.push({
                x: laserX,
                y: b.y + 30 + i * 12,
                vx: 0,
                vy: 520,
                owner: "enemy",
                beam: true
              });
            }
            playTone(160, 0.4, "sine");
          }, 420);
          // cooldown longer after using laser
          b.laserCooldown = 6 + Math.random() * 6;
        }

        // Boss collision with player bullets (simple radius)
        for (let j = bullets.current.length - 1; j >= 0; j--) {
          const bl = bullets.current[j];
          if (bl.owner === "player") {
            if (Math.hypot(bl.x - b.x, bl.y - b.y) < 60) {
              bullets.current.splice(j, 1);
              b.hp -= 1;
              createParticles(bl.x, bl.y, 6);
              playTone(700, 0.04, "square");
              if (b.hp <= 0) {
                // boss defeated
                b.active = false;
                setScore((s) => s + 600);
                createParticles(b.x, b.y, 80);
                playTone(220, 0.8, "sine");
                // drop several powerups
                for (let k = 0; k < 4; k++) spawnPower(b.x + rand(-80, 80), b.y + rand(-20, 20));
              } else {
                // occasionally drop a power
                if (Math.random() < 0.05) spawnPower(b.x + rand(-30, 30), b.y + rand(-20, 20));
              }
            }
          }
        }
      }
    } // end update

    // function to apply powerups to the player
    function applyPower(type) {
      if (type === "health") {
        setLives((l) => Math.min(9, l + 1));
      } else if (type === "shield") {
        player.current.shield = 5.0; // 5 seconds of shield
      } else if (type === "weapon") {
        // PERMANENT weapon upgrade for this life
        player.current.weaponLevel = Math.min(player.current.maxWeaponLevel, player.current.weaponLevel + 1);
      } else if (type === "speed") {
        player.current.speed += 120;
        setTimeout(() => (player.current.speed -= 120), 5000);
      } else if (type === "bomb") {
        // clear enemy bullets and all enemies
        bullets.current = bullets.current.filter((b) => b.owner === "player");
        setScore(s => s + enemies.current.length * 5); // get score points for bombed enemies
        enemies.current = [];
      }
    }

  // Rendering section: draws the whole game
  function render() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    
    // Clear the background
    ctx.clearRect(0, 0, w, h);

    // ===== PLANETS =====
    planets.current.forEach(p => {
      p.y += p.speed * 0.016; // 60fps approx
      if (p.y > h + p.r) {
        p.y = -p.r * 2;
        p.x = rand(0, w);
        p.color = `hsl(${rand(0, 360)}, 50%, 25%)`;
      }
      
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      
      // Give planets a shadow/atmosphere
      const grad = ctx.createRadialGradient(p.x, p.y, p.r * 0.2, p.x, p.y, p.r);
      grad.addColorStop(0, "rgba(255,255,255,0.1)");
      grad.addColorStop(1, "rgba(0,0,0,0.6)");
      ctx.fillStyle = grad;
      ctx.fill();
    });

    // ===== MOVING SPACE DOTS (STARFIELD) =====
    starfield.current.forEach(star => {
      ctx.fillStyle = star.color;
      ctx.fillRect(star.x % w, star.y % h, star.size, star.size);

      // move downward for space-flight feel
      star.y += star.speed * 60 * 0.016;

      if (star.y > h) {
        star.y = 0;
        star.x = Math.random() * w;
      }
    });

    // starfield (simple moving dots)
    ctx.fillStyle = "#ffffff11";
    for (let i = 0; i < 80; i++) {
      const sx = (i * 37 + frames.current * 0.12) % w;
      const sy = (i * 67 + frames.current * 0.04) % h;
      ctx.fillRect(sx, sy, 1, 1);
    }

    // draw asteroids (rocky)
    asteroids.current.forEach((a) => {
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.phase || 0);
      ctx.fillStyle = "#7a6b5b";
      // rough circle
      ctx.beginPath();
      ctx.arc(0, 0, a.r, 0, Math.PI * 2);
      ctx.fill();
      // crude craters (simple)
      ctx.fillStyle = "#5a4a3b";
      ctx.beginPath();
      ctx.arc(-a.r * 0.2, -a.r * 0.2, a.r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(a.r * 0.25, a.r * 0.1, a.r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // draw enemies as "meteor beasts" - round body with spikes
    enemies.current.forEach((e) => {
      ctx.save();
      ctx.translate(e.x, e.y);

      // wings
      ctx.fillStyle = "#7cff00";
      ctx.fillRect(-18, -6, 12, 12);
      ctx.fillRect(6, -6, 12, 12);

      // body
      ctx.fillStyle = "#ff2b2b";
      ctx.fillRect(-6, -8, 12, 16);

      // eyes
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-4, -2, 3, 3);
      ctx.fillRect(1, -2, 3, 3);

      ctx.restore();
    });

    // draw boss if active: big purple ship with turrets, and a boss health bar at top center
    if (boss.current.active) {
      const b = boss.current;

      ctx.save();
      ctx.translate(b.x, b.y);

      // ===== MAIN HULL =====
      ctx.fillStyle = "#ffcc00";
      ctx.beginPath();
      ctx.moveTo(-180, 0);
      ctx.lineTo(-120, -40);
      ctx.lineTo(120, -40);
      ctx.lineTo(180, 0);
      ctx.lineTo(120, 40);
      ctx.lineTo(-120, 40);
      ctx.closePath();
      ctx.fill();

      // ===== UPPER ALIEN DECK =====
      ctx.fillStyle = "#8a00ff";
      ctx.beginPath();
      ctx.moveTo(-100, -40);
      ctx.lineTo(-60, -80);
      ctx.lineTo(60, -80);
      ctx.lineTo(100, -40);
      ctx.closePath();
      ctx.fill();

      // ===== CORE / EYE =====
      ctx.fillStyle = "#00eaff";
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();

      // ===== WEAPON BAYS =====
      ctx.fillStyle = "#2a0038";
      for (let i = -3; i <= 3; i++) {
        ctx.fillRect(i * 45 - 6, 22, 12, 22);
      }

      ctx.restore();

      // ===== BOSS HEALTH BAR =====
      const barW = 400;
      ctx.fillStyle = "#222";
      ctx.fillRect(w / 2 - barW / 2, 20, barW, 16);
      ctx.fillStyle = "#ff2b2b";
      ctx.fillRect(
        w / 2 - barW / 2,
        20,
        barW * (b.hp / 300),
        16
      );
    }

    // draw player ship
    ctx.save();
    ctx.translate(player.current.x, player.current.y);

    // Ship color mapped to choice
    const shipDef = ships[selectedShip] || ships[0];
    const isShielded = player.current.shield > 0;

    // Draw Shield
    if (isShielded) {
      player.current.shield -= 0.016; // Approx tick for shield decay purely in render layer (sufficient for visuals)
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(shipDef.w, shipDef.h), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(154, 230, 255, ${Math.min(0.5, player.current.shield)})`;
      ctx.fill();
      ctx.strokeStyle = "#9ae6ff";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // body
    ctx.fillStyle = "#eaeaea";
    ctx.fillRect(-6, -16, 12, 28);

    // wings (colored by selection)
    ctx.fillStyle = shipDef.color;
    ctx.fillRect(-14, -4, 8, 10);
    ctx.fillRect(6, -4, 8, 10);

    // cockpit
    ctx.fillStyle = "#4fd1ff";
    ctx.fillRect(-3, -8, 6, 6);

    // engine flame
    ctx.fillStyle = "#ffcc00";
    ctx.fillRect(-3, 12, 6, 8);

    ctx.restore();


    // draw bullets
    bullets.current.forEach((b) => {
      if (b.beam) {
        // special beam draw
        ctx.fillStyle = "rgba(255,80,80,0.95)";
        ctx.fillRect(b.x - 4, b.y, 8, 16);
      } else {
        ctx.fillStyle = b.owner === "player" ? "#9ae6ff" : "#ff8c42";
        ctx.fillRect(b.x - 2, b.y - 6, 4, 10);
      }
    });

    // draw powerups as floating icons
    powerups.current.forEach((p) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.beginPath();
      if (p.type === "health") {
        ctx.fillStyle = "#58d68d";
        ctx.fillRect(-10, -10, 20, 20);
        ctx.fillStyle = "#fff";
        ctx.fillRect(-2, -6, 4, 12);
        ctx.fillRect(-6, -2, 12, 4);
      } else if (p.type === "shield") {
        ctx.fillStyle = "#9ae6ff";
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = "#ffd36b";
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // draw particles
    particles.current.forEach((part) => {
      ctx.fillStyle = "#fff";
      ctx.globalAlpha = Math.max(0, Math.min(1, part.life));
      ctx.fillRect(part.x, part.y, 3, 3);
      ctx.globalAlpha = 1;
    });

// if game over show message
if (!running) {
  ctx.fillStyle = "rgba(0,0,0,0.7)";
  ctx.fillRect(w / 2 - 160, h / 2 - 40, 320, 80);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.fillText("Game Over — Press Restart", w / 2, h / 2);
  ctx.textAlign = "left";
}
}

    // Main loop
    let raf = 0;

function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (running) update(dt);
  render();
  raf = requestAnimationFrame(loop);
}

raf = requestAnimationFrame(loop);

  // Cleanup on unmount
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
  };
}, [running, score, lives]); // re-run if these change (mostly running)

useEffect(() => {
  if (lives <= 0 && gameState !== "GAMEOVER") {
    setGameState("GAMEOVER");
    setRunning(false);
  }
}, [lives, gameState]);

// Player ref default properties
if (!player.current.shield) player.current.shield = 0;
if (!player.current.shotTimer) player.current.shotTimer = 0;

// Simple handlers exposed in UI
function restart() {
  setLives(5);
  setGameState("START");
}

async function submitScore() {
  try {
    const payload = {
      name: playerName || "Anonymous",
      score: Number(score)
    };

    const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/leaderboard`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || "Server error");
    }

    const data = await res.json();
    alert(`Score submitted successfully!`);
    console.log("Server response:", data);
  } catch (err) {
    console.error("Submit failed:", err);
    alert("Failed to submit score. Is backend running?");
  }
}


return (
  <div className="engine-wrap" style={{ width: "100%", height: "100%", position: "relative", backgroundColor: "#000", color: "#fff", fontFamily: "system-ui, sans-serif" }}>
    
    {gameState === "START" && (
      <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", zIndex: 10, background: "rgba(0,0,0,0.85)" }}>
        <h1 style={{ fontSize: "48px", marginBottom: "8px", textShadow: "0 0 10px #4fd1ff" }}>SPACE BLASTER ADVANCED</h1>
        <p style={{ fontSize: "18px", marginBottom: "32px", color: "#aaa" }}>Select your spaceship and defend the galaxy!</p>
        
        <div style={{ display: "flex", gap: "24px", marginBottom: "40px" }}>
          {ships.map((ship, idx) => (
            <div 
              key={idx} 
              onClick={() => setSelectedShip(idx)}
              style={{
                padding: "20px", 
                border: `2px solid ${selectedShip === idx ? ship.color : "#333"}`,
                borderRadius: "8px",
                cursor: "pointer",
                background: selectedShip === idx ? "rgba(255,255,255,0.1)" : "transparent",
                transition: "all 0.2s"
              }}
            >
              <h3 style={{ margin: "0 0 12px 0", color: ship.color }}>{ship.name}</h3>
              <div style={{ fontSize: "14px", color: "#ccc" }}>Speed: {ship.speed}</div>
              <div style={{ fontSize: "14px", color: "#ccc" }}>Size: {ship.w > 40 ? "Heavy" : ship.w > 35 ? "Medium" : "Light"}</div>
            </div>
          ))}
        </div>
        
        <button 
          onClick={startGame}
          style={{ padding: "16px 48px", fontSize: "24px", fontWeight: "bold", background: ships[selectedShip].color, color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer", boxShadow: `0 0 15px ${ships[selectedShip].color}88` }}
        >
          START GAME
        </button>
      </div>
    )}

    {gameState === "NAME_PROMPT" && (
      <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", zIndex: 20, background: "rgba(0,0,0,0.9)" }}>
        <h2 style={{ fontSize: "36px", color: "#4fd1ff", marginBottom: "20px", textShadow: "0 0 10px #4fd1ff" }}>Enter Pilot Name</h2>
        <form onSubmit={confirmName} style={{ display: "flex", flexDirection: "column", gap: "16px", alignItems: "center" }}>
          <input 
            autoFocus
            value={playerName} 
            onChange={e => setPlayerName(e.target.value)} 
            placeholder="Your Name" 
            style={{ padding: "12px", fontSize: "18px", borderRadius: "4px", border: "1px solid #4fd1ff", background: "rgba(0,0,0,0.5)", color: "#fff", textAlign: "center", width: "250px" }}
            required
            maxLength={15}
          />
          <button type="submit" style={{ padding: "12px 24px", fontSize: "18px", background: "#4fd1ff", color: "#000", border: "none", borderRadius: "4px", cursor: "pointer", fontWeight: "bold" }}>
            Continue to Game
          </button>
        </form>
      </div>
    )}

    {gameState === "GAMEOVER" && (
      <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", zIndex: 10, background: "rgba(0,0,0,0.85)" }}>
        <h1 style={{ fontSize: "64px", margin: "0 0 16px 0", color: "#ff2b2b", textShadow: "0 0 20px #ff2b2b" }}>GAME OVER</h1>
        <p style={{ fontSize: "24px", marginBottom: "8px" }}>Final Score: {score}</p>
        <p style={{ fontSize: "20px", marginBottom: "32px", color: "#aaa" }}>Reached Level {level}</p>
        <div style={{ display: "flex", gap: "16px" }}>
          <button onClick={restart} style={{ padding: "12px 24px", fontSize: "18px", background: "#4fd1ff", color: "#000", border: "none", borderRadius: "4px", cursor: "pointer", fontWeight: "bold" }}>Play Again</button>
          <button onClick={submitScore} style={{ padding: "12px 24px", fontSize: "18px", background: "#222", color: "#fff", border: "1px solid #444", borderRadius: "4px", cursor: "pointer" }}>Submit Score</button>
        </div>
      </div>
    )}

    <canvas
      ref={canvasRef}
      className="game-canvas"
      style={{ width: "100%", height: "100%", display: "block" }}
    />
    
    {gameState === "PLAYING" && (
      <>
        <div className="controls" style={{ position: "absolute", left: 16, top: 16, display: "flex", flexDirection: "column", gap: "8px", fontSize: "18px" }}>
          <div style={{ color: "#4fd1ff", fontWeight: "bold", textShadow: "0 0 5px #4fd1ff88" }}>Score: {score}</div>
          <div style={{ color: "#ff3b3b", fontWeight: "bold", textShadow: "0 0 5px #ff3b3b88", display: "flex", alignItems: "center", gap: "4px" }}>
            Lives: {Array.from({length: lives}).map((_, i) => <span key={i}>♥</span>)}
          </div>
          <div style={{ color: "#ffd36b", fontWeight: "bold", textShadow: "0 0 5px #ffd36b88" }}>Level: {level}</div>
          <div style={{ color: "#8a00ff", fontWeight: "bold", textShadow: "0 0 5px #8a00ff88" }}>Weapon: Lv.{player.current.weaponLevel}</div>
        </div>
        
        <div style={{ position: "absolute", right: 16, top: 16, display: "flex", gap: "8px" }}>
          <button style={{ padding: "8px 16px", background: "rgba(255,255,255,0.1)", border: "1px solid #444", color: "#fff", borderRadius: "4px", cursor: "pointer" }} onClick={() => setRunning(r => !r)}>{running ? "Pause" : "Resume"}</button>
          <button style={{ padding: "8px 16px", background: "rgba(255,255,255,0.1)", border: "1px solid #444", color: "#fc3d39", borderRadius: "4px", cursor: "pointer", fontWeight: "bold" }} onClick={startGame}>Restart</button>
          <button
            style={{ padding: "8px 16px", background: "rgba(255,255,255,0.1)", border: "1px solid #444", color: "#fff", borderRadius: "4px", cursor: "pointer" }}
            onClick={() => {
              soundEnabled.current = !soundEnabled.current;
              setIsSoundOn(soundEnabled.current);
            }}
          >
            Sound {isSoundOn ? "ON" : "OFF"}
          </button>
        </div>
      </>
    )}
  </div>
  );
}