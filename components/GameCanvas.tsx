import React, { useRef, useEffect, useCallback } from "react";
import {
  FighterState,
  GameStatus,
  MatchResult,
  GameStage,
  CityBuilding,
  BeamClashState,
  NetworkGameState,
} from "../types";
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  GROUND_Y,
  SCENE_WIDTH,
} from "../game/constants";
import { Particle } from "../game/classes/Particle";
import { Projectile } from "../game/classes/Projectile";
import { Fighter } from "../game/classes/Fighter";
import { generateCity } from "../game/utils";
import {
  drawBackground,
  drawCity,
  drawDojoFloor,
  drawBeamClash,
  drawCinematicVoid,
} from "../game/renderers";
import { updateGame } from "../game/logic/gameUpdate";
import { multiplayerService } from "../services/MultiplayerService";
import { useKeyboardInput } from "../hooks/useKeyboardInput";
import { useMultiplayerInput } from "../hooks/useMultiplayerInput";
import { useGameReset } from "../hooks/useGameReset";

export default function GameCanvas({
  status,
  stage,
  onGameOver,
  setPlayerStats,
  setEnemyStats,
  aiEnabled,
  gameId,
  isMultiplayer,
  isHost,
  roomId,
}: {
  status: GameStatus;
  stage: GameStage;
  onGameOver: (result: MatchResult) => void;
  setPlayerStats: any;
  setEnemyStats: any;
  aiEnabled: boolean;
  gameId: number;
  isMultiplayer?: boolean;
  isHost?: boolean;
  roomId?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const playerRef = useRef(new Fighter(200, 0, "#22d3ee", true));
  const enemyRef = useRef(new Fighter(SCENE_WIDTH - 600, 0, "#ef4444", false));
  const projectilesRef = useRef<Projectile[]>([]);
  const particlesRef = useRef<Particle[]>([]);

  // Enhanced Camera with X/Y support
  const cameraRef = useRef({ x: 0, y: 0, shake: 0, zoom: 1, glitch: 0 });

  // Input Buffer for Combos
  const inputBuffer = useRef<{
    type: "none" | "buffer_i" | "buffer_o" | "buffer_u";
    timer: number;
  }>({ type: "none", timer: 0 });
  const p2InputBuffer = useRef<{
    type: "none" | "buffer_4" | "buffer_5" | "buffer_6";
    timer: number;
  }>({ type: "none", timer: 0 });

  // Cinematic State
  const cinematicRef = useRef({
    active: false,
    phase: "none",
    timer: 0,
    text: "维度破裂",
    cracks: [] as { x: number; y: number; length: number; angle: number }[],
    owner: "player" as "player" | "enemy",
  });

  // Beam Struggle State
  const clashRef = useRef<BeamClashState>({
    active: false,
    p1Power: 50,
    p2Power: 50,
    clashX: 0,
    clashY: 0,
    timer: 0,
    p1ProjIndex: -1,
    p2ProjIndex: -1,
    p1BurstActive: false,
    p2BurstActive: false,
  });

  // Stage Data
  const cityBuildingsRef = useRef<CityBuilding[]>([]);

  // FPS Control Refs
  const lastTime = useRef(0);
  const animationFrameId = useRef(0);
  const frameCount = useRef(0);
  const fpsInterval = 1000 / 60; // Limit to 60 FPS
  const then = useRef(0);

  // Use custom hooks
  const keys = useKeyboardInput({ status, clashRef, particlesRef });

  useGameReset({
    status,
    gameId,
    playerRef,
    enemyRef,
    projectilesRef,
    particlesRef,
    cameraRef,
    cinematicRef,
    clashRef,
    inputBuffer,
    p2InputBuffer,
    cityBuildingsRef,
    frameCount,
    setPlayerStats,
    setEnemyStats,
  });

  const p2Keys = useRef<{ [key: string]: boolean }>({});

  useMultiplayerInput({
    isMultiplayer: isMultiplayer || false,
    isHost: isHost || false,
    status,
    p2Keys,
    playerRef,
    enemyRef,
    cameraRef,
    clashRef,
    cinematicRef,
    projectilesRef,
    setPlayerStats,
    setEnemyStats,
  });

  // Handle initial state sending for host
  useEffect(() => {
    if (isMultiplayer && isHost && status === GameStatus.PLAYING) {
      const handleSendInitialState = () => {
        console.log("Host: Sending initial game state to client");
        // Send initial game state to client
        const initialState: NetworkGameState = {
          p1: {
            x: playerRef.current.position.x,
            y: playerRef.current.position.y,
            state: playerRef.current.state,
            frame: playerRef.current.frames,
            scaleX: playerRef.current.scaleX,
            health: playerRef.current.health,
            energy: playerRef.current.energy,
            direction: playerRef.current.direction,
            chargeFrames: playerRef.current.chargeFrames,
          },
          p2: {
            x: enemyRef.current.position.x,
            y: enemyRef.current.position.y,
            state: enemyRef.current.state,
            frame: enemyRef.current.frames,
            scaleX: enemyRef.current.scaleX,
            health: enemyRef.current.health,
            energy: enemyRef.current.energy,
            direction: enemyRef.current.direction,
            chargeFrames: enemyRef.current.chargeFrames,
          },
          projectiles: [],
          particles: [],
          camera: {
            x: cameraRef.current.x,
            y: cameraRef.current.y,
            zoom: cameraRef.current.zoom,
          },
          clash: clashRef.current,
          cinematic: cinematicRef.current,
        };
        multiplayerService.sendGameState(initialState);
      };

      multiplayerService.onSendInitialState(handleSendInitialState);

      return () => {
        multiplayerService.socket?.off(
          "send_initial_state",
          handleSendInitialState
        );
      };
    }
  }, [isMultiplayer, isHost, status]);

  const animate = useCallback(
    (time: number) => {
      console.log(
        `Host: animate called, status: ${status}, isHost: ${isHost}, isMultiplayer: ${isMultiplayer}`
      );
      if (status !== GameStatus.PLAYING) return;

      // Request next frame
      animationFrameId.current = requestAnimationFrame(animate);

      // Initial time setup
      if (then.current === 0) then.current = time;

      const elapsed = time - then.current;

      // Limit to 60 FPS
      if (elapsed > fpsInterval) {
        // Get ready for next frame by setting then=now, but also adjust for drift
        then.current = time - (elapsed % fpsInterval);

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        // --- GAME LOGIC UPDATE ---
        frameCount.current++;

        let result: string | null = "continue";

        if (isMultiplayer && !isHost) {
          // CLIENT: Do NOT run updateGame. Just render.
          // State is updated via socket listener.
        } else {
          // HOST or SINGLE PLAYER: Run logic
          console.log(
            `Host: Running game logic update, frame: ${frameCount.current}`
          );
          result = updateGame({
            player: playerRef.current,
            enemy: enemyRef.current,
            projectiles: projectilesRef.current,
            particles: particlesRef.current,
            camera: cameraRef.current,
            clash: clashRef.current,
            cinematic: cinematicRef.current,
            inputBuffer: inputBuffer.current,
            p2InputBuffer: p2InputBuffer.current,
            keys: keys.current,
            p2Keys: isMultiplayer ? p2Keys.current : undefined, // Pass P2 keys if multiplayer
            frameCount: frameCount.current,
            aiEnabled: isMultiplayer ? false : aiEnabled, // Disable AI in multiplayer
            isMultiplayer: isMultiplayer,
            setPlayerStats: setPlayerStats,
            setEnemyStats: setEnemyStats,
          });

          // HOST: Send State
          if (isMultiplayer && isHost) {
            // Send state every 3 frames to reduce network load but maintain smooth gameplay
            if (frameCount.current % 3 === 0) {
              console.log(
                `Host: Sending game state - P2 position: (${enemyRef.current.position.x}, ${enemyRef.current.position.y}), state: ${enemyRef.current.state}`
              );
              const state: NetworkGameState = {
                p1: {
                  x: playerRef.current.position.x,
                  y: playerRef.current.position.y,
                  state: playerRef.current.state,
                  frame: playerRef.current.frames,
                  scaleX: playerRef.current.scaleX,
                  health: playerRef.current.health,
                  energy: playerRef.current.energy,
                  direction: playerRef.current.direction,
                  chargeFrames: playerRef.current.chargeFrames,
                },
                p2: {
                  x: enemyRef.current.position.x,
                  y: enemyRef.current.position.y,
                  state: enemyRef.current.state,
                  frame: enemyRef.current.frames,
                  scaleX: enemyRef.current.scaleX,
                  health: enemyRef.current.health,
                  energy: enemyRef.current.energy,
                  direction: enemyRef.current.direction,
                  chargeFrames: enemyRef.current.chargeFrames,
                },
                projectiles: projectilesRef.current.map((p) => ({
                  x: p.x,
                  y: p.y,
                  velocity: p.velocity,
                  color: p.color,
                  owner: p.owner,
                  projType: p.projType,
                  direction: p.direction,
                  life: p.life,
                  maxLife: p.maxLife,
                  width: p.width,
                  overrideWidth: p.overrideWidth,
                  burstActive: p.burstActive,
                  burstTimer: p.burstTimer,
                  active: p.active,
                })),
                particles: [], // Todo: Sync particles
                camera: {
                  x: cameraRef.current.x,
                  y: cameraRef.current.y,
                  zoom: cameraRef.current.zoom,
                },
                clash: clashRef.current,
                cinematic: cinematicRef.current,
              };
              multiplayerService.sendGameState(state);
            }
          }
        }

        if (result === "game_over") {
          const gameOverResult: MatchResult = {
            winner: playerRef.current.health > 0 ? "PLAYER" : "AI",
            playerHealthRemaining: Math.round(playerRef.current.health / 3),
            durationSeconds: Math.floor(frameCount.current / 60),
            maxCombo: 0,
          };

          // 发送游戏结束状态到客户端
          if (isMultiplayer && isHost) {
            const state = {
              p1: {
                x: playerRef.current.position.x,
                y: playerRef.current.position.y,
                state: playerRef.current.state,
                frame: playerRef.current.frames,
                scaleX: playerRef.current.scaleX,
                health: playerRef.current.health,
                energy: playerRef.current.energy,
                direction: playerRef.current.direction,
                chargeFrames: playerRef.current.chargeFrames,
              },
              p2: {
                x: enemyRef.current.position.x,
                y: enemyRef.current.position.y,
                state: enemyRef.current.state,
                frame: enemyRef.current.frames,
                scaleX: enemyRef.current.scaleX,
                health: enemyRef.current.health,
                energy: enemyRef.current.energy,
                direction: enemyRef.current.direction,
                chargeFrames: enemyRef.current.chargeFrames,
              },
              projectiles: projectilesRef.current.map((p) => ({
                x: p.x,
                y: p.y,
                velocity: p.velocity,
                color: p.color,
                owner: p.owner,
                projType: p.projType,
                direction: p.direction,
                life: p.life,
                maxLife: p.maxLife,
                width: p.width,
                overrideWidth: p.overrideWidth,
                burstActive: p.burstActive,
                burstTimer: p.burstTimer,
                active: p.active,
              })),
              particles: [],
              camera: {
                x: cameraRef.current.x,
                y: cameraRef.current.y,
                zoom: cameraRef.current.zoom,
              },
              clash: clashRef.current,
              cinematic: cinematicRef.current,
              gameOver: {
                winner: playerRef.current.health > 0 ? "p1" : "p2",
                playerHealthRemaining: Math.round(playerRef.current.health / 3),
                durationSeconds: Math.floor(frameCount.current / 60),
                maxCombo: 0,
              },
            };
            multiplayerService.sendGameState(state);
          }

          onGameOver(gameOverResult);
          return;
        }

        // --- RENDER LOOP START ---

        // Clear screen (Normal)
        if (!cinematicRef.current.active) {
          const isDarkened =
            (playerRef.current.state === FighterState.SUPER_ULTIMATE &&
              playerRef.current.frames > 60 &&
              playerRef.current.frames < 180) ||
            clashRef.current.active;
          drawBackground(ctx, stage, GROUND_Y, isDarkened, cameraRef.current.x);
        }

        ctx.save();

        // Camera Shake & Zoom Logic
        let shakeX = 0;
        let shakeY = 0;
        if (cameraRef.current.shake > 0) {
          shakeX = (Math.random() - 0.5) * cameraRef.current.shake;
          shakeY = (Math.random() - 0.5) * cameraRef.current.shake;
          cameraRef.current.shake *= 0.9;
          if (cameraRef.current.shake < 0.5) cameraRef.current.shake = 0;
        }

        // Apply Camera Transform
        const centerX = CANVAS_WIDTH / 2;
        const centerY = CANVAS_HEIGHT / 2;

        ctx.translate(centerX, centerY);
        ctx.scale(cameraRef.current.zoom, cameraRef.current.zoom);
        ctx.translate(shakeX, shakeY);
        ctx.translate(
          -centerX - cameraRef.current.x,
          -centerY - cameraRef.current.y
        );

        // --- BACKGROUND SCENE RENDERING ---
        if (
          cinematicRef.current.phase !== "charge" &&
          cinematicRef.current.phase !== "slash" &&
          cinematicRef.current.phase !== "shatter" &&
          !cinematicRef.current.phase.startsWith("phantom_")
        ) {
          if (stage === GameStage.CYBER_CITY) {
            drawCity(
              ctx,
              cityBuildingsRef.current,
              cameraRef.current.x,
              GROUND_Y
            );
          } else {
            drawDojoFloor(ctx, GROUND_Y, cameraRef.current.x);
          }
        }

        const player = playerRef.current;
        const enemy = enemyRef.current;

        // ==========================================
        // DRAWING
        // ==========================================

        if (cinematicRef.current.active) {
          // --- VOID BACKGROUND (Common) ---
          if (
            cinematicRef.current.phase === "charge" ||
            cinematicRef.current.phase === "slash" ||
            cinematicRef.current.phase === "shatter" ||
            cinematicRef.current.phase === "impact"
          ) {
            const owner =
              cinematicRef.current.owner === "enemy" ? enemy : player;
            drawCinematicVoid(
              ctx,
              cinematicRef.current.timer,
              owner.position.x + owner.width / 2,
              owner.position.y + owner.height / 2
            );
          }

          // --- PHANTOM BACKGROUND (Speed Lines) ---
          if (
            cinematicRef.current.phase.startsWith("phantom_") &&
            cinematicRef.current.phase !== "phantom_end"
          ) {
            ctx.fillStyle = "#020617";
            ctx.fillRect(
              -CANVAS_WIDTH * 2,
              -CANVAS_HEIGHT * 2,
              CANVAS_WIDTH * 5,
              CANVAS_HEIGHT * 5
            );

            ctx.save();
            ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
            ctx.lineWidth = 2;
            const time = cinematicRef.current.timer;
            for (let i = 0; i < 50; i++) {
              const y = ((i * 20 + time * 20) % (CANVAS_HEIGHT * 1.5)) - 200;
              const len = Math.random() * 500 + 200;
              const x = Math.random() * SCENE_WIDTH;
              ctx.beginPath();
              ctx.moveTo(x - len, y);
              ctx.lineTo(x + len, y);
              ctx.stroke();
            }
            ctx.restore();
          }
        }

        // Draw Entities (Except during heavy glitch/impact)
        if (
          !cinematicRef.current.active ||
          (cinematicRef.current.phase !== "impact" &&
            cinematicRef.current.phase !== "phantom_end")
        ) {
          player.draw(ctx);
          enemy.draw(ctx);
          projectilesRef.current.forEach((p) => p.draw(ctx));
        }

        if (clashRef.current.active) {
          drawBeamClash(ctx, clashRef.current);
        }

        particlesRef.current.forEach((p) => {
          p.update();
          p.draw(ctx);
        });
        particlesRef.current = particlesRef.current.filter((p) => p.alpha > 0);

        // ==========================================
        // CINEMATIC RENDERER (Specific Text/Overlays)
        // ==========================================
        if (cinematicRef.current.active) {
          const timer = cinematicRef.current.timer;
          const phase = cinematicRef.current.phase;

          if (phase === "start") {
            if (timer === 1) {
              ctx.globalCompositeOperation = "difference";
              ctx.fillStyle = "white";
              ctx.fillRect(
                -CANVAS_WIDTH,
                -CANVAS_HEIGHT,
                SCENE_WIDTH * 2,
                CANVAS_HEIGHT * 3
              );
              ctx.globalCompositeOperation = "source-over";
            }
            ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(0.8, timer / 20)})`;
            ctx.fillRect(
              -CANVAS_WIDTH * 2,
              -CANVAS_HEIGHT * 2,
              SCENE_WIDTH * 2,
              CANVAS_HEIGHT * 5
            );

            const owner =
              cinematicRef.current.owner === "enemy" ? enemy : player;
            const px = owner.position.x + owner.width / 2;
            const py = owner.position.y + owner.height / 2;

            ctx.save();
            ctx.translate(px, py - 100);
            const offsetX = (Math.random() - 0.5) * 10;
            const offsetY = (Math.random() - 0.5) * 2;
            ctx.font = "italic 900 80px 'Black Ops One', sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.shadowBlur = 20;
            ctx.shadowColor = "#a78bfa";
            ctx.fillStyle = "rgba(255, 0, 0, 0.8)";
            ctx.fillText(cinematicRef.current.text, offsetX + 5, offsetY);
            ctx.fillStyle = "rgba(0, 255, 255, 0.8)";
            ctx.fillText(cinematicRef.current.text, offsetX - 5, offsetY);
            ctx.fillStyle = "#fff";
            ctx.fillText(cinematicRef.current.text, offsetX, offsetY);
            ctx.restore();
          } else if (phase === "slash") {
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 15;
            ctx.shadowBlur = 50;
            ctx.shadowColor = "#fff";
            ctx.beginPath();
            ctx.moveTo(-500, CANVAS_HEIGHT);
            ctx.lineTo(SCENE_WIDTH + 500, 0);
            ctx.stroke();
            if (Math.random() > 0.5) {
              ctx.beginPath();
              ctx.moveTo(
                CANVAS_WIDTH / 2 + cameraRef.current.x,
                CANVAS_HEIGHT / 2
              );
              ctx.lineTo(
                Math.random() * SCENE_WIDTH,
                Math.random() * CANVAS_HEIGHT
              );
              ctx.stroke();
            }
            ctx.restore();
          } else if (phase === "shatter") {
            ctx.save();
            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 2 + timer / 20;
            ctx.shadowBlur = 10;
            ctx.shadowColor = "#fff";
            cinematicRef.current.cracks.forEach((crack) => {
              ctx.beginPath();
              const x2 = crack.x + Math.cos(crack.angle) * crack.length;
              const y2 = crack.y + Math.sin(crack.angle) * crack.length;
              ctx.moveTo(
                crack.x + (Math.random() - 0.5) * 10,
                crack.y + (Math.random() - 0.5) * 10
              );
              ctx.lineTo(
                x2 + (Math.random() - 0.5) * 10,
                y2 + (Math.random() - 0.5) * 10
              );
              ctx.stroke();
            });
            ctx.restore();
          } else if (phase === "impact") {
            const alpha = Math.max(0, 1 - timer / 60);
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
            ctx.fillRect(
              -CANVAS_WIDTH * 2,
              -CANVAS_HEIGHT * 2,
              SCENE_WIDTH * 2,
              CANVAS_HEIGHT * 5
            );
          } else if (phase === "phantom_start") {
            const owner =
              cinematicRef.current.owner === "enemy" ? enemy : player;
            const ex = owner.position.x + owner.width / 2;
            const ey = owner.position.y + owner.height / 2;
            ctx.save();
            ctx.translate(ex, ey - 80);
            ctx.font = "italic 900 60px 'Orbitron', sans-serif";
            ctx.textAlign = "center";
            ctx.fillStyle = "#fff";
            ctx.shadowColor = "#a855f7";
            ctx.shadowBlur = 20;
            ctx.fillText("幻影连斩", 0, 0);
            ctx.restore();
          } else if (phase === "phantom_barrage") {
            const target =
              cinematicRef.current.owner === "enemy" ? player : enemy;
            const attacker =
              cinematicRef.current.owner === "enemy" ? enemy : player;
            const isHeavyHit = timer === 60 || timer === 120 || timer === 180;
            if (isHeavyHit) {
              ctx.save();
              ctx.globalCompositeOperation = "difference";
              ctx.fillStyle = "white";
              ctx.fillRect(
                -CANVAS_WIDTH * 2,
                -CANVAS_HEIGHT * 2,
                SCENE_WIDTH * 2,
                CANVAS_HEIGHT * 5
              );
              ctx.restore();
            }
            if (timer % 4 === 0) {
              const ex = target.position.x + target.width / 2;
              const dir = Math.random() > 0.5 ? 1 : -1;
              const offX = (Math.random() * 120 + 50) * -dir;
              const offY = (Math.random() - 0.5) * 80;
              attacker.drawPhantomClone(
                ctx,
                ex + offX,
                target.position.y + offY,
                dir
              );
              ctx.save();
              ctx.strokeStyle = "#fff";
              ctx.lineWidth = Math.random() * 4 + 2;
              ctx.shadowBlur = 10;
              ctx.shadowColor = "#d8b4fe";
              ctx.beginPath();
              const angle = Math.random() * Math.PI;
              const len = 250;
              ctx.moveTo(
                ex + Math.cos(angle) * len,
                target.position.y + target.height / 2 + Math.sin(angle) * len
              );
              ctx.lineTo(
                ex - Math.cos(angle) * len,
                target.position.y + target.height / 2 - Math.sin(angle) * len
              );
              ctx.stroke();
              ctx.restore();
            }
          } else if (phase === "phantom_end") {
            if (timer === 1) {
              ctx.save();
              ctx.globalCompositeOperation = "difference";
              ctx.fillStyle = "white";
              ctx.fillRect(
                -CANVAS_WIDTH * 2,
                -CANVAS_HEIGHT * 2,
                SCENE_WIDTH * 2,
                CANVAS_HEIGHT * 5
              );
              ctx.restore();
            }
          }
        }

        // --- GLITCH POST-PROCESS ---
        if (cameraRef.current.glitch > 0) {
          const offset = cameraRef.current.glitch;
          ctx.save();
          ctx.globalCompositeOperation = "screen";
          ctx.globalAlpha = 0.5;
          ctx.drawImage(canvas, -offset, 0);
          ctx.globalCompositeOperation = "multiply";
          ctx.drawImage(canvas, offset, 0);
          ctx.restore();
        }

        ctx.restore();
      }
    },
    [
      status,
      stage,
      onGameOver,
      setPlayerStats,
      setEnemyStats,
      aiEnabled,
      fpsInterval,
      isMultiplayer,
      isHost,
    ]
  );

  useEffect(() => {
    // Only restart animation loop if status changes to PLAYING
    if (status === GameStatus.PLAYING) {
      then.current = 0; // Reset timing on start
      animationFrameId.current = requestAnimationFrame(animate);
    }
    return () => cancelAnimationFrame(animationFrameId.current);
  }, [status, animate]);

  // 监听来自主机的游戏结束事件（客户端）
  useEffect(() => {
    if (!isMultiplayer || isHost) return;

    const handleGameOverFromHost = (event: CustomEvent) => {
      const gameOverData = event.detail;
      if (gameOverData) {
        // 将主机发来的游戏结束数据转换为MatchResult格式
        const matchResult: MatchResult = {
          winner: gameOverData.winner === "p1" ? "AI" : "PLAYER", // 客户端视角：p1是主机（AI），p2是客户端（PLAYER）
          playerHealthRemaining: gameOverData.playerHealthRemaining,
          durationSeconds: gameOverData.durationSeconds,
          maxCombo: gameOverData.maxCombo,
        };
        onGameOver(matchResult);
      }
    };

    window.addEventListener(
      "gameOverFromHost",
      handleGameOverFromHost as EventListener
    );

    return () => {
      window.removeEventListener(
        "gameOverFromHost",
        handleGameOverFromHost as EventListener
      );
    };
  }, [isMultiplayer, isHost, onGameOver]);

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_WIDTH}
      height={CANVAS_HEIGHT}
      className="w-full h-full"
    />
  );
}
