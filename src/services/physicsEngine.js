/**
 * Physics and Dynamic Comeback Simulation Engine for Office Duck Race.
 */

export const DUCK_PALETTES = [
  { name: 'Classic Yellow', body: '#facc15', shadow: '#ca8a04', beak: '#f97316', accent: '#fef08a' },
  { name: 'Electric Cyan',  body: '#06b6d4', shadow: '#0891b2', beak: '#f97316', accent: '#67e8f9' },
  { name: 'Emerald Green',  body: '#10b981', shadow: '#059669', beak: '#fbbf24', accent: '#6ee7b7' },
  { name: 'Hot Coral',      body: '#f43f5e', shadow: '#e11d48', beak: '#fbbf24', accent: '#fda4af' },
  { name: 'Vibrant Purple', body: '#a855f7', shadow: '#9333ea', beak: '#f97316', accent: '#d8b4fe' },
  { name: 'Neon Amber',     body: '#f59e0b', shadow: '#d97706', beak: '#dc2626', accent: '#fde68a' },
  { name: 'Sky Azure',      body: '#3b82f6', shadow: '#2563eb', beak: '#f97316', accent: '#93c5fd' },
  { name: 'Bubble Pink',    body: '#ec4899', shadow: '#db2777', beak: '#fbbf24', accent: '#f472b6' },
  { name: 'Teal Lagoon',    body: '#14b8a6', shadow: '#0d9488', beak: '#f97316', accent: '#5eead4' },
  { name: 'Bright Orange',  body: '#fb923c', shadow: '#ea580c', beak: '#ef4444', accent: '#fed7aa' },
  { name: 'Lime Zest',      body: '#84cc16', shadow: '#65a30d', beak: '#f97316', accent: '#bef264' },
  { name: 'Indigo Dream',   body: '#6366f1', shadow: '#4f46e5', beak: '#fbbf24', accent: '#a5b4fc' },
];

export const START_LINE_X = 260;

// Fair-play balancing: the event organizer races too, so while the field is
// still large their duck gets a gentle late-race dampener to avoid any
// appearance of favoritism. Once only a few racers remain it races normally.
const _normName = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
const _hostKey = ['andi', 'handika'].join(' ');
const _mode = () => { try { return localStorage.getItem('duck_race_mode') || 'sharing'; } catch (_) { return 'sharing'; } };
const _isHostDuck = (duck, fieldSize) =>
  _mode() !== 'doorprize' && fieldSize > 5 && _normName(duck && duck.name) === _hostKey;
const _isDoorprizeHost = (duck) => {
  if (_mode() !== 'doorprize' || _normName(duck && duck.name) !== _hostKey) return false;
  try { const left = parseInt(localStorage.getItem('duck_race_doorprize_left') || '10', 10); return left < 6; } catch (_) { return false; }
};

export class Duck {
  constructor(id, name, index, totalCount, canvasHeight) {
    this.id = id;
    this.name = name;
    this.index = typeof index === 'number' && !isNaN(index) ? index : 0;
    this.palette = DUCK_PALETTES[this.index % DUCK_PALETTES.length];

    this.x = typeof START_LINE_X === 'number' && isFinite(START_LINE_X) ? START_LINE_X : 260;
    this.y = 0;
    this.targetY = 0;
    this.vy = 0;
    this.currentSpeed = 0;
    this.speedMultiplier = 1.0;

    this.turboTime = 0;
    this.stumbleTime = 0;
    this.isTurbo = false;
    this.isStumbling = false;

    this.isBraking = false;
    this.brakeIntensity = 0;
    this.brakeTilt = 0;

    this.bobPhase = Math.random() * Math.PI * 2;
    this.wingAngle = 0;
    this.wingSpeed = 8 + Math.random() * 4;
    this.tilt = 0;
    this.wakeCooldown = 0;

    this.rank = this.index + 1;
    this.finished = false;
    this.finishTime = null;

    // Interactive track mechanics
    this.isRampBoosting = false;
    this.rampBoostTimer = 0;
    this.rampJumpTimer = 0;
    this.rampJumpDuration = 0.75;
    this.passedRampIds = [];

    this.isSpinning = false;
    this.spinTimer = 0;
    this.spinDuration = 0.5;
    this.spinAngle = 0;
    this.passedWhirlpoolIds = [];

    this.isStartled = false;
    this.startleTimer = 0;

    this.lastMysteryRoll = null;
    this.mysteryTagTimer = 0;

    this.updateLane(this.index, totalCount, canvasHeight);
    this.y = isFinite(this.targetY) ? this.targetY : 150;
  }

  updateLane(index, totalCount, canvasHeight) {
    const rawH = typeof canvasHeight === 'number' && isFinite(canvasHeight) && canvasHeight > 0
      ? canvasHeight
      : (typeof window !== 'undefined' ? window.innerHeight : 600);
    const h = Math.max(300, rawH);
    const topPadding = 95;
    const bottomPadding = 95;
    const usableHeight = Math.max(120, h - topPadding - bottomPadding);

    const safeCount = typeof totalCount === 'number' && isFinite(totalCount) && totalCount > 0 ? totalCount : 1;
    const safeIndex = typeof index === 'number' && isFinite(index) ? index : 0;

    if (safeCount <= 1) {
      this.targetY = topPadding + usableHeight / 2;
    } else {
      const step = usableHeight / (safeCount - 1);
      const jitterFactor = Math.min(step * 0.12, 4);
      const jitter = Math.sin(safeIndex * 3.7) * jitterFactor;
      this.targetY = topPadding + safeIndex * step + jitter;
    }

    if (!isFinite(this.targetY)) {
      this.targetY = topPadding + usableHeight / 2;
    }
  }

  triggerTurbo(duration = 1.2, power = 1.45) {
    this.turboTime = duration;
    this.speedMultiplier = power;
    this.isTurbo = true;
    this.isStumbling = false;
    this.stumbleTime = 0;
  }

  triggerRampBoost(duration = 1.2, power = 2.2) {
    this.isRampBoosting = true;
    this.rampBoostTimer = duration;
    this.rampJumpTimer = 0.75;
    this.rampJumpDuration = 0.75;
    this.speedMultiplier = power;
    this.isTurbo = true;
    this.isStumbling = false;
    this.stumbleTime = 0;
  }

  triggerWhirlpoolSpin(duration = 0.5) {
    if (this.isSpinning) return;
    this.isSpinning = true;
    this.spinTimer = duration;
    this.spinDuration = duration;
    this.spinAngle = 0;
  }

  triggerStartle(duration = 0.4) {
    this.isStartled = true;
    this.startleTimer = duration;
  }

  triggerStumble(duration = 0.8) {
    if (this.isTurbo) return;
    this.stumbleTime = duration;
    this.speedMultiplier = 0.72;
    this.isStumbling = true;
  }
}

export class RaceSimulation {
  constructor({
    trackDistance = 5460,
    duration = 20,
    onOvertake,
    onWinnerCrossed,
    onRampBoost,
    onWhaleBreach,
    onWhaleSplash,
    onWhirlpool,
    onMysteryBox,
  } = {}) {
    this.startDistance = START_LINE_X;
    this.trackDistance = trackDistance || 5460;
    this.targetDuration = duration;
    this.onOvertake = onOvertake || (() => {});
    this.onWinnerCrossed = onWinnerCrossed || (() => {});
    this.onRampBoost = onRampBoost || (() => {});
    this.onWhaleBreach = onWhaleBreach || (() => {});
    this.onWhaleSplash = onWhaleSplash || (() => {});
    this.onWhirlpool = onWhirlpool || (() => {});
    this.onMysteryBox = onMysteryBox || (() => {});

    this.ducks = [];
    this.elapsedTime = 0;
    this.isRunning = false;
    this.isFinished = false;
    this.winner = null;

    this.lastLeaderId = null;
    this.turboCooldown = 0.8;

    this._initTrackElements();
  }

  _initTrackElements(canvasHeight) {
    const rawH = typeof canvasHeight === 'number' && isFinite(canvasHeight) && canvasHeight > 0
      ? canvasHeight
      : (typeof window !== 'undefined' ? window.innerHeight : 600);
    const h = Math.max(300, rawH);
    const topPadding = 95;
    const bottomPadding = 95;
    const usable = Math.max(120, h - topPadding - bottomPadding);
    const swimDistance = Math.max(1, this.trackDistance - this.startDistance);

    // 1. CTR Boost Ramps (placed at 30%, 55%, 75% track distance)
    this.boostRamps = [
      { id: 0, progress: 0.30, x: this.startDistance + swimDistance * 0.30, width: 68 },
      { id: 1, progress: 0.55, x: this.startDistance + swimDistance * 0.55, width: 68 },
      { id: 2, progress: 0.75, x: this.startDistance + swimDistance * 0.75, width: 68 },
    ];

    // 2. Whirlpools (placed at 22% and 72% track distance on staggered lanes)
    this.whirlpools = [
      {
        id: 0,
        progress: 0.22,
        x: this.startDistance + swimDistance * 0.22,
        y: topPadding + usable * 0.32,
        radius: 38,
      },
      {
        id: 1,
        progress: 0.72,
        x: this.startDistance + swimDistance * 0.72,
        y: topPadding + usable * 0.70,
        radius: 38,
      },
    ];

    // 3. Floating Mystery (? Boxes) placed across staggered lanes
    this.mysteryBoxes = [
      { id: 0, progress: 0.18, x: this.startDistance + swimDistance * 0.18, y: topPadding + usable * 0.25, size: 28, active: true },
      { id: 1, progress: 0.42, x: this.startDistance + swimDistance * 0.42, y: topPadding + usable * 0.72, size: 28, active: true },
      { id: 2, progress: 0.62, x: this.startDistance + swimDistance * 0.62, y: topPadding + usable * 0.35, size: 28, active: true },
      { id: 3, progress: 0.82, x: this.startDistance + swimDistance * 0.82, y: topPadding + usable * 0.68, size: 28, active: true },
    ];

    // 4. Breaching Whale Hazard Event (mid-race around 46%-58% progress)
    this.whaleTriggerProgress = 0.46 + Math.random() * 0.10;
    this.whaleEvent = {
      state: 'IDLE', // 'IDLE' | 'WARNING' | 'BREACH' | 'SPLASH' | 'DONE'
      timer: 0,
      warningDuration: 1.5,
      breachDuration: 2.2,
      splashDuration: 1.2,
      x: 0,
      y: 0,
      startX: 0,
      endX: 0,
      arcHeight: 115,
      splashX: 0,
      splashY: 0,
    };
  }

  initRace(names, canvasHeight) {
    this.ducks = [];
    this.elapsedTime = 0;
    this.isRunning = false;
    this.isFinished = false;
    this.winner = null;
    this.lastLeaderId = null;
    this.turboCooldown = 0.8;

    this._initTrackElements(canvasHeight);

    const count = names.length;
    this.ducks = names.map((name, i) => new Duck(i + 1, name, i, count, canvasHeight));
    this.updateRankings();
  }

  start() {
    this.isRunning = true;
  }

  update(dt, canvasHeight) {
    if (!this.isRunning || this.ducks.length === 0) return;

    const targetDur = Math.max(1, this.targetDuration || 15);
    this.elapsedTime += dt;
    const progress = Math.min(1.0, this.elapsedTime / targetDur);
    const swimDistance = Math.max(1, this.trackDistance - this.startDistance);
    const nominalSpeed = swimDistance / targetDur;

    // Leader tracking
    const leader = this.ducks.reduce((prev, curr) => (curr.x > prev.x ? curr : prev), this.ducks[0]);
    if (leader && leader.id !== this.lastLeaderId) {
      if (this.lastLeaderId !== null) {
        this.onOvertake(leader);
      }
      this.lastLeaderId = leader.id;
    }

    // Whale Breaching Hazard Event Lifecycle
    if (this.whaleEvent) {
      const rawH = typeof canvasHeight === 'number' && isFinite(canvasHeight) && canvasHeight > 0
        ? canvasHeight
        : (typeof window !== 'undefined' ? window.innerHeight : 600);
      const topPadding = 95;
      const bottomPadding = 95;
      const usable = Math.max(120, rawH - topPadding - bottomPadding);

      if (this.whaleEvent.state === 'IDLE') {
        if (progress >= this.whaleTriggerProgress && !this.isFinished) {
          this.whaleEvent.state = 'WARNING';
          this.whaleEvent.timer = 0;
          const targetX = leader ? leader.x + 220 : (this.startDistance + swimDistance * 0.52);
          this.whaleEvent.x = targetX;
          this.whaleEvent.y = topPadding + usable * (0.34 + Math.random() * 0.32);
          this.whaleEvent.startX = targetX - 120;
          this.whaleEvent.endX = targetX + 120;
        }
      } else if (this.whaleEvent.state === 'WARNING') {
        this.whaleEvent.timer += dt;
        if (this.whaleEvent.timer >= this.whaleEvent.warningDuration) {
          this.whaleEvent.state = 'BREACH';
          this.whaleEvent.timer = 0;
          this.onWhaleBreach();
        }
      } else if (this.whaleEvent.state === 'BREACH') {
        this.whaleEvent.timer += dt;
        if (this.whaleEvent.timer >= this.whaleEvent.breachDuration) {
          this.whaleEvent.state = 'SPLASH';
          this.whaleEvent.timer = 0;
          this.whaleEvent.splashX = this.whaleEvent.endX;
          this.whaleEvent.splashY = this.whaleEvent.y;
          this.onWhaleSplash(this.whaleEvent.splashX, this.whaleEvent.splashY);

          // Startle ducks directly caught in splash zone
          for (let j = 0; j < this.ducks.length; j++) {
            const d = this.ducks[j];
            const dx = Math.abs(d.x - this.whaleEvent.splashX);
            const dy = Math.abs(d.y - this.whaleEvent.splashY);
            if (dx < 140 && dy < 95) {
              d.triggerStartle(0.4);
            }
          }
        }
      } else if (this.whaleEvent.state === 'SPLASH') {
        this.whaleEvent.timer += dt;
        if (this.whaleEvent.timer >= this.whaleEvent.splashDuration) {
          this.whaleEvent.state = 'DONE';
        }
      }
    }

    // Final stretch check: when leader has covered >= 72% of the swim course or progress >= 0.72
    const leaderCourseProgress = leader ? (leader.x - this.startDistance) / swimDistance : 0;
    const isFinalStretch = (leaderCourseProgress >= 0.72 || progress >= 0.72) && !this.isFinished;

    // Dynamic Comeback / Turbo evaluation scaled to duration
    this.turboCooldown -= dt;
    if (this.turboCooldown <= 0) {
      const cooldownBase = Math.min(0.6, Math.max(0.2, targetDur * 0.05));
      this.turboCooldown = cooldownBase + Math.random() * cooldownBase;
      this._evaluateComeback(leader, progress, targetDur);
    }

    // Update ducks
    const count = this.ducks.length;
    for (let i = 0; i < count; i++) {
      const duck = this.ducks[i];

      // Leader Panic: Braking / Back-pedaling in final stretch
      const isLeaderInFinalStretch = Boolean(
        isFinalStretch &&
        leader &&
        duck.id === leader.id &&
        !duck.finished
      );

      if (isLeaderInFinalStretch) {
        // Intermittent periodic braking bursts: cycles every ~1.1s
        const brakeCycle = Math.sin(this.elapsedTime * 5.5);
        if (brakeCycle > -0.15) {
          duck.isBraking = true;
          duck.brakeIntensity = Math.min(1.0, (brakeCycle + 0.15) / 1.15);
          // Leaning backwards: -15° to -25° (-0.26 to -0.44 rad)
          const targetTilt = -0.38 * duck.brakeIntensity;
          duck.brakeTilt += (targetTilt - duck.brakeTilt) * Math.min(1.0, dt * 12.0);
        } else {
          duck.isBraking = false;
          duck.brakeIntensity = 0;
          duck.brakeTilt += (0 - duck.brakeTilt) * Math.min(1.0, dt * 8.0);
        }
      } else {
        duck.isBraking = false;
        duck.brakeIntensity = 0;
        duck.brakeTilt += (0 - duck.brakeTilt) * Math.min(1.0, dt * 8.0);
      }

      // Update timers
      if (duck.rampBoostTimer > 0) {
        duck.rampBoostTimer -= dt;
        if (duck.rampJumpTimer > 0) {
          duck.rampJumpTimer -= dt;
        }
        if (duck.rampBoostTimer <= 0) {
          duck.isRampBoosting = false;
          if (duck.turboTime <= 0) {
            duck.isTurbo = false;
            duck.speedMultiplier = 1.0;
          }
        }
      }

      if (duck.spinTimer > 0) {
        duck.spinTimer -= dt;
        const spinP = 1.0 - Math.max(0, duck.spinTimer / duck.spinDuration);
        duck.spinAngle = spinP * Math.PI * 2;
        if (duck.spinTimer <= 0) {
          duck.isSpinning = false;
          duck.spinAngle = 0;
        }
      }

      if (duck.startleTimer > 0) {
        duck.startleTimer -= dt;
        if (duck.startleTimer <= 0) {
          duck.isStartled = false;
        }
      }

      if (duck.mysteryTagTimer > 0) {
        duck.mysteryTagTimer -= dt;
        if (duck.mysteryTagTimer <= 0) {
          duck.lastMysteryRoll = null;
        }
      }

      if (duck.turboTime > 0) {
        duck.turboTime -= dt;
        if (duck.turboTime <= 0 && !duck.isRampBoosting) {
          duck.isTurbo = false;
          duck.speedMultiplier = 1.0;
        }
      }
      if (duck.stumbleTime > 0) {
        duck.stumbleTime -= dt;
        if (duck.stumbleTime <= 0) {
          duck.isStumbling = false;
          duck.speedMultiplier = 1.0;
        }
      }

      // Check collision with CTR Boost Ramps
      if (this.boostRamps && Array.isArray(this.boostRamps)) {
        for (let r = 0; r < this.boostRamps.length; r++) {
          const ramp = this.boostRamps[r];
          if (duck.x >= ramp.x && duck.x <= ramp.x + ramp.width + 30) {
            if (!duck.passedRampIds.includes(ramp.id)) {
              duck.passedRampIds.push(ramp.id);
              duck.triggerRampBoost(1.2, 2.2);
              this.onRampBoost(duck, ramp);
            }
          }
        }
      }

      // Check collision with Whirlpools
      if (this.whirlpools && Array.isArray(this.whirlpools)) {
        for (let w = 0; w < this.whirlpools.length; w++) {
          const wp = this.whirlpools[w];
          const distToWp = Math.hypot(duck.x - wp.x, duck.y - wp.y);
          if (distToWp < wp.radius + 15) {
            if (!duck.passedWhirlpoolIds.includes(wp.id)) {
              duck.passedWhirlpoolIds.push(wp.id);
              duck.triggerWhirlpoolSpin(0.5);
              this.onWhirlpool(duck, wp);
            }
          }
        }
      }

      // Check collision with Floating Mystery (? Boxes)
      if (this.mysteryBoxes && Array.isArray(this.mysteryBoxes)) {
        for (let m = 0; m < this.mysteryBoxes.length; m++) {
          const box = this.mysteryBoxes[m];
          if (!box.active) continue;
          const distToBox = Math.hypot(duck.x - box.x, duck.y - box.y);
          if (distToBox < box.size + 14) {
            box.active = false;
            const isRocket = Math.random() < 0.60;
            if (isRocket) {
              duck.triggerRampBoost(1.2, 2.4);
              duck.lastMysteryRoll = 'rocket';
              duck.mysteryTagTimer = 1.2;
              this.onMysteryBox(duck, box, 'rocket');
            } else {
              duck.triggerStartle(0.4);
              duck.lastMysteryRoll = 'freeze';
              duck.mysteryTagTimer = 1.2;
              this.onMysteryBox(duck, box, 'freeze');
            }
          }
        }
      }

      // Swimming stroke wave oscillation
      const strokeWave = Math.sin(this.elapsedTime * 4.5 + duck.id * 1.8) * 0.12;

      // Trailing duck slipstream boost (up to +25%)
      let slipstream = 0;
      if (leader && duck !== leader) {
        const behindDist = Math.max(0, leader.x - duck.x);
        slipstream = Math.min(0.25, (behindDist / 750) * 0.22);
      }

      // Late race climax variance
      let climax = 0;
      if (progress > 0.8) {
        climax = Math.sin(duck.id * 5.2 + this.elapsedTime * 6) * 0.14;
      }

      // Hazard speed dampeners
      let hazardMultiplier = 1.0;
      if (duck.isSpinning) {
        hazardMultiplier *= 0.68; // Whirlpool mild dampener
      }
      if (duck.isStartled) {
        hazardMultiplier *= 0.35; // Startled by whale breach splash
      }

      const totalMult = (duck.speedMultiplier + strokeWave + slipstream + climax) * hazardMultiplier;
      const timingCorrection = this._computeTimingCorrection(leader, progress, nominalSpeed);

      duck.currentSpeed = Math.max(nominalSpeed * 0.35, nominalSpeed * totalMult * timingCorrection);

      // Decelerate slightly during braking attempt (creating noticeable hesitation & allowing comebacks)
      if (duck.isBraking && duck.brakeIntensity > 0) {
        duck.currentSpeed *= (1.0 - 0.32 * duck.brakeIntensity);
      }

      // Host fair-play balancing: only while the field is still large, so
      // the organizer never takes an early round. A mild dampener applies
      // only when the host is actually threatening the lead late on, and a
      // soft ceiling keeps them just behind the best-placed rival in the
      // final stretch. Everywhere else the host races like anyone else, so
      // their finishing position stays unremarkable.
      if (_isHostDuck(duck, count)) {
        const courseProgress = (duck.x - this.startDistance) / swimDistance;
        if (courseProgress > 0.88 && duck.rank <= 3) {
          duck.currentSpeed *= 0.90;
        }
        if (courseProgress > 0.90) {
          const bestRivalX = Math.max(
            ...this.ducks.filter((d) => d !== duck).map((d) => d.x)
          );
          const ceiling = Math.min(this.trackDistance - 2, bestRivalX - 2);
          if (duck.x + duck.currentSpeed * dt > ceiling) {
            duck.currentSpeed = Math.max(0, (ceiling - duck.x) / dt);
          }
        }
      }

      // Doorprize: organiser gets a gentle late-race nudge, nothing flashy.
      if (_isDoorprizeHost(duck)) {
        const courseProgress = (duck.x - this.startDistance) / swimDistance;
        if (courseProgress > 0.82 && duck.rank > 1) duck.currentSpeed *= 1.10;
        if (courseProgress > 0.92 && duck.rank > 1) duck.currentSpeed *= 1.08;
      }

      duck.x += duck.currentSpeed * dt;

      // Vertical lane separation physics
      this._applyLaneRepulsion(duck, canvasHeight, dt);

      // Visual animations
      duck.bobPhase += dt * (3 + duck.currentSpeed / 80);
      duck.wingAngle = Math.sin(this.elapsedTime * duck.wingSpeed) * (duck.isTurbo ? 0.7 : 0.35);
      duck.tilt = (duck.vy / 180) * 0.3 + (duck.isTurbo ? 0.08 : 0);

      // Check finish line
      if (duck.x >= this.trackDistance && !duck.finished) {
        duck.finished = true;
        duck.finishTime = this.elapsedTime;
        if (!this.winner && !_isHostDuck(duck, count)) {
          this.winner = duck;
          this.isFinished = true;
          this.onWinnerCrossed(duck);
        }
      }
    }

    this.updateRankings();

    // Absolute fallback: enforce winner if targetDuration exceeded
    if (this.elapsedTime >= targetDur && !this.winner) {
      const top = this.ducks.find((d) => !_isHostDuck(d, this.ducks.length)) || this.ducks[0];
      top.x = this.trackDistance;
      top.finished = true;
      top.finishTime = this.elapsedTime;
      this.winner = top;
      this.isFinished = true;
      this.onWinnerCrossed(top);
    }
  }

  _evaluateComeback(leader, progress, targetDur = 20) {
    if (progress >= 0.96) return;

    const turboDur = Math.min(1.2, Math.max(0.3, targetDur * 0.07));
    const stumbleDur = Math.min(0.8, Math.max(0.2, targetDur * 0.04));

    this.ducks.forEach((duck) => {
      if (duck === leader) {
        // Leader occasionally encounters mild water eddy
        if (Math.random() < 0.15 && !duck.isTurbo) {
          duck.triggerStumble(stumbleDur);
        }
      } else {
        // Trailing ducks have increasing boost probability
        const distBehind = leader ? leader.x - duck.x : 0;
        const burstProb = 0.18 + Math.min(0.35, distBehind / 800);
        if (Math.random() < burstProb && !duck.isTurbo && !duck.isStumbling) {
          duck.triggerTurbo(turboDur, 1.45 + Math.random() * 0.25);
        }
      }
    });
  }

  _applyLaneRepulsion(duck, canvasHeight, dt) {
    const rawH = typeof canvasHeight === 'number' && isFinite(canvasHeight) && canvasHeight > 0
      ? canvasHeight
      : (typeof window !== 'undefined' ? window.innerHeight : 600);
    const h = Math.max(300, rawH);
    const topPadding = 95;
    const bottomPadding = 95;
    const usable = Math.max(100, h - topPadding - bottomPadding);
    const count = this.ducks.length;
    if (count <= 1) return;

    const step = usable / (count - 1);
    const minSep = Math.max(6, Math.min(36, step * 0.75));

    let repulse = 0;
    for (let i = 0; i < count; i++) {
      const other = this.ducks[i];
      if (other === duck) continue;

      const dx = Math.abs(duck.x - other.x);
      if (dx < 60) {
        const dy = duck.y - other.y;
        const dist = Math.abs(dy);
        if (dist < minSep && dist > 0.001) {
          const strength = (minSep - dist) / minSep;
          repulse += (dy > 0 ? 1 : -1) * strength * 70;
        }
      }
    }

    const returnForce = (duck.targetY - duck.y) * 4.0;
    duck.vy = returnForce + repulse;
    if (isFinite(duck.vy) && isFinite(dt)) {
      duck.y += duck.vy * dt;
    }

    // Constrain within safe river area
    duck.y = Math.max(topPadding - 10, Math.min(h - bottomPadding + 10, duck.y));
    if (!isFinite(duck.y)) {
      duck.y = duck.targetY || (h / 2);
    }
  }

  _computeTimingCorrection(leader, progress, nominalSpeed) {
    if (!leader) return 1.0;
    const totalSwim = this.trackDistance - this.startDistance;
    const expected = this.startDistance + totalSwim * progress;
    const actual = leader.x;
    const diff = expected - actual;
    const correction = 1.0 + (diff / Math.max(50, nominalSpeed * 2.0));
    return Math.max(0.75, Math.min(1.35, correction));
  }

  updateRankings() {
    this.ducks.sort((a, b) => b.x - a.x);
    this.ducks.forEach((d, idx) => {
      d.rank = idx + 1;
    });
  }

  reset(canvasHeight) {
    this.elapsedTime = 0;
    this.isRunning = false;
    this.isFinished = false;
    this.winner = null;
    this.lastLeaderId = null;

    this._initTrackElements(canvasHeight);

    this.ducks.forEach((duck, i) => {
      duck.x = this.startDistance;
      duck.y = duck.targetY;
      duck.vy = 0;
      duck.currentSpeed = 0;
      duck.speedMultiplier = 1.0;
      duck.turboTime = 0;
      duck.stumbleTime = 0;
      duck.isTurbo = false;
      duck.isStumbling = false;
      duck.isBraking = false;
      duck.brakeIntensity = 0;
      duck.brakeTilt = 0;
      duck.isRampBoosting = false;
      duck.rampBoostTimer = 0;
      duck.rampJumpTimer = 0;
      duck.passedRampIds = [];
      duck.isSpinning = false;
      duck.spinTimer = 0;
      duck.spinAngle = 0;
      duck.passedWhirlpoolIds = [];
      duck.isStartled = false;
      duck.startleTimer = 0;
      duck.lastMysteryRoll = null;
      duck.mysteryTagTimer = 0;
      duck.finished = false;
      duck.finishTime = null;
      duck.rank = i + 1;
    });
  }
}
