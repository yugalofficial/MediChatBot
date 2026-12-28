import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Mic, MicOff, Send, Volume2, VolumeX, X } from 'lucide-react';
import type { SourcePassage } from '../types/medichat';

export type OrbState = 'ready' | 'thinking' | 'asking' | 'done';

export interface VoiceAnswerResult {
  answer: string;
  sources: SourcePassage[];
  isKeyMissing?: boolean;
  error?: string;
}

interface LogStep {
  id: string;
  label: string;
  status: 'running' | 'done';
  elapsedMs?: number;
}

interface VoiceOrbModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendVoiceQuestion: (prompt: string) => Promise<VoiceAnswerResult>;
}

const STATE_ORDER: OrbState[] = ['ready', 'thinking', 'asking', 'done'];

const STATE_META: Record<
  OrbState,
  {
    label: string;
    speed: number;
    deep: [number, number, number];
    bright: [number, number, number];
    rim: [number, number, number];
  }
> = {
  ready: {
    label: 'Ready',
    speed: 0.1,
    deep: [0.16, 0.3, 0.95],
    bright: [0.8, 0.9, 1.0],
    rim: [0.5, 0.7, 1.0],
  },
  thinking: {
    label: 'Thinking',
    speed: 0.75,
    deep: [0.5, 0.18, 1.0],
    bright: [0.35, 0.85, 1.0],
    rim: [0.62, 0.5, 1.0],
  },
  asking: {
    label: 'Asking',
    speed: 0.22,
    deep: [1.0, 0.4, 0.06],
    bright: [1.0, 0.88, 0.45],
    rim: [1.0, 0.7, 0.3],
  },
  done: {
    label: 'Done',
    speed: 0.08,
    deep: [0.05, 0.75, 0.45],
    bright: [0.8, 1.0, 0.82],
    rim: [0.4, 1.0, 0.7],
  },
};

function targetEnergyForState(state: OrbState, t: number): number {
  if (state === 'ready') return 0.14;
  if (state === 'thinking') return 0.62 + 0.16 * Math.sin(3.1 * t);
  if (state === 'asking') {
    const s = Math.sin(2.4 * t);
    return 0.5 + 0.5 * s * s;
  }
  return 0.26;
}

const VERT_SHADER = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG_SHADER = `
precision highp float;

uniform vec2 u_res;
uniform vec2 u_pointer;
uniform float u_phase;
uniform float u_energy;
uniform float u_intro;
uniform vec3 u_deep;
uniform vec3 u_bright;
uniform vec3 u_rim;

float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise3(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);

  float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
  float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

  float nx00 = mix(n000, n100, f.x);
  float nx10 = mix(n010, n110, f.x);
  float nx01 = mix(n001, n101, f.x);
  float nx11 = mix(n011, n111, f.x);
  float nxy0 = mix(nx00, nx10, f.y);
  float nxy1 = mix(nx01, nx11, f.y);
  return mix(nxy0, nxy1, f.z);
}

float fbm3(vec3 p) {
  return 0.55 * noise3(p)
       + 0.30 * noise3(p * 2.1 + vec3(13.7, 7.3, 5.1))
       + 0.15 * noise3(p * 4.3 + vec3(2.9, 19.4, 11.2));
}

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

float roundedRectSdf(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  // Orb centered at 50% across, 32% down from top (y = 0.68 in GL bottom-left coords)
  vec2 center = vec2(0.5, 0.68) * u_res + u_pointer * vec2(0.012, -0.012) * u_res;
  float introScale = 0.8 + 0.2 * u_intro;
  float radius = (min(u_res.x * 1.5, u_res.y) / 4.7) * introScale;

  vec2 p = (gl_FragCoord.xy - center) / max(radius, 1.0);
  float r = length(p);

  // Studio dark room background (#040406 approx linear)
  vec3 bg = vec3(0.0012, 0.0012, 0.0020);

  // Ambient bloom outside the ball
  float outerDist = max(0.0, r - 1.0);
  bg += u_rim * exp(-outerDist * 4.4) * 0.44;

  // Flat ellipse reflection 1.26 radii below center, as if lighting a dark table
  vec2 tableUv = vec2(p.x / 1.15, (p.y + 1.26) / 0.15);
  float tableGlow = exp(-dot(tableUv, tableUv) * 1.25);
  bg += u_deep * tableGlow * 0.34;

  vec3 ballColor = bg;

  if (r < 1.05) {
    float rClamped = min(r, 0.9999);
    float z = sqrt(max(0.0, 1.0 - rClamped * rClamped));
    vec3 n = vec3(p / max(r, 0.0001) * rClamped, z);

    // Refract view ray (0, 0, -1) through glass ball (IOR 1.4)
    vec3 rd = refract(vec3(0.0, 0.0, -1.0), n, 1.0 / 1.4);
    float chord = max(0.0, 2.0 * dot(-rd, n));

    vec3 acc = vec3(0.0);
    for (int i = 0; i < 10; i++) {
      float t = ((float(i) + 0.5) / 10.0) * chord;
      vec3 sp = n + rd * t;
      float distFromCenter = length(sp);

      // Twist around vertical axis; twist tightens with energy
      float angle = u_phase * 0.7 + sp.y * (0.6 + u_energy);
      sp.xz = rot2(angle) * sp.xz;
      sp.xy += u_pointer * 0.24;

      // Domain-warped 3-octave value noise so fog folds instead of drifting
      vec3 q = sp * 2.1;
      vec3 warp = vec3(
        fbm3(q + vec3(0.0, 1.7, 3.1)),
        fbm3(q + vec3(5.2, 1.3, 2.4)),
        fbm3(q + vec3(2.8, 6.4, 0.7))
      );
      float rawD = fbm3(q + (warp - 0.5) * 1.6);

      float shellFade = smoothstep(1.02, 0.35, distFromCenter);
      float dens = smoothstep(0.4, 0.78, rawD) * shellFade;
      vec3 fCol = mix(u_deep, u_bright, smoothstep(0.45, 0.9, rawD));
      acc += fCol * dens * 0.28;

      // Thin bright filaments along noise midline crossings
      float midN = noise3(q * 1.6 + (warp - 0.5) * 0.9);
      float thread = pow(max(0.0, 1.0 - abs(2.0 * midN - 1.0)), 10.0);
      acc += (u_bright + vec3(0.16)) * thread * (0.5 + u_energy * 2.2) * shellFade * 0.14;
    }

    // Exponential rolloff so bright states glow instead of clipping
    vec3 fog = 1.0 - exp(-acc * 1.3);

    // Slight dark smoked glass core behind the fog
    vec3 glass = vec3(0.008, 0.009, 0.016) + fog;

    // Chromatic rim edge glow: (1 - z) raised to 2.1, 2.6, 3.3
    float fresnelBase = max(0.0, 1.0 - n.z);
    vec3 rimSplit = u_rim * vec3(
      pow(fresnelBase, 2.1),
      pow(fresnelBase, 2.6),
      pow(fresnelBase, 3.3)
    ) * 1.18;
    glass += rimSplit;

    // Soft rectangular studio window highlight rotated 20 deg at (-0.4, 0.47)
    vec2 winUv = p - (vec2(-0.4, 0.47) + u_pointer * vec2(0.06, -0.05));
    winUv = rot2(radians(20.0)) * winUv;
    float winD = roundedRectSdf(winUv, vec2(0.16, 0.09), 0.045);
    float winAlpha = smoothstep(0.06, -0.025, winD) * 0.62;
    glass += vec3(0.95, 0.97, 1.0) * winAlpha;

    // Faint round echo on the lower right
    vec2 echoUv = p - (vec2(0.42, -0.44) - u_pointer * vec2(0.04, -0.04));
    float echoAlpha = exp(-dot(echoUv, echoUv) * 28.0) * 0.24;
    glass += mix(u_rim, vec3(1.0), 0.5) * echoAlpha;

    ballColor = glass;
  }

  // Smooth 2px anti-aliased edge between ball and room background
  float edgeWidth = max(0.002, 2.0 / max(radius, 1.0));
  float mask = 1.0 - smoothstep(1.0 - edgeWidth, 1.0 + edgeWidth, r);
  vec3 outLinear = mix(bg, ballColor, mask) * u_intro;

  // Linear to sRGB + subtle 1.8% per-pixel dither to stop banding
  vec3 outColor = pow(max(outLinear, vec3(0.0)), vec3(1.0 / 2.2));
  float grain = (hash21(gl_FragCoord.xy + fract(u_phase) * 17.0) - 0.5) * 0.018;
  outColor = clamp(outColor + vec3(grain), 0.0, 1.0);

  gl_FragColor = vec4(outColor, 1.0);
}
`;

function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[\d+\]/g, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^[-*•]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, unknown>;
  const ctor = (w.SpeechRecognition || w.webkitSpeechRecognition) as
    | (new () => SpeechRecognitionLike)
    | undefined;
  return ctor ?? null;
}

export function VoiceOrbModal({
  isOpen,
  onClose,
  onSendVoiceQuestion,
}: VoiceOrbModalProps) {
  const [orbState, setOrbState] = useState<OrbState>(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'asking'
      : 'ready'
  );
  const [manualOverride, setManualOverride] = useState<OrbState | null>(null);
  const [webglSupported, setWebglSupported] = useState(true);

  const [isListening, setIsListening] = useState(false);
  const [speechSupported] = useState<boolean>(() => Boolean(getSpeechRecognitionCtor()));
  const [transcript, setTranscript] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [answerText, setAnswerText] = useState('');
  const [answerMeta, setAnswerMeta] = useState('');
  const [errorNote, setErrorNote] = useState('');
  const [logs, setLogs] = useState<LogStep[]>([]);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const transcriptRef = useRef('');
  const targetStateRef = useRef<OrbState>('ready');
  const kickRef = useRef(0);
  const pointerTargetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const renderOnceRef = useRef<(() => void) | null>(null);

  const effectiveState = manualOverride ?? orbState;
  targetStateRef.current = effectiveState;

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore already stopped
      }
    }
    setIsListening(false);
  }, []);

  const speakText = useCallback(
    (raw: string) => {
      if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
      }
      stopSpeaking();
      const cleaned = cleanTextForSpeech(raw).slice(0, 750);
      if (!cleaned) return;
      const utter = new SpeechSynthesisUtterance(cleaned);
      utter.rate = 1.02;
      utter.pitch = 1.0;
      utter.onstart = () => setIsSpeaking(true);
      utter.onend = () => setIsSpeaking(false);
      utter.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utter);
    },
    [voiceEnabled, stopSpeaking]
  );

  const pushLog = useCallback((id: string, label: string, status: 'running' | 'done', elapsedMs?: number) => {
    setLogs((prev) => {
      const idx = prev.findIndex((s) => s.id === id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { id, label, status, elapsedMs: elapsedMs ?? next[idx].elapsedMs };
        return next.slice(-4);
      }
      return [...prev, { id, label, status, elapsedMs }].slice(-4);
    });
  }, []);

  const startListening = useCallback(() => {
    setManualOverride(null);
    setErrorNote('');
    setAnswerText('');
    setAnswerMeta('');
    stopSpeaking();

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setErrorNote('Voice recognition is unavailable in this browser. Type your question below to test the voice response.');
      setOrbState('ready');
      return;
    }

    try {
      const rec = new Ctor();
      rec.continuous = false;
      rec.interimResults = true;
      rec.lang = 'en-US';
      transcriptRef.current = '';
      setTranscript('');
      setLogs([]);
      pushLog('listen', 'Transcribing voice input', 'running');
      const listenStart = performance.now();

      rec.onresult = (event) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0].transcript;
        }
        transcriptRef.current = combined.trim();
        setTranscript(transcriptRef.current);
      };

      rec.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setErrorNote('Microphone access denied. Allow mic access or type your question below.');
        } else if (event.error === 'no-speech') {
          setErrorNote('No speech detected. Tap the glass orb or microphone to try again.');
        } else {
          setErrorNote('Could not capture audio. You can type your question below instead.');
        }
        setIsListening(false);
        setOrbState('ready');
        setLogs([]);
      };

      rec.onend = () => {
        setIsListening(false);
        const captured = transcriptRef.current.trim();
        if (captured) {
          pushLog('listen', 'Transcribed your question', 'done', Math.round(performance.now() - listenStart));
          setOrbState('asking');
        }
      };

      recognitionRef.current = rec;
      setIsListening(true);
      setOrbState('ready');
      rec.start();
    } catch {
      setErrorNote('Unable to start microphone right now.');
      setIsListening(false);
    }
  }, [pushLog, stopSpeaking]);

  const submitVoicePrompt = useCallback(
    async (rawPrompt: string) => {
      const prompt = rawPrompt.trim();
      if (!prompt) return;

      stopListening();
      stopSpeaking();
      setManualOverride(null);
      setErrorNote('');
      setAnswerText('');
      setAnswerMeta('');
      setTranscript(prompt);
      setManualInput('');
      setOrbState('thinking');

      const searchStart = performance.now();
      pushLog('send', 'Sent question to MediChat', 'done', 40);
      pushLog('search', 'Searching indexed medical passages', 'running');

      const result = await onSendVoiceQuestion(prompt);

      if (result.error) {
        pushLog('search', 'Could not complete query', 'done', Math.round(performance.now() - searchStart));
        setErrorNote(result.error);
        setOrbState('ready');
        return;
      }

      const uniquePages = new Set(
        result.sources.map((s) => `${s.source}::${s.page ?? 'na'}`)
      ).size;

      pushLog(
        'search',
        uniquePages > 0
          ? `Found ${uniquePages} matching source page${uniquePages === 1 ? '' : 's'}`
          : 'Searched indexed passages',
        'done',
        Math.round(performance.now() - searchStart)
      );

      pushLog('answer', result.isKeyMissing ? 'Prepared source excerpts' : 'Generated grounded answer', 'done', 120);

      setAnswerText(result.answer);
      setAnswerMeta(
        result.isKeyMissing
          ? 'Passage retrieval mode · Live AI synthesis requires an API key'
          : uniquePages > 0
            ? `${uniquePages} cited page${uniquePages === 1 ? '' : 's'} saved to chat`
            : 'Saved to chat'
      );
      setOrbState('done');
      speakText(result.answer);
    },
    [onSendVoiceQuestion, pushLog, speakText, stopListening, stopSpeaking]
  );

  // Reset and start listening whenever modal opens; clean up on close
  useEffect(() => {
    if (!isOpen) {
      stopListening();
      stopSpeaking();
      setManualOverride(null);
      return;
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setErrorNote('');
    setAnswerText('');
    setAnswerMeta('');
    setTranscript('');
    setLogs([]);

    if (reduced) {
      setOrbState('asking');
    } else if (speechSupported) {
      const t = window.setTimeout(() => startListening(), 180);
      return () => window.clearTimeout(t);
    } else {
      setOrbState('ready');
    }
  }, [isOpen, speechSupported, startListening, stopListening, stopSpeaking]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopListening();
        stopSpeaking();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose, stopListening, stopSpeaking]);

  // Raw WebGL single-fragment-shader orb renderer
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
    });

    if (!gl) {
      setWebglSupported(false);
      return;
    }
    setWebglSupported(true);

    const compileShader = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compileShader(gl.VERTEX_SHADER, VERT_SHADER);
    const fs = compileShader(gl.FRAGMENT_SHADER, FRAG_SHADER);
    if (!vs || !fs) {
      setWebglSupported(false);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      setWebglSupported(false);
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setWebglSupported(false);
      return;
    }
    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    // Single oversized triangle covering entire viewport
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, 'u_res');
    const uPointer = gl.getUniformLocation(program, 'u_pointer');
    const uPhase = gl.getUniformLocation(program, 'u_phase');
    const uEnergy = gl.getUniformLocation(program, 'u_energy');
    const uIntro = gl.getUniformLocation(program, 'u_intro');
    const uDeep = gl.getUniformLocation(program, 'u_deep');
    const uBright = gl.getUniformLocation(program, 'u_bright');
    const uRim = gl.getUniformLocation(program, 'u_rim');

    let resScale = Math.min(window.devicePixelRatio || 1, 2);
    const minResScale = 0.65;
    let slowFrames = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const baseW = rect.width || window.innerWidth;
      const baseH = rect.height || window.innerHeight;
      const w = Math.max(1, Math.floor(baseW * resScale));
      const h = Math.max(1, Math.floor(baseH * resScale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    resize();
    window.addEventListener('resize', resize);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const initMeta = STATE_META[targetStateRef.current];
    const deep: [number, number, number] = [...initMeta.deep];
    const bright: [number, number, number] = [...initMeta.bright];
    const rim: [number, number, number] = [...initMeta.rim];
    let speed = initMeta.speed;
    let energy = targetEnergyForState(targetStateRef.current, 0);
    let phase = 0;
    let intro = reduced ? 1 : 0;
    let px = 0;
    let py = 0;
    let time = 0;
    let lastTs = performance.now();
    let rafId = 0;

    const drawFrame = () => {
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uPointer, px, py);
      gl.uniform1f(uPhase, phase);
      gl.uniform1f(uEnergy, energy);
      gl.uniform1f(uIntro, intro);
      gl.uniform3f(uDeep, deep[0], deep[1], deep[2]);
      gl.uniform3f(uBright, bright[0], bright[1], bright[2]);
      gl.uniform3f(uRim, rim[0], rim[1], rim[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    renderOnceRef.current = () => {
      const m = STATE_META[targetStateRef.current];
      deep[0] = m.deep[0]; deep[1] = m.deep[1]; deep[2] = m.deep[2];
      bright[0] = m.bright[0]; bright[1] = m.bright[1]; bright[2] = m.bright[2];
      rim[0] = m.rim[0]; rim[1] = m.rim[1]; rim[2] = m.rim[2];
      energy = targetEnergyForState(targetStateRef.current, 0);
      intro = 1;
      drawFrame();
    };

    if (reduced) {
      drawFrame();
      return () => {
        window.removeEventListener('resize', resize);
        renderOnceRef.current = null;
        gl.deleteBuffer(buf);
        gl.deleteProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
      };
    }

    const tick = (now: number) => {
      if (document.hidden) {
        lastTs = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const rawDt = (now - lastTs) / 1000;
      lastTs = now;
      const dt = Math.min(rawDt, 0.05);
      time += dt;

      // Adaptive resolution step-down before dropping frames
      if (rawDt > 0.042 && resScale > minResScale) {
        slowFrames += 1;
        if (slowFrames >= 8) {
          resScale = Math.max(minResScale, resScale - 0.25);
          resize();
          slowFrames = 0;
        }
      } else if (rawDt < 0.025) {
        slowFrames = Math.max(0, slowFrames - 1);
      }

      const m = STATE_META[targetStateRef.current];
      const blendK = 1 - Math.exp(-3.2 * dt);
      for (let i = 0; i < 3; i++) {
        deep[i] += (m.deep[i] - deep[i]) * blendK;
        bright[i] += (m.bright[i] - bright[i]) * blendK;
        rim[i] += (m.rim[i] - rim[i]) * blendK;
      }
      speed += (m.speed - speed) * blendK;

      kickRef.current *= Math.exp(-2.2 * dt);
      const energyTarget = targetEnergyForState(targetStateRef.current, time) + kickRef.current * 0.7;
      energy += (energyTarget - energy) * (1 - Math.exp(-5.0 * dt));

      phase += dt * (speed + kickRef.current * 1.6);
      intro += (1 - intro) * (1 - Math.exp(-1.7 * dt));

      const pK = 1 - Math.exp(-4.0 * dt);
      px += (pointerTargetRef.current.x - px) * pK;
      py += (pointerTargetRef.current.y - py) * pK;

      drawFrame();
      rafId = window.requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      if (!document.hidden) lastTs = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibility);

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      renderOnceRef.current = null;
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [isOpen]);

  // Re-render still frame when reduced motion is enabled and user switches state
  useEffect(() => {
    if (isOpen && renderOnceRef.current) {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        renderOnceRef.current();
      }
    }
  }, [effectiveState, isOpen]);

  if (!isOpen) return null;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
    const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    pointerTargetRef.current = { x: nx, y: ny };
  };

  const handleOrbPress = () => {
    kickRef.current = 1.0;
    if (effectiveState === 'ready') {
      if (isListening) {
        stopListening();
      } else {
        startListening();
      }
    } else if (effectiveState === 'done' && answerText) {
      if (isSpeaking) stopSpeaking();
      else speakText(answerText);
    }
  };

  const headline =
    effectiveState === 'ready'
      ? isListening
        ? 'Listening to you…'
        : 'Ready when you are.'
      : effectiveState === 'thinking'
        ? 'Searching your medical library…'
        : effectiveState === 'asking'
          ? transcript
            ? 'Send this question?'
            : 'Waiting for your go-ahead.'
          : 'Here is what I found.';

  const secondaryLine =
    effectiveState === 'ready'
      ? isListening
        ? transcript || 'Speak your medical question clearly, then pause to review.'
        : errorNote || 'Tap the glass orb or microphone to ask a question out loud.'
      : effectiveState === 'thinking'
        ? transcript
          ? `“${transcript}”`
          : 'Cross-referencing indexed medical passages.'
        : effectiveState === 'asking'
          ? transcript
            ? `“${transcript}”`
            : 'Review your transcribed question before sending it to chat.'
          : answerMeta || 'Answer saved in your conversation.';

  const truncatedAnswer =
    answerText.length > 360 ? `${cleanTextForSpeech(answerText).slice(0, 360).trim()}…` : cleanTextForSpeech(answerText);

  return (
    <div
      className="voice-orb-overlay quiet-scroll"
      data-state={effectiveState}
      role="dialog"
      aria-modal="true"
      aria-label="Voice assistant"
      onPointerMove={handlePointerMove}
    >
      {/* Fullscreen WebGL canvas behind everything */}
      <canvas ref={canvasRef} aria-hidden="true" className="fixed inset-0 h-full w-full pointer-events-none" />

      {/* No-WebGL radial fallback */}
      {!webglSupported && (
        <div
          aria-hidden="true"
          className="voice-orb-fallback voice-orb-hit pointer-events-none rounded-full"
        />
      )}

      {/* 7% film grain */}
      <div className="voice-orb-grain" aria-hidden="true" />

      {/* Fixed top bar so Close & Mute are always visible on every screen */}
      <header className="fixed inset-x-0 top-0 z-20 flex items-center justify-between px-4 pb-2 pt-[calc(16px+env(safe-area-inset-top))] sm:px-8 sm:pt-5">
        <span className="text-xs font-medium tracking-wide text-[rgba(242,242,245,0.62)]">
          MediChat Voice
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (voiceEnabled) stopSpeaking();
              setVoiceEnabled((v) => !v);
            }}
            aria-label={voiceEnabled ? 'Mute voice answers' : 'Unmute voice answers'}
            className="voice-secondary-btn inline-flex h-9 w-9 items-center justify-center rounded-full border border-[rgba(242,242,245,0.16)] bg-[rgba(10,10,16,0.6)] text-[rgba(242,242,245,0.86)] backdrop-blur-md transition-colors hover:border-[rgba(242,242,245,0.34)] hover:text-[#f2f2f5]"
          >
            {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => {
              stopListening();
              stopSpeaking();
              onClose();
            }}
            aria-label="Close voice assistant"
            className="voice-secondary-btn inline-flex items-center gap-1.5 rounded-full border border-[rgba(242,242,245,0.16)] bg-[rgba(10,10,16,0.6)] px-3.5 py-2 text-xs font-medium text-[rgba(242,242,245,0.9)] backdrop-blur-md transition-colors hover:border-[rgba(242,242,245,0.34)] hover:text-[#f2f2f5]"
          >
            <X className="h-3.5 w-3.5" />
            <span>Close</span>
          </button>
        </div>
      </header>

      {/* Clickable hit target aligned precisely over the WebGL glass orb */}
      <button
        type="button"
        onClick={handleOrbPress}
        aria-label={isListening ? 'Stop listening' : 'Press orb to flare and speak'}
        className="voice-orb-hit z-10 cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--tone)]"
      />

      {/* Scroll-safe foreground column starting cleanly below the orb */}
      <div className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[640px] flex-col items-center px-4 pb-[calc(24px+env(safe-area-inset-bottom))] text-center sm:px-6 sm:pb-8">
        <div className="voice-orb-spacer pointer-events-none" aria-hidden="true" />

        {/* Live status headline */}
        <div aria-live="polite" className="voice-stagger" style={{ animationDelay: '70ms' }}>
          <h2 className="voice-orb-headline">{headline}</h2>
        </div>

        {/* Secondary line (gets light shimmer band when thinking) */}
        <p
          className={`voice-stagger mt-2.5 max-w-[520px] break-words text-[14px] leading-relaxed sm:mt-3 sm:text-[15px] ${
            effectiveState === 'thinking' ? 'voice-orb-sweep' : 'voice-orb-secondary'
          }`}
          style={{ animationDelay: '140ms' }}
        >
          {secondaryLine}
        </p>

        {/* Spoken answer preview when Done */}
        {effectiveState === 'done' && answerText && (
          <div
            className="voice-stagger quiet-scroll mt-4 max-h-[140px] w-full overflow-y-auto break-words rounded-2xl border border-[rgba(242,242,245,0.14)] bg-[rgba(12,12,18,0.72)] px-4 py-3 text-left text-[13px] leading-relaxed text-[rgba(242,242,245,0.9)] backdrop-blur-md"
            style={{ animationDelay: '180ms' }}
          >
            <p>{truncatedAnswer}</p>
          </div>
        )}

        {/* Short 4-row step log */}
        {logs.length > 0 && (
          <ul
            className="voice-stagger mt-4 w-full max-w-[440px] space-y-1.5 text-left text-[13px]"
            style={{ animationDelay: '210ms' }}
          >
            {logs.map((step) => (
              <li
                key={step.id}
                className="flex items-center justify-between gap-3 rounded-lg bg-[rgba(10,10,16,0.45)] px-2.5 py-1.5 text-[rgba(242,242,245,0.82)] backdrop-blur-sm"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  {step.status === 'running' ? (
                    <span className="voice-step-spinner shrink-0" aria-hidden="true" />
                  ) : (
                    <Check className="voice-check-pop h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate">{step.label}</span>
                </span>
                {step.elapsedMs !== undefined && (
                  <span className="shrink-0 font-mono text-[11px] text-[rgba(242,242,245,0.48)] tabular-nums">
                    {(step.elapsedMs / 1000).toFixed(1)}s
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}

        {/* Action buttons per state */}
        <div
          className="voice-stagger mt-5 flex flex-wrap items-center justify-center gap-2.5"
          style={{ animationDelay: '260ms' }}
        >
          {effectiveState === 'asking' && transcript && (
            <>
              <button
                type="button"
                onClick={() => void submitVoicePrompt(transcript)}
                className="voice-primary-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium"
              >
                <Send className="h-3.5 w-3.5" />
                Send to chat
              </button>
              <button
                type="button"
                onClick={startListening}
                className="voice-secondary-btn inline-flex items-center gap-2 rounded-full border border-[rgba(242,242,245,0.18)] bg-[rgba(242,242,245,0.08)] px-4 py-2.5 text-sm font-medium text-[#f2f2f5] backdrop-blur-sm hover:bg-[rgba(242,242,245,0.14)]"
              >
                <Mic className="h-3.5 w-3.5" />
                Re-record
              </button>
            </>
          )}

          {effectiveState === 'ready' && (
            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              className="voice-primary-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium"
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              {isListening ? 'Stop listening' : 'Ask with voice'}
            </button>
          )}

          {effectiveState === 'done' && (
            <>
              {answerText && (
                <button
                  type="button"
                  onClick={() => (isSpeaking ? stopSpeaking() : speakText(answerText))}
                  className="voice-primary-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium"
                >
                  {isSpeaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  {isSpeaking ? 'Stop audio' : 'Play answer'}
                </button>
              )}
              <button
                type="button"
                onClick={startListening}
                className="voice-secondary-btn inline-flex items-center gap-2 rounded-full border border-[rgba(242,242,245,0.18)] bg-[rgba(242,242,245,0.08)] px-4 py-2.5 text-sm font-medium text-[#f2f2f5] backdrop-blur-sm hover:bg-[rgba(242,242,245,0.14)]"
              >
                <Mic className="h-3.5 w-3.5" />
                Ask again
              </button>
            </>
          )}
        </div>

        {/* Fallback text input when browser lacks SpeechRecognition or user wants to type */}
        {(effectiveState === 'ready' || !speechSupported) && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (manualInput.trim()) void submitVoicePrompt(manualInput);
            }}
            className="voice-stagger mt-3 flex w-full max-w-[440px] items-center gap-2 rounded-full border border-[rgba(242,242,245,0.14)] bg-[rgba(14,14,20,0.68)] px-4 py-1.5 backdrop-blur-md"
            style={{ animationDelay: '300ms' }}
          >
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="Or type a question for a voice answer…"
              aria-label="Type a question for a voice answer"
              className="min-w-0 flex-1 bg-transparent py-1 text-xs text-[#f2f2f5] placeholder:text-[rgba(242,242,245,0.44)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!manualInput.trim()}
              aria-label="Send typed question"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[rgba(242,242,245,0.14)] text-[#f2f2f5] hover:bg-[rgba(242,242,245,0.24)] disabled:opacity-35"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        )}

        {/* Segmented state control: real radio group inside fieldset with hidden legend */}
        <fieldset
          className="voice-stagger voice-seg-group mt-6 inline-flex max-w-full flex-wrap items-center justify-center rounded-full p-1"
          style={{ animationDelay: '340ms' }}
        >
          <legend className="sr-only-field">Orb status state</legend>
          {STATE_ORDER.map((stateId) => (
            <label
              key={stateId}
              className="voice-seg-label rounded-full px-3 py-1.5 text-xs font-medium sm:px-3.5"
            >
              <input
                type="radio"
                name="orb-state"
                value={stateId}
                checked={effectiveState === stateId}
                onChange={() => {
                  kickRef.current = Math.max(kickRef.current, 0.35);
                  setManualOverride(stateId);
                }}
                className="sr-only-field"
              />
              {STATE_META[stateId].label}
            </label>
          ))}
        </fieldset>
      </div>
    </div>
  );
}
