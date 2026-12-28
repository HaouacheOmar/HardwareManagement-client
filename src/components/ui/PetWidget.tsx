import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { useTheme } from "@/contexts/ThemeContext";
import { getPetElement, type PetElement } from "@/config/pets";
import { cn } from "@/lib/format";
import { PetFigure } from "./petSprites";

export { PetFigure } from "./petSprites";

const STAGE_WIDTH = 96;
const PET_SIZE = 40;
const EDGE_PADDING = 6;
const MAX_OFFSET = STAGE_WIDTH - PET_SIZE - EDGE_PADDING * 2;
const WANDER_INTERVAL = 4500;
const REACTION_INTERVAL = 8000;
const DOUBLE_TAP_MS = 320;

type PetEmote = "heart" | "jump" | PetElement | null;

const FX_PARTICLES: Record<
  PetElement,
  { x: string; y: string; delay: string; rot: string }[]
> = {
  electric: [
    { x: "-14px", y: "-16px", delay: "0ms", rot: "-20deg" },
    { x: "12px", y: "-20px", delay: "60ms", rot: "18deg" },
    { x: "-2px", y: "-26px", delay: "120ms", rot: "8deg" },
  ],
  fire: [
    { x: "-10px", y: "-24px", delay: "0ms", rot: "-12deg" },
    { x: "2px", y: "-30px", delay: "70ms", rot: "0deg" },
    { x: "12px", y: "-22px", delay: "130ms", rot: "14deg" },
  ],
  water: [
    { x: "-16px", y: "-18px", delay: "0ms", rot: "-30deg" },
    { x: "10px", y: "-22px", delay: "60ms", rot: "20deg" },
    { x: "0px", y: "-28px", delay: "110ms", rot: "0deg" },
  ],
  grass: [
    { x: "-14px", y: "-20px", delay: "0ms", rot: "-35deg" },
    { x: "8px", y: "-26px", delay: "70ms", rot: "30deg" },
    { x: "-2px", y: "-24px", delay: "130ms", rot: "-10deg" },
  ],
};

function ElementFx({ element }: { element: PetElement }) {
  return (
    <>
      {FX_PARTICLES[element].map((particle, index) => (
        <span
          key={index}
          className={`pet-widget__fx pet-widget__fx--${element}`}
          aria-hidden
          style={
            {
              "--fx-x": particle.x,
              "--fx-y": particle.y,
              "--fx-delay": particle.delay,
              "--fx-rot": particle.rot,
            } as CSSProperties
          }
        >
          {element === "electric" && (
            <svg viewBox="0 0 16 16">
              <path
                d="M9 0 L2 9 H7 L5 16 L14 6 H8 Z"
                fill="#ffd93b"
                stroke="#c78a00"
                strokeWidth="1"
                strokeLinejoin="round"
              />
            </svg>
          )}
          {element === "fire" && (
            <svg viewBox="0 0 16 16">
              <path
                d="M8 0 C11 4 14 6 13 10 C12 14 9 16 8 16 C5 16 2 14 3 9 C4 11 5 11 5 9 C5 6 7 4 8 0 Z"
                fill="#ff7a2f"
              />
              <path
                d="M8 8 C10 10 10 12 8 14 C6 12 6 10 8 8 Z"
                fill="#ffd93b"
              />
            </svg>
          )}
          {element === "water" && (
            <svg viewBox="0 0 16 16">
              <path
                d="M8 1 C11 6 13 8 13 11 C13 13.5 11 15 8 15 C5 15 3 13.5 3 11 C3 8 5 6 8 1 Z"
                fill="#5bb8f5"
                stroke="#2f86c9"
                strokeWidth="1"
              />
              <ellipse cx="6" cy="9" rx="1.2" ry="1.8" fill="#d6efff" opacity="0.7" />
            </svg>
          )}
          {element === "grass" && (
            <svg viewBox="0 0 16 16">
              <path
                d="M14 2 C7 2 2 6 2 12 C2 13 3 14 4 14 C10 14 14 9 14 2 Z"
                fill="#6fcf5a"
                stroke="#3f8f3a"
                strokeWidth="1"
              />
              <path
                d="M4 13 C6 9 9 6 12 4"
                stroke="#3f8f3a"
                strokeWidth="1"
                fill="none"
              />
            </svg>
          )}
        </span>
      ))}
    </>
  );
}

export function PetWidget() {
  const { pet } = useTheme();
  const [offset, setOffset] = useState(MAX_OFFSET);
  const [facing, setFacing] = useState<1 | -1>(-1);
  const [dragging, setDragging] = useState(false);
  const [emote, setEmote] = useState<PetEmote>(null);

  const draggingRef = useRef(false);
  const dragState = useRef<{
    startX: number;
    startOffset: number;
    moved: boolean;
    pointerId: number;
  } | null>(null);
  const lastTapRef = useRef(0);
  const emoteTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (emoteTimerRef.current) window.clearTimeout(emoteTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (pet === "none") return undefined;
    const interval = window.setInterval(() => {
      if (draggingRef.current || document.hidden) return;
      setOffset((previous) => {
        let next = Math.floor(Math.random() * (MAX_OFFSET + 1));
        if (Math.abs(next - previous) < 12) {
          next = next > MAX_OFFSET / 2 ? EDGE_PADDING : MAX_OFFSET - EDGE_PADDING;
        }
        setFacing(next >= previous ? 1 : -1);
        return Math.max(0, Math.min(MAX_OFFSET, next));
      });
    }, WANDER_INTERVAL);
    return () => window.clearInterval(interval);
  }, [pet]);

  const triggerEmote = useCallback(
    (kind: Exclude<PetEmote, null>) => {
      if (emoteTimerRef.current) window.clearTimeout(emoteTimerRef.current);
      setEmote(kind);
      emoteTimerRef.current = window.setTimeout(
        () => setEmote(null),
        kind === "jump" ? 680 : 950,
      );
    },
    [],
  );

  const triggerReaction = useCallback(() => {
    const element = getPetElement(pet);
    triggerEmote(element === "heart" ? "heart" : element);
  }, [pet, triggerEmote]);

  const handleTap = useCallback(() => {
    const now = Date.now();
    if (now - lastTapRef.current < DOUBLE_TAP_MS) {
      lastTapRef.current = 0;
      triggerEmote("jump");
    } else {
      lastTapRef.current = now;
      triggerReaction();
    }
  }, [triggerEmote, triggerReaction]);

  const handlePointerEnter = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== "mouse" || draggingRef.current) return;
    triggerReaction();
  };

  useEffect(() => {
    if (pet === "none") return undefined;
    const interval = window.setInterval(() => {
      if (draggingRef.current || document.hidden) return;
      triggerReaction();
    }, REACTION_INTERVAL);
    return () => window.clearInterval(interval);
  }, [pet, triggerReaction]);

  if (pet === "none") return null;

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragState.current = {
      startX: event.clientX,
      startOffset: offset,
      moved: false,
      pointerId: event.pointerId,
    };
    draggingRef.current = true;
    setDragging(true);
  };

  const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const state = dragState.current;
    if (!state || state.pointerId !== event.pointerId) return;
    const delta = event.clientX - state.startX;
    if (Math.abs(delta) > 3) state.moved = true;
    if (!state.moved) return;
    setOffset(
      Math.max(0, Math.min(MAX_OFFSET, state.startOffset + delta)),
    );
    if (Math.abs(delta) > 1) setFacing(delta >= 0 ? 1 : -1);
  };

  const finishDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const state = dragState.current;
    if (!state || state.pointerId !== event.pointerId) return;
    dragState.current = null;
    draggingRef.current = false;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (!state.moved) {
      handleTap();
    } else {
      lastTapRef.current = 0;
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleTap();
    }
  };

  return (
    <div className="pet-widget">
      <button
        type="button"
        className={cn(
          "pet-widget__pet",
          dragging && "pet-widget__pet--dragging",
          emote === "jump" && "pet-widget__pet--jumping",
          emote === "heart" && "pet-widget__pet--happy",
          emote === "electric" && "pet-widget__pet--electric",
          emote === "fire" && "pet-widget__pet--fire",
          emote === "water" && "pet-widget__pet--water",
          emote === "grass" && "pet-widget__pet--grass",
        )}
        style={{
          transform: `translateX(${offset}px)`,
          transition: dragging
            ? "none"
            : "transform 1400ms cubic-bezier(0.4, 0, 0.2, 1)",
        }}
        onPointerEnter={handlePointerEnter}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onKeyDown={handleKeyDown}
        aria-label="Compagnon : survolez ou cliquez pour déclencher son effet, double-cliquez pour le faire sauter, glissez pour le déplacer"
        title="Survolez ou cliquez pour l'effet · double-cliquez pour sauter · glissez pour déplacer"
      >
        <span className="pet-widget__motion">
          <span
            className="pet-widget__flip"
            style={{ transform: `scaleX(${facing})` }}
          >
            <PetFigure pet={pet} className="pet-figure--widget" />
          </span>
        </span>
        {emote === "heart" && (
          <span className="pet-widget__emote" aria-hidden>
            ❤
          </span>
        )}
        {emote !== null && emote !== "jump" && emote !== "heart" && (
          <ElementFx element={emote} />
        )}
      </button>
    </div>
  );
}
