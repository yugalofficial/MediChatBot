export function MediChatLogoMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M20 35.5C19.2 35.5 18.4 35.2 17.8 34.6L7.6 24.8C3.5 20.9 3.5 14.3 7.4 10.3C11.1 6.6 16.9 6.6 20 10C23.1 6.6 28.9 6.6 32.6 10.3C36.5 14.3 36.5 20.9 32.4 24.8L22.2 34.6C21.6 35.2 20.8 35.5 20 35.5Z"
        fill="url(#medichat_heart_grad)"
      />
      <path
        d="M8.5 20H13.5L16.3 14.5L19.8 25L22.9 16.8L25.2 20H31.5"
        stroke="#082433"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient
          id="medichat_heart_grad"
          x1="4"
          y1="7"
          x2="36"
          y2="35"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#2DD4BF" />
          <stop offset="1" stopColor="#0F9D92" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function WelcomeMedicalIllustration() {
  return (
    <svg
      viewBox="0 0 260 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full"
      aria-hidden="true"
    >
      <circle cx="176" cy="60" r="68" fill="#0F9D92" fillOpacity="0.08" />
      <circle cx="212" cy="40" r="46" fill="#2563EB" fillOpacity="0.06" />
      <path
        d="M12 66H62L74 42L88 86L100 54L112 66H156"
        stroke="#0F9D92"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.55"
      />
      <path
        d="M126 30V58C126 71.2548 136.745 82 150 82C163.255 82 174 71.2548 174 58V30"
        stroke="#102A43"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d="M122 24H130M170 24H178"
        stroke="#102A43"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M150 82V94C150 102.837 157.163 110 166 110C174.837 110 182 102.837 182 94V86"
        stroke="#102A43"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <circle cx="182" cy="80" r="7" fill="#FFFFFF" stroke="#0F9D92" strokeWidth="3" />
      <path
        d="M214 28L240 38V60C240 77 228.5 91.5 214 96.5C199.5 91.5 188 77 188 60V38L214 28Z"
        fill="url(#shield_teal)"
      />
      <path
        d="M214 49V71M203 60H225"
        stroke="#FFFFFF"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <defs>
        <linearGradient
          id="shield_teal"
          x1="188"
          y1="28"
          x2="240"
          y2="96"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#14B8A6" />
          <stop offset="1" stopColor="#0D7E76" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function KnowledgeBooksIllustration() {
  return (
    <svg
      viewBox="0 0 220 112"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="mx-auto h-24 w-auto"
      aria-hidden="true"
    >
      <ellipse cx="110" cy="96" rx="88" ry="11" fill="#0F9D92" fillOpacity="0.1" />
      {/* Bottom Book */}
      <rect x="34" y="64" width="96" height="24" rx="5" fill="#102A43" />
      <rect x="44" y="69" width="84" height="14" rx="2" fill="#E7F5F2" />
      <path d="M52 76H118" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
      {/* Top Book */}
      <rect x="24" y="38" width="98" height="24" rx="5" fill="#0F9D92" />
      <rect x="34" y="43" width="86" height="14" rx="2" fill="#FFFFFF" />
      <path d="M42 50H108" stroke="#99E2DC" strokeWidth="2" strokeLinecap="round" />
      {/* Medical Document Card */}
      <rect
        x="118"
        y="16"
        width="68"
        height="76"
        rx="8"
        fill="#FFFFFF"
        stroke="#CBE3DF"
        strokeWidth="2"
      />
      <rect x="136" y="28" width="32" height="26" rx="5" fill="#E7F5F2" />
      <path d="M152 34V48M145 41H159" stroke="#0F9D92" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M132 64H172" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
      <path d="M132 74H162" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
      <path d="M132 82H154" stroke="#E2E8F0" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
