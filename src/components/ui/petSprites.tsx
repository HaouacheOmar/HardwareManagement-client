import type { PetId } from "@/config/pets";
import { cn } from "@/lib/format";

function Eyes({
  x1 = 26,
  x2 = 38,
  y = 27,
  color = "#2b2118",
  r = 2.2,
}: {
  x1?: number;
  x2?: number;
  y?: number;
  color?: string;
  r?: number;
}) {
  return (
    <>
      <circle cx={x1} cy={y} r={r} fill={color} />
      <circle cx={x2} cy={y} r={r} fill={color} />
      <circle cx={x1 + r * 0.3} cy={y - r * 0.3} r={r * 0.34} fill="#fff" />
      <circle cx={x2 + r * 0.3} cy={y - r * 0.3} r={r * 0.34} fill="#fff" />
    </>
  );
}

function Feet({ color = "#f2a65a", y = 56 }: { color?: string; y?: number }) {
  return (
    <>
      <ellipse cx="25" cy={y} rx="5" ry="2.6" fill={color} />
      <ellipse cx="39" cy={y} rx="5" ry="2.6" fill={color} />
    </>
  );
}

function CatPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <g className="pet-tail">
        <path
          d="M46 50 C58 48 60 36 54 30"
          fill="none"
          stroke="#f2a65a"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </g>
      <ellipse cx="32" cy="46" rx="17" ry="13" fill="#f2a65a" />
      <ellipse cx="32" cy="48" rx="10" ry="8" fill="#ffd7a6" />
      <path d="M17 23 L15 8 L28 17 Z" fill="#f2a65a" />
      <path d="M17.5 19 L17 12 L24 17 Z" fill="#ffb3a0" />
      <path d="M47 23 L49 8 L36 17 Z" fill="#f2a65a" />
      <path d="M46.5 19 L47 12 L40 17 Z" fill="#ffb3a0" />
      <circle cx="32" cy="27" r="14.5" fill="#f2a65a" />
      <ellipse cx="26" cy="27" rx="2" ry="2.6" fill="#2b2118" />
      <ellipse cx="38" cy="27" rx="2" ry="2.6" fill="#2b2118" />
      <circle cx="26.8" cy="26.1" r="0.7" fill="#fff" />
      <circle cx="38.8" cy="26.1" r="0.7" fill="#fff" />
      <path d="M30 32 L34 32 L32 34 Z" fill="#e8747c" />
      <path
        d="M32 34 Q29 37 27 35 M32 34 Q35 37 37 35"
        stroke="#7a4a2a"
        strokeWidth="1.2"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M13 29 L20 30 M13 34 L20 33 M51 29 L44 30 M51 34 L44 33"
        stroke="#7a4a2a"
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.6"
      />
      <ellipse cx="25" cy="56" rx="5" ry="2.6" fill="#f2a65a" />
      <ellipse cx="39" cy="56" rx="5" ry="2.6" fill="#f2a65a" />
    </svg>
  );
}

function DogPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <g className="pet-tail">
        <path
          d="M47 48 C58 46 60 36 55 30"
          fill="none"
          stroke="#c98a5e"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </g>
      <ellipse cx="32" cy="46" rx="17" ry="13" fill="#c98a5e" />
      <ellipse cx="32" cy="48" rx="10" ry="8" fill="#f4dcc2" />
      <ellipse
        cx="17"
        cy="26"
        rx="6"
        ry="11"
        transform="rotate(18 17 26)"
        fill="#8f5a34"
      />
      <ellipse
        cx="47"
        cy="26"
        rx="6"
        ry="11"
        transform="rotate(-18 47 26)"
        fill="#8f5a34"
      />
      <circle cx="32" cy="27" r="14" fill="#c98a5e" />
      <ellipse cx="32" cy="33" rx="8" ry="6" fill="#f4dcc2" />
      <circle cx="26" cy="26" r="2" fill="#2b2118" />
      <circle cx="38" cy="26" r="2" fill="#2b2118" />
      <circle cx="26.7" cy="25.3" r="0.7" fill="#fff" />
      <circle cx="38.7" cy="25.3" r="0.7" fill="#fff" />
      <ellipse cx="32" cy="31" rx="3.2" ry="2.4" fill="#2b2118" />
      <path
        d="M32 33.5 Q30 38 26 36 M32 33.5 Q34 38 38 36"
        stroke="#7a4a2a"
        strokeWidth="1.2"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M30 36 Q32 41 34 36 Z" fill="#f08a8a" />
      <ellipse cx="25" cy="56" rx="5" ry="2.6" fill="#c98a5e" />
      <ellipse cx="39" cy="56" rx="5" ry="2.6" fill="#c98a5e" />
    </svg>
  );
}

function RabbitPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <circle cx="49" cy="48" r="6" fill="#fffdf9" />
      <ellipse cx="32" cy="47" rx="16" ry="12" fill="#f3efe8" />
      <ellipse cx="32" cy="49" rx="10" ry="7.5" fill="#fffdf9" />
      <g className="pet-ear">
        <ellipse cx="25" cy="12" rx="4.5" ry="11" fill="#f3efe8" />
        <ellipse cx="25" cy="12" rx="2.3" ry="7.5" fill="#f6b8c4" />
      </g>
      <g className="pet-ear pet-ear--right">
        <ellipse cx="39" cy="12" rx="4.5" ry="11" fill="#f3efe8" />
        <ellipse cx="39" cy="12" rx="2.3" ry="7.5" fill="#f6b8c4" />
      </g>
      <circle cx="32" cy="29" r="14" fill="#f3efe8" />
      <circle cx="26" cy="28" r="2" fill="#2b2118" />
      <circle cx="38" cy="28" r="2" fill="#2b2118" />
      <circle cx="26.7" cy="27.3" r="0.7" fill="#fff" />
      <circle cx="38.7" cy="27.3" r="0.7" fill="#fff" />
      <path d="M30.5 33 L33.5 33 L32 35 Z" fill="#e8747c" />
      <path
        d="M32 35 Q30 38 28 36.5 M32 35 Q34 38 36 36.5"
        stroke="#9a7a6a"
        strokeWidth="1.1"
        fill="none"
        strokeLinecap="round"
      />
      <ellipse cx="25" cy="56" rx="5" ry="2.6" fill="#f3efe8" />
      <ellipse cx="39" cy="56" rx="5" ry="2.6" fill="#f3efe8" />
    </svg>
  );
}

function FoxPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <g className="pet-tail">
        <path
          d="M45 50 C58 52 62 38 56 28 C53 34 50 42 45 44 Z"
          fill="#e8703a"
        />
        <path
          d="M56 28 C58 33 58 38 56 42 C54 37 53 32 56 28 Z"
          fill="#fff5ea"
        />
      </g>
      <ellipse cx="32" cy="46" rx="17" ry="13" fill="#e8703a" />
      <ellipse cx="32" cy="48" rx="10" ry="8" fill="#fff5ea" />
      <path d="M17 24 L14 7 L28 17 Z" fill="#e8703a" />
      <path d="M17.5 20 L16 11 L23 17 Z" fill="#3a2a22" />
      <path d="M47 24 L50 7 L36 17 Z" fill="#e8703a" />
      <path d="M46.5 20 L48 11 L41 17 Z" fill="#3a2a22" />
      <circle cx="32" cy="27" r="14" fill="#e8703a" />
      <ellipse cx="32" cy="33" rx="8" ry="6" fill="#fff5ea" />
      <circle cx="26" cy="26" r="2" fill="#2b2118" />
      <circle cx="38" cy="26" r="2" fill="#2b2118" />
      <circle cx="26.7" cy="25.3" r="0.7" fill="#fff" />
      <circle cx="38.7" cy="25.3" r="0.7" fill="#fff" />
      <ellipse cx="32" cy="31" rx="3" ry="2.3" fill="#2b2118" />
      <path
        d="M32 33.5 Q30 37 27 35.5 M32 33.5 Q34 37 37 35.5"
        stroke="#7a4a2a"
        strokeWidth="1.1"
        fill="none"
        strokeLinecap="round"
      />
      <ellipse cx="25" cy="56" rx="5" ry="2.6" fill="#3a2a22" />
      <ellipse cx="39" cy="56" rx="5" ry="2.6" fill="#3a2a22" />
    </svg>
  );
}

function PenguinPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <g className="pet-tail">
        <path
          d="M46 48 C56 46 57 38 53 32"
          fill="none"
          stroke="#26334a"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </g>
      <ellipse cx="32" cy="44" rx="16" ry="15" fill="#26334a" />
      <ellipse cx="32" cy="46" rx="10.5" ry="11.5" fill="#fff8ee" />
      <ellipse
        cx="18"
        cy="44"
        rx="5"
        ry="10"
        transform="rotate(14 18 44)"
        fill="#26334a"
      />
      <ellipse
        cx="46"
        cy="44"
        rx="5"
        ry="10"
        transform="rotate(-14 46 44)"
        fill="#26334a"
      />
      <circle cx="32" cy="25" r="13.5" fill="#26334a" />
      <ellipse cx="32" cy="30" rx="8.5" ry="7" fill="#fff8ee" />
      <circle cx="27" cy="24" r="2" fill="#1a2233" />
      <circle cx="37" cy="24" r="2" fill="#1a2233" />
      <circle cx="27.6" cy="23.4" r="0.7" fill="#fff" />
      <circle cx="37.6" cy="23.4" r="0.7" fill="#fff" />
      <path d="M29.5 29 L34.5 29 L32 33 Z" fill="#f5a33c" />
      <ellipse cx="24" cy="57" rx="5.5" ry="2.6" fill="#f5a33c" />
      <ellipse cx="40" cy="57" rx="5.5" ry="2.6" fill="#f5a33c" />
    </svg>
  );
}

function PikachuPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <g className="pet-tail">
        <path
          d="M44 48 L53 41 L50 35 L60 23 L49 27 L45 36 L47 41 Z"
          fill="#f7d02c"
          stroke="#c99a10"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </g>
      <ellipse cx="32" cy="47" rx="16" ry="12" fill="#f7d02c" />
      <path
        d="M17 44 L21 44 M43 44 L47 44"
        stroke="#b98a12"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M20 21 L8 4 L26 15 Z" fill="#f7d02c" />
      <path d="M8 4 L14 9 L11 15 Z" fill="#3a2a1a" />
      <path d="M44 21 L56 4 L38 15 Z" fill="#f7d02c" />
      <path d="M56 4 L50 9 L53 15 Z" fill="#3a2a1a" />
      <circle cx="32" cy="27" r="14" fill="#f7d02c" />
      <circle cx="20.5" cy="32" r="3.4" fill="#e5484d" />
      <circle cx="43.5" cy="32" r="3.4" fill="#e5484d" />
      <Eyes y={27} />
      <ellipse cx="32" cy="30" rx="1.2" ry="0.9" fill="#2b2118" />
      <path
        d="M28 33 Q32 36 36 33"
        stroke="#7a4a2a"
        strokeWidth="1.2"
        fill="none"
        strokeLinecap="round"
      />
      <Feet color="#f7d02c" />
    </svg>
  );
}

function BulbasaurPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <ellipse cx="32" cy="13" rx="15" ry="10" fill="#7fc97f" />
      <path
        d="M32 13 L22 7 M32 13 L32 4 M32 13 L42 7"
        stroke="#4e9b3a"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <ellipse cx="32" cy="48" rx="16" ry="11" fill="#7ac7a4" />
      <path d="M17 22 L12 12 L24 16 Z" fill="#7ac7a4" />
      <path d="M47 22 L52 12 L40 16 Z" fill="#7ac7a4" />
      <circle cx="32" cy="29" r="14" fill="#7ac7a4" />
      <circle cx="19" cy="24" r="2" fill="#4f9e84" />
      <circle cx="45" cy="26" r="1.8" fill="#4f9e84" />
      <circle cx="20" cy="47" r="2.4" fill="#4f9e84" />
      <circle cx="44" cy="48" r="2.2" fill="#4f9e84" />
      <Eyes y={27} color="#8a2f3c" r={2.4} />
      <path
        d="M26 34 Q32 39 38 34"
        stroke="#3f6b5c"
        strokeWidth="1.4"
        fill="none"
        strokeLinecap="round"
      />
      <Feet color="#6bb597" />
    </svg>
  );
}

function CharmanderPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <g className="pet-tail">
        <path
          d="M44 48 C54 48 58 40 57 31"
          fill="none"
          stroke="#f08030"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M57 33 Q65 27 59 19 Q60 26 53 28 Z"
          fill="#f0552d"
        />
        <path
          d="M57 31 Q61 27 58 22 Q58 27 55 28 Z"
          fill="#f9c23c"
        />
      </g>
      <ellipse cx="32" cy="47" rx="16" ry="12" fill="#f08030" />
      <ellipse cx="32" cy="50" rx="10" ry="9" fill="#f9d59c" />
      <ellipse cx="16" cy="45" rx="5" ry="3.4" transform="rotate(-20 16 45)" fill="#f08030" />
      <ellipse cx="48" cy="45" rx="5" ry="3.4" transform="rotate(20 48 45)" fill="#f08030" />
      <circle cx="32" cy="27" r="14" fill="#f08030" />
      <Eyes y={26} color="#2b3f6b" r={2.4} />
      <circle cx="30" cy="31" r="0.7" fill="#7a4a2a" />
      <circle cx="34" cy="31" r="0.7" fill="#7a4a2a" />
      <path
        d="M27 34 Q32 38 37 34"
        stroke="#7a4a2a"
        strokeWidth="1.3"
        fill="none"
        strokeLinecap="round"
      />
      <Feet color="#e06e22" />
    </svg>
  );
}

function SquirtlePet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <g className="pet-tail">
        <path
          d="M46 46 Q57 46 55 36 Q52 42 46 40 Z"
          fill="#8fc9f2"
        />
      </g>
      <ellipse cx="32" cy="41" rx="19" ry="14" fill="#a9713f" />
      <ellipse cx="32" cy="48" rx="16" ry="11" fill="#8fc9f2" />
      <ellipse cx="32" cy="50" rx="11" ry="8.5" fill="#f7e0a3" />
      <path
        d="M22 49 Q32 46 42 49 M23 53 Q32 50 41 53"
        stroke="#d9b96e"
        strokeWidth="1.2"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="32" cy="27" r="14" fill="#8fc9f2" />
      <Eyes y={26} color="#243b63" r={2.6} />
      <path
        d="M27 33 Q32 38 37 33"
        stroke="#3d5b7a"
        strokeWidth="1.4"
        fill="none"
        strokeLinecap="round"
      />
      <Feet color="#79b6e3" />
    </svg>
  );
}

function ChikoritaPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <path d="M32 16 Q46 4 58 12 Q48 22 32 16 Z" fill="#4e9b3a" />
      <path
        d="M36 15 Q46 11 54 11"
        stroke="#2f6e24"
        strokeWidth="1.4"
        fill="none"
        strokeLinecap="round"
      />
      <ellipse cx="32" cy="47" rx="15" ry="12" fill="#b7dd7a" />
      <circle cx="24" cy="40" r="2.2" fill="#6aa84f" />
      <circle cx="32" cy="41" r="2.2" fill="#6aa84f" />
      <circle cx="40" cy="40" r="2.2" fill="#6aa84f" />
      <circle cx="32" cy="28" r="14" fill="#b7dd7a" />
      <Eyes y={27} color="#a83a3a" r={2.4} />
      <path
        d="M28 33 Q32 36 36 33"
        stroke="#6b8a3a"
        strokeWidth="1.3"
        fill="none"
        strokeLinecap="round"
      />
      <Feet color="#9bc466" />
    </svg>
  );
}

function CyndaquilPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <g className="pet-tail">
        <path d="M44 42 Q55 32 49 19 Q60 28 54 43 Z" fill="#f0552d" />
        <path d="M47 40 Q53 33 50 25 Q55 31 52 41 Z" fill="#f9c23c" />
      </g>
      <ellipse cx="32" cy="47" rx="15" ry="12" fill="#3a8f9e" />
      <ellipse cx="32" cy="50" rx="9" ry="9" fill="#f7e3b5" />
      <circle cx="32" cy="28" r="13" fill="#3a8f9e" />
      <ellipse cx="32" cy="34" rx="10" ry="6" fill="#f7e3b5" />
      <path
        d="M22 25 Q26 22 30 25 M34 25 Q38 22 42 25"
        stroke="#f7e3b5"
        strokeWidth="1.8"
        fill="none"
        strokeLinecap="round"
      />
      <ellipse cx="30" cy="33" rx="1" ry="1.4" fill="#7a4a2a" />
      <ellipse cx="34" cy="33" rx="1" ry="1.4" fill="#7a4a2a" />
      <Feet color="#2f7b88" />
    </svg>
  );
}

function TotodilePet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <path d="M12 44 L8 34 L17 38 Z" fill="#e5484d" />
      <path d="M52 44 L56 34 L47 38 Z" fill="#e5484d" />
      <ellipse cx="32" cy="47" rx="16" ry="12" fill="#5aa8e0" />
      <ellipse cx="32" cy="50" rx="9" ry="8" fill="#f7e3b5" />
      <circle cx="32" cy="27" r="14" fill="#5aa8e0" />
      <ellipse cx="32" cy="33" rx="10" ry="5.5" fill="#5aa8e0" />
      <ellipse cx="32" cy="36" rx="10" ry="4.5" fill="#f7e3b5" />
      <path
        d="M26 34 L28 37 M32 34 L32 37 M38 34 L36 37"
        stroke="#fff"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="26" cy="25" r="3.2" fill="#f7d94a" />
      <circle cx="38" cy="25" r="3.2" fill="#f7d94a" />
      <circle cx="26" cy="25" r="1.6" fill="#2b2118" />
      <circle cx="38" cy="25" r="1.6" fill="#2b2118" />
      <circle cx="26.7" cy="24.3" r="0.6" fill="#fff" />
      <circle cx="38.7" cy="24.3" r="0.6" fill="#fff" />
      <Feet color="#4a97d1" />
    </svg>
  );
}

function TreeckoPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <g className="pet-tail">
        <path d="M45 50 Q64 46 58 24 Q52 38 43 41 Z" fill="#3f8f4f" />
      </g>
      <ellipse cx="32" cy="47" rx="15" ry="12" fill="#6fcf6b" />
      <ellipse cx="32" cy="50" rx="9" ry="8.5" fill="#e86a6a" />
      <circle cx="32" cy="28" r="14" fill="#6fcf6b" />
      <circle cx="26" cy="27" r="3.3" fill="#f7d94a" />
      <circle cx="38" cy="27" r="3.3" fill="#f7d94a" />
      <ellipse cx="26" cy="27" rx="1" ry="2.4" fill="#2b2118" />
      <ellipse cx="38" cy="27" rx="1" ry="2.4" fill="#2b2118" />
      <path
        d="M27 34 Q32 37 37 34"
        stroke="#3f7a3a"
        strokeWidth="1.3"
        fill="none"
        strokeLinecap="round"
      />
      <Feet color="#5cba58" />
    </svg>
  );
}

function TorchicPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <circle cx="24" cy="14" r="6" fill="#f7c94a" />
      <circle cx="32" cy="10" r="7" fill="#f7c94a" />
      <circle cx="40" cy="14" r="6" fill="#f7c94a" />
      <ellipse cx="32" cy="47" rx="15" ry="12" fill="#f5a43c" />
      <ellipse cx="14" cy="47" rx="5" ry="7" transform="rotate(16 14 47)" fill="#e08a2a" />
      <ellipse cx="50" cy="47" rx="5" ry="7" transform="rotate(-16 50 47)" fill="#e08a2a" />
      <circle cx="32" cy="28" r="14" fill="#f5a43c" />
      <Eyes y={26} />
      <path d="M27 31 L37 31 L32 37 Z" fill="#e86a2a" />
      <path d="M29 37 L35 37 L32 40 Z" fill="#c9571f" />
      <Feet color="#e08a2a" />
    </svg>
  );
}

function MudkipPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <path d="M32 3 L39 16 L32 14 L25 16 Z" fill="#f08a3c" />
      <path d="M14 24 L5 21 L15 29 L7 32 L17 36 Z" fill="#f08a3c" />
      <path d="M50 24 L59 21 L49 29 L57 32 L47 36 Z" fill="#f08a3c" />
      <ellipse cx="32" cy="47" rx="16" ry="12" fill="#5aa9e6" />
      <ellipse cx="32" cy="50" rx="9" ry="8" fill="#cfe9f9" />
      <circle cx="32" cy="28" r="14" fill="#5aa9e6" />
      <circle cx="25" cy="27" r="3.4" fill="#2b2118" />
      <circle cx="39" cy="27" r="3.4" fill="#2b2118" />
      <circle cx="26" cy="26" r="1.2" fill="#fff" />
      <circle cx="40" cy="26" r="1.2" fill="#fff" />
      <path
        d="M27 35 Q32 39 37 35"
        stroke="#2f6e9e"
        strokeWidth="1.4"
        fill="none"
        strokeLinecap="round"
      />
      <Feet color="#4a97d1" />
    </svg>
  );
}

function TurtwigPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <path
        d="M32 14 L33 5"
        stroke="#8a5a2b"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M33 7 Q46 0 50 9 Q42 15 33 7 Z" fill="#4e9b3a" />
      <path d="M31 9 Q20 4 18 13 Q26 17 31 9 Z" fill="#6fbe4f" />
      <ellipse cx="32" cy="42" rx="18" ry="13" fill="#8a5a2b" />
      <ellipse cx="32" cy="48" rx="15" ry="11" fill="#7ac74f" />
      <ellipse cx="32" cy="50" rx="10" ry="8" fill="#9fdb6a" />
      <circle cx="32" cy="28" r="14" fill="#7ac74f" />
      <circle cx="26" cy="27" r="3.1" fill="#f7d94a" />
      <circle cx="38" cy="27" r="3.1" fill="#f7d94a" />
      <circle cx="26" cy="27" r="1.6" fill="#2b2118" />
      <circle cx="38" cy="27" r="1.6" fill="#2b2118" />
      <circle cx="26.7" cy="26.3" r="0.6" fill="#fff" />
      <circle cx="38.7" cy="26.3" r="0.6" fill="#fff" />
      <path
        d="M27 34 Q32 37 37 34"
        stroke="#4e8a2a"
        strokeWidth="1.3"
        fill="none"
        strokeLinecap="round"
      />
      <Feet color="#67b342" />
    </svg>
  );
}

function ChimcharPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <g className="pet-tail">
        <path d="M46 47 Q59 44 55 29 Q52 36 46 37 Z" fill="#f0552d" />
        <path d="M48 43 Q55 40 53 32 Q52 37 48 38 Z" fill="#f9c23c" />
      </g>
      <circle cx="18" cy="20" r="5" fill="#e07a3a" />
      <circle cx="46" cy="20" r="5" fill="#e07a3a" />
      <circle cx="18" cy="20" r="2.4" fill="#f8e0b8" />
      <circle cx="46" cy="20" r="2.4" fill="#f8e0b8" />
      <ellipse cx="32" cy="47" rx="15" ry="12" fill="#e07a3a" />
      <ellipse cx="32" cy="50" rx="9" ry="8" fill="#f8e0b8" />
      <circle cx="32" cy="28" r="14" fill="#e07a3a" />
      <ellipse cx="32" cy="31" rx="10" ry="8" fill="#f8e0b8" />
      <Eyes y={27} />
      <ellipse cx="32" cy="31" rx="1" ry="0.8" fill="#7a4a2a" />
      <path
        d="M28 35 Q32 38 36 35"
        stroke="#7a4a2a"
        strokeWidth="1.2"
        fill="none"
        strokeLinecap="round"
      />
      <Feet color="#cc6828" />
    </svg>
  );
}

function PiplupPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <ellipse cx="32" cy="47" rx="15" ry="12" fill="#4f93dc" />
      <ellipse cx="32" cy="49" rx="10" ry="9" fill="#bfe3f7" />
      <ellipse cx="13" cy="45" rx="4.5" ry="8" transform="rotate(16 13 45)" fill="#4f93dc" />
      <ellipse cx="51" cy="45" rx="4.5" ry="8" transform="rotate(-16 51 45)" fill="#4f93dc" />
      <circle cx="32" cy="27" r="14" fill="#4f93dc" />
      <ellipse cx="32" cy="30" rx="11" ry="8" fill="#bfe3f7" />
      <Eyes y={26} />
      <path d="M28 30 L36 30 L32 35 Z" fill="#f7c94a" />
      <Feet color="#f7c94a" />
    </svg>
  );
}

function SnivyPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <g className="pet-tail">
        <path d="M46 48 Q62 44 58 26 Q50 38 44 40 Z" fill="#4e9b3a" />
      </g>
      <ellipse cx="32" cy="47" rx="14" ry="12" fill="#6cbf5a" />
      <ellipse cx="32" cy="50" rx="8" ry="9" fill="#f7e9b5" />
      <path
        d="M19 39 Q32 47 45 39 L45 43 Q32 51 19 43 Z"
        fill="#f2d06b"
      />
      <circle cx="32" cy="27" r="14" fill="#6cbf5a" />
      <g className="pet-ear">
        <ellipse cx="13" cy="45" rx="5" ry="2.6" transform="rotate(-28 13 45)" fill="#4e9b3a" />
        <ellipse cx="51" cy="45" rx="5" ry="2.6" transform="rotate(28 51 45)" fill="#4e9b3a" />
      </g>
      <Eyes y={26} color="#a83a3a" r={2.5} />
      <path
        d="M28 33 Q32 36 36 33"
        stroke="#3f7a3a"
        strokeWidth="1.3"
        fill="none"
        strokeLinecap="round"
      />
      <Feet color="#58ab48" />
    </svg>
  );
}

function TepigPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <g className="pet-tail">
        <path
          d="M46 46 Q56 46 55 38 Q54 33 50 35"
          fill="none"
          stroke="#f08a3c"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="50" cy="33" r="3" fill="#e5484d" />
      </g>
      <path d="M17 21 L13 10 L25 16 Z" fill="#4a3428" />
      <path d="M47 21 L51 10 L39 16 Z" fill="#4a3428" />
      <ellipse cx="32" cy="40" rx="15" ry="8" fill="#4a3428" />
      <ellipse cx="32" cy="47" rx="16" ry="12" fill="#f08a3c" />
      <ellipse cx="32" cy="50" rx="9" ry="8" fill="#c96a24" />
      <circle cx="32" cy="28" r="14" fill="#f08a3c" />
      <ellipse cx="32" cy="33" rx="6.5" ry="4.5" fill="#f7b8b0" />
      <circle cx="30" cy="33" r="1" fill="#7a4a2a" />
      <circle cx="34" cy="33" r="1" fill="#7a4a2a" />
      <Eyes y={25} />
      <Feet color="#4a3428" />
    </svg>
  );
}

function OshawottPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <circle cx="17" cy="14" r="5" fill="#3f7fc0" />
      <circle cx="47" cy="14" r="5" fill="#3f7fc0" />
      <ellipse cx="32" cy="47" rx="15" ry="12" fill="#f4f1ea" />
      <ellipse cx="32" cy="47" rx="4.5" ry="5.5" fill="#f7c94a" />
      <path
        d="M32 43 L32 51"
        stroke="#d9a72e"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <circle cx="32" cy="27" r="14" fill="#4f8fd0" />
      <ellipse cx="32" cy="31" rx="10.5" ry="8" fill="#f4f1ea" />
      <ellipse cx="32" cy="29" rx="1.4" ry="1" fill="#f08a3c" />
      <Eyes y={26} />
      <path
        d="M28 34 Q32 37 36 34"
        stroke="#6b7a8a"
        strokeWidth="1.2"
        fill="none"
        strokeLinecap="round"
      />
      <Feet color="#e6e0d4" />
    </svg>
  );
}

function ChespinPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <path
        d="M15 25 L17 11 L24 16 L32 5 L40 16 L47 11 L49 25 Q32 13 15 25 Z"
        fill="#6fae4f"
      />
      <ellipse cx="32" cy="47" rx="16" ry="12" fill="#b98a4a" />
      <ellipse cx="32" cy="50" rx="10" ry="8" fill="#f0dcb8" />
      <circle cx="32" cy="29" r="13.5" fill="#d8b07a" />
      <path
        d="M19 25 Q22 17 32 17 Q42 17 45 25 Q32 20 19 25 Z"
        fill="#6fae4f"
      />
      <Eyes y={28} />
      <path
        d="M28 34 Q32 37 36 34"
        stroke="#7a5a2a"
        strokeWidth="1.2"
        fill="none"
        strokeLinecap="round"
      />
      <Feet color="#a8773c" />
    </svg>
  );
}

function FennekinPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <g className="pet-tail">
        <path d="M45 48 Q61 46 58 30 Q51 40 43 41 Z" fill="#f7d86b" />
        <path d="M58 30 Q60 36 57 40 Q54 35 58 30 Z" fill="#fff5ea" />
      </g>
      <path d="M20 21 L8 3 L27 13 Z" fill="#f7d86b" />
      <path d="M18 18 L12 7 L22 13 Z" fill="#fff5ea" />
      <path d="M8 3 L12 8 L10 12 Z" fill="#f08a3c" />
      <path d="M44 21 L56 3 L37 13 Z" fill="#f7d86b" />
      <path d="M46 18 L52 7 L42 13 Z" fill="#fff5ea" />
      <path d="M56 3 L52 8 L54 12 Z" fill="#f08a3c" />
      <ellipse cx="32" cy="47" rx="14" ry="12" fill="#f7d86b" />
      <ellipse cx="32" cy="47" rx="7" ry="8" fill="#fff5ea" />
      <circle cx="32" cy="28" r="13.5" fill="#f7d86b" />
      <ellipse cx="32" cy="33" rx="6" ry="4.5" fill="#fff5ea" />
      <Eyes y={27} color="#c4433d" r={2.4} />
      <ellipse cx="32" cy="31.5" rx="1.6" ry="1.2" fill="#3a2a22" />
      <Feet color="#e8c64f" />
    </svg>
  );
}

function FroakiePet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <ellipse cx="32" cy="48" rx="14" ry="11" fill="#6bb8e8" />
      <ellipse cx="32" cy="50" rx="8" ry="7" fill="#bfe3f7" />
      <circle cx="22" cy="42" r="6" fill="#f4f6f8" />
      <circle cx="42" cy="42" r="6" fill="#f4f6f8" />
      <circle cx="32" cy="44" r="7" fill="#f4f6f8" />
      <circle cx="16" cy="36" r="4" fill="#f4f6f8" />
      <circle cx="48" cy="36" r="4" fill="#f4f6f8" />
      <circle cx="32" cy="27" r="14" fill="#6bb8e8" />
      <circle cx="24" cy="25" r="4" fill="#f7d94a" />
      <circle cx="40" cy="25" r="4" fill="#f7d94a" />
      <ellipse cx="24" cy="25" rx="1.3" ry="2.6" fill="#2b2118" />
      <ellipse cx="40" cy="25" rx="1.3" ry="2.6" fill="#2b2118" />
      <path
        d="M25 34 Q32 38 39 34"
        stroke="#2f6e9e"
        strokeWidth="1.4"
        fill="none"
        strokeLinecap="round"
      />
      <Feet color="#5aa8e0" />
    </svg>
  );
}

function RowletPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <ellipse cx="32" cy="45" rx="17" ry="15" fill="#c9a26b" />
      <ellipse cx="32" cy="49" rx="10" ry="9" fill="#f7f4ee" />
      <ellipse
        cx="14"
        cy="44"
        rx="4.5"
        ry="9"
        transform="rotate(14 14 44)"
        fill="#b98f57"
      />
      <ellipse
        cx="50"
        cy="44"
        rx="4.5"
        ry="9"
        transform="rotate(-14 50 44)"
        fill="#b98f57"
      />
      <circle cx="32" cy="28" r="15" fill="#c9a26b" />
      <circle cx="25" cy="28" r="7.5" fill="#f7f4ee" />
      <circle cx="39" cy="28" r="7.5" fill="#f7f4ee" />
      <Eyes x1={25} x2={39} y={28} r={2.6} />
      <path d="M29 30 L35 30 L32 35 Z" fill="#f08a3c" />
      <path d="M23 41 L32 45 L23 48 Z" fill="#4e9b3a" />
      <path d="M41 41 L32 45 L41 48 Z" fill="#4e9b3a" />
      <circle cx="32" cy="45" r="2" fill="#3f7a2f" />
      <Feet color="#f08a3c" />
    </svg>
  );
}

function LittenPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <g className="pet-tail">
        <path
          d="M46 49 Q59 46 56 33"
          fill="none"
          stroke="#2f2f38"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </g>
      <path d="M17 21 L15 8 L28 16 Z" fill="#2f2f38" />
      <path d="M17.5 18 L17 12 L24 16 Z" fill="#b23a48" />
      <path d="M47 21 L49 8 L36 16 Z" fill="#2f2f38" />
      <path d="M46.5 18 L47 12 L40 16 Z" fill="#b23a48" />
      <ellipse cx="32" cy="47" rx="15" ry="12" fill="#2f2f38" />
      <ellipse cx="32" cy="50" rx="8" ry="7" fill="#4a4a56" />
      <circle cx="32" cy="27" r="14" fill="#2f2f38" />
      <path
        d="M21 21 L25 22 M43 21 L39 22 M21 33 L25 32 M43 33 L39 32"
        stroke="#e5484d"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="26" cy="27" r="2.8" fill="#f7d94a" />
      <circle cx="38" cy="27" r="2.8" fill="#f7d94a" />
      <ellipse cx="26" cy="27" rx="1" ry="2.4" fill="#2b2118" />
      <ellipse cx="38" cy="27" rx="1" ry="2.4" fill="#2b2118" />
      <path d="M30.5 32 L33.5 32 L32 34 Z" fill="#e5484d" />
      <path
        d="M32 34 Q29 37 27 35.5 M32 34 Q35 37 37 35.5"
        stroke="#8a8a96"
        strokeWidth="1"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M12 28 L19 29 M12 33 L19 32 M52 28 L45 29 M52 33 L45 32"
        stroke="#8a8a96"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <Feet color="#23232b" />
    </svg>
  );
}

function PopplioPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <ellipse cx="32" cy="47" rx="15" ry="12" fill="#6db7e8" />
      <ellipse cx="32" cy="50" rx="9" ry="8" fill="#eef6fb" />
      <ellipse cx="32" cy="40" rx="14" ry="5" fill="#f7f9fb" />
      <ellipse cx="12" cy="30" rx="4" ry="7" transform="rotate(18 12 30)" fill="#4f93dc" />
      <ellipse cx="52" cy="30" rx="4" ry="7" transform="rotate(-18 52 30)" fill="#4f93dc" />
      <circle cx="32" cy="27" r="14" fill="#6db7e8" />
      <ellipse cx="32" cy="33" rx="7" ry="5" fill="#eef6fb" />
      <circle cx="32" cy="30.5" r="2.1" fill="#f08aa0" />
      <Eyes y={26} r={2.8} />
      <path
        d="M29 35 Q32 37 35 35"
        stroke="#6b8aa0"
        strokeWidth="1.1"
        fill="none"
        strokeLinecap="round"
      />
      <Feet color="#4f93dc" />
    </svg>
  );
}

function GrookeyPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <path
        d="M25 19 L41 8"
        stroke="#8a5a2b"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx="15" cy="23" r="5" fill="#6fbf5a" />
      <circle cx="15" cy="23" r="2.4" fill="#f0a04a" />
      <circle cx="49" cy="23" r="5" fill="#6fbf5a" />
      <circle cx="49" cy="23" r="2.4" fill="#f0a04a" />
      <ellipse cx="32" cy="47" rx="15" ry="12" fill="#6fbf5a" />
      <ellipse cx="32" cy="50" rx="9" ry="8" fill="#a7d86b" />
      <circle cx="32" cy="28" r="14" fill="#6fbf5a" />
      <ellipse cx="32" cy="33" rx="8" ry="5.5" fill="#f0a04a" />
      <Eyes y={26} />
      <path
        d="M28 35 Q32 38 36 35"
        stroke="#7a4a2a"
        strokeWidth="1.2"
        fill="none"
        strokeLinecap="round"
      />
      <Feet color="#5cae48" />
    </svg>
  );
}

function ScorbunnyPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <circle cx="48" cy="48" r="5.5" fill="#f5f3ee" />
      <ellipse cx="23" cy="10" rx="4.6" ry="12" fill="#f5f3ee" />
      <ellipse cx="21" cy="4" rx="4.4" ry="4.6" fill="#f0713a" />
      <ellipse cx="41" cy="10" rx="4.6" ry="12" fill="#f5f3ee" />
      <ellipse cx="43" cy="4" rx="4.4" ry="4.6" fill="#f0713a" />
      <ellipse cx="32" cy="47" rx="14" ry="12" fill="#f5f3ee" />
      <circle cx="32" cy="28" r="13.5" fill="#f5f3ee" />
      <ellipse cx="32" cy="18" rx="3.2" ry="2" fill="#f0713a" />
      <Eyes y={27} />
      <path d="M30.5 31 L33.5 31 L32 33 Z" fill="#f0713a" />
      <path
        d="M32 33 Q30 36 28 34.5 M32 33 Q34 36 36 34.5"
        stroke="#8a8a8a"
        strokeWidth="1.1"
        fill="none"
        strokeLinecap="round"
      />
      <Feet color="#f0713a" y={57} />
    </svg>
  );
}

function SobblePet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <g className="pet-tail">
        <path
          d="M45 47 Q60 48 58 38 Q56 33 52 37"
          fill="none"
          stroke="#7cc4e8"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
      </g>
      <path
        d="M32 4 Q40 12 42 22 Q36 16 32 18 Q28 16 22 22 Q24 12 32 4 Z"
        fill="#f7d94a"
      />
      <ellipse cx="32" cy="47" rx="14" ry="12" fill="#7cc4e8" />
      <ellipse cx="32" cy="50" rx="8" ry="8" fill="#cfe9f9" />
      <circle cx="32" cy="28" r="14" fill="#7cc4e8" />
      <circle cx="25" cy="27" r="3.2" fill="#2b2118" />
      <circle cx="39" cy="27" r="3.2" fill="#2b2118" />
      <circle cx="25.9" cy="26.1" r="1.1" fill="#fff" />
      <circle cx="39.9" cy="26.1" r="1.1" fill="#fff" />
      <path
        d="M28 35 Q32 37 36 35"
        stroke="#2f6e9e"
        strokeWidth="1.3"
        fill="none"
        strokeLinecap="round"
      />
      <Feet color="#68b4dc" />
    </svg>
  );
}

function SprigatitoPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <path d="M17 21 L15 8 L28 16 Z" fill="#8fcf6a" />
      <path d="M17.5 18 L17 12 L24 16 Z" fill="#5aa84a" />
      <path d="M47 21 L49 8 L36 16 Z" fill="#8fcf6a" />
      <path d="M46.5 18 L47 12 L40 16 Z" fill="#5aa84a" />
      <ellipse cx="32" cy="47" rx="15" ry="12" fill="#8fcf6a" />
      <ellipse cx="32" cy="50" rx="8" ry="8" fill="#c9e8a9" />
      <path d="M25 44 Q32 38 39 44 Q32 51 25 44 Z" fill="#5aa84a" />
      <circle cx="32" cy="28" r="14" fill="#8fcf6a" />
      <ellipse cx="32" cy="28" rx="11" ry="6" fill="#6fbf5a" opacity="0.55" />
      <circle cx="26" cy="27" r="2.8" fill="#c94f72" />
      <circle cx="38" cy="27" r="2.8" fill="#c94f72" />
      <circle cx="26" cy="27" r="1.3" fill="#2b2118" />
      <circle cx="38" cy="27" r="1.3" fill="#2b2118" />
      <circle cx="26.6" cy="26.4" r="0.5" fill="#fff" />
      <circle cx="38.6" cy="26.4" r="0.5" fill="#fff" />
      <path d="M30.5 32 L33.5 32 L32 34 Z" fill="#f2a7b8" />
      <path
        d="M32 34 Q30 37 28 35.5 M32 34 Q34 37 36 35.5"
        stroke="#4e8a3a"
        strokeWidth="1.1"
        fill="none"
        strokeLinecap="round"
      />
      <Feet color="#7ab955" />
    </svg>
  );
}

function FuecocoPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <ellipse cx="32" cy="47" rx="16" ry="13" fill="#e85a4a" />
      <ellipse cx="32" cy="50" rx="11" ry="9" fill="#f7d86b" />
      <path
        d="M24 51 Q32 49 40 51"
        stroke="#d9b94e"
        strokeWidth="1.2"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="32" cy="28" r="14" fill="#e85a4a" />
      <ellipse cx="32" cy="33" rx="8" ry="5.5" fill="#f7d86b" />
      <circle cx="29" cy="32" r="0.9" fill="#7a3a2a" />
      <circle cx="35" cy="32" r="0.9" fill="#7a3a2a" />
      <Eyes y={25} r={2.4} />
      <path d="M26 36 L28 36 L27 39 Z" fill="#fff" />
      <path d="M38 36 L36 36 L37 39 Z" fill="#fff" />
      <Feet color="#cf4a3c" />
    </svg>
  );
}

function QuaxlyPet() {
  return (
    <svg viewBox="0 0 64 64" className="pet-svg" aria-hidden>
      <path
        d="M22 18 Q20 4 34 4 Q46 5 42 19 Q36 14 32 16 Q27 14 22 18 Z"
        fill="#4f9fdc"
      />
      <circle cx="45" cy="10" r="4" fill="#4f9fdc" />
      <ellipse cx="32" cy="47" rx="15" ry="12" fill="#f4f1ea" />
      <ellipse cx="13" cy="46" rx="4.5" ry="8" transform="rotate(14 13 46)" fill="#e6e0d4" />
      <ellipse cx="51" cy="46" rx="4.5" ry="8" transform="rotate(-14 51 46)" fill="#e6e0d4" />
      <circle cx="32" cy="28" r="14" fill="#f4f1ea" />
      <Eyes y={26} />
      <path
        d="M27 30 L37 30 Q36 37 32 37 Q28 37 27 30 Z"
        fill="#f7c94a"
      />
      <Feet color="#f7c94a" />
    </svg>
  );
}

const PET_RENDERERS: Record<Exclude<PetId, "none">, () => JSX.Element> = {
  cat: CatPet,
  dog: DogPet,
  rabbit: RabbitPet,
  fox: FoxPet,
  penguin: PenguinPet,
  pikachu: PikachuPet,
  bulbasaur: BulbasaurPet,
  charmander: CharmanderPet,
  squirtle: SquirtlePet,
  chikorita: ChikoritaPet,
  cyndaquil: CyndaquilPet,
  totodile: TotodilePet,
  treecko: TreeckoPet,
  torchic: TorchicPet,
  mudkip: MudkipPet,
  turtwig: TurtwigPet,
  chimchar: ChimcharPet,
  piplup: PiplupPet,
  snivy: SnivyPet,
  tepig: TepigPet,
  oshawott: OshawottPet,
  chespin: ChespinPet,
  fennekin: FennekinPet,
  froakie: FroakiePet,
  rowlet: RowletPet,
  litten: LittenPet,
  popplio: PopplioPet,
  grookey: GrookeyPet,
  scorbunny: ScorbunnyPet,
  sobble: SobblePet,
  sprigatito: SprigatitoPet,
  fuecoco: FuecocoPet,
  quaxly: QuaxlyPet,
};

export function PetFigure({
  pet,
  className,
}: {
  pet: Exclude<PetId, "none">;
  className?: string;
}) {
  const Renderer = PET_RENDERERS[pet];
  if (!Renderer) return null;
  return (
    <span className={cn("pet-figure", className)} aria-hidden>
      <Renderer />
    </span>
  );
}
