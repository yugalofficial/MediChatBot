export function MediChatGradientMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="medichat_obsidian_grad"
          x1="2"
          y1="2"
          x2="34"
          y2="34"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#C9B8FF" />
          <stop offset="0.52" stopColor="#7B5CFF" />
          <stop offset="1" stopColor="#FF6FA0" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="11" fill="url(#medichat_obsidian_grad)" />
      <path
        d="M7.5 18.5H12.2L14.9 12.2L18.4 23.8L21.5 15.2L23.9 18.5H28.5"
        stroke="#07050C"
        strokeWidth="2.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MediChatLogoMark({ className = 'h-7 w-7' }: { className?: string }) {
  return <MediChatGradientMark className={className} />;
}
