import * as React from "react";

export function HeroGatewayEmblem({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 280"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Clean Google Open Source inspired 4-color interlocking gateway nodes */}
      {/* Top-Left Red Node */}
      <g transform="translate(180 140) rotate(-45)">
        <rect
          x="-92"
          y="-92"
          width="74"
          height="32"
          rx="16"
          fill="#EA4335"
        />
        <circle cx="-55" cy="-76" r="24" fill="#EA4335" />
        <circle cx="-55" cy="-76" r="10" className="fill-[#f1f3f4] dark:fill-[#292a2d]" />
      </g>
      {/* Top-Right Blue Node */}
      <g transform="translate(180 140) rotate(45)">
        <rect
          x="-92"
          y="-92"
          width="74"
          height="32"
          rx="16"
          fill="#4285F4"
        />
        <circle cx="-55" cy="-76" r="24" fill="#4285F4" />
        <circle cx="-55" cy="-76" r="10" className="fill-[#f1f3f4] dark:fill-[#292a2d]" />
      </g>
      {/* Bottom-Right Green Node */}
      <g transform="translate(180 140) rotate(135)">
        <rect
          x="-92"
          y="-92"
          width="74"
          height="32"
          rx="16"
          fill="#34A853"
        />
        <circle cx="-55" cy="-76" r="24" fill="#34A853" />
        <circle cx="-55" cy="-76" r="10" className="fill-[#f1f3f4] dark:fill-[#292a2d]" />
      </g>
      {/* Bottom-Left Yellow Node */}
      <g transform="translate(180 140) rotate(225)">
        <rect
          x="-92"
          y="-92"
          width="74"
          height="32"
          rx="16"
          fill="#FBBC04"
        />
        <circle cx="-55" cy="-76" r="24" fill="#FBBC04" />
        <circle cx="-55" cy="-76" r="10" className="fill-[#f1f3f4] dark:fill-[#292a2d]" />
      </g>

      {/* Central Gateway Shield Core */}
      <circle
        cx="180"
        cy="140"
        r="34"
        className="fill-white dark:fill-[#202124] stroke-[#dadce0] dark:stroke-[#3c4043]"
        strokeWidth="2"
      />
      <path
        d="M180 121 L195 128 V140 C195 149.5 188.6 157.8 180 160 C171.4 157.8 165 149.5 165 140 V128 L180 121 Z"
        fill="#12B5CB"
      />
      <path
        d="M175 140.5 L178.5 144 L186 136.5"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PillarIconBlue() {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="size-12">
      <path d="M16 14C34.7777 14 50 29.2223 50 48H16V14Z" fill="#4285F4" />
    </svg>
  );
}

export function PillarIconYellow() {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="size-12">
      <path d="M32 12L48 28H16L32 12Z" fill="#FBBC04" />
      <path d="M32 28L50 46H14L32 28Z" fill="#FBBC04" />
    </svg>
  );
}

export function PillarIconGreen() {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="size-12">
      <path d="M16 14C25.9411 14 34 22.0589 34 32C34 41.9411 25.9411 50 16 50V14Z" fill="#34A853" />
      <path d="M48 14C38.0589 14 30 22.0589 30 32C30 41.9411 38.0589 50 48 50V14Z" fill="#34A853" />
    </svg>
  );
}

export function SectionShapesConsole() {
  return (
    <svg
      viewBox="0 0 360 110"
      fill="none"
      aria-hidden="true"
      className="h-20 w-auto max-w-full"
    >
      <path d="M56 15C33.9086 15 16 32.9086 16 55C16 77.0914 33.9086 95 56 95V15Z" fill="#34A853" />
      <circle cx="106" cy="55" r="40" fill="#4285F4" />
      <rect x="160" y="15" width="84" height="80" rx="10" fill="#EA4335" />
      <rect x="174" y="33" width="56" height="46" rx="4" fill="#FFFFFF" />
      <circle cx="202" cy="56" r="9" fill="#EA4335" />
      <path d="M262 15L336 55L262 95V15Z" fill="#FBBC04" />
    </svg>
  );
}

export function SectionShapesSdks() {
  return (
    <svg
      viewBox="0 0 360 110"
      fill="none"
      aria-hidden="true"
      className="h-20 w-auto max-w-full"
    >
      <circle cx="52" cy="55" r="38" fill="#FBBC04" />
      <path d="M104 17C124.987 17 142 34.0127 142 55C142 75.9873 124.987 93 104 93V17Z" fill="#EA4335" />
      <path
        d="M158 24H192L202 34H244C248.418 34 252 37.5817 252 42V85C252 89.4183 248.418 93 244 93H158C153.582 93 150 89.4183 150 85V32C150 27.5817 153.582 24 158 24Z"
        fill="#4285F4"
      />
      <rect x="166" y="42" width="70" height="38" rx="4" fill="#FFFFFF" />
      <path d="M201 51V71M191 61H211" stroke="#4285F4" strokeWidth="4" strokeLinecap="round" />
      <path d="M268 17C309.974 17 344 51.0264 344 93H268V17Z" fill="#34A853" />
    </svg>
  );
}
