import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Download, Plus, ChevronDown, CheckCircle2, AlertCircle, Goal, Edit2, X, Upload,
  Home, Users, CalendarDays, Swords, BarChart2, Database, Key, MapPin, RotateCcw, Activity,
  GitCompare, ArrowRight, ArrowLeft, LogOut, CloudRain, Target, Eye, Monitor, FileText, Trophy, 
  Zap, UploadCloud, Search, ChevronRight, User, Settings, Moon, Sun, Shield
} from 'lucide-react';
import { 
  ResponsiveContainer, LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged
} from 'firebase/auth';
import { 
  getFirestore, collection, onSnapshot, doc, setDoc, deleteDoc 
} from 'firebase/firestore';

// --- CONFIGURACIÓN FIREBASE ---
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {
  apiKey: "AIzaSyCz-XarDGeQeZShD6wbc8DjmcohVITQAac",
  authDomain: "plan-de-partido.firebaseapp.com",
  databaseURL: "https://plan-de-partido-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "plan-de-partido",
  storageBucket: "plan-de-partido.firebasestorage.app",
  messagingSenderId: "514353053562",
  appId: "1:514353053562:web:e65c39215727a2b55420c3"
};

const app = Object.keys(firebaseConfig).length > 0 ? initializeApp(firebaseConfig) : null;
const auth = app ? getAuth(app) : null;
const db = app ? getFirestore(app) : null;

// Normalizamos el appId para evitar errores de Firebase si contiene barras inclinadas
const appId = (typeof __app_id !== 'undefined' && __app_id) ? String(__app_id).replace(/[\/\\]/g, '_') : 'plan-de-partido';

// URL del escudo subido a GitHub (se usa en toda la app)
const ESCUDO_ATM_URL = "/Plan-de-Partido/escudo-atm.png";

// --- DATOS DE PRUEBA INICIALES ---
const DUMMY_GOALKEEPER = {
  id: 'gk-oblak',
  name: 'Jan Oblak',
  number: 13,
  team: 'Primer Equipo',
  league: 'LaLiga EA Sports',
  group: 'Primera División',
  photoUrl: 'https://cdn.resfu.com/img_data/jugadores/medium/68290.jpg?size=250x&lossy=1',
  birthYear: 1993,
  age: 31,
  nationality: 'Eslovenia',
  height: '1.88 m',
  foot: 'Derecho',
  hand: 'Derecha',
  contract: '30 JUN 2028',
  form: 8.2,
  lastMatches: ['W', 'W', 'D', 'W', 'W'],
  stats: { minutes: 2970, starts: 33, subs: 0, goalsConceded: 24, cleanSheets: 16, savePercentage: 76.3, xGPrevented: 7.1, penaltiesSaved: 2, penaltiesFaced: 4, teamMatches: 38, calledUpMatches: 38, playedMatches: 33, teamMinutes: 3420 },
  skills: [
    { subject: 'Reflejos', A: 92, fullMark: 100 }, { subject: 'Juego Aéreo', A: 88, fullMark: 100 },
    { subject: '1 vs 1', A: 85, fullMark: 100 }, { subject: 'Distribución', A: 75, fullMark: 100 }, { subject: 'Anticipación', A: 80, fullMark: 100 },
  ],
  performanceData: [
    { match: 1, saves: 3, goals: 0 }, { match: 5, saves: 4, goals: 1 }, { match: 10, saves: 2, goals: 0 }, { match: 15, saves: 5, goals: 2 },
    { match: 20, saves: 4, goals: 0 }, { match: 25, saves: 3, goals: 1 }, { match: 30, saves: 6, goals: 0 }, { match: 35, saves: 3, goals: 0 },
  ],
  technicalDecision: {
    title: 'Recomendado: Titular',
    reason: 'Mejor estado de forma y rendimiento superior a la media del equipo.'
  },
  matchPlan: {
    defensive: 'Cerrar espacios en bloque bajo, fuerte en el 1vs1.',
    offensive: 'Salida rápida por bandas, buscar a los carrileros.',
    tactical: 'Mantener la línea adelantada coordinado con la defensa.',
    keyAspects: 'Sonreír, disfrutar y transmitir máxima seguridad.'
  },
  assignedTo: 'all'
};

// --- LISTA DE TUS EQUIPOS ---
const TEAMS_LIST = [
  "ALEVÍN A",
  "BENJAMÍN A",
  "BENJAMÍN B",
  "PREBENJAMÍN A"
];

// --- ENLACES A LA CLASIFICACIÓN RFFM ---
const ENLACES_RFFM = {
  "ALEVÍN A": "https://www.rffm.es/competicion/clasificaciones?temporada=22&competicion=26737923&grupo=26737925&jornada=4&tipojuego=2",
  "BENJAMÍN A": "https://www.rffm.es/competicion/clasificaciones?temporada=22&competicion=26738273&grupo=26743068&jornada=3&tipojuego=2",
  "BENJAMÍN B": "https://www.rffm.es/competicion/clasificaciones?temporada=22&competicion=26738273&grupo=26738277&jornada=3&tipojuego=2",
  "PREBENJAMÍN A": "https://www.rffm.es/competicion/clasificaciones?temporada=22&competicion=26738167&grupo=26738200&jornada=2&tipojuego=2"
};

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
};

const getLocalTodayStr = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

// Detecta al instante si un partido ya se disputó (fecha pasada o ya tiene marcador/minutos cargados hoy)
const isMatchPlayed = (m, todayStr = getLocalTodayStr()) => {
  if (!m || !m.date) return false;
  if (m.date < todayStr) return true;
  if (m.date > todayStr) return false;
  const hasScore = String(m.goalsMyTeam ?? '').trim() !== '' && String(m.goalsRival ?? '').trim() !== '';
  const hasMins = Object.values(m.gkMinutes || {}).some(v => parseInt(v) > 0);
  return hasScore || hasMins;
};

// Calcula con precisión los goles encajados por un portero en un partido
const resolveGkGoalsInMatch = (m, gkId) => {
  if (!m || !gkId) return 0;
  if (m.gkGoalsConceded && m.gkGoalsConceded[gkId] !== undefined && String(m.gkGoalsConceded[gkId]).trim() !== '') {
    return parseInt(m.gkGoalsConceded[gkId]) || 0;
  }
  const jugaron = (m.goalkeeperIds || []).filter(id => parseInt(m.gkMinutes?.[id]) > 0);
  if (jugaron.length === 1 && jugaron[0] === gkId) {
    return parseInt(m.goalsRival) || 0;
  }
  if (jugaron.length > 1 && jugaron.includes(gkId) && String(m.goalsRival ?? '').trim() !== '') {
    const others = jugaron.filter(id => id !== gkId);
    const allOthersExplicit = others.every(
      id => m.gkGoalsConceded && m.gkGoalsConceded[id] !== undefined && String(m.gkGoalsConceded[id]).trim() !== ''
    );
    if (allOthersExplicit) {
      const othersSum = others.reduce((acc, id) => acc + (parseInt(m.gkGoalsConceded[id]) || 0), 0);
      return Math.max(0, (parseInt(m.goalsRival) || 0) - othersSum);
    }
  }
  return 0;
};

// Bandera Vectorial SVG (se ve nítida en iPad, tablets Android y ordenadores)
const NationalityFlag = ({ nationality }) => {
  const norm = String(nationality || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

  // Venezuela (Amarillo, Azul con arco de 8 estrellas y Rojo)
  if (norm.includes('venez') || norm === 'ven' || norm === 've' || norm === 'vzla') {
    const stars = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
      const rad = (Math.PI * (22 + k * (136 / 7))) / 180;
      return {
        cx: (12 - 4.5 * Math.cos(rad)).toFixed(2),
        cy: (10.25 - 3.35 * Math.sin(rad)).toFixed(2)
      };
    });
    return (
      <svg className="w-[18px] h-[12px] rounded-[2px] shrink-0 shadow-sm ring-1 ring-white/20" viewBox="0 0 24 16" aria-label="Venezuela">
        <rect width="24" height="5.34" y="0" fill="#FFCC00" />
        <rect width="24" height="5.33" y="5.33" fill="#00247D" />
        <rect width="24" height="5.34" y="10.66" fill="#CF142B" />
        {stars.map((st, idx) => (
          <circle key={idx} cx={st.cx} cy={st.cy} r="0.62" fill="#FFFFFF" />
        ))}
      </svg>
    );
  }

  // España (por defecto si está vacío o pone España / ESP)
  if (!norm || norm.includes('espan') || norm === 'esp' || norm === 'es' || norm.includes('spain')) {
    return (
      <svg className="w-[18px] h-[12px] rounded-[2px] shrink-0 shadow-sm ring-1 ring-white/20" viewBox="0 0 24 16" aria-label="España">
        <rect width="24" height="4" y="0" fill="#C60B1E" />
        <rect width="24" height="8" y="4" fill="#FFC400" />
        <rect width="24" height="4" y="12" fill="#C60B1E" />
      </svg>
    );
  }

  return (
    <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-white/15 text-white">
      {String(nationality).trim().substring(0, 3)}
    </span>
  );
};

// --- SISTEMA CLUB MATRIZ + LETRA DE EQUIPO POR PARTIDO ---
const parseClubAndLetter = (rawName = '', rawCategory = '') => {
  let name = String(rawName || '').trim();
  let cat = String(rawCategory || '').replace(/^equipo\s+/i, '').replace(/['"“”‘’´`()]/g, '').trim().toUpperCase();

  let extractedLetter = '';

  // 1. Detectar letra final entre comillas o paréntesis: 'A', "B", (C), 'FEM'...
  const quotedMatch = name.match(/\s*['"“”‘’´`(]\s*([A-ZÑ0-9]{1,4}|FEM|FUND\.?)\s*['"“”‘’´`)]\s*$/i);
  if (quotedMatch) {
    extractedLetter = quotedMatch[1].toUpperCase();
    name = name.slice(0, quotedMatch.index).trim();
  } else {
    // 2. Detectar letra suelta A-H al final tras palabra sin puntos (ej: "RSD ALCALA B")
    const plainMatch = name.match(/^(.*[A-ZÁÉÍÓÚÜÑ]{2,})\s+(?:-\s*)?([A-H])$/i);
    if (plainMatch) {
      extractedLetter = plainMatch[2].toUpperCase();
      name = plainMatch[1].trim();
    }
  }

  return {
    baseName: name,
    letter: cat || extractedLetter
  };
};

const normalizeClubKey = (str = '') =>
  String(str || '')
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\./g, "")
    .replace(/['"“”‘’´`()-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const getMatchRivalName = (rival, match) => {
  if (!rival) return match?.rivalName || 'Rival';
  const { baseName, letter: embeddedLetter } = parseClubAndLetter(rival.name, rival.category);
  const matchLetterRaw = match?.rivalLetter !== undefined && match?.rivalLetter !== null ? String(match.rivalLetter).trim() : '';

  let finalLetter = '';
  if (matchLetterRaw === 'NONE') {
    finalLetter = '';
  } else if (matchLetterRaw !== '') {
    finalLetter = matchLetterRaw.replace(/['"“”‘’´`()]/g, '').trim().toUpperCase();
  } else {
    finalLetter = embeddedLetter;
  }

  return finalLetter ? `${baseName} '${finalLetter}'` : baseName;
};

const useImageUploader = (onBase64Ready) => {
  return (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_SIZE = 500;
        let width = img.width; let height = img.height;
        if (width > height) { if (width > MAX_SIZE) { height *= MAX_SIZE / width; width = MAX_SIZE; } } 
        else { if (height > MAX_SIZE) { width *= MAX_SIZE / height; height = MAX_SIZE; } }
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        onBase64Ready(canvas.toDataURL('image/webp', 0.8));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };
};

// ==========================================
// SISTEMA PDF ENTERPRISE PREMIUM (Vectorial jsPDF con Fotos Fundidas, Donuts, QR e Iconos)
// ==========================================

// Helper para cargar jsPDF
const loadJsPDF = async () => {
  if (window.jspdf && window.jspdf.jsPDF) return window.jspdf;
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
    script.onload = () => resolve(window.jspdf);
    script.onerror = () => reject(new Error("Error al cargar la librería jsPDF"));
    document.head.appendChild(script);
  });
};

// Generador de SVG a Base64 para Iconos en PDF
const loadIconB64 = async (iconName, color) => {
  const paths = {
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    swords: '<polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" x2="19" y1="19" y2="13"/><line x1="16" x2="20" y1="16" y2="20"/><line x1="19" x2="21" y1="21" y2="19"/><polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5"/><line x1="5" x2="9" y1="14" y2="18"/><line x1="7" x2="4" y1="17" y2="20"/><line x1="3" x2="5" y1="19" y2="21"/>',
    gitCompare: '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7"/><path d="M11 18H8a2 2 0 0 1-2-2V9"/>',
    goal: '<path d="M12 13V2l8 4-8 4"/><path d="M20.55 10.23A9 9 0 1 1 8 4.94"/><path d="M8 10a5 5 0 1 0 8.9 2.02"/>',
    calendar: '<rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M16 14h.01"/><path d="M8 18h.01"/><path d="M12 18h.01"/><path d="M16 18h.01"/>',
    mapPin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  };
  const svgStr = paths[iconName] || '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${svgStr}</svg>`;
  
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 64; canvas.height = 64;
      canvas.getContext('2d').drawImage(img, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(null);
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
};

// Generador de Gráficos "Donut"
const generateDonutBase64 = (percent, colorHex, darkMode) => {
  const canvas = document.createElement('canvas');
  canvas.width = 120; canvas.height = 120;
  const ctx = canvas.getContext('2d');
  const cx = 60, cy = 60, r = 48;
  
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI);
  ctx.strokeStyle = darkMode ? '#334155' : '#e2e8f0'; 
  ctx.lineWidth = 14; 
  ctx.stroke();
  
  if (percent > 0) {
    ctx.beginPath();
    const endAngle = (percent / 100) * 2 * Math.PI - (0.5 * Math.PI);
    ctx.arc(cx, cy, r, -0.5 * Math.PI, endAngle);
    ctx.strokeStyle = colorHex; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.stroke();
  }
  
  ctx.fillStyle = darkMode ? '#ffffff' : '#0f172a'; 
  ctx.font = 'bold 30px Helvetica';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`${percent}%`, cx, cy + 2);
  return canvas.toDataURL('image/png');
};

// Helper para cargar fuentes personalizadas (Roboto) y replicar UI
const loadCustomFonts = async (doc) => {
  const fontUrls = {
    normal: 'https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-regular-webfont.ttf',
    bold: 'https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-bold-webfont.ttf',
    bolditalic: 'https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-blackitalic-webfont.ttf'
  };
  
  for (const [weight, url] of Object.entries(fontUrls)) {
    try {
      const res = await fetch(url);
      const buffer = await res.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
      const base64 = window.btoa(binary);
      doc.addFileToVFS(`Roboto-${weight}.ttf`, base64);
      doc.addFont(`Roboto-${weight}.ttf`, "Roboto", weight);
    } catch(e) { 
      console.warn("Error cargando fuente personalizada", e); 
    }
  }
};

// Trazado universal de rectángulos redondeados en Canvas (compatible con iPad, Android y PC)
const traceRoundedRect = (ctx, x, y, w, h, r) => {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
};

// Miniatura redondeada para cabeceras interiores (sin picos blancos en las esquinas)
const loadGkPhotoBase64 = async (url, fallbackName, darkMode) => {
  return new Promise((resolve) => {
    const img = new Image();
    if (!String(url || '').startsWith('data:')) img.crossOrigin = "Anonymous";
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const width = 400; const height = 480;
      canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext('2d');

      ctx.save();
      traceRoundedRect(ctx, 0, 0, width, height, 48);
      ctx.clip();

      const imgRatio = img.width / img.height;
      const targetRatio = width / height;
      let sx = 0, sy = 0, sWidth = img.width, sHeight = img.height;

      if (imgRatio > targetRatio) {
        sWidth = img.height * targetRatio; sx = (img.width - sWidth) / 2;
      } else {
        sHeight = img.width / targetRatio; sy = Math.max(0, (img.height - sHeight) * 0.14);
      }

      ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, width, height);

      const gradient = ctx.createLinearGradient(0, height * 0.52, 0, height);
      gradient.addColorStop(0, 'rgba(0,0,0,1)');
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();

      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(null);
    const bgColor = darkMode ? '1e293b' : '272E61';
    img.src = url || `https://api.dicebear.com/7.x/initials/png?seed=${encodeURIComponent(fallbackName || 'GK')}&backgroundColor=${bgColor}`;
  });
};

// Generador de Banderas Internacionales en Alta Definición para PDFs de Torneos
const generateCountryFlagB64 = (countryRaw = '') => {
  const norm = String(countryRaw || '')
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, "")
    .trim();

  const W = 96, H = 64, R = 10;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.save();
  traceRoundedRect(ctx, 1, 1, W - 2, H - 2, R);
  ctx.clip();

  const hStripes = (c1, c2, c3, h1 = H / 3, h2 = H / 3) => {
    ctx.fillStyle = c1; ctx.fillRect(0, 0, W, h1);
    ctx.fillStyle = c2; ctx.fillRect(0, h1, W, h2);
    ctx.fillStyle = c3; ctx.fillRect(0, h1 + h2, W, H - h1 - h2);
  };
  const vStripes = (c1, c2, c3) => {
    ctx.fillStyle = c1; ctx.fillRect(0, 0, W / 3, H);
    ctx.fillStyle = c2; ctx.fillRect(W / 3, 0, W / 3, H);
    ctx.fillStyle = c3; ctx.fillRect((2 * W) / 3, 0, W / 3, H);
  };

  if (!norm || norm.includes('espan') || norm.includes('spain') || /^es(p)?\b/.test(norm)) {
    hStripes('#C60B1E', '#FFC400', '#C60B1E', H * 0.25, H * 0.5);
  } else if (norm.includes('portug') || /^pt|por\b/.test(norm)) {
    ctx.fillStyle = '#006600'; ctx.fillRect(0, 0, W * 0.4, H);
    ctx.fillStyle = '#FF0000'; ctx.fillRect(W * 0.4, 0, W * 0.6, H);
    ctx.beginPath(); ctx.arc(W * 0.4, H / 2, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#FFCC00'; ctx.fill();
  } else if (norm.includes('franc') || /^fr(a)?\b/.test(norm)) {
    vStripes('#002395', '#FFFFFF', '#ED2939');
  } else if (norm.includes('ital') || /^it(a)?\b/.test(norm)) {
    vStripes('#009246', '#FFFFFF', '#CE2B37');
  } else if (norm.includes('aleman') || norm.includes('german') || /^de|ger|ale\b/.test(norm)) {
    hStripes('#000000', '#DD0000', '#FFCE00');
  } else if (norm.includes('inglat') || norm.includes('englan') || norm.includes('reino unido') || /^en|eng|uk|gb\b/.test(norm)) {
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#CE1124';
    ctx.fillRect(W / 2 - 7, 0, 14, H);
    ctx.fillRect(0, H / 2 - 7, W, 14);
  } else if (norm.includes('paises bajos') || norm.includes('holand') || norm.includes('nether') || /^nl|ned|hol\b/.test(norm)) {
    hStripes('#AE1C28', '#FFFFFF', '#21468B');
  } else if (norm.includes('belgi') || /^be|bel\b/.test(norm)) {
    vStripes('#000000', '#FDDA24', '#EF3340');
  } else if (norm.includes('argent') || /^ar|arg\b/.test(norm)) {
    hStripes('#74ACDF', '#FFFFFF', '#74ACDF');
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#F6B40E'; ctx.fill();
  } else if (norm.includes('brasil') || norm.includes('brazil') || /^br|bra\b/.test(norm)) {
    ctx.fillStyle = '#009C3B'; ctx.fillRect(0, 0, W, H);
    ctx.beginPath();
    ctx.moveTo(W / 2, 8); ctx.lineTo(W - 10, H / 2); ctx.lineTo(W / 2, H - 8); ctx.lineTo(10, H / 2);
    ctx.closePath(); ctx.fillStyle = '#FFDF00'; ctx.fill();
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#002776'; ctx.fill();
  } else if (norm.includes('venez') || /^ve|ven\b/.test(norm)) {
    hStripes('#FFCC00', '#00247D', '#CF142B');
    for (let k = 0; k < 8; k++) {
      const rad = (Math.PI * (22 + k * (136 / 7))) / 180;
      ctx.beginPath();
      ctx.arc(W / 2 - 15 * Math.cos(rad), H * 0.62 - 10 * Math.sin(rad), 2, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF'; ctx.fill();
    }
  } else if (norm.includes('colomb') || /^co|col\b/.test(norm)) {
    hStripes('#FCD116', '#003893', '#CE1126', H * 0.5, H * 0.25);
  } else if (norm.includes('mexic') || /^mx|mex\b/.test(norm)) {
    vStripes('#006847', '#FFFFFF', '#CE1126');
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#8C6239'; ctx.fill();
  } else if (norm.includes('estados unidos') || norm.includes('eeuu') || norm.includes('usa') || /^us\b/.test(norm)) {
    for (let s = 0; s < 7; s++) {
      ctx.fillStyle = s % 2 === 0 ? '#B22234' : '#FFFFFF';
      ctx.fillRect(0, (s * H) / 7, W, H / 7 + 1);
    }
    ctx.fillStyle = '#3C3B6E'; ctx.fillRect(0, 0, W * 0.44, H * 0.54);
  } else if (norm.includes('japon') || norm.includes('japan') || /^jp|jpn\b/.test(norm)) {
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H);
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#BC002D'; ctx.fill();
  } else if (norm.includes('marruec') || norm.includes('moroc') || /^ma|mar\b/.test(norm)) {
    ctx.fillStyle = '#C1272D'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#006233'; ctx.lineWidth = 3;
    ctx.strokeRect(W / 2 - 8, H / 2 - 8, 16, 16);
  } else if (norm.includes('croac') || /^hr|cro\b/.test(norm)) {
    hStripes('#FF0000', '#FFFFFF', '#171796');
  } else if (norm.includes('urugu') || /^uy|uru\b/.test(norm)) {
    for (let s = 0; s < 9; s++) {
      ctx.fillStyle = s % 2 === 0 ? '#FFFFFF' : '#0038A8';
      ctx.fillRect(0, (s * H) / 9, W, H / 9 + 1);
    }
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W * 0.36, H * 0.55);
    ctx.beginPath(); ctx.arc(W * 0.18, H * 0.28, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#FCD116'; ctx.fill();
  } else {
    // Insignia elegante con las 3 letras si es otro país
    ctx.fillStyle = '#272E61'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(norm.substring(0, 3).toUpperCase() || 'INT', W / 2, H / 2 + 1);
  }

  ctx.restore();
  traceRoundedRect(ctx, 1, 1, W - 2, H - 2, R);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(39, 46, 97, 0.22)';
  ctx.stroke();

  return canvas.toDataURL('image/png');
};

// Resuelve automáticamente el escudo de un partido de torneo (manual subido o coincidencia en el directorio de Rivales)
const resolveTournamentMatchShieldUrl = (matchItem, rivalsList = []) => {
  if (!matchItem) return '';
  if (matchItem.shieldUrl) return matchItem.shieldUrl;
  if (matchItem.rivalId) {
    const byId = rivalsList.find(r => r.id === matchItem.rivalId);
    if (byId?.shieldUrl) return byId.shieldUrl;
  }
  const { baseName } = parseClubAndLetter(matchItem.rival || '');
  const targetKey = normalizeClubKey(baseName || matchItem.rival || '');
  if (!targetKey || targetKey.length < 3) return '';

  const found = rivalsList.find((r) => {
    if (!r.shieldUrl) return false;
    const { baseName: rBase } = parseClubAndLetter(r.name, r.category);
    const rKey = normalizeClubKey(rBase || r.name);
    return rKey && (rKey === targetKey || targetKey.includes(rKey) || rKey.includes(targetKey));
  });
  return found?.shieldUrl || '';
};

// Resuelve de forma unificada (App, Vista QR y PDF) el resultado de penaltis y quién queda eliminado tras empate
const resolveTournamentPenaltyInfo = (m) => {
  if (!m) return null;
  const hasRegScore =
    m.goalsATM !== undefined && m.goalsATM !== '-' && m.goalsATM !== '' &&
    m.goalsRival !== undefined && m.goalsRival !== '-' && m.goalsRival !== '';
  if (!hasRegScore) return null;

  const gA = parseInt(m.goalsATM, 10);
  const gR = parseInt(m.goalsRival, 10);
  if (isNaN(gA) || isNaN(gR) || gA !== gR) return null;

  const hasPenScore =
    m.penATM !== undefined && m.penATM !== '-' && m.penATM !== '' &&
    m.penRival !== undefined && m.penRival !== '-' && m.penRival !== '';
  const pA = hasPenScore ? parseInt(m.penATM, 10) : null;
  const pR = hasPenScore ? parseInt(m.penRival, 10) : null;

  let outcome = m.penOutcome || '';
  let winner = null;

  if (hasPenScore && !isNaN(pA) && !isNaN(pR) && pA !== pR) {
    winner = pA > pR ? 'ATM' : 'RIVAL';
  } else if (outcome.startsWith('ATM')) {
    winner = 'ATM';
  } else if (outcome.startsWith('RIVAL')) {
    winner = 'RIVAL';
  }

  if (!hasPenScore && !winner) return null;

  if (winner === 'ATM' && outcome.startsWith('RIVAL')) outcome = '';
  if (winner === 'RIVAL' && outcome.startsWith('ATM')) outcome = '';

  const phase = String(m.matchday || '').toLowerCase();
  const isKnockout =
    phase.includes('1/16') ||
    phase.includes('1/8') ||
    phase.includes('1/4') ||
    phase.includes('semi');
  const isFinalMatch = phase === 'final';

  if (!outcome && winner) {
    outcome = isKnockout
      ? (winner === 'ATM' ? 'ATM_ELIM' : 'RIVAL_ELIM')
      : (winner === 'ATM' ? 'ATM_WIN' : 'RIVAL_WIN');
  }

  const isAtmWin = winner === 'ATM';
  const penScoreText = hasPenScore && !isNaN(pA) && !isNaN(pR) ? `${pA} - ${pR}` : '';
  const penShortBadge = hasPenScore && !isNaN(pA) && !isNaN(pR) ? `PEN. ${pA}-${pR}` : 'PENALTIS';

  let statusText = '';
  if (outcome === 'ATM_ELIM') {
    statusText = 'GANA ATM A PENALTIS · RIVAL ELIMINADO';
  } else if (outcome === 'RIVAL_ELIM') {
    statusText = 'GANA RIVAL A PENALTIS · ATM ELIMINADO';
  } else if (outcome === 'ATM_WIN') {
    statusText = isFinalMatch ? 'GANA ATM A PENALTIS · CAMPEÓN' : 'GANA ATM A PENALTIS';
  } else if (outcome === 'RIVAL_WIN') {
    statusText = isFinalMatch ? 'GANA RIVAL A PENALTIS · SUBCAMPEÓN' : 'GANA RIVAL A PENALTIS';
  } else if (penScoreText) {
    statusText = `PENALTIS (${pA}-${pR})`;
  }

  return {
    hasPenScore: Boolean(penScoreText),
    pA,
    pR,
    winner,
    isAtmWin,
    outcome,
    penScoreText,
    penShortBadge,
    statusText
  };
};

// Retrato Editorial de Portada con Esquinas Redondeadas Perfectas + Píldora Flotante visionOS
// 1. Píldora Superior Derecha de Cabecera Interior en Cristal visionOS (Reemplaza el bloque rojo plano)
const generateHeaderGlassPillB64 = (text = 'TORNEO') => {
  const W = 360, H = 96, R = 48;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const fontStack = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

  ctx.save();
  traceRoundedRect(ctx, 4, 4, W - 8, H - 8, R);
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#E03B2B');
  bg.addColorStop(0.55, '#CB3524');
  bg.addColorStop(1, '#8F1D18');
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.clip();
  const sheen = ctx.createLinearGradient(0, 4, 0, H * 0.52);
  sheen.addColorStop(0, 'rgba(255,255,255,0.34)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W, H * 0.55);
  ctx.restore();

  traceRoundedRect(ctx, 4, 4, W - 8, H - 8, R);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.stroke();

  const label = String(text || '').toUpperCase();
  ctx.font = `italic 900 26px ${fontStack}`;
  while (ctx.measureText(label).width > W - 78 && parseInt(ctx.font.match(/\d+/)?.[0] || 20) > 17) {
    const cur = parseInt(ctx.font.match(/\d+/)[0]) - 1;
    ctx.font = `italic 900 ${cur}px ${fontStack}`;
  }
  const tw = ctx.measureText(label).width;
  const startX = (W - (tw + 26)) / 2;

  ctx.save();
  ctx.shadowColor = '#FFFFFF';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(startX + 7, H / 2, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, startX + 24, H / 2 + 1);

  return canvas.toDataURL('image/png');
};

// 2. Tarjeta Cristal Derecha para Ficha Técnica del Portero en Página 2 (Sustituye recuadro plano oscuro)
const generateIdentityStatGlassB64 = (topLabel = 'ESTADO DE FORMA', mainValue = '8.0', subText = 'Temp. 2026/27') => {
  const W = 310, H = 250, R = 36;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const fontStack = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

  ctx.save();
  traceRoundedRect(ctx, 4, 4, W - 8, H - 8, R);
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#324B9E');
  bg.addColorStop(0.5, '#21316D');
  bg.addColorStop(1, '#15204A');
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.clip();
  const glow = ctx.createRadialGradient(W / 2, 30, 8, W / 2, 50, 170);
  glow.addColorStop(0, 'rgba(56, 189, 248, 0.32)');
  glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  const sheen = ctx.createLinearGradient(0, 0, 0, H * 0.42);
  sheen.addColorStop(0, 'rgba(255,255,255,0.20)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W, H * 0.42);
  ctx.restore();

  traceRoundedRect(ctx, 4, 4, W - 8, H - 8, R);
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
  ctx.stroke();

  // Etiqueta superior
  ctx.fillStyle = '#BAE6FD';
  ctx.font = `800 18px ${fontStack}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(topLabel || '').toUpperCase(), W / 2, 42);

  // Valor central con semáforo luminoso
  const valClean = String(mainValue || '-');
  const num = parseFloat(valClean.replace(',', '.'));
  let valColor = '#34D399';
  if (!isNaN(num)) {
    if (num >= 7) valColor = '#34D399';
    else if (num >= 5) valColor = '#FBBF24';
    else valColor = '#FB7185';
  }

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = valColor;
  let vFont = 68;
  ctx.font = `italic 900 ${vFont}px ${fontStack}`;
  while (ctx.measureText(valClean).width > W - 44 && vFont > 34) {
    vFont -= 3;
    ctx.font = `italic 900 ${vFont}px ${fontStack}`;
  }
  ctx.fillText(valClean, W / 2, 124);
  ctx.restore();

  // Cápsula inferior interna
  traceRoundedRect(ctx, 24, H - 62, W - 48, 40, 20);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.stroke();

  ctx.fillStyle = '#F1F5F9';
  ctx.font = `800 18px ${fontStack}`;
  let subStr = String(subText || '');
  while (ctx.measureText(subStr).width > W - 68 && subStr.length > 4) {
    subStr = subStr.slice(0, -1);
  }
  ctx.fillText(subStr, W / 2, H - 41);

  return canvas.toDataURL('image/png');
};

// 3. Insignia Trofeo / Podio visionOS para Clasificación Final de Torneo (Oro 1º, Plata 2º, Bronce 3º)
const generateTournamentRankBadgeB64 = (rawPos = '') => {
  const W = 500, H = 164, R = 34;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const fontStack = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

  const clean = String(rawPos || '-').trim();
  const low = clean.toLowerCase();

  let theme = {
    g1: '#2563EB', g2: '#1D3578', g3: '#152252',
    border: 'rgba(125, 211, 252, 0.75)',
    orbBg: 'rgba(56, 189, 248, 0.22)',
    accent: '#7DD3FC',
    title: clean.toUpperCase() || 'PARTICIPANTE',
    medalText: '★'
  };

  const isFirst = (low.includes('campe') && !low.includes('sub')) || /^1(\s|$|º|°|er|ro)/i.test(clean) || low.includes('primer');
  const isSecond = low.includes('subcampe') || /^2(\s|$|º|°|do)/i.test(clean) || low.includes('segund') || low === 'plata';
  const isThird = /^3(\s|$|º|°|er|ro)/i.test(clean) || low.includes('tercer') || low === 'bronce';

  if (isFirst) {
    theme = {
      g1: '#F59E0B', g2: '#B45309', g3: '#78350F',
      border: 'rgba(253, 230, 138, 0.92)',
      orbBg: 'rgba(254, 243, 199, 0.24)',
      accent: '#FDE68A',
      title: clean.length <= 3 ? `${clean.toUpperCase()} · CAMPEÓN` : clean.toUpperCase(),
      medalText: '1º'
    };
  } else if (isSecond) {
    theme = {
      g1: '#64748B', g2: '#334155', g3: '#1E293B',
      border: 'rgba(226, 232, 240, 0.90)',
      orbBg: 'rgba(241, 245, 249, 0.22)',
      accent: '#F1F5F9',
      title: clean.length <= 3 ? `${clean.toUpperCase()} · SUBCAMPEÓN` : clean.toUpperCase(),
      medalText: '2º'
    };
  } else if (isThird) {
    theme = {
      g1: '#D97706', g2: '#9A3412', g3: '#5C220B',
      border: 'rgba(254, 215, 170, 0.85)',
      orbBg: 'rgba(255, 237, 213, 0.22)',
      accent: '#FED7AA',
      title: clean.length <= 3 ? `${clean.toUpperCase()} · PODIO` : clean.toUpperCase(),
      medalText: '3º'
    };
  }

  ctx.save();
  traceRoundedRect(ctx, 4, 4, W - 8, H - 8, R);
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, theme.g1);
  bg.addColorStop(0.55, theme.g2);
  bg.addColorStop(1, theme.g3);
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.clip();
  const sheen = ctx.createLinearGradient(0, 0, 0, H * 0.5);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W, H * 0.5);
  ctx.restore();

  traceRoundedRect(ctx, 4, 4, W - 8, H - 8, R);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = theme.border;
  ctx.stroke();

  // Medallón izquierdo con brillo metálico
  const cx = 74, cy = H / 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.fillStyle = theme.orbBg;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = theme.border;
  ctx.stroke();

  // Cinta superior decorativa de medalla
  ctx.fillStyle = '#CB3524';
  ctx.fillRect(cx - 14, cy - 44, 14, 12);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(cx, cy - 44, 14, 12);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `italic 900 34px ${fontStack}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(theme.medalText, cx, cy + 5);

  // Textos derecha
  const tx = 138;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = theme.accent;
  ctx.font = `800 18px ${fontStack}`;
  ctx.fillText('CLASIFICACIÓN FINAL', tx, 58);

  ctx.fillStyle = '#FFFFFF';
  let tSize = 36;
  ctx.font = `italic 900 ${tSize}px ${fontStack}`;
  while (ctx.measureText(theme.title).width > W - tx - 26 && tSize > 21) {
    tSize -= 2;
    ctx.font = `italic 900 ${tSize}px ${fontStack}`;
  }
  ctx.fillText(theme.title, tx, 114);

  return canvas.toDataURL('image/png');
};

const generateCoverPortraitCardB64 = async (url, fallbackName, badgeLabel = 'FORMA', badgeValue = '5.0/10', widthMm = 140, heightMm = 146) => {
  const loadSafeImg = (src) => new Promise((res) => {
    if (!src) return res(null);
    const im = new Image();
    if (!String(src).startsWith('data:')) im.crossOrigin = 'Anonymous';
    im.onload = () => {
      try {
        const t = document.createElement('canvas');
        t.width = 1; t.height = 1;
        t.getContext('2d').drawImage(im, 0, 0, 1, 1);
        t.toDataURL('image/png');
        res(im);
      } catch (e) { res(null); }
    };
    im.onerror = () => res(null);
    im.src = src;
  });

  const playerImg = await loadSafeImg(
    url || `https://api.dicebear.com/7.x/initials/png?seed=${encodeURIComponent(fallbackName || 'GK')}&backgroundColor=272E61`
  );

  const scale = 6; // Alta definición (6px por mm)
  const W = Math.round(widthMm * scale);
  const H = Math.round(heightMm * scale);
  const R = Math.round(10 * scale); // Curva squircle visionOS de 10mm
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const fontStack = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

  // 1. Recorte maestro redondeado (elimina al 100% cualquier esquina cuadrada)
  ctx.save();
  traceRoundedRect(ctx, 3, 3, W - 6, H - 6, R);
  ctx.clip();

  // Fondo estudio azul corporativo para fotos sin fondo
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, '#2E4996');
  bgGrad.addColorStop(0.55, '#223572');
  bgGrad.addColorStop(1, '#1A234E');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Fotografía del portero encuadrada
  if (playerImg && playerImg.width && playerImg.height) {
    const imgRatio = playerImg.width / playerImg.height;
    const cardRatio = W / H;
    let sx = 0, sy = 0, sw = playerImg.width, sh = playerImg.height;
    if (imgRatio > cardRatio) {
      sw = playerImg.height * cardRatio;
      sx = (playerImg.width - sw) / 2;
    } else {
      sh = playerImg.width / cardRatio;
      sy = Math.max(0, (playerImg.height - sh) * 0.12);
    }
    ctx.drawImage(playerImg, sx, sy, sw, sh, 0, 0, W, H);
  }

  // Fundido inferior elegante hacia el azul noche de la portada
  const bottomFade = ctx.createLinearGradient(0, H * 0.56, 0, H);
  bottomFade.addColorStop(0, 'rgba(26, 35, 78, 0)');
  bottomFade.addColorStop(0.65, 'rgba(26, 35, 78, 0.55)');
  bottomFade.addColorStop(1, 'rgba(26, 35, 78, 0.96)');
  ctx.fillStyle = bottomFade;
  ctx.fillRect(0, H * 0.56, W, H * 0.44);

  // Sombra interior sutil en el borde para integrar fondos blancos
  traceRoundedRect(ctx, 3, 3, W - 6, H - 6, R);
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(24, 34, 75, 0.16)';
  ctx.stroke();

  // 2. PÍLDORA FLOTANTE VISION OS (Cristal Azul Noche + Orbe Luminoso)
  const rawVal = String(badgeValue || '-').trim();
  const hasSlash10 = rawVal.includes('/10');
  const mainVal = hasSlash10 ? rawVal.split('/')[0].trim() : rawVal;
  const numScore = parseFloat(mainVal.replace(',', '.'));

  // Semáforo inteligente según nota/forma
  let dotHex = '#38BDF8';
  let dotRgba = 'rgba(56, 189, 248, 0.24)';
  if (!isNaN(numScore)) {
    if (numScore >= 7.0) { dotHex = '#34D399'; dotRgba = 'rgba(52, 211, 153, 0.24)'; }
    else if (numScore >= 5.0) { dotHex = '#FBBF24'; dotRgba = 'rgba(251, 191, 36, 0.24)'; }
    else { dotHex = '#FB7185'; dotRgba = 'rgba(251, 113, 133, 0.25)'; }
  } else if (/excep|alt/i.test(mainVal)) {
    dotHex = '#34D399'; dotRgba = 'rgba(52, 211, 153, 0.24)';
  }

  ctx.font = `italic 900 32px ${fontStack}`;
  const mainW = ctx.measureText(mainVal).width;
  ctx.font = `800 17px ${fontStack}`;
  const sufW = hasSlash10 ? ctx.measureText('/10').width + 4 : 0;
  ctx.font = `800 14px ${fontStack}`;
  const lblW = ctx.measureText(String(badgeLabel || '').toUpperCase()).width;

  const pillH = 84;
  const pillW = Math.max(214, Math.round(96 + Math.max(mainW + sufW, lblW) + 26));
  const px = W - pillW - 34;
  const py = 34;

  // Sombra flotante de la píldora sobre la foto
  ctx.save();
  ctx.shadowColor = 'rgba(10, 16, 41, 0.42)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  traceRoundedRect(ctx, px, py, pillW, pillH, pillH / 2);
  const pillGrad = ctx.createLinearGradient(px, py, px + pillW, py + pillH);
  pillGrad.addColorStop(0, 'rgba(30, 44, 98, 0.90)');
  pillGrad.addColorStop(0.55, 'rgba(21, 31, 70, 0.93)');
  pillGrad.addColorStop(1, 'rgba(15, 22, 52, 0.95)');
  ctx.fillStyle = pillGrad;
  ctx.fill();
  ctx.restore();

  // Brillo especular superior de cristal en la píldora
  ctx.save();
  traceRoundedRect(ctx, px, py, pillW, pillH, pillH / 2);
  ctx.clip();
  const topSheen = ctx.createLinearGradient(0, py, 0, py + pillH * 0.55);
  topSheen.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
  topSheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = topSheen;
  ctx.fillRect(px, py, pillW, pillH * 0.55);
  ctx.restore();

  // Borde cristal nítido de la píldora
  traceRoundedRect(ctx, px, py, pillW, pillH, pillH / 2);
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.stroke();

  // Orbe luminoso izquierdo dentro de la píldora
  const orbX = px + 42;
  const orbY = py + pillH / 2;
  ctx.beginPath();
  ctx.arc(orbX, orbY, 24, 0, Math.PI * 2);
  ctx.fillStyle = dotRgba;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = dotHex;
  ctx.stroke();

  ctx.save();
  ctx.shadowColor = dotHex;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(orbX, orbY, 8.5, 0, Math.PI * 2);
  ctx.fillStyle = dotHex;
  ctx.fill();
  ctx.restore();

  // Etiqueta superior y valor principal dentro de la píldora
  const textX = px + 78;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#BAE6FD';
  ctx.font = `800 13.5px ${fontStack}`;
  ctx.fillText(String(badgeLabel || 'FORMA').toUpperCase(), textX, py + 31);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `italic 900 31px ${fontStack}`;
  ctx.fillText(mainVal, textX, py + 63);

  if (hasSlash10) {
    ctx.fillStyle = 'rgba(186, 230, 253, 0.78)';
    ctx.font = `800 17px ${fontStack}`;
    ctx.fillText('/10', textX + mainW + 4, py + 62);
  }

  ctx.restore();

  // 3. Marco exterior visionOS de cristal con brillo diagonal
  traceRoundedRect(ctx, 3, 3, W - 6, H - 6, R);
  const rimGrad = ctx.createLinearGradient(0, 0, W, H);
  rimGrad.addColorStop(0, 'rgba(125, 211, 252, 0.85)');
  rimGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.55)');
  rimGrad.addColorStop(1, 'rgba(56, 189, 248, 0.40)');
  ctx.lineWidth = 4;
  ctx.strokeStyle = rimGrad;
  ctx.stroke();

  return canvas.toDataURL('image/png');
};

// ==========================================
// EXPORTADOR FICHA OFICIAL Y PLAN DE PARTIDO VISION OS (DESDE PERFIL DEL PORTERO)
// ==========================================
const exportarPDFVectorial = async (gk, matches, rivals, activeSeason, showNotification, darkMode) => {
  try {
    if (showNotification) showNotification("Generando Ficha y Plan de Partido visionOS...", "success");
    const jspdfModule = await loadJsPDF();
    const doc = new jspdfModule.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    await loadCustomFonts(doc);

    const safeImgLoad = (url) => new Promise((resolve) => {
      if (!url) return resolve(null);
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          canvas.getContext('2d').drawImage(img, 0, 0);
          resolve(canvas.toDataURL('image/png'));
        } catch (e) { resolve(null); }
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });

    const todayStr = getLocalTodayStr();
    const st = computeGkFullTrimestralStats(gk, matches, todayStr);
    const radarB64 = generateRadarChartBase64(gk.skills, gk.name);

    // Próximo partido real (no disputado aún)
    const nextMatchPdf = [...matches]
      .filter(m => m.goalkeeperIds?.includes(gk.id) && !isMatchPlayed(m, todayStr))
      .sort((a, b) => new Date(a.date) - new Date(b.date))[0] || null;
    const rivalPdf = nextMatchPdf ? rivals.find(r => r.id === nextMatchPdf.rivalId) : null;

    const [photoB64, atmShieldB64, rivalShieldB64, iShield, iSwords, iTarget, iGoal, iCalendar] = await Promise.all([
      loadGkPhotoBase64(gk.photoUrl, gk.name, false),
      safeImgLoad(ESCUDO_ATM_URL),
      safeImgLoad(rivalPdf?.shieldUrl),
      loadIconB64('shield', '#CB3524'),
      loadIconB64('swords', '#10b981'),
      loadIconB64('target', '#0284c7'),
      loadIconB64('goal', '#d97706'),
      loadIconB64('calendar', '#272E61')
    ]);

    const W = 210, H = 297;
    const navy = [39, 46, 97];
    const royal = [35, 65, 148];
    const redAtm = [203, 53, 36];
    const bgLight = [242, 245, 252];
    const textDark = [24, 34, 75];
    const textMuted = [100, 116, 139];
    const borderSoft = [219, 228, 243];

    const seasonLabel = activeSeason || '2026/27';
    const parsedBirth = parseInt(gk.birthYear);
    const computedAge = (!isNaN(parsedBirth) && parsedBirth > 1950) ? (new Date().getFullYear() - parsedBirth) : (gk.age || '--');
    const formVal = Number(parseFloat(gk.form || 5.0)).toFixed(1);

    const drawInteriorHeader = (sectionSub, pageNum) => {
      doc.setFillColor(...bgLight);
      doc.rect(0, 0, W, H, 'F');

      doc.setFillColor(...navy);
      doc.rect(0, 0, W, 28, 'F');
      doc.setFillColor(...redAtm);
      doc.rect(0, 0, W, 2.2, 'F');

      doc.setFillColor(255, 255, 255);
      doc.roundedRect(14, 6, 16, 16, 3.5, 3.5, 'F');
      if (atmShieldB64) doc.addImage(atmShieldB64, 'PNG', 16, 8, 12, 12);

      const hdrTitle = `PLAN DE PARTIDO · ${gk.name.toUpperCase()}`;
      let hdrSize = 13.5;
      doc.setFont("Roboto", "bolditalic");
      doc.setFontSize(hdrSize);
      while (doc.getTextWidth(hdrTitle) > 116 && hdrSize > 9.5) {
        hdrSize -= 0.5;
        doc.setFontSize(hdrSize);
      }
      doc.setTextColor(255, 255, 255);
      doc.text(hdrTitle, 34, 14);

      doc.setFont("Roboto", "bold");
      doc.setFontSize(7.8);
      doc.setTextColor(186, 230, 253);
      doc.text(`${sectionSub.toUpperCase()}  •  ${gk.team || 'ACADEMIA'}  •  TEMP. ${seasonLabel}`, 34, 20);

      const hdrPillPlan = generateHeaderGlassPillB64(`TEMP. ${seasonLabel}`);
      doc.addImage(hdrPillPlan, 'PNG', W - 56, 8, 42, 11.5);

      doc.setDrawColor(...borderSoft);
      doc.setLineWidth(0.3);
      doc.line(14, H - 12, W - 14, H - 12);
      doc.setTextColor(...textMuted);
      doc.setFontSize(7);
      doc.setFont("Roboto", "bold");
      doc.text("CLUB ATLÉTICO DE MADRID · DEPARTAMENTO DE PORTEROS · PLAN DE PARTIDO OFICIAL", 14, H - 7.5);
      doc.text(`PÁG. ${pageNum}`, W - 14, H - 7.5, { align: 'right' });
    };

    // =========================================================
    // PÁGINA 1: PORTADA VISION OS CON PRÓXIMO ENFRENTAMIENTO
    // =========================================================
    doc.setFillColor(26, 35, 78);
    doc.rect(0, 0, W, H, 'F');
    doc.setFillColor(39, 46, 97);
    doc.triangle(0, 0, W, 0, 0, 145, 'F');
    doc.setFillColor(...redAtm);
    doc.rect(0, 0, W, 4, 'F');

    doc.setTextColor(34, 48, 102);
    doc.setFont("Roboto", "bolditalic");
    doc.setFontSize(230);
    doc.text(String(gk.number || '1'), W - 16, 175, { align: 'right' });

    // Insignia Doble Corporativa Superior
    const tagL = "PLAN PARTIDO";
    const tagR = `TEMPORADA ${seasonLabel}`;
    doc.setFont("Roboto", "bolditalic");
    doc.setFontSize(10);
    const lW = doc.getTextWidth(tagL) + 12;
    doc.setFontSize(10.5);
    const rW = doc.getTextWidth(tagR) + 14;

    doc.setFillColor(...redAtm);
    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(0.45);
    doc.roundedRect(16, 17, lW + rW, 14, 4.5, 4.5, 'FD');
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(16.6, 17.6, lW, 12.8, 4, 4, 'F');

    doc.setTextColor(...navy);
    doc.setFontSize(9.8);
    doc.text(tagL, 16.6 + lW / 2, 25.4, { align: 'center' });
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10.2);
    doc.text(tagR, 16.6 + lW + rW / 2 - 0.3, 25.5, { align: 'center' });

    doc.setFillColor(255, 255, 255);
    doc.roundedRect(W - 38, 13, 22, 22, 5, 5, 'F');
    if (atmShieldB64) doc.addImage(atmShieldB64, 'PNG', W - 35.5, 15.5, 17, 17);

    // Retrato Estudio (ajustado según si hay tarjeta de Próximo Partido debajo)
    const polY = 39;
    const polH = nextMatchPdf ? 114 : 146;
    const polW = nextMatchPdf ? 114 : 140;
    const polX = (W - polW) / 2;

    const planCoverCardB64 = await generateCoverPortraitCardB64(
      gk.photoUrl,
      gk.name,
      "FORMA",
      `${formVal}/10`,
      polW,
      polH
    );
    if (planCoverCardB64) {
      doc.addImage(planCoverCardB64, 'PNG', polX, polY, polW, polH);
    }

    const titleBaseY = polY + polH + 12;
    if (typeof doc.setCharSpace === 'function') doc.setCharSpace(0);
    doc.setTextColor(251, 191, 36);
    doc.setFont("Roboto", "bolditalic");
    doc.setFontSize(11.5);
    doc.text("FICHA OFICIAL E INFORME INDIVIDUAL DE COMPETICIÓN", W / 2, titleBaseY, { align: 'center' });

    const coverName = `${gk.number ? `#${gk.number} ` : ''}${gk.name.toUpperCase()}`;
    let cSize = 28;
    doc.setFontSize(cSize);
    while (doc.getTextWidth(coverName) > 176 && cSize > 16) {
      cSize -= 1;
      doc.setFontSize(cSize);
    }
    doc.setTextColor(255, 255, 255);
    doc.text(coverName, W / 2, titleBaseY + 12.5, { align: 'center' });

    const subText = `${(gk.team || 'CANTERA ATM').toUpperCase()}  •  ${(gk.league || 'COMPETICIÓN OFICIAL').toUpperCase()}`;
    doc.setFont("Roboto", "bold");
    doc.setFontSize(8.5);
    const sW = Math.min(180, doc.getTextWidth(subText) + 14);
    doc.setFillColor(...redAtm);
    doc.roundedRect((W - sW) / 2, titleBaseY + 18, sW, 8.5, 4, 4, 'F');
    doc.setTextColor(255, 255, 255);
    doc.text(subText, W / 2, titleBaseY + 23.5, { align: 'center' });

    // Tarjeta Inferior: Próximo Partido con Medallones Perla (o 5 KPIs si no hay próximo partido)
    if (nextMatchPdf) {
      const mBoxY = 200;
      doc.setFillColor(30, 44, 96);
      doc.setDrawColor(125, 211, 252);
      doc.setLineWidth(0.4);
      doc.roundedRect(16, mBoxY, W - 32, 74, 5.5, 5.5, 'FD');

      doc.setFillColor(255, 255, 255);
      doc.roundedRect(24, mBoxY + 5, W - 48, 8, 4, 4, 'F');
      doc.setTextColor(...navy);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(7.5);
      const lgStr = `PRÓXIMO ENCUENTRO  •  ${(nextMatchPdf.league || 'LIGA').toUpperCase()}  •  JORNADA ${nextMatchPdf.matchday || '-'}`;
      doc.text(lgStr, W / 2, mBoxY + 10.3, { align: 'center', maxWidth: W - 54 });

      doc.setTextColor(186, 230, 253);
      doc.setFontSize(8);
      doc.text(`${(nextMatchPdf.field || 'CAMPO POR DEFINIR').toUpperCase()}   •   ${formatDate(nextMatchPdf.date)}`, W / 2, mBoxY + 20, { align: 'center', maxWidth: W - 44 });

      // Escudo Atleti en Medallón Perla
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(38, mBoxY + 25, 26, 26, 5, 5, 'F');
      if (atmShieldB64) doc.addImage(atmShieldB64, 'PNG', 41, mBoxY + 28, 20, 20);
      doc.setTextColor(255, 255, 255);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(8.5);
      doc.text((nextMatchPdf.myTeam || 'ATLETI').toUpperCase(), 51, mBoxY + 57.5, { align: 'center', maxWidth: 48 });

      // Cápsula Central Hora
      doc.setFillColor(20, 30, 68);
      doc.setDrawColor(148, 163, 184);
      doc.roundedRect(W / 2 - 21, mBoxY + 29, 42, 16, 4.5, 4.5, 'FD');
      doc.setTextColor(255, 255, 255);
      doc.setFont("Roboto", "bolditalic");
      doc.setFontSize(17);
      doc.text(nextMatchPdf.time || '--:--', W / 2, mBoxY + 39.5, { align: 'center' });
      doc.setTextColor(125, 211, 252);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(6.8);
      doc.text("HORA OFICIAL", W / 2, mBoxY + 50.5, { align: 'center' });

      // Escudo Rival en Medallón Perla (garantiza visibilidad de escudos negros)
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(W - 64, mBoxY + 25, 26, 26, 5, 5, 'F');
      if (rivalShieldB64) {
        doc.addImage(rivalShieldB64, 'PNG', W - 61, mBoxY + 28, 20, 20);
      } else {
        doc.setTextColor(...navy);
        doc.setFont("Roboto", "bolditalic");
        doc.setFontSize(11);
        doc.text("VS", W - 51, mBoxY + 40, { align: 'center' });
      }
      doc.setTextColor(255, 255, 255);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(8);
      doc.text(getMatchRivalName(rivalPdf, nextMatchPdf).toUpperCase(), W - 51, mBoxY + 57.5, { align: 'center', maxWidth: 52 });

      // Racha Rival al pie de la tarjeta
      if (Array.isArray(nextMatchPdf.streak) && nextMatchPdf.streak.length > 0) {
        doc.setTextColor(148, 163, 184);
        doc.setFontSize(6.8);
        doc.text("RACHA RIVAL:", W / 2 - 20, mBoxY + 68.5, { align: 'right' });
        let sx = W / 2 - 15;
        nextMatchPdf.streak.slice(0, 5).forEach((res) => {
          if (res === 'V') doc.setFillColor(16, 185, 129);
          else if (res === 'E') doc.setFillColor(14, 165, 233);
          else doc.setFillColor(...redAtm);
          doc.circle(sx, mBoxY + 67.2, 3, 'F');
          doc.setTextColor(255, 255, 255);
          doc.setFontSize(6.5);
          doc.text(res, sx, mBoxY + 68.2, { align: 'center' });
          sx += 7.5;
        });
      }
    } else {
      doc.setFillColor(30, 44, 96);
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.35);
      doc.roundedRect(16, 239, W - 32, 34, 5, 5, 'FD');
      const kpis = [
        { l: 'MINUTOS', v: String(st.minutes), c: [56, 189, 248] },
        { l: 'PARTIDOS (TIT)', v: `${st.played} (${st.starts})`, c: [255, 255, 255] },
        { l: 'SUPLENCIAS', v: String(st.subs), c: [196, 181, 253] },
        { l: 'PORTERÍAS A 0', v: String(st.cleanSheets), c: [52, 211, 153] },
        { l: 'GOLES ENC.', v: String(st.goalsConceded), c: [252, 165, 165] }
      ];
      const cW = (W - 32) / 5;
      kpis.forEach((k, idx) => {
        const kx = 16 + idx * cW + cW / 2;
        if (idx > 0) { doc.setDrawColor(71, 85, 135); doc.line(16 + idx * cW, 245, 16 + idx * cW, 267); }
        doc.setTextColor(...k.c);
        doc.setFont("Roboto", "bolditalic");
        doc.setFontSize(17);
        doc.text(k.v, kx, 255, { align: 'center' });
        doc.setTextColor(203, 213, 225);
        doc.setFont("Roboto", "bold");
        doc.setFontSize(6.8);
        doc.text(k.l, kx, 264, { align: 'center' });
      });
    }

    doc.setTextColor(148, 163, 184);
    doc.setFont("Roboto", "bold");
    doc.setFontSize(7.5);
    doc.text("DEPARTAMENTO DE PORTEROS  •  CLUB ATLÉTICO DE MADRID", W / 2, 286, { align: 'center' });

    // =========================================================
    // PÁGINA 2: CABECERA OFICIAL + DONUTS EN VIVO + TELARAÑA
    // =========================================================
    doc.addPage();
    drawInteriorHeader("Estadísticas en Tiempo Real y Telaraña Técnica", 2);

    doc.setFillColor(...navy);
    doc.roundedRect(14, 34, W - 28, 37, 4.5, 4.5, 'F');
    doc.setFillColor(51, 88, 158);
    doc.roundedRect(18, 37.5, 25, 30, 3, 3, 'F');
    if (photoB64) doc.addImage(photoB64, 'PNG', 18, 37.5, 25, 30);

    doc.setTextColor(125, 211, 252);
    doc.setFont("Roboto", "bold");
    doc.setFontSize(7.5);
    doc.text("FICHA TÉCNICA OFICIAL DEL PORTERO", 48, 42.5);
    doc.setTextColor(255, 255, 255);
    doc.setFont("Roboto", "bolditalic");
    doc.setFontSize(16.5);
    doc.text(`${gk.number ? `#${gk.number} · ` : ''}${gk.name.toUpperCase()}`, 48, 50.8);
    doc.setFont("Roboto", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(226, 232, 240);
    doc.text(`${gk.team || 'Academia'}  |  ${gk.league || 'Liga'} ${gk.group ? `(${gk.group})` : ''}`, 48, 57.2);
    doc.setFontSize(8);
    doc.setTextColor(186, 230, 253);
    doc.text(`Nac.: ${(gk.nationality || 'España').toUpperCase()}   •   Edad: ${computedAge} años (${gk.birthYear || '--'})   •   Pie: ${gk.foot || 'Derecho'}   •   Mano: ${gk.hand || 'Derecha'}`, 48, 64.5);

    const idGlassPlan = generateIdentityStatGlassB64(
      "ESTADO DE FORMA",
      formVal,
      `Conv: ${st.callUps}/${st.teamMatches} (${st.callUpsPercent}%)`
    );
    doc.addImage(idGlassPlan, 'PNG', W - 55, 37, 37, 31);

    doc.setFillColor(...redAtm);
    doc.roundedRect(14, 76, 3.5, 6.5, 1, 1, 'F');
    doc.setTextColor(...textDark);
    doc.setFont("Roboto", "bold");
    doc.setFontSize(11);
    doc.text("ESTADÍSTICAS GLOBALES DE TEMPORADA (SINCRONIZADAS DEL CALENDARIO)", 20, 81);

    const drawDonutCard = (x, y, title, val, sub, hexColor, pct) => {
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...borderSoft);
      doc.setLineWidth(0.4);
      doc.roundedRect(x, y, 57.3, 27.5, 3.5, 3.5, 'FD');
      doc.setTextColor(...textMuted);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(7.3);
      doc.text(title.toUpperCase(), x + 4.5, y + 7.2);
      doc.setTextColor(...textDark);
      doc.setFont("Roboto", "bolditalic");
      doc.setFontSize(17);
      doc.text(String(val), x + 4.5, y + 17.5);
      doc.setTextColor(...textMuted);
      doc.setFont("Roboto", "normal");
      doc.setFontSize(6.8);
      doc.text(sub, x + 4.5, y + 24);
      const donutImg = generateDonutBase64(pct, hexColor, false);
      doc.addImage(donutImg, 'PNG', x + 37.5, y + 8, 16, 16);
    };

    drawDonutCard(14, 85, "Minutos Jugados", st.minutes, `de ${st.teamMinutes} min. equipo`, "#0284c7", st.minsPercent);
    drawDonutCard(76.3, 85, "Partidos Titular", st.starts, `${st.starts} de ${st.teamMatches} part.`, "#4f46e5", st.startsPercent);
    drawDonutCard(138.6, 85, "Suplencias", st.subs, `${st.subs} de ${st.teamMatches} part.`, "#7c3aed", st.subsPercent);

    drawDonutCard(14, 115.5, "Porterías a Cero", st.cleanSheets, `${st.cleanSheets} en ${st.played} jugados`, "#10b981", st.cleanSheetsPercent);
    drawDonutCard(76.3, 115.5, "Goles Encajados", st.goalsConceded, `Promedio: ${st.avgGoals} g/p`, "#CB3524", st.goalsPercent);
    drawDonutCard(138.6, 115.5, "Penaltis Parados", `${st.penaltiesSaved}/${st.penaltiesFaced}`, "Efectividad penaltis", "#0891b2", st.penaltiesPercent);

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...borderSoft);
    doc.roundedRect(14, 146.5, W - 28, 11.5, 3, 3, 'FD');
    doc.setFont("Roboto", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...navy);
    doc.text(
      `PARTICIPACIÓN GLOBAL:   Convocatorias: ${st.callUps}/${st.teamMatches} (${st.callUpsPercent}%)    •    Partidos Disputados: ${st.played}/${st.teamMatches} (${st.playedPercent}%)    •    Cuota de Minutos: ${st.minsPercent}%`,
      W / 2,
      153.8,
      { align: 'center' }
    );

    // Telaraña Técnica + Desglose sin solapamientos
    doc.setFillColor(...royal);
    doc.roundedRect(14, 163.5, 3.5, 6.5, 1, 1, 'F');
    doc.setTextColor(...textDark);
    doc.setFont("Roboto", "bold");
    doc.setFontSize(11);
    doc.text("TELARAÑA DE ATRIBUTOS TÉCNICOS Y PERFIL DEL PORTERO", 20, 168.5);

    const radarBoxY = 173, radarBoxH = 102;
    if (radarB64) doc.addImage(radarB64, 'PNG', 14, radarBoxY, 108, radarBoxH);

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...borderSoft);
    doc.roundedRect(126, radarBoxY, 70, radarBoxH, 4, 4, 'FD');
    doc.setTextColor(...navy);
    doc.setFont("Roboto", "bold");
    doc.setFontSize(8.5);
    doc.text("DESGLOSE DE ATRIBUTOS", 132, radarBoxY + 8.5);
    doc.line(132, radarBoxY + 11, 190, radarBoxY + 11);

    const skillsArr = ((Array.isArray(gk.skills) && gk.skills.length > 0) ? gk.skills : DUMMY_GOALKEEPER.skills).slice(0, 8);
    const hasInitPdf = Array.isArray(gk.initialSkills) && gk.initialSkills.length > 0;
    const totalSk = skillsArr.length;
    const stepSkY = totalSk <= 5 ? 12.2 : (62 / totalSk);
    const barH = totalSk <= 6 ? 2.9 : 2.2;
    const fontSk = totalSk <= 6 ? 7.6 : 6.8;
    let skY = radarBoxY + (totalSk <= 5 ? 18.5 : 16.5);
    let sumInit = 0, countInit = 0;

    skillsArr.forEach((sk, idx) => {
      const val = Math.max(0, Math.min(100, Number(sk.A) || 0));
      const initVal = hasInitPdf ? resolveInitialSkillValue(sk, idx, gk.initialSkills) : null;
      if (initVal !== null) { sumInit += initVal; countInit += 1; }
      const diff = initVal !== null ? (val - initVal) : 0;

      doc.setTextColor(...textDark);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(fontSk);
      const cleanSubj = doc.splitTextToSize(String(sk.subject || '').toUpperCase(), 35)[0] || '';
      doc.text(cleanSubj, 132, skY);

      if (initVal !== null && diff !== 0) {
        doc.setTextColor(diff > 0 ? 16 : 203, diff > 0 ? 185 : 53, diff > 0 ? 129 : 36);
        doc.setFont("Roboto", "bolditalic");
        doc.setFontSize(fontSk - 0.3);
        doc.text(`${initVal} → ${val} (${diff > 0 ? `+${diff}` : diff})`, 190, skY, { align: 'right' });
      } else {
        doc.setTextColor(...royal);
        doc.setFont("Roboto", "bolditalic");
        doc.setFontSize(fontSk);
        doc.text(`${val}/100`, 190, skY, { align: 'right' });
      }

      doc.setFillColor(226, 232, 240);
      doc.roundedRect(132, skY + 1.5, 58, barH, 1.1, 1.1, 'F');
      if (val > 0) {
        doc.setFillColor(val >= 80 ? 16 : 39, val >= 80 ? 185 : 46, val >= 80 ? 129 : 97);
        doc.roundedRect(132, skY + 1.5, (58 * val) / 100, barH, 1.1, 1.1, 'F');
      }
      // Marcador vertical ámbar indicando dónde estaba en la Foto Inicial
      if (initVal !== null && initVal > 0 && initVal !== val) {
        const markerX = 132 + (58 * initVal) / 100;
        doc.setFillColor(245, 158, 11);
        doc.rect(markerX - 0.45, skY + 1.0, 0.9, barH + 1.0, 'F');
      }
      skY += stepSkY;
    });

    doc.setDrawColor(...borderSoft);
    doc.line(132, radarBoxY + 81.5, 190, radarBoxY + 81.5);
    const avgSkill = Math.round(skillsArr.reduce((acc, s) => acc + (Number(s.A) || 0), 0) / (skillsArr.length || 1));
    const avgInit = countInit > 0 ? Math.round(sumInit / countInit) : null;
    const avgDiff = avgInit !== null ? (avgSkill - avgInit) : 0;

    doc.setFillColor(...navy);
    doc.roundedRect(132, radarBoxY + 85.5, 58, 11, 3, 3, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont("Roboto", "bold");
    doc.setFontSize(7.4);
    const mediaTxt = (avgInit !== null && avgDiff !== 0)
      ? `MEDIA: ${avgInit} → ${avgSkill}/100 (${avgDiff > 0 ? `+${avgDiff}` : avgDiff})`
      : `MEDIA TÉCNICA GLOBAL: ${avgSkill}/100`;
    doc.text(mediaTxt, 161, radarBoxY + 92.3, { align: 'center' });

    // =========================================================
    // PÁGINA 3: PLAN DE PARTIDO INDIVIDUAL & DECISIÓN TÉCNICA
    // =========================================================
    doc.addPage();
    drawInteriorHeader("Directrices Individuales de Plan de Partido", 3);

    let y3 = 36;
    doc.setFillColor(...redAtm);
    doc.roundedRect(14, y3, 3.5, 6.5, 1, 1, 'F');
    doc.setTextColor(...textDark);
    doc.setFont("Roboto", "bold");
    doc.setFontSize(11);
    doc.text("PLAN DE PARTIDO INDIVIDUAL · DIRECTRICES TÁCTICAS", 20, y3 + 5);
    y3 += 11;

    const planCards = [
      { t: "OBJETIVO DEFENSIVO", v: gk.matchPlan?.defensive || 'Sin directriz específica registrada.', ic: iShield, ac: redAtm },
      { t: "OBJETIVO OFENSIVO", v: gk.matchPlan?.offensive || 'Sin directriz específica registrada.', ic: iSwords, ac: [16, 185, 129] },
      { t: "OBJETIVO TÁCTICO", v: gk.matchPlan?.tactical || 'Sin directriz específica registrada.', ic: iTarget, ac: [2, 132, 199] },
      { t: "ASPECTOS CLAVES Y MENTALES", v: gk.matchPlan?.keyAspects || 'Sin directriz específica registrada.', ic: iGoal, ac: [217, 119, 6] }
    ];

    planCards.forEach((pc) => {
      doc.setFont("Roboto", "normal");
      doc.setFontSize(9.2);
      const lines = doc.splitTextToSize(String(pc.v), W - 44).slice(0, 6);
      const boxH = Math.max(34, lines.length * 4.8 + 16);

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...borderSoft);
      doc.setLineWidth(0.4);
      doc.roundedRect(14, y3, W - 28, boxH, 4, 4, 'FD');

      doc.setFillColor(...pc.ac);
      doc.roundedRect(14, y3, 3.8, boxH, 1.8, 1.8, 'F');

      if (pc.ic) doc.addImage(pc.ic, 'PNG', 21, y3 + 4.5, 5, 5);
      doc.setTextColor(...navy);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(8.8);
      doc.text(pc.t, 28, y3 + 8.5);

      doc.setTextColor(...textDark);
      doc.setFont("Roboto", "normal");
      doc.setFontSize(9.2);
      doc.text(lines, 21, y3 + 16);
      y3 += boxH + 6;
    });

    // Tarjeta Decisión Técnica al pie de Página 3
    doc.setFillColor(...navy);
    doc.roundedRect(14, y3 + 2, W - 28, 34, 4.5, 4.5, 'F');
    doc.setFillColor(...redAtm);
    doc.roundedRect(14, y3 + 2, 4.5, 34, 2, 2, 'F');

    doc.setTextColor(252, 165, 165);
    doc.setFont("Roboto", "bold");
    doc.setFontSize(8);
    doc.text("DECISIÓN Y RECOMENDACIÓN TÉCNICA DEL DEPARTAMENTO", 23, y3 + 10);

    doc.setTextColor(255, 255, 255);
    doc.setFont("Roboto", "bolditalic");
    doc.setFontSize(13.5);
    doc.text((gk.technicalDecision?.title || 'Pendiente de Valoración').toUpperCase(), 23, y3 + 18.5);

    doc.setFont("Roboto", "normal");
    doc.setFontSize(8.8);
    doc.setTextColor(226, 232, 240);
    const reasonLines = doc.splitTextToSize(String(gk.technicalDecision?.reason || '--'), W - 42).slice(0, 3);
    doc.text(reasonLines, 23, y3 + 25);

    // =========================================================
    // PÁGINA 4+: HISTORIAL COMPLETO DE PARTIDOS VISION OS
    // =========================================================
    let currentPageNum = 4;
    doc.addPage();
    drawInteriorHeader("Historial Completo de Partidos y Actuaciones", currentPageNum);

    const drawMatchesTableHeader = (startY) => {
      doc.setFillColor(...navy);
      doc.roundedRect(14, startY, W - 28, 9.5, 2.5, 2.5, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(7.5);
      doc.text("FECHA", 17, startY + 6.2);
      doc.text("COMPETICIÓN", 38, startY + 6.2);
      doc.text("RIVAL", 78, startY + 6.2);
      doc.text("CAMPO", 124, startY + 6.2);
      doc.text("RES.", 160, startY + 6.2, { align: 'center' });
      doc.text("COND.", 173, startY + 6.2, { align: 'center' });
      doc.text("MIN.", 184, startY + 6.2, { align: 'center' });
      doc.text("G.E.", 192.5, startY + 6.2, { align: 'center' });
      return startY + 12.5;
    };

    if (iCalendar) doc.addImage(iCalendar, 'PNG', 14, 33.5, 5.5, 5.5);
    doc.setTextColor(...textDark);
    doc.setFont("Roboto", "bolditalic");
    doc.setFontSize(13);
    doc.text(`HISTORIAL COMPLETO DE PARTIDOS (${st.gkMatchesAll.length} CONVOCATORIAS)`, 21.5, 38);

    let tY = drawMatchesTableHeader(43);

    if (st.gkMatchesAll.length === 0) {
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...borderSoft);
      doc.roundedRect(14, tY, W - 28, 18, 3, 3, 'FD');
      doc.setTextColor(...textMuted);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(9);
      doc.text("No existen partidos registrados en el calendario para este portero.", W / 2, tY + 10.5, { align: 'center' });
    } else {
      st.gkMatchesAll.forEach((m, idx) => {
        if (tY > H - 24) {
          currentPageNum += 1;
          doc.addPage();
          drawInteriorHeader("Historial Completo de Partidos (Continuación)", currentPageNum);
          tY = drawMatchesTableHeader(36);
        }

        doc.setFillColor(idx % 2 === 0 ? 255 : 246, idx % 2 === 0 ? 255 : 249, idx % 2 === 0 ? 255 : 254);
        doc.rect(14, tY - 3.5, W - 28, 9.5, 'F');
        doc.setDrawColor(...borderSoft);
        doc.setLineWidth(0.25);
        doc.line(14, tY + 6, W - 14, tY + 6);

        const rival = rivals.find(r => r.id === m.rivalId);
        const mParts = (m.date || '').split('-');
        const mDateStr = mParts.length === 3 ? `${mParts[2]}/${mParts[1]}/${mParts[0]}` : (m.date || '--');

        doc.setTextColor(...textMuted);
        doc.setFont("Roboto", "bold");
        doc.setFontSize(7.5);
        doc.text(mDateStr, 17, tY + 2.2);

        const compLabel = `${m.league || 'Liga'}${m.matchday ? ` (J${m.matchday})` : ''}`;
        doc.setFont("Roboto", "normal");
        doc.text(doc.splitTextToSize(compLabel, 37)[0] || '--', 38, tY + 2.2);

        doc.setTextColor(...textDark);
        doc.setFont("Roboto", "bold");
        const rivStr = rival ? getMatchRivalName(rival, m).toUpperCase() : 'RIVAL';
        doc.text(doc.splitTextToSize(rivStr, 43)[0] || 'RIVAL', 78, tY + 2.2);

        doc.setTextColor(...textMuted);
        doc.setFont("Roboto", "normal");
        doc.text(doc.splitTextToSize(m.field || '--', 28)[0] || '--', 124, tY + 2.2);

        const hasRes = m.goalsMyTeam !== undefined && m.goalsMyTeam !== '' && m.goalsRival !== undefined && m.goalsRival !== '';
        doc.setTextColor(...textDark);
        doc.setFont("Roboto", "bold");
        doc.text(hasRes ? `${m.goalsMyTeam}-${m.goalsRival}` : 'Pend.', 160, tY + 2.2, { align: 'center' });

        let condText = '-';
        const rawStarter = m.gkStarter?.[gk.id];
        const isTitular = rawStarter === true || String(rawStarter) === 'true';
        const isExplicitSub = rawStarter === false || String(rawStarter) === 'false';
        const otherIsTitular = Object.entries(m.gkStarter || {}).some(
          ([id, val]) => id !== gk.id && (val === true || String(val) === 'true')
        );
        const matchAlreadyPlayed = isMatchPlayed(m) || hasRes || !isNaN(parseInt(m.gkMinutes?.[gk.id]));
        const soloConvocadoPlayed = !otherIsTitular && !isExplicitSub && (m.goalkeeperIds || []).length === 1 && parseInt(m.gkMinutes?.[gk.id]) > 0;

        if (isTitular || soloConvocadoPlayed) {
          condText = 'TIT';
        } else if (isExplicitSub || otherIsTitular || matchAlreadyPlayed) {
          condText = 'SUP';
        }
        if (condText === 'TIT') doc.setTextColor(16, 185, 129);
        else if (condText === 'SUP') doc.setTextColor(249, 115, 22);
        else doc.setTextColor(...textMuted);
        doc.setFont("Roboto", "bold");
        doc.text(condText, 173, tY + 2.2, { align: 'center' });

        const minsVal = parseInt(m.gkMinutes?.[gk.id]);
        doc.setTextColor(...textDark);
        doc.setFont("Roboto", "bold");
        doc.text(!isNaN(minsVal) ? `${minsVal}'` : '-', 184, tY + 2.2, { align: 'center' });

        const playedThis = !isNaN(minsVal) && minsVal > 0;
        const geThis = playedThis ? resolveGkGoalsInMatch(m, gk.id) : null;
        if (geThis !== null) {
          if (geThis === 0) doc.setTextColor(16, 185, 129);
          else doc.setTextColor(...redAtm);
          doc.text(String(geThis), 192.5, tY + 2.2, { align: 'center' });
        } else {
          doc.setTextColor(...textMuted);
          doc.text('-', 192.5, tY + 2.2, { align: 'center' });
        }

        tY += 9.5;
      });
    }

    doc.save(`PLAN_PARTIDO_${gk.name.replace(/\s+/g, '_').toUpperCase()}.pdf`);
    if (showNotification) showNotification("Plan de Partido visionOS exportado con éxito", "success");

  } catch (error) {
    console.error("Error generando Plan de Partido PDF:", error);
    if (showNotification) showNotification("Error exportando PDF", "error");
  }
};

// ==========================================
// GENERADOR DE PDF MAESTRO (VERSIÓN ÉLITE ESTRUCTURADA - CORRECCIÓN LOGO Y MEDALLA VECTORIAL)
// ==========================================
// Helper para emparejar cada atributo actual con su valor en la Foto Inicial
const resolveInitialSkillValue = (skillObj, idx, initialSkills = []) => {
  if (!Array.isArray(initialSkills) || initialSkills.length === 0) return null;
  const norm = (str) => String(str || '').trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const target = norm(skillObj?.subject);
  const byName = target ? initialSkills.find(s => norm(s?.subject) === target) : null;
  if (byName && byName.A !== undefined) return Math.max(0, Math.min(100, Number(byName.A) || 0));
  if (initialSkills[idx] && initialSkills[idx].A !== undefined) {
    return Math.max(0, Math.min(100, Number(initialSkills[idx].A) || 0));
  }
  return null;
};

// Generador en alta definición del Gráfico de Telaraña Evolutivo (Foto Inicial vs. Actual)
const generateRadarChartBase64 = (skills = [], gkName = '', initialSkills = null) => {
  const list = ((Array.isArray(skills) && skills.length >= 3) ? skills : DUMMY_GOALKEEPER.skills).slice(0, 8);
  const hasInit = Array.isArray(initialSkills) && initialSkills.length > 0;

  const canvas = document.createElement('canvas');
  const W = 760, H = 640;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');

  const cx = W / 2;
  const cy = hasInit ? (H / 2 + 24) : (H / 2 + 10);
  const maxR = hasInit ? 182 : 195;
  const n = list.length;
  const fontStack = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

  // Fondo cristal azul corporativo ATM
  ctx.save();
  traceRoundedRect(ctx, 0, 0, W, H, 36);
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#2E428E');
  bgGrad.addColorStop(0.55, '#272E61');
  bgGrad.addColorStop(1, '#1B234E');
  ctx.fillStyle = bgGrad;
  ctx.fill();
  ctx.clip();

  // Halo central sutil
  const glow = ctx.createRadialGradient(cx, cy, 15, cx, cy, 240);
  glow.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
  glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Leyenda Superior Evolutiva (Foto Inicial vs Actual)
  if (hasInit) {
    traceRoundedRect(ctx, 130, 18, W - 260, 42, 21);
    ctx.fillStyle = 'rgba(15, 23, 52, 0.55)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.stroke();

    // Muestra línea punteada ámbar (Inicio)
    ctx.save();
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(168, 39);
    ctx.lineTo(204, 39);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#FDE68A';
    ctx.font = `800 15px ${fontStack}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('FOTO INICIAL', 214, 40);

    // Muestra línea sólida azul cielo (Actual)
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(410, 39);
    ctx.lineTo(446, 39);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(428, 39, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    ctx.fillStyle = '#7DD3FC';
    ctx.font = `900 15px ${fontStack}`;
    ctx.fillText('PERFIL ACTUAL', 456, 40);
  }

  // Niveles concéntricos de la telaraña (25%, 50%, 75%, 100%)
  [0.25, 0.5, 0.75, 1].forEach((lvl, idx) => {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI / 2 + (2 * Math.PI * i) / n;
      const x = cx + maxR * lvl * Math.cos(ang);
      const y = cy + maxR * lvl * Math.sin(ang);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = idx === 3 ? 'rgba(255,255,255,0.32)' : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = idx === 3 ? 2 : 1.5;
    ctx.stroke();
  });

  // Ejes radiales
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + (2 * Math.PI * i) / n;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + maxR * Math.cos(ang), cy + maxR * Math.sin(ang));
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Calcular coordenadas de ambos polígonos
  const pts = list.map((s, i) => {
    const ang = -Math.PI / 2 + (2 * Math.PI * i) / n;
    const score = Math.max(0, Math.min(100, Number(s.A) || 0));
    const initScore = hasInit ? resolveInitialSkillValue(s, i, initialSkills) : null;
    const val = Math.max(10, score) / 100;
    const initVal = initScore !== null ? Math.max(10, initScore) / 100 : val;

    return {
      x: cx + maxR * val * Math.cos(ang),
      y: cy + maxR * val * Math.sin(ang),
      ix: cx + maxR * initVal * Math.cos(ang),
      iy: cy + maxR * initVal * Math.sin(ang),
      labelX: cx + (maxR + 54) * Math.cos(ang),
      labelY: cy + (maxR + 40) * Math.sin(ang),
      subject: String(s.subject || '').toUpperCase(),
      score,
      initScore,
      diff: initScore !== null ? (score - initScore) : 0
    };
  });

  // 1. Dibujar Polígono de FOTO INICIAL (debajo, punteado ámbar)
  if (hasInit) {
    ctx.save();
    ctx.beginPath();
    pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.ix, p.iy); else ctx.lineTo(p.ix, p.iy); });
    ctx.closePath();
    ctx.fillStyle = 'rgba(251, 191, 36, 0.14)';
    ctx.fill();
    ctx.setLineDash([10, 7]);
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    pts.forEach((p) => {
      ctx.beginPath();
      ctx.arc(p.ix, p.iy, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#FBBF24';
      ctx.fill();
    });
  }

  // 2. Dibujar Polígono ACTUAL (encima, relleno brillante)
  ctx.beginPath();
  pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
  ctx.closePath();
  const polyGrad = ctx.createLinearGradient(cx - maxR, cy - maxR, cx + maxR, cy + maxR);
  polyGrad.addColorStop(0, 'rgba(56, 189, 248, 0.48)');
  polyGrad.addColorStop(1, 'rgba(203, 53, 36, 0.40)');
  ctx.fillStyle = polyGrad;
  ctx.fill();
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Vértices brillantes y etiquetas con diferencial (+X / -X)
  pts.forEach((p) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#0284C7';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `800 17px ${fontStack}`;
    ctx.fillText(p.subject, p.labelX, p.labelY - 12);

    if (hasInit && p.diff !== 0) {
      const sign = p.diff > 0 ? `+${p.diff}` : `${p.diff}`;
      ctx.font = `900 21px ${fontStack}`;
      const scoreTxt = `${p.score} `;
      const wScore = ctx.measureText(scoreTxt).width;
      ctx.font = `900 16px ${fontStack}`;
      const diffTxt = `(${sign})`;
      const wDiff = ctx.measureText(diffTxt).width;
      const startX = p.labelX - (wScore + wDiff) / 2;

      ctx.textAlign = 'left';
      ctx.fillStyle = '#38BDF8';
      ctx.font = `900 21px ${fontStack}`;
      ctx.fillText(scoreTxt, startX, p.labelY + 12);

      ctx.fillStyle = p.diff > 0 ? '#34D399' : '#FCA5A5';
      ctx.font = `900 16px ${fontStack}`;
      ctx.fillText(diffTxt, startX + wScore, p.labelY + 12);
    } else {
      ctx.fillStyle = '#38BDF8';
      ctx.font = `900 21px ${fontStack}`;
      ctx.fillText(`${p.score}`, p.labelX, p.labelY + 12);
    }
  });

  ctx.restore();
  return canvas.toDataURL('image/png');
};

// Cálculo centralizado de todas las estadísticas del portero hasta el momento para el Informe Trimestral
const computeGkFullTrimestralStats = (gk, matches = [], todayStr = getLocalTodayStr()) => {
  const normalizeStr = (str) => (str || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const getMatchDuration = (teamName) => {
    const t = normalizeStr(teamName);
    if (t.includes('juvenil') || t.includes('aficionado') || t.includes('primer equipo')) return 90;
    if (t.includes('cadete')) return 80;
    if (t.includes('infantil')) return 70;
    if (t.includes('prebenjamin')) return 40;
    if (t.includes('alevin') || t.includes('benjamin')) return 50;
    return 90;
  };

  if (!gk) {
    return {
      minutes: 0, starts: 0, subs: 0, played: 0, callUps: 0, teamMatches: 0, teamMinutes: 0,
      goalsConceded: 0, cleanSheets: 0, penaltiesSaved: 0, penaltiesFaced: 0, avgGoals: '0.00',
      minsPercent: 0, startsPercent: 0, subsPercent: 0, goalsPercent: 0, cleanSheetsPercent: 0, penaltiesPercent: 0,
      callUpsPercent: 0, playedPercent: 0, gkMatchesAll: []
    };
  }

  const gkTeamNorm = normalizeStr(gk.team);
  const minsPerMatch = getMatchDuration(gk.team);

  const pastTeamMatches = matches.filter(m => normalizeStr(m.myTeam) === gkTeamNorm && isMatchPlayed(m, todayStr));
  const pastGkMatches = matches.filter(m => m.goalkeeperIds?.includes(gk.id) && isMatchPlayed(m, todayStr));
  const hasDynamic = pastTeamMatches.length > 0 || pastGkMatches.length > 0;

  let dMins = 0, dStarts = 0, dSubs = 0, dGoals = 0, dClean = 0, dCallUps = 0, dPenSaved = 0, dPenFaced = 0;

  pastGkMatches.forEach((m) => {
    dCallUps += 1;
    const minsJugados = parseInt(m.gkMinutes?.[gk.id]);
    if (!isNaN(minsJugados) && minsJugados > 0) {
      dMins += minsJugados;
      const isTit = m.gkStarter?.[gk.id] === true || String(m.gkStarter?.[gk.id]) === 'true';
      if (isTit) dStarts += 1; else dSubs += 1;

      const gEnc = resolveGkGoalsInMatch(m, gk.id);
      dGoals += gEnc;
      if (gEnc === 0) dClean += 1;

      const pS = parseInt(m.gkPenaltiesSaved?.[gk.id]);
      const pF = parseInt(m.gkPenaltiesFaced?.[gk.id]);
      if (!isNaN(pS)) dPenSaved += pS;
      if (!isNaN(pF)) dPenFaced += pF;
    }
  });

  const teamMatches = hasDynamic ? Math.max(pastTeamMatches.length, dCallUps) : (parseInt(gk.stats?.teamMatches) || 0);
  const teamMinutes = hasDynamic ? (teamMatches * minsPerMatch) : (parseInt(gk.stats?.teamMinutes) || 0);
  const minutes = hasDynamic ? dMins : (parseInt(gk.stats?.minutes) || 0);
  const starts = hasDynamic ? dStarts : (parseInt(gk.stats?.starts) || 0);
  const subs = hasDynamic ? dSubs : (parseInt(gk.stats?.subs) || 0);
  const played = starts + subs;
  const callUps = hasDynamic ? dCallUps : (parseInt(gk.stats?.calledUpMatches) || 0);
  const goalsConceded = hasDynamic ? dGoals : (parseInt(gk.stats?.goalsConceded) || 0);
  const cleanSheets = hasDynamic ? dClean : (parseInt(gk.stats?.cleanSheets) || 0);
  const penaltiesSaved = hasDynamic ? dPenSaved : (parseInt(gk.stats?.penaltiesSaved) || 0);
  const penaltiesFaced = hasDynamic ? dPenFaced : (parseInt(gk.stats?.penaltiesFaced) || 0);

  const safeTM = teamMatches > 0 ? teamMatches : 1;
  const safeTMin = teamMinutes > 0 ? teamMinutes : 1;
  const safePlayed = played > 0 ? played : 1;

  const gkMatchesAll = [...matches]
    .filter(m => m.goalkeeperIds?.includes(gk.id))
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  return {
    minutes,
    starts,
    subs,
    played,
    callUps,
    teamMatches,
    teamMinutes,
    goalsConceded,
    cleanSheets,
    penaltiesSaved,
    penaltiesFaced,
    avgGoals: played > 0 ? (goalsConceded / played).toFixed(2) : '0.00',
    minsPercent: teamMinutes > 0 ? Math.min(100, Math.round((minutes / safeTMin) * 100)) : 0,
    startsPercent: teamMatches > 0 ? Math.min(100, Math.round((starts / safeTM) * 100)) : 0,
    subsPercent: teamMatches > 0 ? Math.min(100, Math.round((subs / safeTM) * 100)) : 0,
    goalsPercent: played > 0 ? Math.min(100, Math.round((goalsConceded / safePlayed) * 50)) : 0,
    cleanSheetsPercent: played > 0 ? Math.min(100, Math.round((cleanSheets / safePlayed) * 100)) : 0,
    penaltiesPercent: penaltiesFaced > 0 ? Math.min(100, Math.round((penaltiesSaved / penaltiesFaced) * 100)) : 0,
    callUpsPercent: teamMatches > 0 ? Math.min(100, Math.round((callUps / safeTM) * 100)) : 0,
    playedPercent: teamMatches > 0 ? Math.min(100, Math.round((played / safeTM) * 100)) : 0,
    gkMatchesAll
  };
};

// ==========================================
// EXPORTADOR EXCLUSIVO DOSSIER 360° VISION OS (TRIMESTRAL Y FINAL DE TEMPORADA)
// ==========================================
const exportarInformeTrimestralPDF = async (gk, informe, matches = [], rivals = [], activeSeason = '2026/27', showNotification) => {
  const isFinal = informe?.tipo === 'final';
  const isParcial = informe?.tipo === 'parcial';
  try {
    if (showNotification) {
      showNotification(
        isFinal
          ? "Generando Informe Final de Temporada visionOS..."
          : isParcial
            ? "Generando Corte Acumulado Hasta la Fecha visionOS..."
            : "Generando Informe Trimestral visionOS...",
        "success"
      );
    }
    const jspdfModule = await loadJsPDF();
    const doc = new jspdfModule.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    await loadCustomFonts(doc);

    const safeImgLoad = (url) => new Promise((resolve) => {
      if (!url) return resolve(null);
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.onload = () => {
        try {
          const c = document.createElement('canvas');
          c.width = img.width; c.height = img.height;
          c.getContext('2d').drawImage(img, 0, 0);
          resolve(c.toDataURL('image/png'));
        } catch (e) { resolve(null); }
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });

    const seasonLabel = informe.trimTemporada || activeSeason || '2026/27';
    const scopedMatches = filterMatchesForReportPeriod(matches, informe, seasonLabel);
    const st = computeGkFullTrimestralStats(gk, scopedMatches);

    // Usa la foto congelada de habilidades y forma guardada en el informe (si existe) para no alterar informes pasados
    const effectiveSkills = (Array.isArray(informe.snapshotSkills) && informe.snapshotSkills.length > 0)
      ? informe.snapshotSkills
      : gk.skills;
    const effectiveFormRaw = (informe.snapshotForm !== undefined && informe.snapshotForm !== null && informe.snapshotForm !== '')
      ? informe.snapshotForm
      : (gk.form || 5.0);

    const radarB64 = generateRadarChartBase64(effectiveSkills, gk.name, gk.initialSkills);
    const formValInit = Number(parseFloat(effectiveFormRaw)).toFixed(1);
    const [photoB64, coverCardB64, atmShieldB64, iCalendar, qrCodeB64] = await Promise.all([
      loadGkPhotoBase64(gk.photoUrl, gk.name, false),
      generateCoverPortraitCardB64(gk.photoUrl, gk.name, "FORMA", `${formValInit}/10`, 140, 146),
      safeImgLoad(ESCUDO_ATM_URL),
      loadIconB64('calendar', '#272E61'),
      informe?.id
        ? safeImgLoad(`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(`${window.location.origin}${window.location.pathname}?view=informe&id=${informe.id}`)}&color=272E61&margin=1`)
        : Promise.resolve(null)
    ]);

    const W = 210, H = 297;
    const navy = [39, 46, 97];       // #272E61 Azul Oficial ATM
    const royal = [35, 65, 148];     // #234194 Azul Real
    const redAtm = [203, 53, 36];    // #CB3524 Rojo Corporativo ATM
    const bgLight = [242, 245, 252]; // #F2F5FC Fondo visionOS
    const textDark = [24, 34, 75];
    const textMuted = [100, 116, 139];
    const borderSoft = [219, 228, 243];

    const fmtIsoShort = (iso) => {
      const p = String(iso || '').split('-');
      return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : (iso || '--');
    };
    const defRange = getTrimesterDefaultDates(isParcial ? 'parcial' : (informe.trimestrePeriodo || '1º Trimestre'), seasonLabel);
    const periodFrom = informe.trimFechaDesde || defRange.from;
    const periodTo = isParcial ? (informe.trimFechaHasta || informe.fecha || defRange.to) : (informe.trimFechaHasta || defRange.to);
    const periodRangeLabel = `${fmtIsoShort(periodFrom)} – ${fmtIsoShort(periodTo)}`;

    const fParts = (informe.fecha || '').split('-');
    const fechaFmt = fParts.length === 3 ? `${fParts[2]}/${fParts[1]}/${fParts[0]}` : (informe.fecha || '');
    const cutoffFmt = fmtIsoShort(periodTo);

    const trimLabel = isFinal
      ? 'TEMPORADA COMPLETA'
      : isParcial
        ? `HASTA ${cutoffFmt}`
        : (informe.trimestrePeriodo || '1º TRIMESTRE').toUpperCase();
    const headerBadgeText = isFinal
      ? `FINAL ${seasonLabel}`
      : isParcial
        ? `HASTA ${cutoffFmt}`
        : trimLabel;
    const parsedBirth = parseInt(gk.birthYear);
    const computedAge = (!isNaN(parsedBirth) && parsedBirth > 1950) ? (new Date().getFullYear() - parsedBirth) : (gk.age || '--');
    const formVal = formValInit;

    // Helper Cabecera Institucional reutilizable en páginas interiores
    const drawInteriorHeader = (sectionSub, pageNum) => {
      doc.setFillColor(...bgLight);
      doc.rect(0, 0, W, H, 'F');

      // Barra superior corporativa visionOS
      doc.setFillColor(...navy);
      doc.rect(0, 0, W, 28, 'F');
      doc.setFillColor(...redAtm);
      doc.rect(0, 0, W, 2.2, 'F');

      // Medallón perla escudo ATM
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(14, 6, 16, 16, 3.5, 3.5, 'F');
      if (atmShieldB64) doc.addImage(atmShieldB64, 'PNG', 16, 8, 12, 12);

      const hdrTitle = `${isFinal ? 'INFORME FINAL' : isParcial ? 'CORTE ACUMULADO' : 'INFORME TRIMESTRAL'} · ${gk.name.toUpperCase()}`;
      let hdrSize = 14;
      doc.setFont("Roboto", "bolditalic");
      doc.setFontSize(hdrSize);
      while (doc.getTextWidth(hdrTitle) > 116 && hdrSize > 9.5) {
        hdrSize -= 0.5;
        doc.setFontSize(hdrSize);
      }
      doc.setTextColor(255, 255, 255);
      doc.text(hdrTitle, 34, 14);

      doc.setFont("Roboto", "bold");
      doc.setFontSize(8);
      doc.setTextColor(186, 230, 253);
      doc.text(`${sectionSub.toUpperCase()}  •  ${gk.team || 'ACADEMIA'}  •  TEMP. ${seasonLabel}`, 34, 20);

      // Píldora derecha en Cristal visionOS HD
      const hdrPillTrim = generateHeaderGlassPillB64(headerBadgeText);
      doc.addImage(hdrPillTrim, 'PNG', W - 56, 8, 42, 11.5);

      // Pie de página sutil
      doc.setDrawColor(...borderSoft);
      doc.setLineWidth(0.3);
      doc.line(14, H - 12, W - 14, H - 12);
      doc.setTextColor(...textMuted);
      doc.setFontSize(7);
      doc.setFont("Roboto", "bold");
      doc.text(
        `CLUB ATLÉTICO DE MADRID · DEPARTAMENTO DE PORTEROS · ${isFinal ? 'MEMORIA FINAL DE TEMPORADA' : 'DOSSIER OFICIAL'}`,
        14,
        H - 7.5
      );
      doc.text(`PÁG. ${pageNum}`, W - 14, H - 7.5, { align: 'right' });
    };

    // =========================================================
    // PÁGINA 1: PORTADA ESPECTACULAR VISION OS CORPORATIVA ATM
    // =========================================================
    doc.setFillColor(26, 35, 78);
    doc.rect(0, 0, W, H, 'F');

    // Bloques diagonales sutiles estilo visionOS / Metropolitano
    doc.setFillColor(39, 46, 97);
    doc.triangle(0, 0, W, 0, 0, 145, 'F');
    doc.setFillColor(...redAtm);
    doc.rect(0, 0, W, 4, 'F');

    // Dorsal monumental de marca de agua
    doc.setTextColor(34, 48, 102);
    doc.setFont("Roboto", "bolditalic");
    doc.setFontSize(230);
    doc.text(String(gk.number || '1'), W - 16, 175, { align: 'right' });

    // INSIGNIA DOBLE CORPORATIVA EN PORTADA (Blanco Perla + Rojo Atlético)
    const tagLeftText = isFinal ? "INFORME FINAL" : isParcial ? "CORTE PARCIAL" : "INFORME";
    const tagRightText = isFinal ? `TEMPORADA ${seasonLabel}` : `${trimLabel}  •  ${seasonLabel}`;
    doc.setFont("Roboto", "bolditalic");
    doc.setFontSize(10.5);
    const leftW = doc.getTextWidth(tagLeftText) + 12;
    doc.setFontSize(11);
    const rightW = doc.getTextWidth(tagRightText) + 14;
    const totalBadgeW = leftW + rightW;

    doc.setFillColor(...redAtm);
    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(0.45);
    doc.roundedRect(16, 17, totalBadgeW, 14, 4.5, 4.5, 'FD');

    doc.setFillColor(255, 255, 255);
    doc.roundedRect(16.6, 17.6, leftW, 12.8, 4, 4, 'F');

    doc.setTextColor(...navy);
    doc.setFont("Roboto", "bolditalic");
    doc.setFontSize(10);
    doc.text(tagLeftText, 16.6 + leftW / 2, 25.4, { align: 'center' });

    doc.setTextColor(255, 255, 255);
    doc.setFont("Roboto", "bolditalic");
    doc.setFontSize(11);
    doc.text(tagRightText, 16.6 + leftW + rightW / 2 - 0.3, 25.5, { align: 'center' });

    // Medallón Perla Escudo ATM alineado a la derecha
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(W - 38, 13, 22, 22, 5, 5, 'F');
    if (atmShieldB64) doc.addImage(atmShieldB64, 'PNG', W - 35.5, 15.5, 17, 17);

    // Retrato editorial redondeado con Píldora Flotante visionOS integrada
    if (coverCardB64) {
      doc.addImage(coverCardB64, 'PNG', 35, 42, 140, 146);
    }

    // Placa cristal con QR Interactivo en la portada (Trimestral y Final de Temporada)
    if (qrCodeB64) {
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(41, 158, 24, 25, 3.5, 3.5, 'F');
      doc.addImage(qrCodeB64, 'PNG', 43, 159.5, 20, 20);
      doc.setTextColor(...navy);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(5.2);
      doc.text("QR INTERACTIVO", 53, 181.6, { align: 'center' });
    }

    // Subtítulo Dorado 100% CENTRADO
    if (typeof doc.setCharSpace === 'function') doc.setCharSpace(0);
    doc.setTextColor(251, 191, 36);
    doc.setFont("Roboto", "bolditalic");
    doc.setFontSize(12);
    doc.text(
      isFinal ? "INFORME FINAL DE TEMPORADA" : isParcial ? `BALANCE ACUMULADO HASTA EL ${cutoffFmt}` : `EVALUACIÓN DEL ${trimLabel}`,
      W / 2,
      202,
      { align: 'center' }
    );

    // Nombre del portero auto-escalable perfectamente centrado
    const coverName = `${gk.number ? `#${gk.number} ` : ''}${gk.name.toUpperCase()}`;
    let coverNameSize = 30;
    doc.setFont("Roboto", "bolditalic");
    doc.setFontSize(coverNameSize);
    while (doc.getTextWidth(coverName) > 176 && coverNameSize > 16) {
      coverNameSize -= 1;
      doc.setFontSize(coverNameSize);
    }
    doc.setTextColor(255, 255, 255);
    doc.text(coverName, W / 2, 215.5, { align: 'center' });

    // Píldora Rojiblanca Categoría + Competición + Fecha
    const subCover = `${(gk.team || 'CANTERA ATM').toUpperCase()}  •  ${(gk.league || 'COMPETICIÓN OFICIAL').toUpperCase()}  •  ${fechaFmt}`;
    doc.setFont("Roboto", "bold");
    doc.setFontSize(8.5);
    const subW = Math.min(180, doc.getTextWidth(subCover) + 14);
    doc.setFillColor(...redAtm);
    doc.roundedRect((W - subW) / 2, 222, subW, 8.5, 4, 4, 'F');
    doc.setTextColor(255, 255, 255);
    doc.text(subCover, W / 2, 227.5, { align: 'center', maxWidth: 174 });

    // Tarjeta Cristal Inferior con 5 KPIs acumulados en Portada
    doc.setFillColor(30, 44, 96);
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.35);
    doc.roundedRect(16, 239, W - 32, 34, 5, 5, 'FD');

    const coverKpis = [
      { l: 'MINUTOS', v: String(st.minutes), c: [56, 189, 248] },
      { l: 'CONVOCATORIAS', v: String(st.callUps), c: [255, 255, 255] },
      { l: 'PARTIDOS JUG.', v: String(st.played), c: [196, 181, 253] },
      { l: 'PORTERÍAS A 0', v: String(st.cleanSheets), c: [52, 211, 153] },
      { l: 'GOLES ENC.', v: String(st.goalsConceded), c: [252, 165, 165] }
    ];
    const colW = (W - 32) / 5;
    coverKpis.forEach((k, idx) => {
      const kx = 16 + idx * colW + colW / 2;
      if (idx > 0) {
        doc.setDrawColor(71, 85, 135);
        doc.line(16 + idx * colW, 245, 16 + idx * colW, 267);
      }
      doc.setTextColor(...k.c);
      doc.setFont("Roboto", "bolditalic");
      doc.setFontSize(17);
      doc.text(k.v, kx, 255, { align: 'center' });
      doc.setTextColor(203, 213, 225);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(6.8);
      doc.text(k.l, kx, 264, { align: 'center' });
    });

    doc.setTextColor(148, 163, 184);
    doc.setFont("Roboto", "bold");
    doc.setFontSize(7.5);
    doc.text("DEPARTAMENTO DE PORTEROS  •  CLUB ATLÉTICO DE MADRID", W / 2, 286, { align: 'center' });

    // =========================================================
    // PÁGINA 2: CABECERA DEL PORTERO + DONUTS + TELARAÑA (RADAR)
    // =========================================================
    doc.addPage();
    drawInteriorHeader(
      isFinal ? "Estadísticas Totales de Temporada y Telaraña Técnica" : "Radiografía Estadística y Telaraña Técnica",
      2
    );

    // 1. CABECERA DE IDENTIDAD DEL PORTERO (VISION OS NAVY CARD)
    doc.setFillColor(...navy);
    doc.roundedRect(14, 34, W - 28, 37, 4.5, 4.5, 'F');

    doc.setFillColor(51, 88, 158);
    doc.roundedRect(18, 37.5, 25, 30, 3, 3, 'F');
    if (photoB64) doc.addImage(photoB64, 'PNG', 18, 37.5, 25, 30);

    doc.setTextColor(125, 211, 252);
    doc.setFont("Roboto", "bold");
    doc.setFontSize(7.5);
    doc.text("FICHA TÉCNICA OFICIAL DEL PORTERO", 48, 42.5);

    doc.setTextColor(255, 255, 255);
    doc.setFont("Roboto", "bolditalic");
    doc.setFontSize(16.5);
    doc.text(`${gk.number ? `#${gk.number} · ` : ''}${gk.name.toUpperCase()}`, 48, 50.8);

    doc.setFont("Roboto", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(226, 232, 240);
    doc.text(`${gk.team || 'Academia'}  |  ${gk.league || 'Liga'} ${gk.group ? `(${gk.group})` : ''}`, 48, 57.2);

    doc.setFontSize(8);
    doc.setTextColor(186, 230, 253);
    doc.text(
      `Nac.: ${(gk.nationality || 'España').toUpperCase()}   •   Edad: ${computedAge} años (${gk.birthYear || '--'})   •   Pie: ${gk.foot || 'Derecho'}   •   Mano: ${gk.hand || 'Derecha'}`,
      48,
      64.5
    );

    // Caja derecha Estado de Forma + Convocatorias en Cristal visionOS HD
    const idGlassTrim = generateIdentityStatGlassB64(
      "ESTADO DE FORMA",
      formVal,
      `Conv: ${st.callUps}/${st.teamMatches} (${st.callUpsPercent}%)`
    );
    doc.addImage(idGlassTrim, 'PNG', W - 55, 37, 37, 31);

    // 2. BLOQUE BENTO DE 6 ESTADÍSTICAS CON GRÁFICOS DONUT
    doc.setFillColor(...redAtm);
    doc.roundedRect(14, 76, 3.5, 6.5, 1, 1, 'F');
    doc.setTextColor(...textDark);
    doc.setFont("Roboto", "bold");
    doc.setFontSize(11);
    doc.text(
      isFinal
        ? `ESTADÍSTICAS GLOBALES DE TODA LA TEMPORADA ${seasonLabel}`
        : isParcial
          ? `RENDIMIENTO ACUMULADO HASTA EL ${cutoffFmt} (${periodRangeLabel})`
          : `RENDIMIENTO DEL ${trimLabel} (${periodRangeLabel})`,
      20,
      81
    );

    const drawTrimStatCard = (x, y, title, val, sub, hexColor, pct) => {
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...borderSoft);
      doc.setLineWidth(0.4);
      doc.roundedRect(x, y, 57.3, 27.5, 3.5, 3.5, 'FD');

      doc.setTextColor(...textMuted);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(7.3);
      doc.text(title.toUpperCase(), x + 4.5, y + 7.2);

      doc.setTextColor(...textDark);
      doc.setFont("Roboto", "bolditalic");
      doc.setFontSize(17);
      doc.text(String(val), x + 4.5, y + 17.5);

      doc.setTextColor(...textMuted);
      doc.setFont("Roboto", "normal");
      doc.setFontSize(6.8);
      doc.text(sub, x + 4.5, y + 24);

      const donutImg = generateDonutBase64(pct, hexColor, false);
      doc.addImage(donutImg, 'PNG', x + 37.5, y + 8, 16, 16);
    };

    const sRow1Y = 85;
    drawTrimStatCard(14, sRow1Y, "Minutos Jugados", st.minutes, `de ${st.teamMinutes} min. equipo`, "#0284c7", st.minsPercent);
    drawTrimStatCard(76.3, sRow1Y, "Partidos Titular", st.starts, `${st.starts} de ${st.teamMatches} part.`, "#4f46e5", st.startsPercent);
    drawTrimStatCard(138.6, sRow1Y, "Suplencias", st.subs, `${st.subs} de ${st.teamMatches} part.`, "#7c3aed", st.subsPercent);

    const sRow2Y = 115.5;
    drawTrimStatCard(14, sRow2Y, "Porterías a Cero", st.cleanSheets, `${st.cleanSheets} en ${st.played} jugados`, "#10b981", st.cleanSheetsPercent);
    drawTrimStatCard(76.3, sRow2Y, "Goles Encajados", st.goalsConceded, `Promedio: ${st.avgGoals} g/p`, "#CB3524", st.goalsPercent);
    drawTrimStatCard(138.6, sRow2Y, "Penaltis Parados", `${st.penaltiesSaved}/${st.penaltiesFaced}`, "Efectividad penaltis", "#0891b2", st.penaltiesPercent);

    // Franja resumen de participación global
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...borderSoft);
    doc.roundedRect(14, 146.5, W - 28, 11.5, 3, 3, 'FD');
    doc.setFont("Roboto", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...navy);
    doc.text(
      `PARTICIPACIÓN GLOBAL:   Convocatorias: ${st.callUps}/${st.teamMatches} (${st.callUpsPercent}%)    •    Partidos Disputados: ${st.played}/${st.teamMatches} (${st.playedPercent}%)    •    Cuota de Minutos: ${st.minsPercent}%`,
      W / 2,
      153.8,
      { align: 'center' }
    );

    // 3. SECCIÓN TELARAÑA TÉCNICA (RADAR) + DESGLOSE DE ATRIBUTOS (SIN SOLAPAMIENTOS)
    doc.setFillColor(...royal);
    doc.roundedRect(14, 163.5, 3.5, 6.5, 1, 1, 'F');
    doc.setTextColor(...textDark);
    doc.setFont("Roboto", "bold");
    doc.setFontSize(11);
    doc.text("TELARAÑA DE ATRIBUTOS TÉCNICOS Y PERFIL DEL PORTERO", 20, 168.5);

    const radarBoxY = 173;
    const radarBoxH = 102;

    if (radarB64) {
      doc.addImage(radarB64, 'PNG', 14, radarBoxY, 108, radarBoxH);
    }

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...borderSoft);
    doc.roundedRect(126, radarBoxY, 70, radarBoxH, 4, 4, 'FD');

    doc.setTextColor(...navy);
    doc.setFont("Roboto", "bold");
    doc.setFontSize(8.5);
    doc.text("DESGLOSE DE ATRIBUTOS", 132, radarBoxY + 8.5);
    doc.setDrawColor(...borderSoft);
    doc.line(132, radarBoxY + 11, 190, radarBoxY + 11);

    const skillsArr = ((Array.isArray(effectiveSkills) && effectiveSkills.length > 0) ? effectiveSkills : DUMMY_GOALKEEPER.skills).slice(0, 8);
    const hasInitPdf = Array.isArray(gk.initialSkills) && gk.initialSkills.length > 0;
    const totalSk = skillsArr.length;
    const stepSkY = totalSk <= 5 ? 12.2 : (62 / totalSk);
    const barH = totalSk <= 6 ? 2.9 : 2.2;
    const fontSk = totalSk <= 6 ? 7.6 : 6.8;
    let skY = radarBoxY + (totalSk <= 5 ? 18.5 : 16.5);
    let sumInit = 0, countInit = 0;

    skillsArr.forEach((sk, idx) => {
      const val = Math.max(0, Math.min(100, Number(sk.A) || 0));
      const initVal = hasInitPdf ? resolveInitialSkillValue(sk, idx, gk.initialSkills) : null;
      if (initVal !== null) { sumInit += initVal; countInit += 1; }
      const diff = initVal !== null ? (val - initVal) : 0;

      doc.setTextColor(...textDark);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(fontSk);
      const cleanSubj = doc.splitTextToSize(String(sk.subject || '').toUpperCase(), 35)[0] || '';
      doc.text(cleanSubj, 132, skY);

      if (initVal !== null && diff !== 0) {
        doc.setTextColor(diff > 0 ? 16 : 203, diff > 0 ? 185 : 53, diff > 0 ? 129 : 36);
        doc.setFont("Roboto", "bolditalic");
        doc.setFontSize(fontSk - 0.3);
        doc.text(`${initVal} → ${val} (${diff > 0 ? `+${diff}` : diff})`, 190, skY, { align: 'right' });
      } else {
        doc.setTextColor(...royal);
        doc.setFont("Roboto", "bolditalic");
        doc.setFontSize(fontSk);
        doc.text(`${val}/100`, 190, skY, { align: 'right' });
      }

      doc.setFillColor(226, 232, 240);
      doc.roundedRect(132, skY + 1.5, 58, barH, 1.1, 1.1, 'F');
      if (val > 0) {
        doc.setFillColor(val >= 80 ? 16 : 39, val >= 80 ? 185 : 46, val >= 80 ? 129 : 97);
        doc.roundedRect(132, skY + 1.5, (58 * val) / 100, barH, 1.1, 1.1, 'F');
      }
      // Marcador vertical ámbar indicando dónde estaba en la Foto Inicial
      if (initVal !== null && initVal > 0 && initVal !== val) {
        const markerX = 132 + (58 * initVal) / 100;
        doc.setFillColor(245, 158, 11);
        doc.rect(markerX - 0.45, skY + 1.0, 0.9, barH + 1.0, 'F');
      }
      skY += stepSkY;
    });

    doc.setDrawColor(...borderSoft);
    doc.line(132, radarBoxY + 81.5, 190, radarBoxY + 81.5);
    const avgSkill = Math.round(skillsArr.reduce((acc, s) => acc + (Number(s.A) || 0), 0) / (skillsArr.length || 1));
    const avgInit = countInit > 0 ? Math.round(sumInit / countInit) : null;
    const avgDiff = avgInit !== null ? (avgSkill - avgInit) : 0;

    doc.setFillColor(...navy);
    doc.roundedRect(132, radarBoxY + 85.5, 58, 11, 3, 3, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont("Roboto", "bold");
    doc.setFontSize(7.4);
    const mediaTxt = (avgInit !== null && avgDiff !== 0)
      ? `MEDIA: ${avgInit} → ${avgSkill}/100 (${avgDiff > 0 ? `+${avgDiff}` : avgDiff})`
      : `MEDIA TÉCNICA GLOBAL: ${avgSkill}/100`;
    doc.text(mediaTxt, 161, radarBoxY + 92.3, { align: 'center' });

    // =========================================================
    // PÁGINA 3: DECISIÓN TÉCNICA Y BALANCE EJECUTIVO
    // =========================================================
    let currentPageNum = 3;
    doc.addPage();
    drawInteriorHeader(
      isFinal ? "Conclusiones y Balance de Temporada" : "Decisión Técnica y Balance Trimestral",
      currentPageNum
    );

    let y3 = 36;

    // 1. DECISIÓN TÉCNICA
    doc.setFillColor(...navy);
    doc.roundedRect(14, y3, W - 28, 28, 4, 4, 'F');
    doc.setFillColor(...redAtm);
    doc.roundedRect(14, y3, 4.5, 28, 2, 2, 'F');

    doc.setTextColor(252, 165, 165);
    doc.setFont("Roboto", "bold");
    doc.setFontSize(8);
    doc.text(
      isFinal ? "VALORACIÓN Y RECOMENDACIÓN TÉCNICA DE CIERRE DE TEMPORADA" : "DECISIÓN Y RECOMENDACIÓN TÉCNICA ACTUAL",
      23,
      y3 + 7.5
    );

    doc.setTextColor(255, 255, 255);
    doc.setFont("Roboto", "bolditalic");
    doc.setFontSize(13);
    doc.text((gk.technicalDecision?.title || 'Seguimiento Activo').toUpperCase(), 23, y3 + 15);

    doc.setFont("Roboto", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(226, 232, 240);
    const decReasonLines = doc.splitTextToSize(
      String(gk.technicalDecision?.reason || 'Evaluación continua según rendimiento en competición.'),
      W - 42
    ).slice(0, 2);
    doc.text(decReasonLines, 23, y3 + 21);
    y3 += 35;

    // 2. VALORACIÓN EJECUTIVA (4 PILARES DE 1 A 5)
    doc.setFillColor(...redAtm);
    doc.roundedRect(14, y3, 3.5, 6.5, 1, 1, 'F');
    doc.setTextColor(...textDark);
    doc.setFont("Roboto", "bold");
    doc.setFontSize(11);
    doc.text(
      isFinal ? `VALORACIÓN DE LA TEMPORADA ${seasonLabel}` : `VALORACIÓN DEL ${trimLabel}`,
      20,
      y3 + 5
    );
    y3 += 10;

    const pilares = [
      { l: 'EVOLUCIÓN TÉCNICA', v: parseInt(informe.trimValTecnica) || 4 },
      { l: 'MADUREZ TÁCTICA', v: parseInt(informe.trimValTactica) || 4 },
      { l: 'CONDICIÓN FÍSICA', v: parseInt(informe.trimValFisica) || 4 },
      { l: 'ACTITUD Y MENTALIDAD', v: parseInt(informe.trimValMental) || 4 }
    ];

    pilares.forEach((pil, i) => {
      const px = 14 + i * 46.2;
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...borderSoft);
      doc.roundedRect(px, y3, 43.4, 23, 3.5, 3.5, 'FD');

      doc.setTextColor(...textMuted);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(6.8);
      doc.text(pil.l, px + 21.7, y3 + 7, { align: 'center' });

      let dotX = px + 9.7;
      for (let d = 1; d <= 5; d++) {
        if (d <= pil.v) doc.setFillColor(...redAtm); else doc.setFillColor(226, 232, 240);
        doc.circle(dotX, y3 + 15.5, 2.2, 'F');
        dotX += 6;
      }
    });
    y3 += 30;

    // 3. BLOQUES CUALITATIVOS AMPLIOS (sin recorte de texto y con salto de página seguro)
    const drawTrimTextBlock = (title, content) => {
      const textVal = (content && String(content).trim() !== '')
        ? String(content).trim()
        : 'Sin observaciones adicionales registradas en este apartado.';
      doc.setFont("Roboto", "normal");
      doc.setFontSize(9);
      const lines = doc.splitTextToSize(textVal, W - 38).slice(0, 35);
      const boxH = Math.max(28, lines.length * 4.5 + 14);

      if (y3 + boxH > H - 18) {
        currentPageNum += 1;
        doc.addPage();
        drawInteriorHeader(
          isFinal ? "Balance de Temporada (Continuación)" : "Balance Trimestral (Continuación)",
          currentPageNum
        );
        y3 = 36;
      }

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...borderSoft);
      doc.roundedRect(14, y3, W - 28, boxH, 3.5, 3.5, 'FD');

      doc.setFillColor(...navy);
      doc.roundedRect(14, y3, 3.2, boxH, 1.5, 1.5, 'F');

      doc.setTextColor(...navy);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(8.5);
      doc.text(title.toUpperCase(), 21, y3 + 7.5);

      doc.setTextColor(...textDark);
      doc.setFont("Roboto", "normal");
      doc.setFontSize(9);
      doc.text(lines, 21, y3 + 14);
      y3 += boxH + 5.5;
    };

    drawTrimTextBlock(
      isFinal
        ? "1. Balance Global y Logros Consolidados en la Temporada"
        : "1. Evolución Global y Logros Consolidados en el Trimestre",
      informe.trimEvolucion
    );
    drawTrimTextBlock(
      isFinal
        ? "2. Aspectos Prioritarios a Consolidar"
        : "2. Aspectos Prioritarios a Potenciar",
      informe.trimAspectosMejora
    );
    drawTrimTextBlock(
      isFinal
        ? "3. Proyección y Objetivos para la Próxima Temporada"
        : "3. Hoja de Ruta y Objetivos para el Próximo Trimestre",
      informe.trimObjetivosProx
    );

    // Sello Veredicto Global (siempre visible, salta de página si no cabe)
    const veredicto = (informe.valoracionGeneral || 'ALTA').toUpperCase();
    const verColor = veredicto === 'EXCEPCIONAL' ? [16, 185, 129] : veredicto === 'ALTA' ? [39, 46, 97] : veredicto === 'BAJA' ? [203, 53, 36] : [234, 179, 8];
    if (y3 + 18 > H - 16) {
      currentPageNum += 1;
      doc.addPage();
      drawInteriorHeader(
        isFinal ? "Calificación Final de Temporada" : "Calificación Global del Trimestre",
        currentPageNum
      );
      y3 = 36;
    }
    doc.setFillColor(...verColor);
    doc.roundedRect(14, y3 + 2, W - 28, 14, 3.5, 3.5, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont("Roboto", "bolditalic");
    doc.setFontSize(11);
    doc.text(
      isFinal
        ? `CALIFICACIÓN FINAL DE LA TEMPORADA:  ${veredicto}`
        : `CALIFICACIÓN GLOBAL DEL TRIMESTRE:  ${veredicto}`,
      W / 2,
      y3 + 10.8,
      { align: 'center' }
    );

    // =========================================================
    // PÁGINA 4+: HISTORIAL COMPLETO DE PARTIDOS DE LA TEMPORADA
    // =========================================================
    currentPageNum += 1;
    doc.addPage();
    drawInteriorHeader(
      isFinal ? "Historial Completo de Partidos de la Temporada" : "Registro Oficial de Partidos y Actuaciones",
      currentPageNum
    );

    const drawMatchesTableHeader = (startY) => {
      doc.setFillColor(...navy);
      doc.roundedRect(14, startY, W - 28, 9.5, 2.5, 2.5, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(7.5);
      doc.text("FECHA", 17, startY + 6.2);
      doc.text("COMPETICIÓN", 38, startY + 6.2);
      doc.text("RIVAL", 78, startY + 6.2);
      doc.text("CAMPO", 124, startY + 6.2);
      doc.text("RES.", 160, startY + 6.2, { align: 'center' });
      doc.text("COND.", 173, startY + 6.2, { align: 'center' });
      doc.text("MIN.", 184, startY + 6.2, { align: 'center' });
      doc.text("G.E.", 192.5, startY + 6.2, { align: 'center' });
      return startY + 12.5;
    };

    if (iCalendar) doc.addImage(iCalendar, 'PNG', 14, 33.5, 5.5, 5.5);
    doc.setTextColor(...textDark);
    doc.setFont("Roboto", "bolditalic");
    doc.setFontSize(13);
    doc.text(
      isFinal
        ? `PARTIDOS DISPUTADOS EN LA TEMPORADA ${seasonLabel} (${st.gkMatchesAll.length} CONVOCATORIAS)`
        : `HISTORIAL COMPLETO DE PARTIDOS (${st.gkMatchesAll.length} CONVOCATORIAS)`,
      21.5,
      38
    );

    let tY = drawMatchesTableHeader(43);

    if (st.gkMatchesAll.length === 0) {
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...borderSoft);
      doc.roundedRect(14, tY, W - 28, 18, 3, 3, 'FD');
      doc.setTextColor(...textMuted);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(9);
      doc.text("No existen partidos registrados en el calendario para este portero.", W / 2, tY + 10.5, { align: 'center' });
    } else {
      st.gkMatchesAll.forEach((m, idx) => {
        if (tY > H - 24) {
          currentPageNum += 1;
          doc.addPage();
          drawInteriorHeader("Registro Oficial de Partidos (Continuación)", currentPageNum);
          tY = drawMatchesTableHeader(36);
        }

        doc.setFillColor(idx % 2 === 0 ? 255 : 246, idx % 2 === 0 ? 255 : 249, idx % 2 === 0 ? 255 : 254);
        doc.rect(14, tY - 3.5, W - 28, 9.5, 'F');
        doc.setDrawColor(...borderSoft);
        doc.setLineWidth(0.25);
        doc.line(14, tY + 6, W - 14, tY + 6);

        const rival = rivals.find(r => r.id === m.rivalId);
        const mParts = (m.date || '').split('-');
        const mDateStr = mParts.length === 3 ? `${mParts[2]}/${mParts[1]}/${mParts[0]}` : (m.date || '--');

        doc.setTextColor(...textMuted);
        doc.setFont("Roboto", "bold");
        doc.setFontSize(7.5);
        doc.text(mDateStr, 17, tY + 2.2);

        const compLabel = `${m.league || 'Liga'}${m.matchday ? ` (J${m.matchday})` : ''}`;
        doc.setFont("Roboto", "normal");
        doc.text(doc.splitTextToSize(compLabel, 37)[0] || '--', 38, tY + 2.2);

        doc.setTextColor(...textDark);
        doc.setFont("Roboto", "bold");
        const rivStr = rival ? getMatchRivalName(rival, m).toUpperCase() : 'RIVAL';
        doc.text(doc.splitTextToSize(rivStr, 43)[0] || 'RIVAL', 78, tY + 2.2);

        doc.setTextColor(...textMuted);
        doc.setFont("Roboto", "normal");
        doc.text(doc.splitTextToSize(m.field || '--', 28)[0] || '--', 124, tY + 2.2);

        const hasRes = m.goalsMyTeam !== undefined && m.goalsMyTeam !== '' && m.goalsRival !== undefined && m.goalsRival !== '';
        doc.setTextColor(...textDark);
        doc.setFont("Roboto", "bold");
        doc.text(hasRes ? `${m.goalsMyTeam}-${m.goalsRival}` : 'Pend.', 160, tY + 2.2, { align: 'center' });

        let condText = '-';
        const rawStarter = m.gkStarter?.[gk.id];
        const isTitular = rawStarter === true || String(rawStarter) === 'true';
        const isExplicitSub = rawStarter === false || String(rawStarter) === 'false';
        const otherIsTitular = Object.entries(m.gkStarter || {}).some(
          ([id, val]) => id !== gk.id && (val === true || String(val) === 'true')
        );
        const matchAlreadyPlayed = isMatchPlayed(m) || hasRes || !isNaN(parseInt(m.gkMinutes?.[gk.id]));
        const soloConvocadoPlayed = !otherIsTitular && !isExplicitSub && (m.goalkeeperIds || []).length === 1 && parseInt(m.gkMinutes?.[gk.id]) > 0;

        if (isTitular || soloConvocadoPlayed) {
          condText = 'TIT';
        } else if (isExplicitSub || otherIsTitular || matchAlreadyPlayed) {
          condText = 'SUP';
        }
        if (condText === 'TIT') doc.setTextColor(16, 185, 129);
        else if (condText === 'SUP') doc.setTextColor(249, 115, 22);
        else doc.setTextColor(...textMuted);
        doc.setFont("Roboto", "bold");
        doc.text(condText, 173, tY + 2.2, { align: 'center' });

        const minsVal = parseInt(m.gkMinutes?.[gk.id]);
        doc.setTextColor(...textDark);
        doc.setFont("Roboto", "bold");
        doc.text(!isNaN(minsVal) ? `${minsVal}'` : '-', 184, tY + 2.2, { align: 'center' });

        const playedThis = !isNaN(minsVal) && minsVal > 0;
        const geThis = playedThis ? resolveGkGoalsInMatch(m, gk.id) : null;
        if (geThis !== null) {
          if (geThis === 0) doc.setTextColor(16, 185, 129);
          else doc.setTextColor(...redAtm);
          doc.text(String(geThis), 192.5, tY + 2.2, { align: 'center' });
        } else {
          doc.setTextColor(...textMuted);
          doc.text('-', 192.5, tY + 2.2, { align: 'center' });
        }

        tY += 9.5;
      });
    }

    const cleanTag = isFinal
      ? `TEMPORADA_${seasonLabel.replace(/[^0-9a-zA-Z]/g, '-')}`
      : isParcial
        ? `HASTA_${periodTo}`
        : trimLabel.replace(/\s+/g, '_').replace(/[^\w]/g, '');
    const filePrefix = isFinal ? 'FINAL' : isParcial ? 'PARCIAL' : 'TRIMESTRAL';
    doc.save(`INFORME_${filePrefix}_${cleanTag}_${gk.name.replace(/\s+/g, '_').toUpperCase()}.pdf`);
    if (showNotification) {
      showNotification(
        isFinal
          ? "Informe Final de Temporada exportado con éxito"
          : isParcial
            ? "Corte Acumulado Hasta la Fecha exportado con éxito"
            : "Informe Trimestral exportado con éxito",
        "success"
      );
    }
  } catch (err) {
    console.error("Error generando Dossier 360° PDF:", err);
    if (showNotification) showNotification("Error al generar el PDF", "error");
  }
};

// ==========================================
// GENERADOR UNIFICADO DE TODOS LOS INFORMES EN ESTILO VISION OS 360°
// ==========================================
// Helpers de fechas para Trimestres reales, Corte Hasta la Fecha y Temporada Completa
const getTrimesterDefaultDates = (periodo = '1º Trimestre', seasonStr = '2026/27') => {
  const m = String(seasonStr || '').match(/^(\d{4})[\/\-](\d{2,4})$/);
  const startYr = m ? parseInt(m[1], 10) : new Date().getFullYear();
  const endYr = startYr + 1;
  const todayStr = new Date().toISOString().split('T')[0];

  if (periodo === 'parcial') return { from: `${startYr}-08-01`, to: todayStr };
  if (periodo === '2º Trimestre') return { from: `${endYr}-01-01`, to: `${endYr}-03-31` };
  if (periodo === '3º Trimestre') return { from: `${endYr}-04-01`, to: `${endYr}-07-31` };
  return { from: `${startYr}-08-01`, to: `${startYr}-12-31` }; // 1º Trimestre por defecto
};

const filterMatchesForReportPeriod = (matches = [], informe = {}, activeSeason = '2026/27') => {
  if (!Array.isArray(matches)) return [];
  if (informe?.tipo === 'final') return matches;

  const seasonStr = informe?.trimTemporada || activeSeason || '2026/27';
  const isParcial = informe?.tipo === 'parcial';
  const defaults = getTrimesterDefaultDates(isParcial ? 'parcial' : (informe?.trimestrePeriodo || '1º Trimestre'), seasonStr);

  const fromDate = informe?.trimFechaDesde || defaults.from;
  const toDate = isParcial
    ? (informe?.trimFechaHasta || informe?.fecha || defaults.to)
    : (informe?.trimFechaHasta || defaults.to);

  return matches.filter(mt => {
    if (!mt?.date) return false;
    return mt.date >= fromDate && mt.date <= toDate;
  });
};

const exportarInformePDFVectorial = async (gk, informe, darkMode, showNotification, matches = [], rivals = [], activeSeason = '2026/27') => {
  if (informe?.tipo === 'trimestral' || informe?.tipo === 'parcial' || informe?.tipo === 'final') {
    return exportarInformeTrimestralPDF(gk, informe, matches, rivals, activeSeason, showNotification);
  }

  try {
    if (showNotification) {
      showNotification(`Generando Informe ${(informe.tipo || '').toUpperCase()} con diseño visionOS...`, "success");
    }

    const jspdfModule = await loadJsPDF();
    const doc = new jspdfModule.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    await loadCustomFonts(doc);

    const safeImgLoad = (url) => new Promise((resolve) => {
      if (!url) return resolve(null);
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          canvas.getContext('2d').drawImage(img, 0, 0);
          resolve(canvas.toDataURL('image/png'));
        } catch (e) {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });

    const st = computeGkFullTrimestralStats(gk, matches);
    const [photoB64, atmShieldB64, torneoLogoB64, qrCodeB64] = await Promise.all([
      loadGkPhotoBase64(gk?.photoUrl, gk?.name || 'Portero', false),
      safeImgLoad(ESCUDO_ATM_URL),
      informe.logoTorneo ? safeImgLoad(informe.logoTorneo) : Promise.resolve(null),
      (informe.tipo === 'torneo' && informe.id)
        ? safeImgLoad(`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(`${window.location.origin}${window.location.pathname}?view=torneo&id=${informe.id}`)}&color=272E61&margin=1`)
        : Promise.resolve(null)
    ]);

    const W = 210, H = 297;
    const navy = [39, 46, 97];       // #272E61 Azul Oficial ATM
    const royal = [35, 65, 148];     // #234194 Azul Real
    const redAtm = [203, 53, 36];    // #CB3524 Rojo Corporativo ATM
    const bgLight = [242, 245, 252]; // #F2F5FC Fondo visionOS
    const textDark = [24, 34, 75];
    const textMuted = [100, 116, 139];
    const borderSoft = [219, 228, 243];

    const seasonLabel = activeSeason || '2026/27';
    const fParts = (informe.fecha || '').split('-');
    const fechaFmt = fParts.length === 3 ? `${fParts[2]}/${fParts[1]}/${fParts[0]}` : (informe.fecha || '--');
    const parsedBirth = parseInt(gk?.birthYear);
    const computedAge = (!isNaN(parsedBirth) && parsedBirth > 1950) ? (new Date().getFullYear() - parsedBirth) : (gk?.age || '--');
    const formVal = Number(parseFloat(gk?.form || 5.0)).toFixed(1);

    // Metadatos dinámicos según modalidad de informe
    const metaByType = {
      partido: {
        tagLeft: 'PARTIDO',
        tagRight: `${informe.partidoJornada ? `JORNADA ${informe.partidoJornada}` : 'OFICIAL'}  •  ${seasonLabel}`,
        kicker: 'ANÁLISIS TÉCNICO-TÁCTICO DE PARTIDO',
        subPill: `${(gk?.team || 'ATLETI').toUpperCase()}  •  VS ${(informe.rival || 'RIVAL').toUpperCase()}  •  ${fechaFmt}`,
        hdrPrefix: 'INFORME DE PARTIDO',
        hdrBadge: informe.partidoJornada ? `JORNADA ${informe.partidoJornada}` : 'PARTIDO',
        floatTop: 'NOTA',
        floatVal: `${informe.nota || '-'}/10`
      },
      torneo: {
        tagLeft: 'TORNEO',
        tagRight: `${(informe.posFinalTorneo || seasonLabel).toUpperCase().substring(0, 20)}`,
        kicker: 'MEMORIA OFICIAL DE RENDIMIENTO EN TORNEO',
        subPill: `${(informe.titulo || 'TORNEO').toUpperCase()}  •  ${(gk?.team || 'ATLETI').toUpperCase()}  •  ${fechaFmt}`,
        hdrPrefix: 'INFORME DE TORNEO',
        hdrBadge: 'TORNEO',
        floatTop: 'FORMA',
        floatVal: `${formVal}/10`
      },
      semestral: {
        tagLeft: 'SEMESTRAL',
        tagRight: `TEMPORADA ${seasonLabel}`,
        kicker: 'EVALUACIÓN DE RENDIMIENTO SEMESTRAL',
        subPill: `${(gk?.team || 'CANTERA ATM').toUpperCase()}  •  ${(gk?.league || 'COMPETICIÓN').toUpperCase()}  •  ${fechaFmt}`,
        hdrPrefix: 'EVALUACIÓN SEMESTRAL',
        hdrBadge: 'SEMESTRAL',
        floatTop: 'FORMA',
        floatVal: `${formVal}/10`
      },
      objetivos: {
        tagLeft: 'OBJETIVOS',
        tagRight: `PLANIFICACIÓN ${seasonLabel}`,
        kicker: 'PLANIFICACIÓN Y MATRIZ DE COMPETENCIAS',
        subPill: `${(informe.titulo || 'PLAN DE OBJETIVOS').toUpperCase()}  •  ${(gk?.team || 'ATLETI').toUpperCase()}  •  ${fechaFmt}`,
        hdrPrefix: 'PLAN DE OBJETIVOS',
        hdrBadge: 'OBJETIVOS',
        floatTop: 'FORMA',
        floatVal: `${formVal}/10`
      },
      flash: {
        tagLeft: 'SCOUTING',
        tagRight: `CAPTACIÓN  •  ${seasonLabel}`,
        kicker: 'INFORME TÉCNICO DE SCOUTING FLASH',
        subPill: `${(gk?.team || 'CAPTACIÓN ATM').toUpperCase()}  •  ${(informe.flashTipo || 'PERFIL PORTERO').toUpperCase()}  •  ${fechaFmt}`,
        hdrPrefix: 'SCOUTING FLASH',
        hdrBadge: 'SCOUTING',
        floatTop: 'POTENCIAL',
        floatVal: String(informe.flashPotencial || formVal).toUpperCase().substring(0, 7)
      }
    };
    const meta = metaByType[informe.tipo] || metaByType.partido;

    // KPIs inferiores de la Portada adaptados al tipo de informe
    let coverKpis = [];
    if (informe.tipo === 'partido') {
      coverKpis = [
        { l: 'MINUTOS', v: `${informe.partidoMinutos || '0'}'`, c: [56, 189, 248] },
        { l: 'RESULTADO', v: String(informe.partidoResultado || '- : -').substring(0, 9), c: [255, 255, 255] },
        { l: 'PARADAS', v: String(informe.statParadas ?? 0), c: [52, 211, 153] },
        { l: 'GOLES ENC.', v: String(informe.statGoles ?? 0), c: [252, 165, 165] },
        { l: 'NOTA PARTIDO', v: `${informe.nota || '-'}/10`, c: [251, 191, 36] }
      ];
    } else if (informe.tipo === 'torneo') {
      const tMatches = Array.isArray(informe.partidosTorneo) ? informe.partidosTorneo : [];
      let tMins = 0, tGoals = 0;
      tMatches.forEach(m => {
        tMins += parseInt(m.minutes) || 0;
        tGoals += parseInt(m.goalsConcededByGk !== '-' && m.goalsConcededByGk !== '' && m.goalsConcededByGk !== undefined ? m.goalsConcededByGk : m.goalsRival) || 0;
      });
      const tAvg = tMatches.length > 0 ? (tGoals / tMatches.length).toFixed(2) : '0.00';
      coverKpis = [
        { l: 'PARTIDOS', v: String(tMatches.length), c: [56, 189, 248] },
        { l: 'MINUTOS', v: `${tMins}'`, c: [255, 255, 255] },
        { l: 'GOLES ENC.', v: String(tGoals), c: [252, 165, 165] },
        { l: 'MEDIA G.C.', v: tAvg, c: [196, 181, 253] },
        { l: 'PUESTO', v: String(informe.posFinalTorneo || '-').toUpperCase().substring(0, 9), c: [251, 191, 36] }
      ];
    } else if (informe.tipo === 'semestral') {
      coverKpis = [
        { l: 'JORNADA', v: String(informe.jornadaActual || st.teamMatches || '-'), c: [56, 189, 248] },
        { l: 'CONVOCATORIAS', v: String(informe.convocatorias || st.callUps || '0'), c: [255, 255, 255] },
        { l: 'TITULAR', v: String(informe.titular || st.starts || '0'), c: [196, 181, 253] },
        { l: 'GOLES ENC.', v: String(informe.golesEncajados || st.goalsConceded || '0'), c: [252, 165, 165] },
        { l: 'VALORACIÓN', v: String(informe.valoracionGeneral || 'ALTA').toUpperCase().substring(0, 8), c: [52, 211, 153] }
      ];
    } else if (informe.tipo === 'objetivos') {
      const objKeys = [
        'objDefBlocajeFrontal', 'objDefBlocajeLatRaso', 'objDefBlocajeLatMed', 'objDefDesvioRaso', 'objDefDesvioMed',
        'objDefReduccion', 'objDefApertura', 'objDefReincorp', 'objDefBlocajeAereo', 'objDefDespeje',
        'objOfPaseManoRaso', 'objOfPaseManoAlto', 'objOfPaseManoPicado', 'objOfPerfilamiento', 'objOfPaseRasoPie', 'objOfPaseAltoPie', 'objOfVoleas'
      ];
      const vals = objKeys.map(k => parseInt(informe[k])).filter(v => !isNaN(v) && v > 0);
      const dominados = vals.filter(v => v >= 4).length;
      const enProceso = vals.filter(v => v === 3).length;
      const inicial = vals.filter(v => v <= 2).length;
      const mediaObj = vals.length > 0 ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : '-';
      coverKpis = [
        { l: 'EVALUADOS', v: String(vals.length), c: [56, 189, 248] },
        { l: 'DOMINADOS (4-5)', v: String(dominados), c: [52, 211, 153] },
        { l: 'EN PROCESO (3)', v: String(enProceso), c: [251, 191, 36] },
        { l: 'INICIAL (1-2)', v: String(inicial), c: [252, 165, 165] },
        { l: 'MEDIA / 5', v: String(mediaObj), c: [255, 255, 255] }
      ];
    } else {
      coverKpis = [
        { l: 'PERFIL', v: String(informe.flashTipo || '-').toUpperCase().substring(0, 8), c: [56, 189, 248] },
        { l: 'ALTURA', v: String(informe.flashAltura || gk?.height || '-').substring(0, 8), c: [255, 255, 255] },
        { l: 'NIVEL', v: String(informe.flashNivel || '-').toUpperCase().substring(0, 8), c: [196, 181, 253] },
        { l: 'CONCENTR.', v: `${informe.flashConcentracionNota || '-'}/5`, c: [52, 211, 153] },
        { l: 'VEREDICTO', v: String(informe.flashEstado || 'ACTIVO').toUpperCase().substring(0, 8), c: [251, 191, 36] }
      ];
    }

    // =========================================================
    // PÁGINA 1: PORTADA ESPECTACULAR VISION OS CORPORATIVA ATM
    // =========================================================
    doc.setFillColor(26, 35, 78);
    doc.rect(0, 0, W, H, 'F');

    doc.setFillColor(39, 46, 97);
    doc.triangle(0, 0, W, 0, 0, 145, 'F');
    doc.setFillColor(...redAtm);
    doc.rect(0, 0, W, 4, 'F');

    // Dorsal monumental de marca de agua
    doc.setTextColor(34, 48, 102);
    doc.setFont("Roboto", "bolditalic");
    doc.setFontSize(230);
    doc.text(String(gk?.number || '1'), W - 16, 175, { align: 'right' });

    // Insignia Superior Izquierda en Portada: Insignia de Podio/Clasificación en Torneo o Píldora Doble Corporativa
    if (informe.tipo === 'torneo' && String(informe.posFinalTorneo || '').trim() !== '') {
      const coverRankImg = generateTournamentRankBadgeB64(informe.posFinalTorneo);
      doc.addImage(coverRankImg, 'PNG', 16, 13.5, 76, 25);
    } else {
      doc.setFont("Roboto", "bolditalic");
      doc.setFontSize(10);
      const leftW = doc.getTextWidth(meta.tagLeft) + 12;
      doc.setFontSize(10.5);
      const rightW = Math.min(92, doc.getTextWidth(meta.tagRight) + 14);
      const totalBadgeW = leftW + rightW;

      doc.setFillColor(...redAtm);
      doc.setDrawColor(255, 255, 255);
      doc.setLineWidth(0.45);
      doc.roundedRect(16, 17, totalBadgeW, 14, 4.5, 4.5, 'FD');

      doc.setFillColor(255, 255, 255);
      doc.roundedRect(16.6, 17.6, leftW, 12.8, 4, 4, 'F');

      doc.setTextColor(...navy);
      doc.setFont("Roboto", "bolditalic");
      doc.setFontSize(9.8);
      doc.text(meta.tagLeft, 16.6 + leftW / 2, 25.4, { align: 'center' });

      doc.setTextColor(255, 255, 255);
      doc.setFont("Roboto", "bolditalic");
      doc.setFontSize(10.2);
      doc.text(meta.tagRight, 16.6 + leftW + rightW / 2 - 0.3, 25.5, { align: 'center', maxWidth: rightW - 4 });
    }

    // Medallón Perla Escudo ATM (y Logo de Torneo si procede)
    if (informe.tipo === 'torneo' && torneoLogoB64) {
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(W - 63, 13, 22, 22, 5, 5, 'F');
      doc.addImage(torneoLogoB64, 'PNG', W - 60.5, 15.5, 17, 17);
    }
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(W - 38, 13, 22, 22, 5, 5, 'F');
    if (atmShieldB64) doc.addImage(atmShieldB64, 'PNG', W - 35.5, 15.5, 17, 17);

    // Retrato editorial redondeado con Píldora Flotante visionOS integrada
    const coverCardReportB64 = await generateCoverPortraitCardB64(
      gk?.photoUrl,
      gk?.name || 'Portero',
      meta.floatTop,
      meta.floatVal,
      140,
      146
    );
    if (coverCardReportB64) {
      doc.addImage(coverCardReportB64, 'PNG', 35, 42, 140, 146);
    }

    // Si es Torneo con QR activo, placa cristal con QR en esquina inferior izquierda del retrato
    if (informe.tipo === 'torneo' && qrCodeB64) {
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(41, 158, 24, 25, 3.5, 3.5, 'F');
      doc.addImage(qrCodeB64, 'PNG', 43, 159.5, 20, 20);
      doc.setTextColor(...navy);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(5.2);
      doc.text("QR INTERACTIVO", 53, 181.6, { align: 'center' });
    }

    // Subtítulo Dorado 100% centrado
    if (typeof doc.setCharSpace === 'function') doc.setCharSpace(0);
    doc.setTextColor(251, 191, 36);
    doc.setFont("Roboto", "bolditalic");
    doc.setFontSize(12);
    doc.text(meta.kicker, W / 2, 202, { align: 'center' });

    // Nombre del portero auto-escalable centrado
    const coverName = `${gk?.number ? `#${gk.number} ` : ''}${(gk?.name || 'PORTERO').toUpperCase()}`;
    let coverNameSize = 30;
    doc.setFont("Roboto", "bolditalic");
    doc.setFontSize(coverNameSize);
    while (doc.getTextWidth(coverName) > 176 && coverNameSize > 16) {
      coverNameSize -= 1;
      doc.setFontSize(coverNameSize);
    }
    doc.setTextColor(255, 255, 255);
    doc.text(coverName, W / 2, 215.5, { align: 'center' });

    // Píldora Rojiblanca Categoría + Contexto + Fecha
    doc.setFont("Roboto", "bold");
    doc.setFontSize(8.5);
    const subW = Math.min(182, doc.getTextWidth(meta.subPill) + 14);
    doc.setFillColor(...redAtm);
    doc.roundedRect((W - subW) / 2, 222, subW, 8.5, 4, 4, 'F');
    doc.setTextColor(255, 255, 255);
    doc.text(meta.subPill, W / 2, 227.5, { align: 'center', maxWidth: 176 });

    // Tarjeta Cristal Inferior con 5 KPIs en Portada
    doc.setFillColor(30, 44, 96);
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.35);
    doc.roundedRect(16, 239, W - 32, 34, 5, 5, 'FD');

    const colW = (W - 32) / 5;
    coverKpis.forEach((k, idx) => {
      const kx = 16 + idx * colW + colW / 2;
      if (idx > 0) {
        doc.setDrawColor(71, 85, 135);
        doc.line(16 + idx * colW, 245, 16 + idx * colW, 267);
      }
      doc.setTextColor(...k.c);
      doc.setFont("Roboto", "bolditalic");
      let vSize = 15.5;
      doc.setFontSize(vSize);
      while (doc.getTextWidth(String(k.v)) > colW - 5 && vSize > 9.5) {
        vSize -= 1;
        doc.setFontSize(vSize);
      }
      doc.text(String(k.v), kx, 255, { align: 'center' });
      doc.setTextColor(203, 213, 225);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(6.6);
      doc.text(k.l, kx, 264, { align: 'center' });
    });

    doc.setTextColor(148, 163, 184);
    doc.setFont("Roboto", "bold");
    doc.setFontSize(7.5);
    doc.text("DEPARTAMENTO DE PORTEROS  •  CLUB ATLÉTICO DE MADRID", W / 2, 286, { align: 'center' });

    // =========================================================
    // SISTEMA INTERIOR VISION OS (CABECERA, FICHA PORTERO Y BENTO)
    // =========================================================
    let pageNum = 1;
    let curY = 35;

    const addInteriorPage = (sectionSub) => {
      pageNum += 1;
      doc.addPage();
      doc.setFillColor(...bgLight);
      doc.rect(0, 0, W, H, 'F');

      // Barra superior corporativa visionOS
      doc.setFillColor(...navy);
      doc.rect(0, 0, W, 28, 'F');
      doc.setFillColor(...redAtm);
      doc.rect(0, 0, W, 2.2, 'F');

      // Medallón perla escudo ATM
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(14, 6, 16, 16, 3.5, 3.5, 'F');
      if (atmShieldB64) doc.addImage(atmShieldB64, 'PNG', 16, 8, 12, 12);

      const hdrTitle = `${meta.hdrPrefix} · ${(gk?.name || 'PORTERO').toUpperCase()}`;
      let hdrSize = 13.5;
      doc.setFont("Roboto", "bolditalic");
      doc.setFontSize(hdrSize);
      while (doc.getTextWidth(hdrTitle) > 116 && hdrSize > 9.5) {
        hdrSize -= 0.5;
        doc.setFontSize(hdrSize);
      }
      doc.setTextColor(255, 255, 255);
      doc.text(hdrTitle, 34, 14);

      doc.setFont("Roboto", "bold");
      doc.setFontSize(7.8);
      doc.setTextColor(186, 230, 253);
      doc.text(`${sectionSub.toUpperCase()}  •  ${gk?.team || 'ACADEMIA'}  •  ${fechaFmt}`, 34, 20);

      // Píldora derecha en Cristal visionOS HD
      const hdrPillImg = generateHeaderGlassPillB64(meta.hdrBadge);
      doc.addImage(hdrPillImg, 'PNG', W - 56, 8, 42, 11.5);

      // Pie institucional numerado
      doc.setDrawColor(...borderSoft);
      doc.setLineWidth(0.3);
      doc.line(14, H - 12, W - 14, H - 12);
      doc.setTextColor(...textMuted);
      doc.setFontSize(7);
      doc.setFont("Roboto", "bold");
      doc.text("CLUB ATLÉTICO DE MADRID · DEPARTAMENTO DE PORTEROS · DOSSIER OFICIAL", 14, H - 7.5);
      doc.text(`PÁG. ${pageNum}`, W - 14, H - 7.5, { align: 'right' });

      curY = 35;
    };

    const ensureSpace = (neededH, sectionSub = 'Continuación del Informe') => {
      if (curY + neededH > H - 18) {
        addInteriorPage(sectionSub);
        return true;
      }
      return false;
    };

    // Cabecera de Ficha Oficial del Portero en Página 2 (idéntica al Trimestral 360°)
    const drawGkIdentityBanner = (boxLabel = 'ESTADO DE FORMA', boxVal = formVal, boxSub = `Temp. ${seasonLabel}`) => {
      doc.setFillColor(...navy);
      doc.roundedRect(14, curY, W - 28, 36, 4.5, 4.5, 'F');

      doc.setFillColor(51, 88, 158);
      doc.roundedRect(18, curY + 3.5, 24, 29, 3, 3, 'F');
      if (photoB64) doc.addImage(photoB64, 'PNG', 18, curY + 3.5, 24, 29);

      doc.setTextColor(125, 211, 252);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(7.3);
      doc.text("FICHA TÉCNICA OFICIAL DEL PORTERO", 47, curY + 8.5);

      doc.setTextColor(255, 255, 255);
      doc.setFont("Roboto", "bolditalic");
      doc.setFontSize(16);
      doc.text(`${gk?.number ? `#${gk.number} · ` : ''}${(gk?.name || 'PORTERO').toUpperCase()}`, 47, curY + 16.5);

      doc.setFont("Roboto", "bold");
      doc.setFontSize(8.3);
      doc.setTextColor(226, 232, 240);
      doc.text(`${gk?.team || 'Academia'}  |  ${gk?.league || 'Competición'} ${gk?.group ? `(${gk.group})` : ''}`, 47, curY + 23);

      doc.setFontSize(7.8);
      doc.setTextColor(186, 230, 253);
      doc.text(
        `Nac.: ${(gk?.nationality || 'España').toUpperCase()}   •   Edad: ${computedAge} años   •   Pie: ${gk?.foot || 'Derecho'}   •   Mano: ${gk?.hand || 'Derecha'}`,
        47,
        curY + 30
      );

      const idGlassImg = generateIdentityStatGlassB64(boxLabel, boxVal, boxSub);
      doc.addImage(idGlassImg, 'PNG', W - 55, curY + 3, 37, 30);

      curY += 42;
    };

    const drawSectionTitle = (title, accent = redAtm, sectionSub) => {
      ensureSpace(16, sectionSub || title);
      doc.setFillColor(...accent);
      doc.roundedRect(14, curY, 3.5, 6.5, 1, 1, 'F');
      doc.setTextColor(...textDark);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(10.8);
      doc.text(title.toUpperCase(), 20, curY + 5);
      curY += 9.5;
    };

    const drawBentoKpiRow = (items, cols = 4, sectionSub) => {
      const gap = 3.5;
      const cardW = (W - 28 - gap * (cols - 1)) / cols;
      const cardH = 19;
      for (let i = 0; i < items.length; i += cols) {
        ensureSpace(cardH + 4, sectionSub);
        const rowItems = items.slice(i, i + cols);
        rowItems.forEach((it, idx) => {
          const bx = 14 + idx * (cardW + gap);
          doc.setFillColor(255, 255, 255);
          doc.setDrawColor(...borderSoft);
          doc.setLineWidth(0.4);
          doc.roundedRect(bx, curY, cardW, cardH, 3, 3, 'FD');

          doc.setTextColor(...textMuted);
          doc.setFont("Roboto", "bold");
          doc.setFontSize(6.8);
          doc.text(String(it.l || '').toUpperCase(), bx + 4, curY + 6.2);

          doc.setTextColor(...(it.color || textDark));
          doc.setFont("Roboto", "bolditalic");
          let fs = 13.5;
          doc.setFontSize(fs);
          const valStr = String(it.v !== undefined && it.v !== '' ? it.v : '--');
          while (doc.getTextWidth(valStr) > cardW - 8 && fs > 8.5) {
            fs -= 0.5;
            doc.setFontSize(fs);
          }
          doc.text(valStr, bx + 4, curY + 14.8);
        });
        curY += cardH + 3.5;
      }
      curY += 2;
    };

    const drawVisionTextCard = (title, rawText, accent = navy, forceShow = false, sectionSub) => {
      const clean = rawText !== undefined && rawText !== null ? String(rawText).trim() : '';
      if (!clean && !forceShow) return;
      const content = clean || 'Sin observaciones adicionales registradas en este apartado.';
      doc.setFont("Roboto", "normal");
      doc.setFontSize(8.8);
      const lines = doc.splitTextToSize(content, W - 40).slice(0, 14);
      const boxH = Math.max(20, lines.length * 4.4 + 12.5);
      ensureSpace(boxH + 4.5, sectionSub);

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...borderSoft);
      doc.setLineWidth(0.4);
      doc.roundedRect(14, curY, W - 28, boxH, 3.5, 3.5, 'FD');

      doc.setFillColor(...accent);
      doc.roundedRect(14, curY, 3.2, boxH, 1.5, 1.5, 'F');

      doc.setTextColor(...navy);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(8);
      doc.text(title.toUpperCase(), 20.5, curY + 6.8);

      doc.setTextColor(...textDark);
      doc.setFont("Roboto", "normal");
      doc.setFontSize(8.8);
      doc.text(lines, 20.5, curY + 12.8);

      curY += boxH + 4;
    };

    const drawPillarsRow4 = (pilares, maxVal = 5, sectionSub) => {
      ensureSpace(26, sectionSub);
      pilares.forEach((pil, i) => {
        const px = 14 + i * 46.2;
        const val = parseInt(pil.v) || 0;
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(...borderSoft);
        doc.roundedRect(px, curY, 43.4, 22, 3.5, 3.5, 'FD');

        doc.setTextColor(...textMuted);
        doc.setFont("Roboto", "bold");
        doc.setFontSize(6.8);
        doc.text(pil.l.toUpperCase(), px + 21.7, curY + 6.8, { align: 'center' });

        const totalDotsW = (maxVal - 1) * 5.8;
        let dotX = px + 21.7 - totalDotsW / 2;
        for (let d = 1; d <= maxVal; d++) {
          if (d <= val) doc.setFillColor(...redAtm); else doc.setFillColor(226, 232, 240);
          doc.circle(dotX, curY + 15, 2.1, 'F');
          dotX += 5.8;
        }
      });
      curY += 26.5;
    };

    const drawDotsBentoGrid = (items, maxP = 5, sectionSub) => {
      const rows = Math.ceil(items.length / 2);
      const gridH = rows * 10.5 + 8;
      ensureSpace(gridH + 5, sectionSub);

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...borderSoft);
      doc.setLineWidth(0.4);
      doc.roundedRect(14, curY, W - 28, gridH, 3.5, 3.5, 'FD');

      // Línea divisoria central suave
      doc.setDrawColor(...borderSoft);
      doc.line(W / 2, curY + 5, W / 2, curY + gridH - 5);

      items.forEach((it, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const xBase = col === 0 ? 19 : (W / 2 + 5);
        const yRow = curY + 9.5 + row * 10.5;
        const score = parseInt(informe[it.k]) || 0;

        doc.setTextColor(...textDark);
        doc.setFont("Roboto", "bold");
        doc.setFontSize(8);
        const lbl = doc.splitTextToSize(it.l, 44)[0] || it.l;
        doc.text(lbl, xBase, yRow);

        let dX = xBase + 46;
        for (let d = 1; d <= maxP; d++) {
          if (d <= score) {
            if (score >= maxP - 1) doc.setFillColor(16, 185, 129);
            else if (score <= 2) doc.setFillColor(...redAtm);
            else doc.setFillColor(...royal);
          } else {
            doc.setFillColor(226, 232, 240);
          }
          doc.circle(dX, yRow - 1.2, 1.85, 'F');
          dX += 5.2;
        }

        doc.setTextColor(...textMuted);
        doc.setFont("Roboto", "bold");
        doc.setFontSize(7.2);
        doc.text(`${score}/${maxP}`, xBase + 82, yRow, { align: 'right' });
      });

      curY += gridH + 5.5;
    };

    const drawVerdictBanner = (labelPrefix, rawVal, sectionSub) => {
      const val = String(rawVal || 'ALTA').toUpperCase();
      ensureSpace(18, sectionSub);
      let bgCol = navy;
      if (val.includes('EXCEP') || val.includes('INCORP') || val.includes('FICHA') || val.includes('APTO')) bgCol = [16, 185, 129];
      else if (val.includes('BAJ') || val.includes('NO CONT')) bgCol = redAtm;
      else if (val.includes('MED') || val.includes('SEGUI')) bgCol = [234, 179, 8];

      doc.setFillColor(...bgCol);
      doc.roundedRect(14, curY + 1, W - 28, 13.5, 3.5, 3.5, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont("Roboto", "bolditalic");
      doc.setFontSize(10.8);
      doc.text(`${labelPrefix.toUpperCase()}:  ${val}`, W / 2, curY + 9.5, { align: 'center' });
      curY += 18;
    };

    // =========================================================
    // CONTENIDO ESPECÍFICO POR MODALIDAD DE INFORME
    // =========================================================

    // 1. INFORME DE PARTIDO VISION OS
    if (informe.tipo === 'partido') {
      addInteriorPage("Análisis Técnico-Táctico de Partido");
      const subEstado = informe.partidoTitular
        ? `${informe.partidoTitular} · ${informe.partidoMinutos || 0}'`
        : `${informe.partidoMinutos || 0} min`;
      drawGkIdentityBanner("NOTA PARTIDO", `${informe.nota || '-'}/10`, subEstado);

      // Marcador Oficial del Encuentro
      doc.setFillColor(...navy);
      doc.roundedRect(14, curY, W - 28, 22, 4, 4, 'F');
      doc.setFillColor(...redAtm);
      doc.roundedRect(14, curY, 4.5, 22, 2, 2, 'F');

      doc.setTextColor(125, 211, 252);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(7.5);
      doc.text(`${(informe.partidoCompeticion || 'COMPETICIÓN OFICIAL').toUpperCase()}  •  JORNADA ${informe.partidoJornada || '-'}`, 22, curY + 7.5);

      doc.setTextColor(255, 255, 255);
      doc.setFont("Roboto", "bolditalic");
      doc.setFontSize(14.5);
      doc.text(`VS ${(informe.rival || 'RIVAL').toUpperCase()}`, 22, curY + 16.5);

      // Píldora Resultado Derecha
      doc.setFillColor(...redAtm);
      doc.roundedRect(W - 58, curY + 4, 40, 14, 3, 3, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont("Roboto", "bolditalic");
      doc.setFontSize(13);
      doc.text(informe.partidoResultado || '- : -', W - 38, curY + 13.2, { align: 'center' });
      curY += 27.5;

      drawSectionTitle("Registro Rápido de Acciones en Partido", redAtm, "Métricas de Partido");
      drawBentoKpiRow([
        { l: 'Paradas', v: informe.statParadas ?? 0, color: [16, 185, 129] },
        { l: 'Salidas', v: informe.statSalidas ?? 0 },
        { l: 'Centros Bloc./Desp.', v: informe.statCentros ?? 0 },
        { l: 'Pases / Distr.', v: informe.statPases ?? 0 },
        { l: 'Duelos 1 vs 1', v: informe.stat1v1 ?? 0, color: royal },
        { l: 'Acciones A.B.P.', v: informe.statABP ?? 0 },
        { l: 'Errores', v: informe.statErrores ?? 0, color: redAtm },
        { l: 'Goles Recibidos', v: informe.statGoles ?? 0, color: redAtm }
      ], 4, "Métricas de Partido");

      drawSectionTitle("Valoración Global por Áreas (1 a 5)", royal, "Valoración por Áreas");
      drawPillarsRow4([
        { l: 'Rend. Técnico', v: informe.valTecnicoPartido || 3 },
        { l: 'Rend. Táctico', v: informe.valTacticoPartido || 3 },
        { l: 'Rend. Físico', v: informe.valFisicoPartido || 3 },
        { l: 'Rend. Mental', v: informe.valMentalPartido || 3 }
      ], 5, "Valoración por Áreas");

      // Bloques Técnicos Específicos Post-Partido
      const partidoFields = [
        { t: 'Paradas Relevantes', val: informe.valParadas, obs: informe.obsParadas },
        { t: 'Goles Recibidos', val: informe.valGoles !== '' && informe.valGoles !== undefined ? `${informe.valGoles} Goles` : '', obs: informe.obsGoles },
        { t: 'Juego Aéreo', val: informe.valAereo, obs: informe.obsAereo },
        { t: 'Juego con los Pies', val: informe.valPies, obs: informe.obsPies },
        { t: 'Acciones Fuera del Área', val: informe.valFueraArea, obs: informe.obsFueraArea },
        { t: 'Situaciones 1 vs 1', val: informe.val1v1, obs: informe.obs1v1 },
        { t: 'Balón Parado (A.B.P.)', val: informe.valABP, obs: informe.obsABP },
        { t: 'Comunicación y Organización', val: informe.valComunicacion, obs: informe.obsComunicacion },
        { t: 'Aspecto Mental y Competitivo', val: informe.valMental, obs: informe.obsMental }
      ].filter(f => (f.val && String(f.val).trim() !== '') || (f.obs && String(f.obs).trim() !== ''));

      if (partidoFields.length > 0) {
        drawSectionTitle("Desglose Técnico-Táctico Post-Partido", redAtm, "Desglose Post-Partido");
        partidoFields.forEach((f) => {
          const combined = `${f.val ? `[ ${String(f.val).toUpperCase()} ]  ` : ''}${f.obs || ''}`.trim();
          const isAlert = String(f.val || '').toLowerCase().includes('mal') || String(f.val || '').toLowerCase().includes('debil');
          drawVisionTextCard(f.t, combined, isAlert ? redAtm : navy, false, "Desglose Post-Partido");
        });
      }

      const cronoStr = Array.isArray(informe.partidoCronologiaList) && informe.partidoCronologiaList.length > 0
        ? informe.partidoCronologiaList.map(c => `• [${c.minuto}]  ${c.accion}`).join('\n')
        : '';

      if (cronoStr || informe.partidoVideos || informe.partidoComparativa || informe.planFortalezas || informe.planDebilidades || informe.planObjetivos) {
        drawSectionTitle("Cronología y Plan de Mejora Semanal", royal, "Plan de Mejora Post-Partido");
        drawVisionTextCard("Cronología de Acciones Clave", cronoStr, royal, false, "Plan de Mejora Post-Partido");
        drawVisionTextCard("Fortalezas Mostradas", informe.planFortalezas, [16, 185, 129], false, "Plan de Mejora Post-Partido");
        drawVisionTextCard("Aspectos a Corregir", informe.planDebilidades, redAtm, false, "Plan de Mejora Post-Partido");
        drawVisionTextCard("Objetivos para la Semana", informe.planObjetivos, navy, false, "Plan de Mejora Post-Partido");
        drawVisionTextCard("Enlaces de Vídeo", informe.partidoVideos, royal, false, "Plan de Mejora Post-Partido");
        drawVisionTextCard("Comparativa Evolutiva", informe.partidoComparativa, navy, false, "Plan de Mejora Post-Partido");
      }
    }

    // 2. INFORME DE TORNEO VISION OS
    else if (informe.tipo === 'torneo') {
      addInteriorPage("Resumen General y Partidos del Torneo");
      drawGkIdentityBanner("FORMA ACTUAL", `${formVal}/10`, gk?.team || 'Academia');

      // Tarjeta Destacada del Torneo + Insignia Trofeo visionOS HD
      doc.setFillColor(...navy);
      doc.roundedRect(14, curY, W - 28, 27, 4.5, 4.5, 'F');
      doc.setFillColor(...redAtm);
      doc.roundedRect(14, curY, 4.5, 27, 2, 2, 'F');

      doc.setTextColor(125, 211, 252);
      doc.setFont("Roboto", "bold");
      doc.setFontSize(7.5);
      doc.text(
        `${(informe.ubicacionTorneo || 'SEDE OFICIAL').toUpperCase()}  •  SUPERFICIE: ${(informe.superficieTorneo || 'HIERBA ARTIFICIAL').toUpperCase()}`,
        22,
        curY + 8
      );

      doc.setTextColor(255, 255, 255);
      doc.setFont("Roboto", "bolditalic");
      let tTitleSize = 15;
      doc.setFontSize(tTitleSize);
      const tTitleUp = String(informe.titulo || 'TORNEO OFICIAL').toUpperCase();
      while (doc.getTextWidth(tTitleUp) > 104 && tTitleSize > 10) {
        tTitleSize -= 0.5;
        doc.setFontSize(tTitleSize);
      }
      doc.text(tTitleUp, 22, curY + 18, { maxWidth: 104 });

      // Nueva Insignia Podio/Clasificación en Cristal Metálico (Oro / Plata / Bronce / Azul)
      const rankBadgeImg = generateTournamentRankBadgeB64(informe.posFinalTorneo);
      doc.addImage(rankBadgeImg, 'PNG', W - 74, curY + 3.5, 56, 20);
      curY += 32;

      // KPIs del Torneo + Contexto
      const tMatches = Array.isArray(informe.partidosTorneo) ? informe.partidosTorneo : [];
      let minsTot = 0, golesTot = 0;
      tMatches.forEach(m => {
        minsTot += parseInt(m.minutes) || 0;
        golesTot += parseInt(m.goalsConcededByGk !== '-' && m.goalsConcededByGk !== '' && m.goalsConcededByGk !== undefined ? m.goalsConcededByGk : m.goalsRival) || 0;
      });
      const mediaG = tMatches.length > 0 ? (golesTot / tMatches.length).toFixed(2) : '0.00';

      drawSectionTitle("Estadísticas del Torneo", redAtm, "Estadísticas del Torneo");
      drawBentoKpiRow([
        { l: 'Partidos Jugados', v: tMatches.length, color: royal },
        { l: 'Minutos Totales', v: `${minsTot}'`, color: [2, 132, 199] },
        { l: 'Goles Encajados', v: golesTot, color: redAtm },
        { l: 'Media G.C. / Part.', v: mediaG }
      ], 4, "Estadísticas del Torneo");

      // Pre-cargar escudos opcionales y banderas HD de cada partido del torneo
      const tMatchesVisuals = await Promise.all(
        tMatches.map(async (m) => {
          const shieldSrc = resolveTournamentMatchShieldUrl(m, rivals);
          const shieldB64 = shieldSrc ? await safeImgLoad(shieldSrc) : null;
          const flagB64 = generateCountryFlagB64(m.country || 'España');
          return { shieldB64, flagB64 };
        })
      );

      // Tabla Cebra visionOS de Partidos del Torneo (con Bandera HD + Escudo Rival)
      drawSectionTitle(`Cuadro de Partidos Disputados (${tMatches.length})`, navy, "Partidos del Torneo");
      const drawTorneoHeader = (yTop) => {
        doc.setFillColor(...navy);
        doc.roundedRect(14, yTop, W - 28, 9.5, 2.5, 2.5, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont("Roboto", "bold");
        doc.setFontSize(7.5);
        doc.text("FASE", 18, yTop + 6.2);
        doc.text("PAÍS", 50, yTop + 6.2, { align: 'center' });
        doc.text("CLUB RIVAL", 64, yTop + 6.2);
        doc.text("RES.", 149, yTop + 6.2, { align: 'center' });
        doc.text("G.E.", 170, yTop + 6.2, { align: 'center' });
        doc.text("MIN.", 188, yTop + 6.2, { align: 'center' });
        return yTop + 12.5;
      };

      if (tMatches.length === 0) {
        drawVisionTextCard("Partidos", "No se registraron encuentros individuales en este torneo.", navy, true);
      } else {
        ensureSpace(24, "Partidos del Torneo");
        curY = drawTorneoHeader(curY);
        tMatches.forEach((m, idx) => {
          const penInfo = resolveTournamentPenaltyInfo(m);
          const rowH = penInfo ? 15.5 : 11;
          if (curY + rowH > H - 18) {
            addInteriorPage("Partidos del Torneo (Continuación)");
            curY = drawTorneoHeader(curY);
          }
          doc.setFillColor(idx % 2 === 0 ? 255 : 246, idx % 2 === 0 ? 255 : 249, idx % 2 === 0 ? 255 : 254);
          doc.rect(14, curY - 4, W - 28, rowH, 'F');
          doc.setDrawColor(...borderSoft);
          doc.setLineWidth(0.25);
          doc.line(14, curY - 4 + rowH, W - 14, curY - 4 + rowH);

          const vis = tMatchesVisuals[idx] || {};
          const resStr = `${m.goalsATM !== '-' && m.goalsATM !== undefined ? m.goalsATM : 0} - ${m.goalsRival !== '-' && m.goalsRival !== undefined ? m.goalsRival : 0}`;
          const gRec = m.goalsConcededByGk !== '-' && m.goalsConcededByGk !== '' && m.goalsConcededByGk !== undefined ? m.goalsConcededByGk : (m.goalsRival !== '-' ? m.goalsRival : 0);
          const midTextY = penInfo ? curY + 4.4 : curY + 2.5;

          // 1. Fase
          doc.setTextColor(...textMuted);
          doc.setFont("Roboto", "bold");
          doc.setFontSize(7.5);
          doc.text(String(m.matchday || '-'), 18, midTextY);

          // 2. Bandera HD centrada en la columna PAÍS
          if (vis.flagB64) {
            doc.addImage(vis.flagB64, 'PNG', 46.4, penInfo ? curY + 1.3 : curY - 1.2, 7.2, 4.8);
          }

          // 3. Escudo opcional en medallón perla a la izquierda del nombre + Nombre del Club Rival
          let rivalTextX = 64;
          if (vis.shieldB64) {
            const shY = penInfo ? curY - 0.1 : curY - 2.6;
            doc.setFillColor(255, 255, 255);
            doc.setDrawColor(...borderSoft);
            doc.setLineWidth(0.25);
            doc.roundedRect(64, shY, 7.6, 7.6, 1.8, 1.8, 'FD');
            doc.addImage(vis.shieldB64, 'PNG', 64.7, shY + 0.7, 6.2, 6.2);
            rivalTextX = 73.8;
          }

          doc.setTextColor(...textDark);
          doc.setFont("Roboto", "bold");
          doc.setFontSize(7.8);
          const maxRivW = vis.shieldB64 ? 63 : 72;
          doc.text(
            doc.splitTextToSize(String(m.rival || 'RIVAL').toUpperCase(), maxRivW)[0] || 'RIVAL',
            rivalTextX,
            penInfo ? curY + 1.6 : curY + 2.5
          );

          // Etiqueta bajo el rival indicando quién gana a penaltis y quién queda eliminado
          if (penInfo && penInfo.statusText) {
            doc.setFont("Roboto", "bold");
            doc.setFontSize(5.7);
            const stLbl = penInfo.statusText.toUpperCase();
            const pillW = Math.min(maxRivW, doc.getTextWidth(stLbl) + 4.4);
            if (penInfo.isAtmWin) {
              doc.setFillColor(220, 252, 231);
              doc.setDrawColor(110, 231, 183);
            } else {
              doc.setFillColor(254, 226, 226);
              doc.setDrawColor(252, 165, 165);
            }
            doc.setLineWidth(0.25);
            doc.roundedRect(rivalTextX, curY + 3.6, pillW, 4.7, 1.4, 1.4, 'FD');
            if (penInfo.isAtmWin) doc.setTextColor(5, 150, 105);
            else doc.setTextColor(...redAtm);
            doc.text(stLbl, rivalTextX + 2.2, curY + 6.8, { maxWidth: pillW - 3 });
          }

          // 4. Resultado (+ Cápsula PEN. X-Y si hubo tanda), Goles Encajados y Minutos
          doc.setTextColor(...textDark);
          doc.setFont("Roboto", "bold");
          doc.setFontSize(7.8);
          doc.text(resStr, 149, penInfo ? curY + 1.6 : curY + 2.5, { align: 'center' });

          if (penInfo) {
            doc.setFont("Roboto", "bold");
            doc.setFontSize(5.9);
            const pBadge = penInfo.penShortBadge;
            const pW = Math.max(15, doc.getTextWidth(pBadge) + 4.2);
            if (penInfo.isAtmWin) doc.setFillColor(16, 185, 129);
            else doc.setFillColor(...redAtm);
            doc.roundedRect(149 - pW / 2, curY + 3.6, pW, 4.7, 1.4, 1.4, 'F');
            doc.setTextColor(255, 255, 255);
            doc.text(pBadge, 149, curY + 6.8, { align: 'center' });
          }

          doc.setFont("Roboto", "bold");
          doc.setFontSize(7.8);
          doc.setTextColor(parseInt(gRec) === 0 ? 16 : 203, parseInt(gRec) === 0 ? 185 : 53, parseInt(gRec) === 0 ? 129 : 36);
          doc.text(String(gRec), 170, midTextY, { align: 'center' });

          doc.setTextColor(...textDark);
          doc.text(`${m.minutes || 0}'`, 188, midTextY, { align: 'center' });
          curY += rowH;
        });
        curY += 4;
      }

      // Debajo de la tabla de partidos (cierra la Página 2 limpia)
      drawSectionTitle("Estado Médico y Disponibilidad", royal, "Estado Médico y Disponibilidad");
      drawBentoKpiRow([
        { l: 'Estado Inicial Médico', v: informe.medInicial || 'Óptimo', color: [16, 185, 129] },
        { l: 'Incidencias Torneo', v: informe.medIncidencias || 'Ninguna' }
      ], 2, "Estado Médico y Disponibilidad");

      // Página 3 dedicada íntegra a los puntos 3 y 4 seguidos (sin cortes)
      addInteriorPage("Evaluación del Torneo y Análisis del Portero");

      drawSectionTitle("3. Contexto del Torneo y Evaluación del Evento (1 a 5)", royal, "Evaluación del Torneo y Análisis del Portero");
      if (informe.hotelTorneo) {
        drawVisionTextCard("Alojamiento / Hotel", informe.hotelTorneo, navy, false, "Evaluación del Torneo y Análisis del Portero");
      }
      drawDotsBentoGrid([
        { l: 'Nivel de Rivales', k: 'ctxNivel' },
        { l: 'Logística y Hotel', k: 'ctxLogistica' },
        { l: 'Tiempos Recuperación', k: 'ctxCarga' },
        { l: 'Campos / Arbitraje', k: 'ctxInstalaciones' }
      ], 5, "Evaluación del Torneo y Análisis del Portero");

      drawSectionTitle("4. Análisis del Portero · Psicología y Liderazgo (1 a 5)", redAtm, "Evaluación del Torneo y Análisis del Portero");
      drawDotsBentoGrid([
        { l: 'Personalidad en Portería', k: 'valPersonalidad' },
        { l: 'Gestión del Error', k: 'valError' },
        { l: 'Capacidad de Mando', k: 'valMando' },
        { l: 'Mentalidad Competitiva', k: 'valMentalidad' },
        { l: 'Nivel de Concentración', k: 'valConc' },
        { l: 'Actitud tras Gol Encajado', k: 'valActitudGol' },
        { l: 'Confianza', k: 'valConfianza' }
      ], 5, "Evaluación del Torneo y Análisis del Portero");

      drawSectionTitle("Evolución y Adaptación (1 a 5)", royal, "Evaluación del Torneo y Análisis del Portero");
      drawDotsBentoGrid([
        { l: 'Primer vs Último Partido', k: 'valPrimerUltimo' },
        { l: 'Mejora o Bajón Rend.', k: 'valMejoraBajon' },
        { l: 'Adaptación Ritmo Comp.', k: 'valRitmo' },
        { l: 'Adaptación Entorno', k: 'valEntorno' }
      ], 5, "Evaluación del Torneo y Análisis del Portero");

      drawSectionTitle("Técnico / Táctico Específico (1 a 5)", navy, "Evaluación del Torneo y Análisis del Portero");
      drawDotsBentoGrid([
        { l: 'Rendimiento en 1vs1', k: 'val1v1' },
        { l: 'Organización del Equipo', k: 'valOrg' },
        { l: 'Comunicación', k: 'valCom' }
      ], 5, "Evaluación del Torneo y Análisis del Portero");

      // Página 4 dedicada íntegra a Conclusiones del Cuerpo Técnico y Evaluación Global
      addInteriorPage("Conclusiones y Valoración Final");

      drawSectionTitle("5. Conclusiones del Cuerpo Técnico", navy, "Conclusiones y Valoración Final");
      drawVisionTextCard("Puntos Positivos Destacables", informe.obsPos, [16, 185, 129], false, "Conclusiones y Valoración Final");
      drawVisionTextCard("Áreas Prioritarias de Mejora", informe.obsImprovements, redAtm, false, "Conclusiones y Valoración Final");
      drawVisionTextCard("Acciones Decisivas", informe.obsDecisivas, royal, false, "Conclusiones y Valoración Final");
      drawVisionTextCard("Rendimiento en Tandas de Penaltis", informe.obsPenaltis, navy, false, "Conclusiones y Valoración Final");
      drawVerdictBanner("EVALUACIÓN GLOBAL DEL TORNEO", informe.valoracionGeneral || 'ALTA', "Conclusiones y Valoración Final");
    }

    // 3. EVALUACIÓN SEMESTRAL VISION OS
    else if (informe.tipo === 'semestral') {
      addInteriorPage("Datos de Competición y Cualidades");
      drawGkIdentityBanner("FORMA ACTUAL", formVal, `Conv: ${informe.convocatorias || st.callUps}/${st.teamMatches}`);

      drawSectionTitle("Participación y Datos de Competición", redAtm, "Datos de Competición");
      drawBentoKpiRow([
        { l: 'Jornada Actual', v: informe.jornadaActual || st.teamMatches || '-' },
        { l: 'Convocatorias', v: informe.convocatorias || st.callUps || 0, color: royal },
        { l: 'Titularidades', v: informe.titular || st.starts || 0, color: [16, 185, 129] },
        { l: 'Goles Encajados', v: informe.golesEncajados || st.goalsConceded || 0, color: redAtm },
        { l: 'Minutos Pos. 1 (GK)', v: informe.minPos1 || `${st.minutes}'` },
        { l: 'Minutos Pos. 2', v: informe.minPos2 || '0' },
        { l: 'Torneos Convocado', v: informe.torneosConvocado || '0' },
        { l: 'Torneos Disputados', v: informe.torneosAsistidos || '0' }
      ], 4, "Datos de Competición");
      drawBentoKpiRow([
        { l: 'Ausencias · Lesión', v: informe.ausenciaLesion || '0', color: redAtm },
        { l: 'Ausencias · Disciplina', v: informe.ausenciaDisciplina || '0', color: [234, 179, 8] },
        { l: 'Ausencias · Dec. Técnica', v: informe.ausenciaDecTecnica || '0', color: navy }
      ], 3, "Datos de Competición");

      drawSectionTitle("Valoración Deportiva · Cualidades Generales (1 a 4)", navy, "Cualidades Generales");
      drawDotsBentoGrid([
        { l: 'Rep. Téc. Defensivo', k: 'repTecDefensivo' },
        { l: 'Implicación Entrenos', k: 'implicacionEntrenamientos' },
        { l: 'Rep. Téc. Ofensivo', k: 'repTecOfensivo' },
        { l: 'Liderazgo de Grupo', k: 'liderazgoGrupo' },
        { l: 'Adecuación Recursos', k: 'adecuacionRecursos' },
        { l: 'Destreza General', k: 'destrezaGeneral' },
        { l: 'Nivel Competitivo', k: 'nivelCompetitivo' },
        { l: 'Conciencia Objetivos', k: 'concienciaObjetivos' },
        { l: 'Constancia Rend.', k: 'constanciaRendimiento' },
        { l: 'Motivación Indiv.', k: 'motivacionIndividual' },
        { l: 'Comprensión Juego', k: 'comprensionJuego' },
        { l: 'Comp. Actitudinal', k: 'comportamientoActitudinal' }
      ], 4, "Cualidades Generales");

      drawSectionTitle("Cualidades del Puesto Específico (1 a 4)", royal, "Puesto Específico y Actitud");
      drawDotsBentoGrid([
        { l: 'Posición Básica', k: 'posicionBasica' },
        { l: 'Reinicio del Juego', k: 'reinicioJuego' },
        { l: 'Blocaje', k: 'blocaje' },
        { l: 'Uno contra Uno', k: 'unoContraUno' },
        { l: 'Colocación', k: 'colocacion' },
        { l: 'Velocidad Específica', k: 'velocidadEspecifica' },
        { l: 'Desplazamientos', k: 'desplazamientosCaidas' },
        { l: 'Agilidad', k: 'agilidad' },
        { l: 'Dominio del Área', k: 'dominioArea' }
      ], 4, "Puesto Específico y Actitud");

      drawSectionTitle("Fases del Juego y Perfil Actitudinal (1 a 5)", redAtm, "Fases de Juego y Observaciones");
      drawDotsBentoGrid([
        { l: 'Fase de Ataque', k: 'ataque' },
        { l: 'Sociabilidad', k: 'sociabilidad' },
        { l: 'Fase de Defensa', k: 'defensa' },
        { l: 'Constancia Actitud', k: 'constanciaAct' },
        { l: 'Transición Ofensiva', k: 'transOf' },
        { l: 'Disciplina', k: 'disciplina' },
        { l: 'Transición Defensiva', k: 'transDef' },
        { l: 'Actitud General', k: 'actitud' },
        { l: 'Compromiso Club', k: 'compromiso' },
        { l: 'Evolución Semestral', k: 'evolucion' }
      ], 5, "Fases de Juego y Observaciones");

      drawSectionTitle("Observaciones Técnicas y Seguimiento Académico", navy, "Observaciones y Control Académico");
      drawVisionTextCard("Valoración Técnico-Táctica", informe.obsTecnicoTacticas || informe.obsParadas, royal, true, "Observaciones y Control Académico");
      drawVisionTextCard("Valoración Actitudinal y Competitiva", informe.obsActitudinales || informe.obsGoles, navy, false, "Observaciones y Control Académico");

      // 3 Tarjetas Bento de Control Académico
      ensureSpace(30, "Control Académico");
      ['1', '2', '3'].forEach((ev, idx) => {
        const ax = 14 + idx * 61.3;
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(...borderSoft);
        doc.roundedRect(ax, curY, 57.3, 24, 3.5, 3.5, 'FD');

        doc.setFillColor(...navy);
        doc.roundedRect(ax, curY, 57.3, 7, 2.5, 2.5, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont("Roboto", "bold");
        doc.setFontSize(7.5);
        doc.text(`${ev}ª EVALUACIÓN ACADÉMICA`, ax + 28.6, curY + 4.8, { align: 'center' });

        doc.setTextColor(...textDark);
        doc.setFontSize(8);
        doc.text(`Nota Media: ${informe[`eval${ev}Media`] || '-'}`, ax + 4.5, curY + 13);
        doc.setTextColor(...textMuted);
        doc.setFont("Roboto", "normal");
        doc.setFontSize(7.5);
        doc.text(`Asignaturas: ${informe[`eval${ev}Asig`] || '-'}  ·  Susp.: ${informe[`eval${ev}Susp`] || '0'}`, ax + 4.5, curY + 19.5);
      });
      curY += 29;

      drawVerdictBanner("NOTA GLOBAL DEL SEMESTRE", informe.valoracionGeneral || 'ALTA', "Calificación Semestral");
    }

    // 4. PLANIFICACIÓN Y MATRIZ DE OBJETIVOS VISION OS
    else if (informe.tipo === 'objetivos') {
      addInteriorPage("Matriz de Competencias y Objetivos");
      drawGkIdentityBanner("FORMA ACTUAL", formVal, gk?.team || 'Academia');

      if (informe.objetivo1 || informe.objetivo2 || informe.objetivo3) {
        drawSectionTitle("Objetivos Individuales Prioritarios", redAtm, "Objetivos Definidos");
        drawVisionTextCard("Objetivo Principal (Corto Plazo)", informe.objetivo1, redAtm, false, "Objetivos Definidos");
        drawVisionTextCard("Objetivo Secundario (Medio Plazo)", informe.objetivo2, royal, false, "Objetivos Definidos");
        drawVisionTextCard("Objetivo Físico / Mental", informe.objetivo3, [16, 185, 129], false, "Objetivos Definidos");
      }

      const renderCompetencyList = (sectionLabel, mapObj, accentCol) => {
        const rows = Object.keys(mapObj)
          .filter(k => informe[k] && String(informe[k]).trim() !== '')
          .map(k => ({ label: mapObj[k], score: parseInt(informe[k]) || 0 }));
        if (rows.length === 0) return;

        drawSectionTitle(sectionLabel, accentCol, sectionLabel);
        rows.forEach((r) => {
          ensureSpace(13.5, sectionLabel);
          doc.setFillColor(255, 255, 255);
          doc.setDrawColor(...borderSoft);
          doc.setLineWidth(0.35);
          doc.roundedRect(14, curY, W - 28, 11.5, 3, 3, 'FD');

          let pillBg = [16, 185, 129], pillTxt = [255, 255, 255], pillLbl = 'COMP. INCONSCIENTE';
          if (r.score <= 2) { pillBg = redAtm; pillLbl = 'INC. INCONSCIENTE'; }
          else if (r.score === 3) { pillBg = [249, 115, 22]; pillLbl = 'INC. CONSCIENTE'; }
          else if (r.score === 4) { pillBg = [251, 191, 36]; pillTxt = [24, 34, 75]; pillLbl = 'COMP. CONSCIENTE'; }

          doc.setFillColor(...pillBg);
          doc.roundedRect(14, curY, 3, 11.5, 1.5, 1.5, 'F');

          doc.setTextColor(...textDark);
          doc.setFont("Roboto", "bold");
          doc.setFontSize(8.5);
          doc.text(r.label, 20, curY + 7.2);

          // Píldora Estado de Aprendizaje
          doc.setFillColor(...pillBg);
          doc.roundedRect(120, curY + 2.2, 46, 7, 2, 2, 'F');
          doc.setTextColor(...pillTxt);
          doc.setFontSize(6.5);
          doc.text(pillLbl, 143, curY + 6.8, { align: 'center' });

          // Nota X/5 derecha
          doc.setTextColor(...navy);
          doc.setFont("Roboto", "bolditalic");
          doc.setFontSize(10.5);
          doc.text(`${r.score}/5`, 191, curY + 7.5, { align: 'right' });

          curY += 13;
        });
        curY += 2.5;
      };

      renderCompetencyList("Bloque Defensivo · Acciones Técnicas", {
        objDefBlocajeFrontal: 'Blocaje Frontal Medio y Raso',
        objDefBlocajeLatRaso: 'Blocaje Lateral Raso',
        objDefBlocajeLatMed: 'Blocaje Lateral Media Altura',
        objDefDesvioRaso: 'Desvío Raso',
        objDefDesvioMed: 'Desvío a Media Altura',
        objDefReduccion: 'Reducción de Espacios y Cruz',
        objDefApertura: 'Apertura Corporal',
        objDefReincorp: 'Reincorporaciones',
        objDefBlocajeAereo: 'Blocaje Aéreo',
        objDefDespeje: 'Despeje de Puños'
      }, navy);

      renderCompetencyList("Bloque Ofensivo · Distribución y Pie", {
        objOfPaseManoRaso: 'Pase de Mano Raso',
        objOfPaseManoAlto: 'Pase de Mano Alto',
        objOfPaseManoPicado: 'Pase de Mano Picado',
        objOfPerfilamiento: 'Perfilamiento y Controles',
        objOfPaseRasoPie: 'Pase Raso con el Pie',
        objOfPaseAltoPie: 'Pase Alto con el Pie',
        objOfVoleas: 'Golpeo en Volea'
      }, royal);

      drawSectionTitle("Conclusiones y Próximos Pasos en Campo", redAtm, "Observación Final");
      drawVisionTextCard("Observación Final del Entrenador", informe.objObservacionFinal, navy, true, "Observación Final");
    }

    // 5. INFORME FLASH SCOUTING VISION OS
    else if (informe.tipo === 'flash') {
      addInteriorPage("Evaluación de Captación y Scouting Flash");
      drawGkIdentityBanner("POTENCIAL", String(informe.flashPotencial || '-').toUpperCase().substring(0, 7), informe.flashNivel || 'Captación');

      drawSectionTitle("Perfil Inicial y Proyección Deportiva", redAtm, "Perfil de Scouting");
      drawBentoKpiRow([
        { l: 'Tipología Portero', v: informe.flashTipo || '-', color: navy },
        { l: 'Altura / Enverg.', v: informe.flashAltura || gk?.height || '-' },
        { l: 'Nivel Actual', v: informe.flashNivel || '-', color: royal },
        { l: 'Potencial Estimado', v: informe.flashPotencial || '-', color: [16, 185, 129] }
      ], 4, "Perfil de Scouting");

      drawSectionTitle("Análisis Psicológico y Competitivo", royal, "Análisis Psicológico");
      drawBentoKpiRow([
        { l: 'Personalidad', v: informe.flashPersonalidad || '-' },
        { l: 'Tipo de Comunicación', v: informe.flashComunicacionTipo || '-' }
      ], 2, "Análisis Psicológico");
      drawDotsBentoGrid([
        { l: 'Comunicación', k: 'flashComunicacionNota' },
        { l: 'Concentración', k: 'flashConcentracionNota' },
        { l: 'Resiliencia ante el Error', k: 'flashResilienciaNota' }
      ], 5, "Análisis Psicológico");

      drawSectionTitle("Observaciones Técnico-Tácticas en Juego", navy, "Valoración en Campo");
      drawVisionTextCard("Fase Ofensiva y Juego con el Pie", informe.flashObsOf, [16, 185, 129], true, "Valoración en Campo");
      drawVisionTextCard("Fase Defensiva y Dominio de Portería", informe.flashObsDef, royal, true, "Valoración en Campo");

      drawSectionTitle("Veredicto Oficial de Scouting", redAtm, "Veredicto de Scouting");
      drawVerdictBanner("DECISIÓN DE CAPTACIÓN", informe.flashEstado || 'EN SEGUIMIENTO', "Veredicto de Scouting");
      drawVisionTextCard("Justificación Técnica", informe.flashJustificacion, navy, true, "Veredicto de Scouting");
      drawVisionTextCard("Propuesta de Incorporación / Seguimiento", informe.flashPropuesta, redAtm, false, "Veredicto de Scouting");
    }

    const safeName = (gk?.name || 'PORTERO').replace(/\s+/g, '_').toUpperCase();
    doc.save(`INFORME_${(informe.tipo || 'TECNICO').toUpperCase()}_${safeName}_${informe.fecha || 'ATM'}.pdf`);
    if (showNotification) showNotification("Informe PDF visionOS exportado con éxito", "success");

  } catch (error) {
    console.error("Error exportando PDF visionOS:", error);
    if (showNotification) showNotification("Error generando el informe PDF", "error");
  }
};

// ==========================================
// GENERADOR PDF "DESCARGAR JORNADA" (TARJETAS DE PARTIDO VISION OS HD)
// ==========================================
const exportarBriefingPDF = async (matches, rivals, gks, showNotification) => {
  try {
    if (!matches || matches.length === 0) {
      if (showNotification) showNotification("No hay próximos partidos programados en la jornada", "error");
      return;
    }
    if (showNotification) showNotification("Generando Cartelera de Jornada en alta definición...", "success");

    const jspdfModule = await loadJsPDF();
    const doc = new jspdfModule.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

    // Filtrar los partidos de la próxima jornada (ventana de 6 días desde el primer encuentro próximo)
    const parseD = (dStr) => {
      const [y, mo, da] = (dStr || '').split('-').map(Number);
      return new Date(y || 2026, (mo || 1) - 1, da || 1).getTime();
    };
    let jornadaMatches = [...matches];
    if (jornadaMatches.length > 4) {
      const firstT = parseD(jornadaMatches[0].date);
      const windowMatches = jornadaMatches.filter(m => (parseD(m.date) - firstT) <= 6 * 24 * 60 * 60 * 1000);
      if (windowMatches.length > 0) jornadaMatches = windowMatches;
    }

    // Cargador seguro de imágenes para Canvas (evita bloqueos CORS)
    const safeLoadCanvasImg = (url) => new Promise((resolve) => {
      if (!url) return resolve(null);
      const img = new Image();
      if (!String(url).startsWith('data:')) img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const tc = document.createElement('canvas');
          tc.width = 1; tc.height = 1;
          tc.getContext('2d').drawImage(img, 0, 0, 1, 1);
          tc.toDataURL('image/png');
          resolve(img);
        } catch (err) {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });

    const atmShieldImg = await safeLoadCanvasImg(ESCUDO_ATM_URL);

    // Pre-cargar escudos rivales y fotos de porteros convocados
    const rivalImgMap = new Map();
    const gkImgMap = new Map();
    await Promise.all([
      ...jornadaMatches.map(async (m) => {
        const r = rivals.find(rv => rv.id === m.rivalId);
        if (r?.shieldUrl && !rivalImgMap.has(r.id)) {
          rivalImgMap.set(r.id, await safeLoadCanvasImg(r.shieldUrl));
        }
      }),
      ...(gks || []).map(async (gk) => {
        const src = gk.photoUrl || `https://api.dicebear.com/7.x/avataaars/png?seed=${encodeURIComponent(gk.name || 'GK')}`;
        gkImgMap.set(gk.id, await safeLoadCanvasImg(src));
      })
    ]);

    const fontStack = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

    const roundRectPath = (ctx, x, y, w, h, r) => {
      const rad = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
    };

    const drawContainedImg = (ctx, img, bx, by, bw, bh) => {
      if (!img || !img.width || !img.height) return;
      const scale = Math.min(bw / img.width, bh / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, bx + (bw - dw) / 2, by + (bh - dh) / 2, dw, dh);
    };

    const drawGkAvatarCircle = (ctx, img, fallbackName, cx, cy, r, isStarter) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.clip();

      if (img && img.width && img.height) {
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = Math.max(0, (img.height - side) * 0.12);
        ctx.drawImage(img, sx, sy, side, side, cx - r, cy - r, r * 2, r * 2);
      } else {
        ctx.fillStyle = '#272E61';
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
        ctx.fillStyle = '#ffffff';
        ctx.font = `900 ${Math.round(r * 0.8)}px ${fontStack}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const initials = String(fallbackName || 'GK').split(' ').map(p => p[0]).join('').substring(0, 2).toUpperCase();
        ctx.fillText(initials, cx, cy + 1);
      }
      ctx.restore();

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = isStarter ? '#34d399' : '#ffffff';
      ctx.stroke();
    };

    const truncateText = (ctx, text, maxW) => {
      const str = String(text || '');
      if (ctx.measureText(str).width <= maxW) return str;
      let s = str;
      while (s.length > 1 && ctx.measureText(s + '…').width > maxW) {
        s = s.slice(0, -1);
      }
      return s + '…';
    };

    const wrapTwoLines = (ctx, text, maxW) => {
      const words = String(text || '').split(/\s+/).filter(Boolean);
      if (words.length === 0) return ['RIVAL'];
      let line1 = '';
      let idx = 0;
      while (idx < words.length) {
        const test = line1 ? `${line1} ${words[idx]}` : words[idx];
        if (ctx.measureText(test).width <= maxW || !line1) {
          line1 = test;
          idx++;
        } else {
          break;
        }
      }
      if (idx >= words.length) return [truncateText(ctx, line1, maxW)];
      const rest = words.slice(idx).join(' ');
      return [line1, truncateText(ctx, rest, maxW)];
    };

    const shortGkName = (full = '') => {
      const parts = String(full).trim().split(/\s+/).filter(Boolean);
      return parts[0] || 'Portero';
    };

    // Paginar de 4 en 4 tarjetas (Grid 2x2 idéntico a la vista de Partidos)
    const perPage = 4;
    const totalPages = Math.ceil(jornadaMatches.length / perPage);
    const firstDateLabel = formatDate(jornadaMatches[0]?.date);
    const lastDateLabel = formatDate(jornadaMatches[jornadaMatches.length - 1]?.date);
    const dateRangeText = firstDateLabel === lastDateLabel ? firstDateLabel : `${firstDateLabel} — ${lastDateLabel}`;

    for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
      if (pageIdx > 0) doc.addPage();

      const W = 2376; // 297mm * 8px
      const H = 1680; // 210mm * 8px
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      // 1. Fondo visionOS luminoso con halos corporativos suaves
      ctx.fillStyle = '#F2F5FC';
      ctx.fillRect(0, 0, W, H);

      const glow1 = ctx.createRadialGradient(350, 200, 40, 350, 200, 850);
      glow1.addColorStop(0, 'rgba(203, 53, 36, 0.09)');
      glow1.addColorStop(1, 'rgba(203, 53, 36, 0)');
      ctx.fillStyle = glow1;
      ctx.fillRect(0, 0, W, H);

      const glow2 = ctx.createRadialGradient(W - 350, H - 250, 40, W - 350, H - 250, 900);
      glow2.addColorStop(0, 'rgba(39, 46, 97, 0.11)');
      glow2.addColorStop(1, 'rgba(39, 46, 97, 0)');
      ctx.fillStyle = glow2;
      ctx.fillRect(0, 0, W, H);

      // 2. Cabecera Corporativa Atlético de Madrid
      const hx = 76, hy = 54, hw = W - 152, hh = 188;
      ctx.save();
      ctx.shadowColor = 'rgba(25, 36, 82, 0.22)';
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 10;
      roundRectPath(ctx, hx, hy, hw, hh, 38);
      const hGrad = ctx.createLinearGradient(hx, hy, hx + hw, hy + hh);
      hGrad.addColorStop(0, '#B52421');
      hGrad.addColorStop(0.48, '#272E61');
      hGrad.addColorStop(1, '#213C8C');
      ctx.fillStyle = hGrad;
      ctx.fill();
      ctx.restore();

      // Medallón Escudo ATM en Cabecera
      roundRectPath(ctx, hx + 36, hy + 30, 128, 128, 30);
      const pearlHead = ctx.createLinearGradient(0, hy + 30, 0, hy + 158);
      pearlHead.addColorStop(0, '#FFFFFF');
      pearlHead.addColorStop(1, '#E2E8F0');
      ctx.fillStyle = pearlHead;
      ctx.fill();
      if (atmShieldImg) drawContainedImg(ctx, atmShieldImg, hx + 52, hy + 46, 96, 96);

      // Títulos Cabecera
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `italic 900 44px ${fontStack}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('CARTELERA DE JORNADA · PLAN DE PARTIDO', hx + 192, hy + 98);

      ctx.fillStyle = 'rgba(219, 234, 254, 0.9)';
      ctx.font = `800 20px ${fontStack}`;
      ctx.fillText('DEPARTAMENTO DE PORTEROS  ·  CLUB ATLÉTICO DE MADRID', hx + 194, hy + 140);

      // Píldora Derecha con Fecha y Total de Partidos
      const badgeW = 420, badgeH = 104;
      const bx = hx + hw - badgeW - 36, by = hy + (hh - badgeH) / 2;
      roundRectPath(ctx, bx, by, badgeW, badgeH, 26);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.13)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.stroke();

      ctx.fillStyle = '#BAE6FD';
      ctx.font = `900 17px ${fontStack}`;
      ctx.textAlign = 'center';
      ctx.fillText(`JORNADA · ${jornadaMatches.length} PARTIDOS`, bx + badgeW / 2, by + 40);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 26px ${fontStack}`;
      ctx.fillText(dateRangeText, bx + badgeW / 2, by + 78);

      // 3. Dibujar Tarjetas de Partidos (Grid 2x2 idéntico a MatchScoreboardCard)
      const slice = jornadaMatches.slice(pageIdx * perPage, (pageIdx + 1) * perPage);
      const cardW = 1084;
      const cardH = 626;
      const gapX = 56;
      const gapY = 38;
      const startX = 76;
      const startY = 278;

      slice.forEach((m, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = startX + col * (cardW + gapX);
        const cy = startY + row * (cardH + gapY);

        const rival = rivals.find(rv => rv.id === m.rivalId);
        const rivalShieldImg = rival ? rivalImgMap.get(rival.id) : null;
        const rivalDisplayName = getMatchRivalName(rival, m).toUpperCase();
        const convocados = (gks || []).filter(gk => m.goalkeeperIds?.includes(gk.id));
        const hasScore = String(m.goalsMyTeam ?? '').trim() !== '' && String(m.goalsRival ?? '').trim() !== '';

        // Sombra exterior de la tarjeta
        ctx.save();
        ctx.shadowColor = 'rgba(25, 36, 82, 0.22)';
        ctx.shadowBlur = 26;
        ctx.shadowOffsetY = 10;
        roundRectPath(ctx, cx, cy, cardW, cardH, 42);
        const cGrad = ctx.createLinearGradient(cx, cy, cx + cardW, cy + cardH);
        cGrad.addColorStop(0, '#2E428E');
        cGrad.addColorStop(0.54, '#272E61');
        cGrad.addColorStop(1, '#1F295C');
        ctx.fillStyle = cGrad;
        ctx.fill();
        ctx.restore();

        // Recorte interior de la tarjeta
        ctx.save();
        roundRectPath(ctx, cx, cy, cardW, cardH, 42);
        ctx.clip();

        // Brillo radial superior
        const topGlow = ctx.createRadialGradient(cx + cardW / 2, cy, 10, cx + cardW / 2, cy, 420);
        topGlow.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
        topGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = topGlow;
        ctx.fillRect(cx, cy, cardW, 260);

        // Barra superior de competición
        const topBarH = 82;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.fillRect(cx, cy, cardW, topBarH);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy + topBarH);
        ctx.lineTo(cx + cardW, cy + topBarH);
        ctx.stroke();

        let compTextX = cx + 32;
        if (m.matchday) {
          const jLabel = `J${m.matchday}`;
          ctx.font = `900 19px ${fontStack}`;
          const jW = Math.max(58, ctx.measureText(jLabel).width + 28);
          roundRectPath(ctx, compTextX, cy + 22, jW, 38, 12);
          ctx.fillStyle = 'rgba(14, 165, 233, 0.25)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = '#7DD3FC';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(jLabel, compTextX + jW / 2, cy + 42);
          compTextX += jW + 16;
        }

        // Etiqueta derecha Local / Visitante / Sede
        const locType = m.locationType || 'Local';
        const locColors = locType === 'Visitante'
          ? { bg: 'rgba(14,165,233,0.2)', border: 'rgba(56,189,248,0.4)', text: '#7DD3FC' }
          : locType === 'Sede'
            ? { bg: 'rgba(245,158,11,0.2)', border: 'rgba(251,191,36,0.4)', text: '#FCD34D' }
            : { bg: 'rgba(16,185,129,0.2)', border: 'rgba(52,211,153,0.4)', text: '#6EE7B7' };
        ctx.font = `900 17px ${fontStack}`;
        const locW = ctx.measureText(locType.toUpperCase()).width + 34;
        const locX = cx + cardW - locW - 30;
        roundRectPath(ctx, locX, cy + 23, locW, 36, 18);
        ctx.fillStyle = locColors.bg;
        ctx.fill();
        ctx.strokeStyle = locColors.border;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = locColors.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(locType.toUpperCase(), locX + locW / 2, cy + 42);

        // Píldora "Entrenador de Porteros" (Icono Guante Vectorial + E.P.) si asiste al partido
        let rightLimitX = locX;
        if (m.gkCoachAttending) {
          const epW = 118;
          const epX = locX - epW - 12;
          roundRectPath(ctx, epX, cy + 23, epW, 36, 18);
          ctx.fillStyle = 'rgba(16, 185, 129, 0.24)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.65)';
          ctx.lineWidth = 1.8;
          ctx.stroke();

          // Dibujo vectorial nítido del guante de portero
          ctx.save();
          ctx.translate(epX + 16, cy + 31);
          ctx.fillStyle = '#6EE7B7';
          // Palma y dedos del guante
          roundRectPath(ctx, 3, 7, 13, 12, 4); ctx.fill();
          roundRectPath(ctx, 4, 1, 3, 8, 1.5); ctx.fill();
          roundRectPath(ctx, 8, 0, 3, 9, 1.5); ctx.fill();
          roundRectPath(ctx, 12, 1, 3, 8, 1.5); ctx.fill();
          roundRectPath(ctx, 0, 10, 4, 6, 2); ctx.fill();
          ctx.restore();

          ctx.fillStyle = '#A7F3D0';
          ctx.font = `900 17px ${fontStack}`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText('EDP', epX + 44, cy + 42);
          rightLimitX = epX;
        }

        // Nombre de Competición + Grupo
        ctx.fillStyle = '#E2E8F0';
        ctx.font = `800 20px ${fontStack}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const compStr = `${m.league || 'COMPETICIÓN'}${m.group ? ` · ${m.group}` : ''}`.toUpperCase();
        ctx.fillText(truncateText(ctx, compStr, rightLimitX - compTextX - 18), compTextX, cy + 42);

        // Píldora Central de Campo + Fecha
        const fieldStr = (m.field || 'CAMPO POR DEFINIR').toUpperCase();
        const dateStr = formatDate(m.date);
        ctx.font = `800 19px ${fontStack}`;
        const cleanField = truncateText(ctx, fieldStr, 460);
        const pillText = `${cleanField}   ·   ${dateStr}`;
        const venuePillW = Math.min(cardW - 90, ctx.measureText(pillText).width + 78);
        const venuePillX = cx + (cardW - venuePillW) / 2;
        const venuePillY = cy + 104;

        roundRectPath(ctx, venuePillX, venuePillY, venuePillW, 50, 25);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Punto esmeralda indicador de sede + texto
        ctx.beginPath();
        ctx.arc(venuePillX + 28, venuePillY + 25, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#34D399';
        ctx.fill();

        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#F1F5F9';
        ctx.font = `800 19px ${fontStack}`;
        ctx.fillText(cleanField, venuePillX + 46, venuePillY + 26);
        const fieldMeasured = ctx.measureText(cleanField).width;
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillText(' · ', venuePillX + 46 + fieldMeasured, venuePillY + 26);
        const sepMeasured = ctx.measureText(' · ').width;
        ctx.fillStyle = '#7DD3FC';
        ctx.font = `900 19px ${fontStack}`;
        ctx.fillText(dateStr, venuePillX + 46 + fieldMeasured + sepMeasured, venuePillY + 26);

        // BLOQUE CENTRAL: MI EQUIPO vs HORA/MARCADOR vs RIVAL
        const medSize = 152;
        const medY = cy + 188;
        const leftCenterX = cx + 225;
        const rightCenterX = cx + cardW - 225;
        const midCenterX = cx + cardW / 2;

        const drawPearlMedallion = (centerX, topY) => {
          const mx = centerX - medSize / 2;
          // Halo exterior cristal
          roundRectPath(ctx, mx - 7, topY - 7, medSize + 14, medSize + 14, 38);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
          ctx.fill();

          // Medallón perla
          ctx.save();
          ctx.shadowColor = 'rgba(0, 0, 0, 0.32)';
          ctx.shadowBlur = 18;
          ctx.shadowOffsetY = 6;
          roundRectPath(ctx, mx, topY, medSize, medSize, 32);
          const pGrad = ctx.createLinearGradient(0, topY, 0, topY + medSize);
          pGrad.addColorStop(0, '#FFFFFF');
          pGrad.addColorStop(1, '#E2E8F0');
          ctx.fillStyle = pGrad;
          ctx.fill();
          ctx.restore();
        };

        // Medallón Izquierdo (Atleti)
        drawPearlMedallion(leftCenterX, medY);
        if (atmShieldImg) {
          drawContainedImg(ctx, atmShieldImg, leftCenterX - 56, medY + 20, 112, 112);
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `900 24px ${fontStack}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(truncateText(ctx, (m.myTeam || 'ATLETI').toUpperCase(), 310), leftCenterX, medY + medSize + 22);

        // Cápsula Central (Hora o Resultado)
        const boxW = 224, boxH = 104;
        const boxX = midCenterX - boxW / 2, boxY = medY + 24;
        roundRectPath(ctx, boxX, boxY, boxW, boxH, 28);
        ctx.fillStyle = hasScore ? 'rgba(15, 23, 42, 0.48)' : 'rgba(255, 255, 255, 0.13)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = `900 46px ${fontStack}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(hasScore ? `${m.goalsMyTeam} - ${m.goalsRival}` : (m.time || '--:--'), midCenterX, boxY + boxH / 2 + 2);

        ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
        ctx.font = `900 16px ${fontStack}`;
        ctx.textBaseline = 'top';
        ctx.fillText(hasScore ? 'RESULTADO' : 'HORA', midCenterX, boxY + boxH + 16);

        // Medallón Derecho (Rival)
        drawPearlMedallion(rightCenterX, medY);
        if (rivalShieldImg) {
          drawContainedImg(ctx, rivalShieldImg, rightCenterX - 56, medY + 20, 112, 112);
        } else {
          ctx.fillStyle = '#64748B';
          ctx.font = `900 32px ${fontStack}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('VS', rightCenterX, medY + medSize / 2);
        }

        ctx.fillStyle = '#F8FAFC';
        ctx.font = `900 22px ${fontStack}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const rivalLines = wrapTwoLines(ctx, rivalDisplayName, 320);
        rivalLines.forEach((ln, lIdx) => {
          ctx.fillText(ln, rightCenterX, medY + medSize + 20 + lIdx * 27);
        });

        // FOOTER INFERIOR: PORTEROS CONVOCADOS + RACHA RIVAL
        const footH = 104;
        const footY = cy + cardH - footH;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
        ctx.fillRect(cx, footY, cardW, footH);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, footY);
        ctx.lineTo(cx + cardW, footY);
        ctx.stroke();

        const footMidY = footY + footH / 2;
        ctx.fillStyle = '#94A3B8';
        ctx.font = `900 17px ${fontStack}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('PORTEROS', cx + 34, footMidY);

        if (convocados.length > 0) {
          let avX = cx + 168;
          convocados.slice(0, 3).forEach((gk) => {
            const isStarter = m.gkStarter?.[gk.id] === true || String(m.gkStarter?.[gk.id]) === 'true';
            drawGkAvatarCircle(ctx, gkImgMap.get(gk.id), gk.name, avX, footMidY, 27, isStarter);
            avX += 42;
          });
          const namesLabel = convocados.map(g => shortGkName(g.name)).join(' · ');
          ctx.fillStyle = '#E2E8F0';
          ctx.font = `800 18px ${fontStack}`;
          ctx.textAlign = 'left';
          ctx.fillText(truncateText(ctx, namesLabel, 340), avX + 4, footMidY + 1);
        } else {
          ctx.fillStyle = '#94A3B8';
          ctx.font = `italic 700 18px ${fontStack}`;
          ctx.fillText('Sin convocar', cx + 152, footMidY);
        }

        // Racha Rival derecha
        const streakArr = Array.isArray(m.streak) ? m.streak.slice(0, 5) : [];
        let rachaRightX = cx + cardW - 34;
        if (streakArr.length > 0) {
          for (let sIdx = streakArr.length - 1; sIdx >= 0; sIdx--) {
            const res = streakArr[sIdx];
            const rCircle = 20;
            const scx = rachaRightX - rCircle;
            ctx.beginPath();
            ctx.arc(scx, footMidY, rCircle, 0, Math.PI * 2);
            ctx.fillStyle = res === 'V' ? '#10B981' : res === 'E' ? '#0EA5E9' : '#F43F5E';
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = 'rgba(255,255,255,0.25)';
            ctx.stroke();

            ctx.fillStyle = '#FFFFFF';
            ctx.font = `900 17px ${fontStack}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(res, scx, footMidY + 1);
            rachaRightX -= (rCircle * 2 + 8);
          }
        } else {
          ctx.fillStyle = '#64748B';
          ctx.font = `900 18px ${fontStack}`;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText('---', rachaRightX, footMidY);
          rachaRightX -= 42;
        }

        ctx.fillStyle = '#94A3B8';
        ctx.font = `900 17px ${fontStack}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText('RACHA RIVAL', rachaRightX - 10, footMidY);

        ctx.restore();

        // Borde exterior cristal nítido
        roundRectPath(ctx, cx, cy, cardW, cardH, 42);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.stroke();
      });

      // 4. Pie Institucional de Página
      ctx.fillStyle = '#64748B';
      ctx.font = `800 17px ${fontStack}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('CLUB ATLÉTICO DE MADRID · ACADEMIA · PLANIFICACIÓN DE JORNADA', 80, H - 30);
      ctx.textAlign = 'right';
      ctx.fillText(`PÁGINA ${pageIdx + 1} DE ${totalPages}`, W - 80, H - 30);

      const pageDataUrl = canvas.toDataURL('image/jpeg', 0.95);
      doc.addImage(pageDataUrl, 'JPEG', 0, 0, 297, 210);
    }

    doc.save(`JORNADA_ATM_${formatDate(jornadaMatches[0]?.date || new Date().toISOString().split('T')[0]).replace(/\//g, '-')}.pdf`);
    if (showNotification) showNotification("Jornada descargada con éxito", "success");
  } catch (error) {
    console.error("Error descargando jornada:", error);
    if (showNotification) showNotification("Error al descargar la jornada", "error");
  }
};

// ==========================================
// COMPONENTES DE UI REUTILIZABLES (DRY)
// ==========================================

const BaseModal = ({ theme, title, icon, onClose, maxWidth = "max-w-2xl", headerClass = "bg-blue-50 dark:bg-blue-900/10", children, customFooter, onSave, saveText = "Guardar", saveButtonClass = "bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-900/20" }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-blue-950/80 backdrop-blur-md p-4 no-print animate-in fade-in duration-200">
    <div className={`w-full ${maxWidth} rounded-[3rem] border ${theme.border} bg-white dark:bg-slate-800 shadow-2xl flex flex-col max-h-[90vh]`}>
      <div className={`p-8 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center rounded-t-[3rem] ${headerClass}`}>
        <h2 className="text-2xl font-black italic tracking-tighter uppercase flex items-center gap-3 text-blue-950 dark:text-white">
          {icon} {title}
        </h2>
        <button onClick={onClose} className="w-10 h-10 flex items-center justify-center bg-slate-100 dark:bg-slate-700 text-slate-400 hover:text-red-500 rounded-full transition-colors shadow-sm"><X size={20}/></button>
      </div>
      
      {children}

      {customFooter ? customFooter : (
        <div className={`p-6 md:p-8 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-3 bg-slate-50 dark:bg-slate-900/50 rounded-b-[3rem]`}>
          <button onClick={onClose} className="px-6 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500 bg-white dark:bg-slate-800 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors shadow-sm border border-slate-200 dark:border-slate-700">Cancelar</button>
          <button onClick={onSave} className={`px-8 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest transition-colors ${saveButtonClass}`}>{saveText}</button>
        </div>
      )}
    </div>
  </div>
);

const FormInput = ({ label, className = "", ...props }) => (
  <div className={className}>
    {label && <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">{label}</label>}
    <input className={`w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-slate-800 dark:text-white font-medium placeholder-slate-400 dark:placeholder-slate-500 outline-none focus:ring-2 focus:ring-blue-900 dark:focus:ring-blue-500 transition-colors ${props.type === 'number' && props.className?.includes('text-emerald') ? props.className : ''}`} {...props} />
  </div>
);

const FormSelect = ({ label, children, className = "", ...props }) => (
  <div className={className}>
    {label && <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">{label}</label>}
    <select className={`w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-blue-950 dark:text-white font-bold outline-none focus:ring-2 focus:ring-blue-900 dark:focus:ring-blue-500 transition-colors cursor-pointer`} {...props}>
      {children}
    </select>
  </div>
);

const FormTextarea = ({ label, className = "", ...props }) => (
  <div className={className}>
    {label && <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">{label}</label>}
    <textarea className={`w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl px-5 py-4 text-slate-800 dark:text-white font-medium placeholder-slate-400 dark:placeholder-slate-600 outline-none focus:ring-2 focus:ring-blue-900 dark:focus:ring-blue-500 transition-colors shadow-inner resize-none text-xs`} {...props} />
  </div>
);

// ==========================================
// COMPONENTE: VISTA PÚBLICA DE INFORME (PARA QR)
// ==========================================
function PublicReportView({ reportId, informesList = [], goalkeepers = [], rivals = [], matches = [] }) {
  const report = informesList.find(inf => inf.id === reportId);
  const gk = report ? goalkeepers.find(g => g.id === report.gkId) : null;

  if (!informesList.length && !goalkeepers.length) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#272E61] via-[#203882] to-[#141d42]">
        <div className="w-11 h-11 border-4 border-[#CB3524] border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  if (!report) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#272E61] via-[#1c2c66] to-[#11193a] text-white p-6">
        <div className="max-w-md w-full rounded-[2.25rem] bg-white/10 backdrop-blur-2xl border border-white/20 p-8 text-center shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-[#CB3524]/25 border border-[#CB3524]/50 flex items-center justify-center mx-auto mb-4 text-rose-300">
            <AlertCircle size={32} />
          </div>
          <h1 className="text-xl font-black italic uppercase tracking-tight mb-2">Informe no disponible</h1>
          <p className="text-xs text-blue-100/80 font-medium leading-relaxed">
            El documento asociado a este código QR ya no existe o el enlace es incorrecto.
          </p>
        </div>
      </div>
    );
  }

  const fParts = String(report.fecha || '').split('-');
  const fechaFmt = fParts.length === 3 ? `${fParts[2]}/${fParts[1]}/${fParts[0]}` : (report.fecha || '--');
  const formVal = Number(parseFloat(gk?.form || 5.0)).toFixed(1);
  const parsedBirth = parseInt(gk?.birthYear);
  const computedAge = (!isNaN(parsedBirth) && parsedBirth > 1950) ? (new Date().getFullYear() - parsedBirth) : (gk?.age || null);

  // Clasificación Torneo HD (reutiliza exactamente la misma insignia metálica del PDF)
  const rankBadgeB64 = (report.tipo === 'torneo' && report.posFinalTorneo)
    ? generateTournamentRankBadgeB64(report.posFinalTorneo)
    : null;

  // Estadísticas Torneo
  const tMatches = (report.tipo === 'torneo' && Array.isArray(report.partidosTorneo)) ? report.partidosTorneo : [];
  let minsTotales = 0, golesTotales = 0;
  tMatches.forEach(m => {
    minsTotales += parseInt(m.minutes) || 0;
    golesTotales += parseInt(m.goalsConcededByGk !== '-' && m.goalsConcededByGk !== '' && m.goalsConcededByGk !== undefined ? m.goalsConcededByGk : m.goalsRival) || 0;
  });
  const mediaGoles = tMatches.length > 0 ? (golesTotales / tMatches.length).toFixed(2) : '0.00';

  // Estadísticas y Radar Evolutivo si el informe es Trimestral / Final
  const trimStats = (gk && (report.tipo === 'trimestral' || report.tipo === 'final'))
    ? computeGkFullTrimestralStats(gk, matches)
    : null;
  const radarUrl = gk ? generateRadarChartBase64(gk.skills, gk.name, gk.initialSkills) : null;

  const typeLabels = {
    torneo: 'Informe Oficial de Torneo',
    partido: 'Análisis Técnico de Partido',
    trimestral: `Informe ${report.trimestrePeriodo || 'Trimestral'}`,
    final: 'Informe Final de Temporada',
    semestral: 'Evaluación Semestral',
    objetivos: 'Plan de Objetivos',
    flash: 'Informe Scouting Flash'
  };

  const renderDotScale = (valRaw, max = 5) => {
    const score = parseInt(valRaw) || 0;
    return (
      <div className="flex items-center gap-1.5">
        {Array.from({ length: max }, (_, i) => i + 1).map((d) => (
          <span
            key={d}
            className={`w-2.5 h-2.5 rounded-full transition-all ${
              d <= score
                ? score >= max - 1
                  ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                  : score <= 2
                    ? 'bg-[#CB3524]'
                    : 'bg-sky-400'
                : 'bg-white/15'
            }`}
          />
        ))}
        <span className="text-[10px] font-black text-blue-200/80 ml-1 tabular-nums">{score}/{max}</span>
      </div>
    );
  };

  const verdictRaw = String(report.valoracionGeneral || report.flashEstado || '').trim().toUpperCase();
  const verdictCls = verdictRaw.includes('EXCEP') || verdictRaw.includes('INCORP')
    ? 'from-emerald-600 to-emerald-500 border-emerald-300/50'
    : verdictRaw.includes('BAJ') || verdictRaw.includes('NO CONT')
      ? 'from-[#CB3524] to-rose-600 border-rose-300/50'
      : verdictRaw.includes('MED') || verdictRaw.includes('SEGUI')
        ? 'from-amber-500 to-amber-600 border-amber-300/50'
        : 'from-[#272E61] to-[#234194] border-sky-300/40';

  const qualitativeBlocks = [
    { label: "Balance y Evolución Consolidada", val: report.trimEvolucion },
    { label: "Puntos Positivos Destacables", val: report.obsPos || report.planFortalezas },
    { label: "Acciones Decisivas", val: report.obsDecisivas },
    { label: "Rendimiento en Penaltis", val: report.obsPenaltis },
    { label: "Paradas y Fase Ofensiva", val: report.obsParadas || report.obsTecnicoTacticas || report.flashObsOf },
    { label: "Fase Defensiva y Goles", val: report.obsGoles || report.obsActitudinales || report.flashObsDef },
    { label: "Áreas Prioritarias de Mejora", val: report.obsImprovements || report.trimAspectosMejora || report.planDebilidades },
    { label: "Próximos Objetivos y Hoja de Ruta", val: report.trimObjetivosProx || report.planObjetivos || report.objObservacionFinal || report.flashJustificacion },
    { label: "Aspecto Mental y Competitivo", val: report.obsMental || report.extendedAnalysis }
  ].filter(item => item.val && String(item.val).trim() !== '');

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#17224d] via-[#1f2c63] to-[#111836] text-white font-sans pb-16 relative overflow-x-hidden">
      {/* Halos ambientales visionOS */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-28 -left-20 w-96 h-96 rounded-full bg-[#CB3524]/25 blur-[120px]" />
        <div className="absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-sky-400/15 blur-[130px]" />
      </div>

      {/* Cinta Superior Rojiblanca + Barra Institucional */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[#CB3524] via-white to-[#CB3524]" />
      <header className="sticky top-0 z-30 backdrop-blur-2xl bg-[#18224B]/80 border-b border-white/15 px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white p-1.5 shadow-md shrink-0 flex items-center justify-center">
              <img src={ESCUDO_ATM_URL} alt="ATM" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <span className="block text-[9px] font-black uppercase tracking-[0.22em] text-sky-300 truncate">
                Club Atlético de Madrid · Porteros
              </span>
              <h2 className="text-xs sm:text-sm font-black italic uppercase tracking-tight text-white truncate">
                {typeLabels[report.tipo] || 'Dossier Oficial'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {report.logoTorneo && (
              <div className="w-10 h-10 rounded-2xl bg-white p-1.5 shadow-md flex items-center justify-center">
                <img src={report.logoTorneo} alt="Torneo" className="w-full h-full object-contain" />
              </div>
            )}
            <span className="px-3 py-1.5 rounded-full bg-[#CB3524] border border-white/25 text-[10px] font-black uppercase tracking-wider shadow-md">
              {fechaFmt}
            </span>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 pt-5 space-y-5 relative z-10">
        {/* 1. HERO CARD DEL PORTERO ESTILO PORTADA VISION OS */}
        <div className="rounded-[2.25rem] bg-gradient-to-br from-[#2E428E] via-[#272E61] to-[#19214A] border border-white/25 shadow-[0_22px_50px_rgba(8,13,34,0.5)] p-5 sm:p-7 relative overflow-hidden">
          {gk?.number && (
            <span className="pointer-events-none select-none absolute right-4 -bottom-6 text-[130px] font-black italic text-white/[0.05] leading-none">
              {gk.number}
            </span>
          )}

          {/* Insignia Superior de Clasificación si es Torneo */}
          {rankBadgeB64 && (
            <div className="mb-5 flex justify-center sm:justify-start">
              <img src={rankBadgeB64} alt={report.posFinalTorneo} className="h-14 sm:h-16 w-auto drop-shadow-xl" />
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center gap-5 relative z-10">
            {/* Retrato Redondeado Estudio 100% Despejado */}
            <div className="w-36 h-44 sm:w-40 sm:h-48 rounded-[1.75rem] bg-gradient-to-b from-[#33589e] via-[#223d72] to-[#152046] border-2 border-sky-300/45 shadow-2xl overflow-hidden shrink-0 relative">
              <img
                src={gk?.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(gk?.name || report.gkName || 'GK')}`}
                alt={gk?.name || report.gkName}
                className="w-full h-full object-cover"
                style={{ objectPosition: 'center 14%' }}
              />
              <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#152046]/90 to-transparent" />
            </div>

            {/* Datos Oficiales del Portero + Píldora FORMA fuera de la foto */}
            <div className="flex-1 text-center sm:text-left min-w-0">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-2.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[9px] font-black uppercase tracking-[0.18em] text-amber-300">
                  <Trophy size={11} /> {report.titulo || typeLabels[report.tipo] || 'Informe Oficial'}
                </span>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#131d42]/90 border border-sky-300/35 shadow-md">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                  <span className="text-[9px] font-black uppercase tracking-wider text-sky-200">
                    {report.tipo === 'partido' ? 'NOTA' : 'FORMA'}
                  </span>
                  <span className="text-xs font-black italic text-white tabular-nums">
                    {report.tipo === 'partido' ? `${report.nota || '-'}/10` : `${formVal}/10`}
                  </span>
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black italic uppercase tracking-tight text-white leading-tight">
                {gk?.number ? `#${gk.number} ` : ''}{gk?.name || report.gkName || 'Portero ATM'}
              </h1>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-2 text-xs text-blue-100/90 font-semibold">
                <NationalityFlag nationality={gk?.nationality} />
                <span>{report.category || gk?.team || 'Academia ATM'}</span>
                {computedAge && <span>· {computedAge} años</span>}
                {gk?.foot && <span>· Pie {gk.foot}</span>}
              </div>

              {report.tipo === 'torneo' && (report.ubicacionTorneo || report.superficieTorneo) && (
                <div className="mt-3.5 inline-flex flex-wrap items-center justify-center sm:justify-start gap-2 px-3.5 py-1.5 rounded-2xl bg-black/25 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-sky-200">
                  <MapPin size={12} className="text-[#FF5A4F]" />
                  <span>{report.ubicacionTorneo || 'Sede Oficial'}</span>
                  {report.superficieTorneo && <span>· {report.superficieTorneo}</span>}
                </div>
              )}

              {report.tipo === 'partido' && (
                <div className="mt-3.5 inline-flex items-center gap-3 px-4 py-2 rounded-2xl bg-black/30 border border-white/15">
                  <span className="text-xs font-black uppercase text-white">VS {report.rival || 'Rival'}</span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#CB3524] text-xs font-black italic text-white tabular-nums">
                    {report.partidoResultado || '- : -'}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 2. TARJETAS BENTO DE ESTADÍSTICAS (TORNEO / TRIMESTRAL / PARTIDO) */}
        {report.tipo === 'torneo' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { l: 'Partidos', v: tMatches.length, c: 'text-sky-300' },
              { l: 'Minutos Tot.', v: `${minsTotales}'`, c: 'text-white' },
              { l: 'Goles Enc.', v: golesTotales, c: 'text-rose-300' },
              { l: 'Media G.C.', v: mediaGoles, c: 'text-emerald-300' }
            ].map((k, i) => (
              <div key={i} className="rounded-2xl bg-white/10 backdrop-blur-xl border border-white/15 p-4 text-center shadow-lg">
                <span className="block text-[9px] font-black uppercase tracking-widest text-blue-200/75">{k.l}</span>
                <span className={`block text-2xl font-black italic tabular-nums mt-1 ${k.c}`}>{k.v}</span>
              </div>
            ))}
          </div>
        )}

        {trimStats && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { l: 'Minutos', v: `${trimStats.minutes}'`, s: `${trimStats.minsPercent}% equipo`, c: 'text-sky-300' },
              { l: 'Partidos Jug.', v: trimStats.played, s: `${trimStats.callUps} convocatorias`, c: 'text-white' },
              { l: 'Porterías a 0', v: trimStats.cleanSheets, s: `${trimStats.cleanSheetsPercent}% imbatido`, c: 'text-emerald-300' },
              { l: 'Goles Enc.', v: trimStats.goalsConceded, s: `Media ${trimStats.avgGoals} g/p`, c: 'text-rose-300' },
              { l: 'Titularidades', v: trimStats.starts, s: `Suplencias: ${trimStats.subs}`, c: 'text-indigo-200' },
              { l: 'Penaltis Par.', v: `${trimStats.penaltiesSaved}/${trimStats.penaltiesFaced}`, s: `${trimStats.penaltiesPercent}% efec.`, c: 'text-cyan-300' }
            ].map((k, i) => (
              <div key={i} className="rounded-2xl bg-white/10 backdrop-blur-xl border border-white/15 p-4 shadow-lg">
                <span className="block text-[9px] font-black uppercase tracking-widest text-blue-200/75">{k.l}</span>
                <span className={`block text-2xl font-black italic tabular-nums mt-1 ${k.c}`}>{k.v}</span>
                <span className="block text-[10px] font-semibold text-blue-200/70 mt-0.5">{k.s}</span>
              </div>
            ))}
          </div>
        )}

        {/* 3. CUADRO DE PARTIDOS DEL TORNEO CON BANDERAS HD + ESCUDOS RIVALES */}
        {report.tipo === 'torneo' && tMatches.length > 0 && (
          <div className="rounded-[2rem] bg-white/10 backdrop-blur-xl border border-white/20 p-5 shadow-xl space-y-3.5">
            <div className="flex items-center justify-between border-b border-white/12 pb-3">
              <h3 className="text-xs font-black uppercase tracking-widest text-white flex items-center gap-2">
                <Shield size={15} className="text-sky-300" /> Cuadro de Partidos Disputados ({tMatches.length})
              </h3>
            </div>

            <div className="space-y-2.5">
              {tMatches.map((m, idx) => {
                const shieldSrc = resolveTournamentMatchShieldUrl(m, rivals);
                const flagSrc = generateCountryFlagB64(m.country || 'España');
                const gRec = m.goalsConcededByGk !== '-' && m.goalsConcededByGk !== '' && m.goalsConcededByGk !== undefined
                  ? m.goalsConcededByGk
                  : (m.goalsRival !== '-' && m.goalsRival !== undefined ? m.goalsRival : 0);
                const isClean = parseInt(gRec) === 0;

                return (
                  <div key={idx} className="rounded-2xl bg-[#141e46]/75 border border-white/12 p-3.5 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-sky-200/85">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-white/10 text-white font-black">
                          {m.matchday || `Partido ${idx + 1}`}
                        </span>
                        {flagSrc && (
                          <img src={flagSrc} alt={m.country || 'País'} className="w-6 h-4 rounded-[3px] object-cover ring-1 ring-white/25" />
                        )}
                      </div>
                      <span className="text-blue-200 tabular-nums">{m.minutes || 0}' jugados</span>
                    </div>

                    {(() => {
                      const penInfo = resolveTournamentPenaltyInfo(m);
                      return (
                        <>
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-white to-slate-100 p-1.5 flex items-center justify-center shrink-0 shadow-md">
                                {shieldSrc ? (
                                  <img src={shieldSrc} alt={m.rival} className="w-full h-full object-contain" />
                                ) : (
                                  <Swords size={15} className="text-slate-500" />
                                )}
                              </div>
                              <span className="font-black text-xs sm:text-sm uppercase text-white truncate">
                                {m.rival || 'Club Rival'}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <span className="px-2.5 py-1 rounded-xl bg-white/10 border border-white/15 text-xs font-black text-white tabular-nums">
                                {m.goalsATM !== '-' && m.goalsATM !== undefined ? m.goalsATM : 0} - {m.goalsRival !== '-' && m.goalsRival !== undefined ? m.goalsRival : 0}
                              </span>
                              {penInfo && (
                                <span
                                  className={`px-2 py-1 rounded-xl text-[10px] font-black uppercase border tabular-nums ${
                                    penInfo.isAtmWin
                                      ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/45'
                                      : 'bg-[#CB3524]/30 text-rose-200 border-rose-400/45'
                                  }`}
                                >
                                  {penInfo.penShortBadge}
                                </span>
                              )}
                              <span
                                className={`px-2.5 py-1 rounded-xl text-[10px] font-black uppercase border tabular-nums ${
                                  isClean
                                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35'
                                    : 'bg-rose-500/20 text-rose-200 border-rose-400/35'
                                }`}
                                title="Goles encajados por el portero"
                              >
                                {gRec} G.E.
                              </span>
                            </div>
                          </div>

                          {penInfo && penInfo.statusText && (
                            <div
                              className={`px-3 py-1.5 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center justify-between gap-2 ${
                                penInfo.isAtmWin
                                  ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                                  : 'bg-rose-500/15 border-rose-400/35 text-rose-200'
                              }`}
                            >
                              <span>⚽ {penInfo.statusText}</span>
                              {penInfo.penScoreText && (
                                <span className="tabular-nums font-black">PEN: {penInfo.penScoreText}</span>
                              )}
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 4. TELARAÑA EVOLUTIVA (SI HAY PORTERO VINCULADO EN TRIMESTRAL/FINAL/OBJETIVOS) */}
        {radarUrl && (report.tipo === 'trimestral' || report.tipo === 'final' || report.tipo === 'semestral') && (
          <div className="rounded-[2rem] bg-white/10 backdrop-blur-xl border border-white/20 p-5 shadow-xl space-y-3">
            <h3 className="text-xs font-black uppercase tracking-widest text-white flex items-center gap-2">
              <Activity size={15} className="text-sky-300" /> Telaraña de Evolución Técnica
            </h3>
            <img src={radarUrl} alt="Radar Técnico" className="w-full rounded-2xl border border-white/15 shadow-lg" />
          </div>
        )}

        {/* 5. VALORACIÓN PSICOLÓGICA Y TÁCTICA (TORNEO / TRIMESTRAL / FINAL) */}
        {report.tipo === 'torneo' && (
          <div className="rounded-[2rem] bg-white/10 backdrop-blur-xl border border-white/20 p-5 shadow-xl space-y-4">
            <h3 className="text-xs font-black uppercase tracking-widest text-white flex items-center gap-2 border-b border-white/12 pb-3">
              <Target size={15} className="text-[#FF5A4F]" /> Perfil Competitivo y Psicológico
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                { l: 'Personalidad', v: report.valPersonalidad },
                { l: 'Gestión del Error', v: report.valError },
                { l: 'Capacidad de Mando', v: report.valMando },
                { l: 'Mentalidad Competitiva', v: report.valMentalidad },
                { l: 'Concentración', v: report.valConc },
                { l: 'Rendimiento 1 vs 1', v: report.val1v1 },
                { l: 'Organización Def.', v: report.valOrg },
                { l: 'Comunicación', v: report.valCom }
              ].filter(x => x.v).map((it, idx) => (
                <div key={idx} className="px-3.5 py-2.5 rounded-xl bg-black/20 border border-white/10 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-blue-100 truncate">{it.l}</span>
                  {renderDotScale(it.v, 5)}
                </div>
              ))}
            </div>
          </div>
        )}
        {(report.tipo === 'trimestral' || report.tipo === 'final') && (
          <div className="rounded-[2rem] bg-white/10 backdrop-blur-xl border border-white/20 p-5 shadow-xl space-y-4">
            <h3 className="text-xs font-black uppercase tracking-widest text-white flex items-center gap-2 border-b border-white/12 pb-3">
              <Target size={15} className="text-[#FF5A4F]" /> Valoración por Áreas (1 a 5)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                { l: 'Evolución Técnica', v: report.trimValTecnica || 4 },
                { l: 'Madurez Táctica', v: report.trimValTactica || 4 },
                { l: 'Condición Física', v: report.trimValFisica || 4 },
                { l: 'Actitud y Mentalidad', v: report.trimValMental || 4 }
              ].map((it, idx) => (
                <div key={idx} className="px-3.5 py-2.5 rounded-xl bg-black/20 border border-white/10 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-blue-100 truncate">{it.l}</span>
                  {renderDotScale(it.v, 5)}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 6. NOTAS CUALITATIVAS DEL CUERPO TÉCNICO */}
        {qualitativeBlocks.length > 0 && (
          <div className="space-y-3.5">
            <h3 className="text-xs font-black uppercase tracking-widest text-sky-200 px-1 flex items-center gap-2">
              <FileText size={15} className="text-[#FF5A4F]" /> Valoraciones del Cuerpo Técnico
            </h3>
            {qualitativeBlocks.map((item, idx) => (
              <div key={idx} className="rounded-2xl bg-white/10 backdrop-blur-xl border border-white/15 p-5 shadow-lg relative overflow-hidden">
                <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-[#CB3524] to-sky-400" />
                <span className="block text-[10px] font-black uppercase tracking-widest text-sky-300 mb-1.5 pl-1">
                  {item.label}
                </span>
                <p className="text-xs sm:text-sm text-white/95 leading-relaxed font-medium whitespace-pre-wrap pl-1">
                  {item.val}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* 7. SELLO DE CALIFICACIÓN / VEREDICTO GLOBAL */}
        {verdictRaw && (
          <div className={`rounded-2xl bg-gradient-to-r ${verdictCls} border p-4 text-center shadow-xl`}>
            <span className="block text-[9px] font-black uppercase tracking-[0.22em] text-white/80">
              Calificación Oficial del Departamento
            </span>
            <span className="block text-xl font-black italic uppercase tracking-wider text-white mt-0.5">
              {verdictRaw}
            </span>
          </div>
        )}

        <footer className="pt-4 text-center text-[10px] font-black uppercase tracking-[0.2em] text-blue-200/50">
          Departamento de Porteros · Club Atlético de Madrid
        </footer>
      </div>
    </div>
  );
}

// ==========================================
// COMPONENTE PRINCIPAL (SEGURO PARA REACT HOOKS)
// ==========================================
export default function App() {
  // 1. DECLARACIÓN DE TODOS LOS ESTADOS (useState)
  const [user, setUser] = useState(null); 
  const [appUser, setAppUser] = useState(null); 
  const [role, setRole] = useState(null); 
  const [loadingAuth, setLoadingAuth] = useState(true);
  
  const [dataLoaded, setDataLoaded] = useState({ users: false, gks: false, rivals: false, matches: false });
  const isDataLoading = !dataLoaded.users || !dataLoaded.gks || !dataLoaded.rivals || !dataLoaded.matches;

  const [goalkeepers, setGoalkeepers] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [rivals, setRivals] = useState([]);
  const [matches, setMatches] = useState([]);
  const [informesList, setInformesList] = useState([]);

  // LÓGICA VISTA PÚBLICA POR QR
  const [publicReportViewId, setPublicReportViewId] = useState(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const viewParam = searchParams.get('view');
    const idParam = searchParams.get('id');
    if ((viewParam === 'torneo' || viewParam === 'informe') && idParam) {
      return idParam;
    }
    return null;
  });

  const [darkMode, setDarkMode] = useState(false);
  const [currentModule, setCurrentModule] = useState('inicio');
  const [notification, setNotification] = useState(null);
  
  const [activeSeason, setActiveSeason] = useState('2026/27');
  const [availableSeasons, setAvailableSeasons] = useState(['2026/27']);
  
  const [selectedGkId, setSelectedGkId] = useState(null);
  const [isGkFormOpen, setIsGkFormOpen] = useState(false);
  const [editingGk, setEditingGk] = useState(null);
  const [isRivalFormOpen, setIsRivalFormOpen] = useState(false);
  const [editingRival, setEditingRival] = useState(null);
  const [isUserFormOpen, setIsUserFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [isMatchFormOpen, setIsMatchFormOpen] = useState(false);
  const [editingMatch, setEditingMatch] = useState(null);
  const [isTechDecModalOpen, setIsTechDecModalOpen] = useState(false);
  const [isStatsModalOpen, setIsStatsModalOpen] = useState(false);
  const [isMatchPlanModalOpen, setIsMatchPlanModalOpen] = useState(false);
  const [isAddSeasonModalOpen, setIsAddSeasonModalOpen] = useState(false);
  const [isPromotionModalOpen, setIsPromotionModalOpen] = useState(false);
  const [exportTrigger, setExportTrigger] = useState(0);

  const [viewLockerRoom, setViewLockerRoom] = useState(false);
  const [lockerSelectedGk, setLockerSelectedGk] = useState(null);

  // 2. DECLARACIÓN DE TODOS LOS EFECTOS (useEffect)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const gkParam = params.get('gk');
    if (gkParam && !publicReportViewId) {
      setSelectedGkId(gkParam);
      setCurrentModule('reporte_detalle');
    }
  }, [publicReportViewId]);

  useEffect(() => {
    if (!auth) { setLoadingAuth(false); return; }
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) { 
        if(!publicReportViewId) showNotification("Error de autenticación", "error"); 
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoadingAuth(false);
    });
    return () => unsubscribe();
  }, [publicReportViewId]);

  useEffect(() => {
    if (!user || !db) return;

    const gkRef = collection(db, 'artifacts', appId, 'public', 'data', 'goalkeepers');
    const usersRef = collection(db, 'artifacts', appId, 'public', 'data', 'users');
    const rivalsRef = collection(db, 'artifacts', appId, 'public', 'data', 'rivals');
    const matchesRef = collection(db, 'artifacts', appId, 'public', 'data', 'matches');
    const informesRef = collection(db, 'artifacts', appId, 'public', 'data', 'informes');

    const unsubUsers = onSnapshot(usersRef, (snapshot) => {
      const uList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      if (uList.length === 0 && user.uid) {
        const defaultAdmin = {
          role: 'admin', username: 'admin', email: 'admin@atleti.com', password: '123', name: 'Administrador', photoUrl: ''
        };
        setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'users', 'admin-user'), defaultAdmin).catch(console.error);
        setUsersList([{ id: 'admin-user', ...defaultAdmin }]);
      } else {
        setUsersList(uList);
        if (appUser) {
           const updatedMe = uList.find(u => u.id === appUser.id);
           if (updatedMe) {
               setAppUser(updatedMe);
               setRole(updatedMe.role);
           }
        }
      }
      setDataLoaded(prev => ({...prev, users: true}));
    });

    const unsubGk = onSnapshot(gkRef, (snapshot) => {
      setGoalkeepers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setDataLoaded(prev => ({...prev, gks: true}));
    });

    const unsubRivals = onSnapshot(rivalsRef, (snapshot) => {
      setRivals(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setDataLoaded(prev => ({...prev, rivals: true}));
    });

    const unsubMatches = onSnapshot(matchesRef, (snapshot) => {
      const mList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMatches(mList);
      const dbSeasons = Array.from(new Set(mList.map(m => m.season).filter(Boolean)));
      if (dbSeasons.length > 0) {
        setAvailableSeasons(prev => Array.from(new Set([...prev, ...dbSeasons])).sort().reverse());
      }
      setDataLoaded(prev => ({...prev, matches: true}));
    });

    const unsubInformes = onSnapshot(informesRef, (snapshot) => {
      setInformesList(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => { unsubUsers(); unsubGk(); unsubRivals(); unsubMatches(); unsubInformes(); };
  }, [user, appUser]);

  // 3. DECLARACIÓN DE TODOS LOS USEMEMO (Antes de los if de renderizado)
  const normTeamKey = (s) => String(s || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

  // Equipos permitidos para Cuerpo Técnico (staff): soporta 1 equipo, varios o 'all'
  const staffAllowedTeams = useMemo(() => {
    if (role !== 'staff') return null;
    const raw = appUser?.assignedTeams || (appUser?.assignedTeam ? [appUser.assignedTeam] : []);
    const arr = (Array.isArray(raw) ? raw : [raw]).filter(Boolean);
    if (arr.length === 0 || arr.includes('all')) return null; // null = acceso a todas las categorías
    return arr;
  }, [role, appUser]);

  const visibleGoalkeepers = useMemo(() => {
    if (role === 'admin') return goalkeepers;
    if (role === 'staff') {
      if (!staffAllowedTeams) return goalkeepers;
      const allowedNorm = staffAllowedTeams.map(normTeamKey);
      return goalkeepers.filter(gk => allowedNorm.includes(normTeamKey(gk.team)));
    }
    return goalkeepers.filter(gk => {
      const assigned = gk.assignedTo || [];
      if (Array.isArray(assigned)) {
        return assigned.includes('all') || assigned.includes(appUser?.id);
      }
      return assigned === 'all' || assigned === appUser?.id;
    });
  }, [goalkeepers, role, appUser, staffAllowedTeams]);

  // Porteros actualmente en plantilla activa (excluye bajas en Inicio, Rotación, Comparador y nuevas convocatorias)
  const activeVisibleGoalkeepers = useMemo(() => {
    return visibleGoalkeepers.filter(gk => gk.status !== 'inactive');
  }, [visibleGoalkeepers]);


  const currentSeasonMatches = useMemo(() => {
    const seasonMatches = matches.filter(m => m.season === activeSeason || (!m.season && activeSeason === '2026/27'));
    if (role === 'admin') return seasonMatches;

    if (role === 'staff') {
      if (!staffAllowedTeams) return seasonMatches;
      const allowedNorm = staffAllowedTeams.map(normTeamKey);
      const visibleGkIds = visibleGoalkeepers.map(g => g.id);
      return seasonMatches.filter(m =>
        allowedNorm.includes(normTeamKey(m.myTeam)) ||
        m.goalkeeperIds?.some(id => visibleGkIds.includes(id))
      );
    }

    const visibleGkIds = visibleGoalkeepers.map(g => g.id);
    return seasonMatches.filter(m => m.goalkeeperIds?.some(id => visibleGkIds.includes(id)) || !m.goalkeeperIds || m.goalkeeperIds.length === 0);
  }, [matches, activeSeason, visibleGoalkeepers, role, staffAllowedTeams]);

  // Informes filtrados automáticamente para que cada entrenador o staff vea solo los de sus porteros visibles
  const visibleInformes = useMemo(() => {
    if (role === 'admin') return informesList;
    const visibleGkIds = new Set(visibleGoalkeepers.map(g => g.id));
    const allowedNorm = staffAllowedTeams ? staffAllowedTeams.map(normTeamKey) : null;
    return informesList.filter(inf => {
      if (inf.gkId && visibleGkIds.has(inf.gkId)) return true;
      if (role === 'staff' && allowedNorm && inf.category) {
        return allowedNorm.includes(normTeamKey(inf.category));
      }
      return false;
    });
  }, [informesList, visibleGoalkeepers, role, staffAllowedTeams]);

  // --- FILTRADO DE RIVALES (Staff necesita ver los escudos de los rivales contra los que juega su equipo) ---
  const visibleRivals = useMemo(() => {
    if (role === 'admin' || role === 'staff') return rivals;
    return rivals.filter(r => r.createdBy === appUser?.id || !r.createdBy);
  }, [rivals, role, appUser]);

  // 4. FUNCIONES HELPER GLOBALES
  const selectedGk = visibleGoalkeepers.find(gk => gk.id === selectedGkId) || visibleGoalkeepers[0] || DUMMY_GOALKEEPER;
  const currentUserData = usersList.find(u => u.id === appUser?.id) || {};

  const showNotification = (msg, type = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleSeasonChange = (e) => {
    if (e.target.value === 'add_new') {
      setIsAddSeasonModalOpen(true);
    } else {
      setActiveSeason(e.target.value);
    }
  };

  const handleLogout = () => {
    setAppUser(null);
    setRole(null);
  };

  const handleSaveDoc = async (collectionName, data, isNew, successMsg) => {
    if (!db) return null;
    const docId = data.id || `${collectionName}-${Date.now()}`;
    let finalData = { ...data, id: docId };

    if (collectionName === 'goalkeepers' && isNew) {
      if(!finalData.stats) finalData.stats = { minutes: 0, starts: 0, subs: 0, goalsConceded: 0, cleanSheets: 0, penaltiesSaved: 0, penaltiesFaced: 0, teamMatches: 0, calledUpMatches: 0, playedMatches: 0, teamMinutes: 0 };
      if(!finalData.skills) finalData.skills = DUMMY_GOALKEEPER.skills.map(s => ({ ...s }));
      if(!finalData.initialSkills) finalData.initialSkills = finalData.skills.map(s => ({ ...s }));
      if(!finalData.performanceData) finalData.performanceData = [];
      if(!finalData.lastMatches) finalData.lastMatches = [];
      if(!finalData.form) finalData.form = 5.0;
      if(!finalData.age && finalData.birthYear) finalData.age = new Date().getFullYear() - parseInt(finalData.birthYear);
    }

    // Limpieza profunda: elimina cualquier valor undefined (que bloquea Firestore)
    // y evita duplicar escudos Base64 pesados si el partido ya tiene rivalId del directorio
    const sanitizeForFirestore = (obj) => JSON.parse(JSON.stringify(obj, (key, val) => (val === undefined ? null : val)));
    let cleanPayload = sanitizeForFirestore(finalData);

    if (collectionName === 'informes' && Array.isArray(cleanPayload.partidosTorneo)) {
      cleanPayload.partidosTorneo = cleanPayload.partidosTorneo.map((pm) => {
        if (pm && pm.rivalId && pm.shieldUrl && String(pm.shieldUrl).length > 500) {
          const { shieldUrl, ...rest } = pm;
          return rest;
        }
        return pm;
      });
    }

    try {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', collectionName, docId), cleanPayload, { merge: true });
      showNotification(successMsg);
      return docId;
    } catch (e) {
      console.error(`Error Firestore en ${collectionName}:`, e);
      const isTooLarge = String(e?.message || '').toLowerCase().includes('exceeds the maximum') || String(e?.message || '').toLowerCase().includes('size');
      showNotification(
        isTooLarge
          ? "Las imágenes subidas pesan demasiado. Usa un logo más ligero."
          : `Error al guardar en ${collectionName}`,
        "error"
      );
      return null;
    }
  };

  const handleSaveGoalkeeper = async (rawData) => {
    const { _syncSkillsToAll, ...gkPayload } = rawData || {};
    const prevGk = editingGk;
    const savedId = await handleSaveDoc('goalkeepers', gkPayload, !prevGk, "Portero guardado");
    if (!savedId) return;

    if (_syncSkillsToAll && db && Array.isArray(gkPayload.skills) && gkPayload.skills.length > 0) {
      const normSk = (s) =>
        String(s || '')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/\s+/g, ' ')
          .trim();

      const templateSkills = gkPayload.skills;
      const oldTemplateSkills = (Array.isArray(prevGk?.skills) && prevGk.skills.length > 0)
        ? prevGk.skills
        : DUMMY_GOALKEEPER.skills;

      const resolveScore = (list, newSubj, oldSubj, idx, fallbackVal) => {
        const arr = Array.isArray(list) ? list : [];
        const kNew = normSk(newSubj);
        const byNew = kNew ? arr.find(x => normSk(x?.subject) === kNew) : null;
        if (byNew && byNew.A !== undefined) return Math.max(0, Math.min(100, parseInt(byNew.A) || 0));

        const kOld = normSk(oldSubj);
        const byOld = kOld ? arr.find(x => normSk(x?.subject) === kOld) : null;
        if (byOld && byOld.A !== undefined) return Math.max(0, Math.min(100, parseInt(byOld.A) || 0));

        if (idx < oldTemplateSkills.length && arr[idx] && arr[idx].A !== undefined) {
          return Math.max(0, Math.min(100, parseInt(arr[idx].A) || 0));
        }
        return fallbackVal;
      };

      const others = goalkeepers.filter(g => g.id !== savedId);
      try {
        await Promise.all(others.map((other) => {
          const otherCurrent = (Array.isArray(other.skills) && other.skills.length > 0) ? other.skills : DUMMY_GOALKEEPER.skills;
          const otherAvg = Math.round(otherCurrent.reduce((acc, s) => acc + (Number(s.A) || 0), 0) / (otherCurrent.length || 1)) || 70;
          const otherInit = (Array.isArray(other.initialSkills) && other.initialSkills.length > 0) ? other.initialSkills : otherCurrent;

          const nextSkills = templateSkills.map((tpl, idx) => ({
            subject: tpl.subject,
            A: resolveScore(otherCurrent, tpl.subject, oldTemplateSkills[idx]?.subject, idx, otherAvg),
            fullMark: 100
          }));

          const nextInitialSkills = templateSkills.map((tpl, idx) => ({
            subject: tpl.subject,
            A: resolveScore(otherInit, tpl.subject, oldTemplateSkills[idx]?.subject, idx, nextSkills[idx].A),
            fullMark: 100
          }));

          return setDoc(
            doc(db, 'artifacts', appId, 'public', 'data', 'goalkeepers', other.id),
            { skills: nextSkills, initialSkills: nextInitialSkills },
            { merge: true }
          );
        }));
        showNotification(`Atributos sincronizados en los ${others.length + 1} porteros`);
      } catch (err) {
        console.error("Error sincronizando atributos globales:", err);
        showNotification("Portero guardado, pero falló la sincronización global", "error");
      }
    }

    setIsGkFormOpen(false);
    if (!prevGk) {
      setSelectedGkId(savedId);
      setCurrentModule('reporte_detalle');
    }
  };

  const handleSaveProfile = async (profileData) => {
    const updateData = { ...profileData };
    if (updateData.newPassword) {
      updateData.password = updateData.newPassword;
    }
    delete updateData.newPassword;
    await handleSaveDoc('users', updateData, false, "Perfil actualizado");
  };

  const handleSaveTechDecision = async (decisionData) => {
    if (!db || !selectedGkId) return;
    try {
      const gkRef = doc(db, 'artifacts', appId, 'public', 'data', 'goalkeepers', selectedGkId);
      await setDoc(gkRef, { technicalDecision: decisionData }, { merge: true });
      showNotification("Decisión Técnica guardada con éxito");
      setIsTechDecModalOpen(false);
    } catch(e) { showNotification("Error al guardar decisión", "error"); }
  };

  const handleSaveMatchPlan = async (planData) => {
    if (!db || !selectedGkId) return;
    try {
      const gkRef = doc(db, 'artifacts', appId, 'public', 'data', 'goalkeepers', selectedGkId);
      await setDoc(gkRef, { matchPlan: planData }, { merge: true });
      showNotification("Plan de Partido guardado con éxito");
      setIsMatchPlanModalOpen(false);
    } catch(e) { showNotification("Error al guardar plan de partido", "error"); }
  };

  const handleSaveStats = async (statsData) => {
    if (!db || !selectedGkId) return;
    try {
      const gkRef = doc(db, 'artifacts', appId, 'public', 'data', 'goalkeepers', selectedGkId);
      await setDoc(gkRef, { form: statsData.form, stats: statsData.stats }, { merge: true });
      showNotification("Estadísticas actualizadas con éxito");
      setIsStatsModalOpen(false);
    } catch(e) { showNotification("Error al guardar estadísticas", "error"); }
  };

  const handleToggleGkStatus = async (gk, customReason = 'Baja deportiva / Fin de etapa') => {
    if (!db || !gk?.id) return;
    const willBeActive = gk.status === 'inactive';
    const payload = willBeActive
      ? { status: 'active', inactiveDate: '', inactiveReason: '' }
      : { status: 'inactive', inactiveDate: getLocalTodayStr(), inactiveReason: customReason };

    try {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'goalkeepers', gk.id), payload, { merge: true });
      showNotification(willBeActive ? `${gk.name} reactivado en plantilla` : `${gk.name} movido a Histórico / Bajas`);
    } catch (e) {
      showNotification("Error al actualizar el estado del portero", "error");
    }
  };

  const handleExecuteSeasonPromotion = async ({ nextSeason, decisions, snapSkillsAsInitial, activateNewSeason }) => {
    if (!db) return;
    try {
      const today = getLocalTodayStr();
      const currentYr = new Date().getFullYear();
      const ops = [];

      Object.entries(decisions).forEach(([gkId, dec]) => {
        const gk = goalkeepers.find(g => g.id === gkId);
        if (!gk || !dec || dec.action === 'ignore') return;

        const gkRef = doc(db, 'artifacts', appId, 'public', 'data', 'goalkeepers', gkId);
        const currentSkills = (Array.isArray(gk.skills) && gk.skills.length >= 3)
          ? gk.skills.map(s => ({ ...s }))
          : DUMMY_GOALKEEPER.skills.map(s => ({ ...s }));

        if (dec.action === 'baja') {
          ops.push(setDoc(gkRef, {
            status: 'inactive',
            inactiveDate: today,
            inactiveReason: dec.reason || `Fin de etapa · Cierre Temp. ${activeSeason}`
          }, { merge: true }));
        } else if (dec.action === 'promote') {
          const parsedBirth = parseInt(gk.birthYear);
          const updatedAge = (!isNaN(parsedBirth) && parsedBirth > 1950) ? (currentYr - parsedBirth) : (gk.age || '');
          const updatePayload = {
            status: 'active',
            inactiveDate: '',
            inactiveReason: '',
            team: dec.targetTeam || gk.team,
            age: updatedAge,
            stats: {
              minutes: 0, starts: 0, subs: 0, goalsConceded: 0, cleanSheets: 0,
              penaltiesSaved: 0, penaltiesFaced: 0, teamMatches: 0,
              calledUpMatches: 0, playedMatches: 0, teamMinutes: 0
            }
          };
          if (snapSkillsAsInitial) {
            updatePayload.initialSkills = currentSkills;
          }
          ops.push(setDoc(gkRef, updatePayload, { merge: true }));
        }
      });

      await Promise.all(ops);

      if (nextSeason && nextSeason.trim() !== '') {
        const cleanSeason = nextSeason.trim();
        setAvailableSeasons(prev => Array.from(new Set([...prev, cleanSeason])).sort().reverse());
        if (activateNewSeason) setActiveSeason(cleanSeason);
      }

      setIsPromotionModalOpen(false);
      showNotification(`¡Promoción a Temporada ${nextSeason} completada con éxito!`);
    } catch (err) {
      console.error("Error en promoción de temporada:", err);
      showNotification("Error al ejecutar la promoción de temporada", "error");
    }
  };

  const handleDeleteDoc = async (collectionName, id) => {
    if (!db) return;
    if (!window.confirm('¿Seguro que deseas eliminar este elemento?')) return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', collectionName, id));
      showNotification("Elemento eliminado");
    } catch (e) { showNotification("Error al eliminar", "error"); }
  };

  const handleUnifyRivals = async () => {
    if (!db) return;
    const groups = new Map();

    visibleRivals.forEach(r => {
      const { baseName } = parseClubAndLetter(r.name, r.category);
      const key = normalizeClubKey(baseName || r.name);
      if (!key) return;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(r);
    });

    let duplicateClubsCount = 0;
    let clubsWithEmbeddedLetter = 0;

    groups.forEach((list) => {
      if (list.length > 1) duplicateClubsCount += (list.length - 1);
      list.forEach(r => {
        const { baseName, letter } = parseClubAndLetter(r.name, r.category);
        if (letter || r.category || r.name.trim() !== baseName) {
          clubsWithEmbeddedLetter += 1;
        }
      });
    });

    if (duplicateClubsCount === 0 && clubsWithEmbeddedLetter === 0) {
      showNotification("Todos los clubes ya están unificados y limpios");
      return;
    }

    const confirmMsg = `Se van a fusionar ${duplicateClubsCount} clubes repetidos y a trasladar las letras (A, B, C...) de ${clubsWithEmbeddedLetter} fichas directamente a sus partidos correspondientes, dejando un único club y escudo por entidad.\n\n¿Deseas continuar?`;
    if (!window.confirm(confirmMsg)) return;

    try {
      const ops = [];

      groups.forEach((list) => {
        const sorted = [...list].sort((a, b) => {
          const aHasShield = a.shieldUrl ? 1 : 0;
          const bHasShield = b.shieldUrl ? 1 : 0;
          if (bHasShield !== aHasShield) return bHasShield - aHasShield;
          return (b.name || '').length - (a.name || '').length;
        });

        const master = sorted[0];
        const { baseName: masterBaseName } = parseClubAndLetter(master.name, master.category);
        const cleanMasterName = (masterBaseName || master.name || '').trim();

        const creators = new Set(list.map(x => x.createdBy || ''));
        const unifiedCreatedBy = (creators.has('') || creators.size > 1) ? '' : (master.createdBy || '');

        list.forEach(r => {
          const { letter: extractedLetter } = parseClubAndLetter(r.name, r.category);
          const relatedMatches = matches.filter(m => m.rivalId === r.id);

          relatedMatches.forEach(m => {
            const currentLetter = m.rivalLetter !== undefined && m.rivalLetter !== null ? String(m.rivalLetter).trim() : '';
            const nextLetter = currentLetter !== '' ? currentLetter : (extractedLetter || '');

            if (m.rivalId !== master.id || (nextLetter && m.rivalLetter !== nextLetter)) {
              const matchRef = doc(db, 'artifacts', appId, 'public', 'data', 'matches', m.id);
              ops.push(setDoc(matchRef, { rivalId: master.id, rivalLetter: nextLetter }, { merge: true }));
            }
          });

          const relatedReports = informesList.filter(inf => inf.rivalId === r.id && r.id !== master.id);
          relatedReports.forEach(inf => {
            const infRef = doc(db, 'artifacts', appId, 'public', 'data', 'informes', inf.id);
            ops.push(setDoc(infRef, { rivalId: master.id }, { merge: true }));
          });
        });

        if (master.name !== cleanMasterName || master.category || (master.createdBy || '') !== unifiedCreatedBy) {
          const masterRef = doc(db, 'artifacts', appId, 'public', 'data', 'rivals', master.id);
          ops.push(setDoc(masterRef, {
            name: cleanMasterName,
            category: '',
            createdBy: unifiedCreatedBy
          }, { merge: true }));
        }

        sorted.slice(1).forEach(dup => {
          const dupRef = doc(db, 'artifacts', appId, 'public', 'data', 'rivals', dup.id);
          ops.push(deleteDoc(dupRef));
        });
      });

      await Promise.all(ops);
      showNotification("¡Clubes unificados y letras asignadas a cada partido!");
    } catch (err) {
      console.error("Error unificando rivales:", err);
      showNotification("Error al unificar clubes", "error");
    }
  };

  const downloadBackup = () => {
    const backupData = { goalkeepers, users: usersList, rivals, matches, date: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `atleti_plan_partido_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showNotification("Backup descargado con éxito");
  };

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isQuickSearchOpen, setIsQuickSearchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsQuickSearchOpen(prev => !prev);
      } else if (e.key === 'Escape') {
        setIsQuickSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const theme = {
    bg: darkMode ? 'dark bg-[#182452]' : 'atm-light bg-[#f2f5fc]',
    card: darkMode 
      ? 'bg-[#213068]/80 backdrop-blur-xl border-white/15 shadow-[0_10px_32px_rgba(15,23,56,0.35)]' 
      : 'bg-white/90 backdrop-blur-xl border-white shadow-[0_10px_35px_rgba(39,46,97,0.07)]',
    text: darkMode ? 'text-white' : 'text-[#272E61]',
    textMuted: darkMode ? 'text-blue-200/75' : 'text-slate-500',
    border: darkMode ? 'border-white/15' : 'border-slate-200/80'
  };

  // ===============================================
  // 5. CONDICIONALES DE RENDERIZADO (Regla: Nunca antes de un Hook)
  // ===============================================

  // VISTA PÚBLICA (QR)
  if (publicReportViewId) {
    if (informesList.length === 0 && loadingAuth === false) {
        return (
          <div className="flex h-screen items-center justify-center bg-[#272E61] text-white font-sans">
             <div className="w-8 h-8 border-4 border-[#CB3524] border-t-transparent rounded-full animate-spin"></div>
          </div>
        );
    }
    return <PublicReportView reportId={publicReportViewId} informesList={informesList} goalkeepers={goalkeepers} rivals={rivals} matches={matches} />;
  }

  // APP PRIVADA: CARGANDO
  if (loadingAuth || (user && isDataLoading)) {
    return (
      <div className="flex h-screen items-center justify-center bg-gradient-to-br from-[#272E61] via-[#213C8C] to-[#1B2756] text-white font-sans">
        <div className="w-9 h-9 border-4 border-[#CB3524] border-t-white rounded-full animate-spin"></div>
      </div>
    );
  }

  // APP PRIVADA: LOGIN
  if (!appUser) {
    return <LoginScreen users={usersList} onLogin={(u) => { setAppUser(u); setRole(u.role); }} />;
  }

  // APP PRIVADA: DASHBOARD PRINCIPAL Y RENDER MODULES
  const renderModule = () => {
    if (selectedGkId && currentModule === 'reporte_detalle') {
      return (
        <div className="space-y-5 pb-16 md:pb-0">
          <button
            onClick={() => setCurrentModule('porteros')}
            className="no-print inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 text-xs font-black text-slate-600 hover:text-blue-950 dark:text-slate-300 dark:hover:text-white shadow-sm hover:-translate-x-0.5 transition-all uppercase tracking-widest"
          >
            <ArrowLeft size={14} /> Volver a porteros
          </button>
          <DashboardView 
             gk={selectedGk} 
             allGks={visibleGoalkeepers} 
             matches={currentSeasonMatches} 
             rivals={visibleRivals} 
             theme={theme} 
             darkMode={darkMode} 
             activeSeason={activeSeason} 
             onEditTechDec={() => setIsTechDecModalOpen(true)} 
             onEditStats={() => setIsStatsModalOpen(true)} 
             onEditMatchPlan={() => setIsMatchPlanModalOpen(true)} 
             exportTrigger={exportTrigger} 
             resetExportTrigger={() => setExportTrigger(0)}
             showNotification={showNotification} 
             isDataLoading={isDataLoading} 
             role={role}
          />
        </div>
      );
    }

    switch (currentModule) {
      case 'inicio': return (
        <ModuleInicio 
          gks={activeVisibleGoalkeepers} 
          matches={currentSeasonMatches} 
          rivals={visibleRivals} 
          theme={theme} 
          setModule={setCurrentModule} 
          onSelectGk={(id) => { setSelectedGkId(id); setCurrentModule('reporte_detalle'); }}
          darkMode={darkMode} 
          onEditMatch={(m) => { setEditingMatch(m); setIsMatchFormOpen(true); }} 
          onDeleteMatch={(id) => handleDeleteDoc('matches', id)} 
          isDataLoading={isDataLoading} 
          currentUserData={currentUserData} 
          viewLockerRoom={viewLockerRoom}
          setViewLockerRoom={setViewLockerRoom}
          onOpenLockerPlan={(gk) => setLockerSelectedGk(gk)}
          role={role}
          allowedTeams={staffAllowedTeams}
          showNotification={showNotification} 
        />
      );
      case 'porteros': return (
        <ModulePorteros 
          gks={visibleGoalkeepers} 
          matches={currentSeasonMatches}
          activeSeason={activeSeason}
          viewLockerRoom={viewLockerRoom}
          setViewLockerRoom={setViewLockerRoom}
          onOpenLockerPlan={(gk) => setLockerSelectedGk(gk)}
          role={role} 
          onSelect={(id) => { setSelectedGkId(id); setCurrentModule('reporte_detalle'); }} 
          onNew={() => { setEditingGk(null); setIsGkFormOpen(true); }} 
          onEdit={(gk) => { setEditingGk(gk); setIsGkFormOpen(true); }} 
          onDelete={(id) => handleDeleteDoc('goalkeepers', id)} 
          onToggleStatus={handleToggleGkStatus}
          onOpenPromotion={() => setIsPromotionModalOpen(true)}
          theme={theme} 
          darkMode={darkMode} 
          isDataLoading={isDataLoading} 
        />
      );
      case 'partidos': return <ModulePartidos matches={currentSeasonMatches} rivals={visibleRivals} gks={visibleGoalkeepers} role={role} onNew={() => { setEditingMatch(null); setIsMatchFormOpen(true); }} onEdit={(match) => { setEditingMatch(match); setIsMatchFormOpen(true); }} onDelete={(id) => handleDeleteDoc('matches', id)} theme={theme} darkMode={darkMode} isDataLoading={isDataLoading} />;
      case 'rivales': return <ModuleRivales rivals={visibleRivals} matches={currentSeasonMatches} allMatches={matches} role={role} onNew={() => {setEditingRival(null); setIsRivalFormOpen(true);}} onEdit={(rival) => {setEditingRival(rival); setIsRivalFormOpen(true);}} onDelete={(id) => handleDeleteDoc('rivals', id)} onUnify={handleUnifyRivals} theme={theme} darkMode={darkMode} isDataLoading={isDataLoading} />;
      case 'comparador': return <ModuleComparador gks={activeVisibleGoalkeepers} matches={currentSeasonMatches} activeSeason={activeSeason} theme={theme} darkMode={darkMode} />;
      case 'ajustes': return <ModuleAjustes users={usersList} currentUserData={currentUserData} role={role} onNewUser={() => {setEditingUser(null); setIsUserFormOpen(true);}} onEditUser={(u) => {setEditingUser(u); setIsUserFormOpen(true);}} onSaveProfile={handleSaveProfile} onBackup={downloadBackup} theme={theme} darkMode={darkMode} />;
      case 'informes': return <ModuleInformes gks={visibleGoalkeepers} matches={currentSeasonMatches} rivals={visibleRivals} activeSeason={activeSeason} theme={theme} darkMode={darkMode} role={role} existingReports={visibleInformes} onSave={async (data) => { if (role === 'staff') return null; const id = await handleSaveDoc('informes', data, !data.id, data.isDraft ? "Borrador guardado" : "Informe finalizado"); if (id && !data.id) data.id = id; return id; }} onDelete={(id) => { if (role !== 'staff') handleDeleteDoc('informes', id); }} showNotification={showNotification} />;
      default: return <ModuleInicio gks={visibleGoalkeepers} matches={currentSeasonMatches} rivals={visibleRivals} theme={theme} setModule={setCurrentModule} darkMode={darkMode} isDataLoading={isDataLoading} currentUserData={currentUserData} viewLockerRoom={viewLockerRoom} setViewLockerRoom={setViewLockerRoom} onOpenLockerPlan={(gk) => setLockerSelectedGk(gk)} role={role} showNotification={showNotification} />;
    }
  };
  
  return (
    <div className={`flex h-screen w-full overflow-hidden font-sans transition-colors duration-300 relative ${darkMode ? 'dark bg-[#182452] text-white' : 'atm-light bg-[#f2f5fc] text-[#272E61]'}`}>
      {/* Halos ambientales rojiblancos y azul corporativo estilo visionOS */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-32 left-1/4 w-[520px] h-[520px] rounded-full bg-[#272E61]/12 dark:bg-blue-500/15 blur-[130px]" />
        <div className="absolute bottom-0 right-1/4 w-[480px] h-[480px] rounded-full bg-[#CB3524]/8 dark:bg-[#CB3524]/15 blur-[130px]" />
      </div>

      <style>{`
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(39, 46, 97, 0.28); border-radius: 999px; }
        .dark ::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.25); }

        /* PALETA CORPORATIVA OFICIAL CLUB ATLÉTICO DE MADRID */
        /* Tarjetas Scouting, Partidos, Rivales, Comparador y Categorías -> Azul Atlético Luminoso */
        [class*="from-[#152246]"],
        [class*="from-[#1d3168]"],
        [class*="to-[#090e20]"] {
          background-image: linear-gradient(145deg, #2E428E 0%, #272E61 54%, #1F295C 100%) !important;
          border-color: rgba(255, 255, 255, 0.22) !important;
        }

        /* Cabeceras de Módulos y Modales -> Azul Real e Institucional ATM */
        [class*="from-[#142042]"],
        [class*="from-[#172554]"] {
          background-image: linear-gradient(125deg, #272E61 0%, #234194 52%, #272E61 100%) !important;
          border-color: rgba(255, 255, 255, 0.24) !important;
        }

        /* Banner Matchday Principal -> Fusión Rojiblanca y Azul Metropolitano */
        [class*="from-[#1c1229]"],
        .bg-\\[\\#0a0f1c\\] {
          background-image: linear-gradient(125deg, #B52421 0%, #272E61 48%, #213C8C 100%) !important;
          border-color: rgba(255, 255, 255, 0.24) !important;
        }

        /* Tarjeta Decisión Técnica -> Acento Rojiblanco Corporativo */
        [class*="from-[#1b1635]"] {
          background-image: linear-gradient(145deg, #A32220 0%, #272E61 58%, #21377D 100%) !important;
        }

        /* Tipografía y píldoras activas en Modo Claro con Azul Escudo Oficial (#272E61) */
        .atm-light .text-blue-950 {
          color: #272E61;
        }
        .atm-light .bg-\\[\\#142042\\] {
          background-color: #272E61;
        }
        .border-\\[\\#0f1833\\],
        .border-\\[\\#111c3b\\] {
          border-color: #272E61 !important;
        }
      `}</style>

      {notification && (
        <div className={`fixed top-5 right-5 z-[9999] flex items-center gap-2 px-5 py-3 rounded-2xl backdrop-blur-xl shadow-2xl border border-white/25 text-white no-print transform transition-all ${notification.type === 'error' ? 'bg-[#CB3524]/95' : 'bg-emerald-600/95'}`}>
          {notification.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <span className="font-bold text-xs tracking-wide">{notification.msg}</span>
        </div>
      )}

      {/* MODAL BUSCADOR RÁPIDO CTRL + K */}
      <QuickCommandPalette
        isOpen={isQuickSearchOpen}
        onClose={() => setIsQuickSearchOpen(false)}
        gks={visibleGoalkeepers}
        rivals={visibleRivals}
        onSelectGk={(id) => { setSelectedGkId(id); setCurrentModule('reporte_detalle'); }}
        onNavigate={(mod) => setCurrentModule(mod)}
      />

      {/* SIDEBAR FLOTANTE PREMIUM VISION OS · ESTILO BIBLIOKEEPERS ATM (Desktop) */}
      <div className="hidden md:flex p-3.5 pr-1.5 h-screen flex-shrink-0 no-print z-20">
        <aside className={`${sidebarCollapsed ? 'w-[80px]' : 'w-[248px]'} h-full flex flex-col rounded-[2.15rem] bg-gradient-to-b from-[#233166] via-[#1B2654] to-[#131C40] text-white border border-white/[0.14] shadow-[0_22px_55px_rgba(12,18,46,0.45),inset_0_1px_1px_rgba(255,255,255,0.14)] transition-all duration-300 relative overflow-hidden select-none`}>
          {/* Halo sutil superior */}
          <div className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-52 h-32 rounded-full bg-blue-400/10 blur-2xl" />

          {/* 1. CABECERA LIMPIA: ESCUDO DIRECTO + TÍTULO + BOTÓN CIRCULAR */}
          <div className={`px-5 pt-5 pb-4 flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-between'} relative z-10`}>
            <div className="flex items-center gap-2.5 overflow-hidden">
              <img
                src={ESCUDO_ATM_URL}
                alt="Atleti"
                className="w-8 h-8 object-contain shrink-0 drop-shadow-[0_3px_8px_rgba(0,0,0,0.35)]"
              />
              {!sidebarCollapsed && (
                <span className="text-[13.5px] font-black italic tracking-tight text-white truncate">
                  PLANPARTIDO <span className="text-[#FF4D42]">ATM</span>
                </span>
              )}
            </div>

            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(true)}
                className="w-7 h-7 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/[0.12] flex items-center justify-center text-blue-200/80 hover:text-white transition-all shrink-0 cursor-pointer"
                title="Contraer menú"
              >
                <ChevronRight size={13} className="rotate-180" />
              </button>
            )}
          </div>

          {sidebarCollapsed && (
            <div className="flex justify-center pb-3 relative z-10">
              <button
                type="button"
                onClick={() => setSidebarCollapsed(false)}
                className="w-7 h-7 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/[0.12] flex items-center justify-center text-blue-200/80 hover:text-white transition-all cursor-pointer"
                title="Expandir menú"
              >
                <ChevronRight size={13} />
              </button>
            </div>
          )}

          {/* Divisor fino de cabecera */}
          <div className="h-px w-full bg-white/[0.08]" />

          {/* 2. BARRA DE BÚSQUEDA RÁPIDA (CTRL K) */}
          <div className="px-3.5 pt-3.5 pb-2 relative z-10">
            <button
              type="button"
              onClick={() => setIsQuickSearchOpen(true)}
              title="Búsqueda rápida (Ctrl + K)"
              className={`w-full flex items-center ${
                sidebarCollapsed ? 'justify-center py-2.5 px-0' : 'justify-between px-3.5 py-2.5'
              } rounded-2xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.10] text-[#97ABD4] hover:text-white transition-all cursor-pointer`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Search size={14} strokeWidth={2} className="shrink-0 text-[#889EC9]" />
                {!sidebarCollapsed && (
                  <span className="text-[12px] font-semibold text-blue-100/80 truncate">Buscar...</span>
                )}
              </div>
              {!sidebarCollapsed && (
                <span className="px-2 py-0.5 rounded-md bg-white/[0.07] border border-white/[0.10] text-[9px] font-extrabold tracking-wider text-blue-200/80 shrink-0">
                  CTRL K
                </span>
              )}
            </button>
          </div>

          {/* 3. NAVEGACIÓN AGRUPADA CON SEPARADORES FINOS */}
          <nav className="flex-1 px-3.5 py-2 flex flex-col gap-1 overflow-y-auto custom-scrollbar relative z-10">
            {/* Bloque 1: Día a día y Competición */}
            <SidebarNavBtn collapsed={sidebarCollapsed} icon={<Home />} label="Inicio" active={currentModule === 'inicio'} onClick={() => setCurrentModule('inicio')} />
            <SidebarNavBtn collapsed={sidebarCollapsed} icon={<Shield />} label="Porteros" active={currentModule === 'porteros' || currentModule === 'reporte_detalle'} onClick={() => setCurrentModule('porteros')} />
            <SidebarNavBtn collapsed={sidebarCollapsed} icon={<CalendarDays />} label="Partidos" active={currentModule === 'partidos'} onClick={() => setCurrentModule('partidos')} />
            {role !== 'staff' && (
              <SidebarNavBtn collapsed={sidebarCollapsed} icon={<Swords />} label="Rivales" active={currentModule === 'rivales'} onClick={() => setCurrentModule('rivales')} />
            )}

            {/* Separador de sección */}
            <div className="my-2.5 mx-2 h-px bg-white/[0.08]" />

            {/* Bloque 2: Laboratorio e Informes */}
            <SidebarNavBtn collapsed={sidebarCollapsed} icon={<Activity />} label="Comparador" active={currentModule === 'comparador'} onClick={() => setCurrentModule('comparador')} />
            <SidebarNavBtn collapsed={sidebarCollapsed} icon={<FileText />} label="Informes" active={currentModule === 'informes'} onClick={() => setCurrentModule('informes')} />

            {/* Separador de sección + Bloque 3: Sistema */}
            {role !== 'staff' && (
              <>
                <div className="my-2.5 mx-2 h-px bg-white/[0.08]" />
                <SidebarNavBtn collapsed={sidebarCollapsed} icon={<Settings />} label="Ajustes" active={currentModule === 'ajustes'} onClick={() => setCurrentModule('ajustes')} />
              </>
            )}
          </nav>

          {/* 4. TARJETA INFERIOR DE PERFIL ESTILO BIBLIOKEEPERS */}
          <div className="p-3.5 mt-auto relative z-10">
            <div className={`px-3 py-2.5 rounded-[1.35rem] bg-white/[0.05] hover:bg-white/[0.08] border border-white/[0.11] backdrop-blur-md flex items-center transition-colors ${sidebarCollapsed ? 'flex-col gap-2.5 px-2' : 'justify-between gap-2.5'}`}>
              <div
                className={`flex items-center gap-3 overflow-hidden min-w-0 ${role !== 'staff' ? 'cursor-pointer' : ''}`}
                onClick={() => role !== 'staff' && setCurrentModule('ajustes')}
                title={role !== 'staff' ? "Editar perfil y ajustes" : "Perfil"}
              >
                <div className="relative shrink-0">
                  <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center text-[#272E61] text-xs font-black overflow-hidden ring-2 ring-white/25">
                    {currentUserData.photoUrl ? (
                      <img
                        src={currentUserData.photoUrl}
                        className="w-full h-full object-cover"
                        style={{ objectPosition: `center ${currentUserData.photoOffsetY ?? 50}%` }}
                        alt=""
                      />
                    ) : (
                      currentUserData.name
                        ? currentUserData.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
                        : (role === 'admin' ? 'AD' : 'EN')
                    )}
                  </div>
                  {role !== 'staff' && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#1C2858] border border-white/25 flex items-center justify-center text-sky-300 shadow">
                      <Settings size={9} />
                    </span>
                  )}
                </div>

                {!sidebarCollapsed && (
                  <div className="flex flex-col min-w-0">
                    <span className="text-[12.5px] font-extrabold text-white truncate leading-tight">
                      {currentUserData.name || 'Entrenador'}
                    </span>
                    <span className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-[#7DA4E0] mt-0.5">
                      {role === 'admin' ? 'ADMINISTRADOR' : role === 'staff' ? 'STAFF TÉCNICO' : 'ENTRENADOR'}
                    </span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="text-[#8EA4D2] hover:text-white p-1.5 rounded-xl hover:bg-[#CB3524]/90 transition-colors shrink-0 cursor-pointer"
                title="Cerrar sesión"
              >
                <LogOut size={15} />
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* BOTTOM NAVIGATION (Mobile Only - Azul Corporativo ATM) */}
      <nav className="md:hidden fixed bottom-3 left-3 right-3 h-16 bg-[#272E61]/95 backdrop-blur-xl text-white border border-white/20 flex justify-around items-center z-50 px-2 no-print shadow-2xl rounded-[1.75rem]">
          <BottomNavItem icon={<Home/>} label="Inicio" active={currentModule === 'inicio'} onClick={() => setCurrentModule('inicio')} />
          <BottomNavItem icon={<User/>} label="Porteros" active={currentModule === 'porteros' || currentModule === 'reporte_detalle'} onClick={() => setCurrentModule('porteros')} />
          <BottomNavItem icon={<CalendarDays/>} label="Partidos" active={currentModule === 'partidos'} onClick={() => setCurrentModule('partidos')} />
          <BottomNavItem icon={<GitCompare/>} label="Compara" active={currentModule === 'comparador'} onClick={() => setCurrentModule('comparador')} />
          <BottomNavItem icon={<FileText/>} label="Informes" active={currentModule === 'informes'} onClick={() => setCurrentModule('informes')} />
          <BottomNavItem icon={<Settings/>} label="Ajustes" active={currentModule === 'ajustes'} onClick={() => setCurrentModule('ajustes')} />
      </nav>

      {/* ÁREA PRINCIPAL */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden print-full-width relative z-10">
        {/* TOPBAR FLOTANTE TRANSLÚCIDA */}
        <header className="px-4 md:px-8 pt-4 pb-2 flex-shrink-0 flex items-center justify-between no-print z-10 relative">
          <div className="flex items-center gap-3">
            <div className="w-1.5 h-8 rounded-full bg-gradient-to-b from-[#CB3524] to-[#272E61] hidden sm:block" />
            <div>
              <h1 className="text-xl md:text-2xl font-black italic tracking-tighter uppercase text-[#272E61] dark:text-white leading-none">
                {currentModule === 'reporte_detalle' ? 'INFORME DEL PORTERO' : currentModule}
              </h1>
              <p className="text-[10px] text-[#CB3524] dark:text-sky-200 uppercase tracking-[0.22em] font-black mt-1">Club Atlético de Madrid</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 md:gap-3">
            <div className={`px-3.5 py-2 rounded-2xl border ${theme.border} bg-white/85 dark:bg-[#272E61]/80 backdrop-blur-xl text-xs font-extrabold flex items-center gap-1.5 shadow-sm`}>
              <select 
                value={activeSeason} 
                onChange={handleSeasonChange} 
                className="bg-transparent outline-none cursor-pointer appearance-none text-[#272E61] dark:text-white pr-1"
              >
                {availableSeasons.map(s => <option key={s} value={s} className="text-slate-800">{s}</option>)}
                <option value="add_new" className="font-bold text-[#CB3524]">+ Añadir...</option>
              </select>
              <ChevronDown size={14} className="text-slate-400 dark:text-blue-200 pointer-events-none" />
            </div>
            
            <button onClick={() => setDarkMode(!darkMode)} className={`p-2.5 rounded-2xl border ${theme.border} bg-white/85 dark:bg-[#272E61]/80 backdrop-blur-xl hover:scale-105 transition-all shadow-sm`}>
              {darkMode ? <Sun size={17} className="text-amber-300" /> : <Moon size={17} className="text-[#272E61]" />}
            </button>

            {currentModule === 'reporte_detalle' && (
              <button onClick={() => setExportTrigger(prev => prev + 1)} className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#CB3524] to-[#E02424] hover:from-[#b52d1e] hover:to-[#CB3524] text-white rounded-2xl transition-all shadow-lg shadow-[#CB3524]/30 font-black text-xs uppercase tracking-widest">
                <Download size={15} /> <span className="hidden sm:inline">Exportar PDF</span>
              </button>
            )}
          </div>
        </header>

        {/* CONTENIDO SCROLLABLE */}
        <div className="flex-1 overflow-y-auto p-4 md:p-10 custom-scrollbar pb-24 md:pb-10">
          <div className="max-w-[1600px] mx-auto print-full-width">
            {renderModule()}
          </div>
        </div>

        {/* MODALES GLOBALES */}
        {isGkFormOpen && <GkFormModalPro initialData={editingGk} users={usersList} onClose={() => setIsGkFormOpen(false)} onSave={handleSaveGoalkeeper} theme={theme} darkMode={darkMode} />}
        
        {/* --- MODAL DE RIVAL CON ETIQUETA DE CREADOR --- */}
        {isRivalFormOpen && <RivalFormModal initialData={editingRival} onClose={() => setIsRivalFormOpen(false)} onSave={(data) => {
            if (!editingRival && appUser) data.createdBy = appUser.id; // Marca quién lo creó
            handleSaveDoc('rivals', data, !editingRival, "Rival guardado").then(()=>setIsRivalFormOpen(false));
        }} theme={theme} />}

        {/* Modal de Usuario INTACTO */}
        {isUserFormOpen && <UserFormModal initialData={editingUser} onClose={() => setIsUserFormOpen(false)} onSave={(data) => handleSaveDoc('users', data, !editingUser, "Usuario guardado").then(()=>setIsUserFormOpen(false))} theme={theme} />}
        
        {/* --- MODAL DE PARTIDO CON LOS RIVALES Y PORTEROS ACTIVOS FILTRADOS --- */}
        {isMatchFormOpen && (
          <MatchFormModal
            initialData={editingMatch}
            matches={currentSeasonMatches}
            rivals={visibleRivals}
            gks={visibleGoalkeepers.filter(g => g.status !== 'inactive' || editingMatch?.goalkeeperIds?.includes(g.id))}
            activeSeason={activeSeason}
            onClose={() => setIsMatchFormOpen(false)}
            onSave={(data) => handleSaveDoc('matches', data, !editingMatch, "Partido guardado").then(() => setIsMatchFormOpen(false))}
            theme={theme}
            darkMode={darkMode}
          />
        )}
        
        {/* MODALES DE EDICIÓN DEL REPORTE Y PROMOCIÓN DE TEMPORADA */}
        {isTechDecModalOpen && <TechDecisionModal initialData={selectedGk} onClose={() => setIsTechDecModalOpen(false)} onSave={handleSaveTechDecision} theme={theme} />}
        {isStatsModalOpen && <GkStatsModal initialData={selectedGk} onClose={() => setIsStatsModalOpen(false)} onSave={handleSaveStats} theme={theme} />}
        {isMatchPlanModalOpen && <MatchPlanModal initialData={selectedGk} onClose={() => setIsMatchPlanModalOpen(false)} onSave={handleSaveMatchPlan} theme={theme} />}
        {isAddSeasonModalOpen && <AddSeasonModal onClose={() => setIsAddSeasonModalOpen(false)} onSave={(newSeason) => { setAvailableSeasons(prev => Array.from(new Set([...prev, newSeason])).sort().reverse()); setActiveSeason(newSeason); setIsAddSeasonModalOpen(false); }} theme={theme} />}
        {isPromotionModalOpen && role === 'admin' && (
          <SeasonPromotionModal
            gks={goalkeepers.filter(g => g.status !== 'inactive')}
            activeSeason={activeSeason}
            theme={theme}
            onClose={() => setIsPromotionModalOpen(false)}
            onConfirm={handleExecuteSeasonPromotion}
          />
        )}

        {/* MODAL INMERSIVO DE PLAN DE PARTIDO DESDE EL VESTUARIO VIRTUAL */}
        {lockerSelectedGk && (
          <LockerPlanModal 
            gk={lockerSelectedGk} 
            onClose={() => setLockerSelectedGk(null)} 
            theme={theme}
            darkMode={darkMode}
          />
        )}

      </main>
    </div>
  );
}

// ==========================================
// PANTALLA DE LOGIN VISION OS · CORPORATIVA ATLÉTICO DE MADRID
// ==========================================
const LoginScreen = ({ users, onLogin }) => {
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isEntering, setIsEntering] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    setError('');
    setIsAuthenticating(true);

    setTimeout(() => {
      const cleanU = u.trim();
      const user = users.find(x => (x.username === cleanU || x.email === cleanU) && x.password === p);
      if (user) {
        if (user.active === false) {
          setError("Esta cuenta se encuentra desactivada.");
          setIsAuthenticating(false);
        } else {
          setIsEntering(true);
          setTimeout(() => onLogin(user), 650);
        }
      } else {
        setError("Usuario o contraseña incorrectos.");
        setIsAuthenticating(false);
      }
    }, 500);
  };

  return (
    <div className={`min-h-screen w-full flex items-center justify-center lg:justify-between bg-gradient-to-br from-[#272E61] via-[#203882] to-[#192452] relative overflow-hidden p-4 sm:p-8 lg:p-12 transition-all duration-700 ease-in-out ${isEntering ? 'opacity-0 scale-105' : 'opacity-100 scale-100'}`}>
      <style>{`
        @keyframes shimmer {
          100% { transform: translateX(200%); }
        }
        .animate-shimmer {
          animation: shimmer 2.2s infinite;
        }
        /* Neutraliza el recuadro azul de autocompletado de Chrome/Edge y mantiene el diseño limpio */
        input.atm-login-field:-webkit-autofill,
        input.atm-login-field:-webkit-autofill:hover,
        input.atm-login-field:-webkit-autofill:focus,
        input.atm-login-field:-webkit-autofill:active {
          -webkit-box-shadow: 0 0 0 1000px #f8fafc inset !important;
          -webkit-text-fill-color: #272E61 !important;
          caret-color: #272E61;
          border-radius: 0.75rem;
          transition: background-color 5000s ease-in-out 0s;
        }
      `}</style>

      {/* Luces ambientales Rojiblancas y Azul Metropolitano */}
      <div className="pointer-events-none absolute -top-32 -left-24 w-[550px] h-[550px] rounded-full bg-[#CB3524]/30 blur-[135px]" />
      <div className="pointer-events-none absolute -bottom-40 right-1/4 w-[600px] h-[600px] rounded-full bg-sky-400/15 blur-[140px]" />

      {/* Sutiles franjas rojiblancas diagonales de fondo */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.04]" style={{ backgroundImage: 'repeating-linear-gradient(115deg, #ffffff 0px, #ffffff 28px, transparent 28px, transparent 56px)' }} />

      {/* Escudo Marca de Agua Monumental */}
      <div className="pointer-events-none absolute left-[18%] top-1/2 -translate-y-1/2 hidden lg:flex items-center justify-center opacity-[0.07]">
        <img src={ESCUDO_ATM_URL} alt="" className="w-[620px] h-[620px] object-contain -rotate-12" />
      </div>

      {/* COLUMNA IZQUIERDA: IDENTIDAD EDITORIAL DEL CLUB (Desktop) */}
      <div className="hidden lg:flex flex-1 flex-col justify-between h-full max-w-2xl pl-8 xl:pl-14 pr-8 relative z-10 select-none">
        <div>
          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/10 backdrop-blur-xl border border-white/20 shadow-lg mb-8">
            <span className="w-2 h-2 rounded-full bg-[#FF4D42] animate-pulse" />
            <span className="text-[11px] font-black uppercase tracking-[0.22em] text-white">
              Academia · Departamento de Porteros
            </span>
          </div>

          <h3 className="text-2xl xl:text-3xl font-black text-[#FF5A4F] italic uppercase tracking-tight mb-3 drop-shadow">
            "Nunca dejes de creer"
          </h3>

          <h2 className="text-6xl xl:text-7xl font-black text-white italic uppercase tracking-tighter leading-[0.9] mb-8 drop-shadow-2xl">
            Observa.<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-red-200 to-[#FF5A4F]">
              Reacciona.
            </span><br />
            Lidera.
          </h2>

          <div className="p-5 rounded-3xl bg-white/[0.08] backdrop-blur-xl border border-white/15 max-w-lg shadow-xl">
            <div className="flex items-start gap-3.5">
              <div className="w-1.5 h-12 rounded-full bg-gradient-to-b from-[#CB3524] to-white shrink-0 mt-0.5" />
              <p className="text-blue-50/95 text-sm xl:text-base font-medium leading-relaxed">
                Plataforma integral de análisis táctico, control de competición y seguimiento evolutivo para los porteros del <strong className="text-white font-extrabold">Club Atlético de Madrid</strong>.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* TARJETA FLOTANTE VISION OS DE ACCESO (Derecha / Centro en Móvil) */}
      <div className="w-full max-w-[440px] lg:mr-6 xl:mr-14 rounded-[2.5rem] bg-white/95 backdrop-blur-2xl border border-white shadow-[0_30px_80px_rgba(12,19,48,0.5)] overflow-hidden relative z-20">
        {/* Franja Superior Corporativa Rojiblanca y Azul */}
        <div className="h-2 w-full bg-gradient-to-r from-[#CB3524] via-[#272E61] to-[#CB3524]" />

        <div className="px-7 sm:px-10 pt-9 pb-10">
          {/* Cabecera con Medallón del Escudo */}
          <div className="flex flex-col items-center text-center mb-8">
            <div className="w-20 h-20 rounded-[1.5rem] bg-gradient-to-b from-white to-slate-100 border border-slate-200/90 shadow-[0_10px_25px_rgba(39,46,97,0.14)] p-3 flex items-center justify-center mb-4">
              <img src={ESCUDO_ATM_URL} alt="Atlético de Madrid" className="w-full h-full object-contain" />
            </div>

            <h1 className="text-[#272E61] text-2xl sm:text-3xl font-black italic uppercase tracking-tighter leading-none">
              ATLETI <span className="text-[#CB3524]">PLAN PARTIDO</span>
            </h1>
            <span className="text-slate-400 text-[10px] font-black tracking-[0.22em] uppercase mt-2">
              Departamento de Porteros · ATM
            </span>
          </div>

          {/* Formulario con Etiquetas Fijas Superiores (Cero solapamientos) */}
          <form onSubmit={submit} className="space-y-5">
            {/* CAMPO 1: USUARIO O EMAIL */}
            <div>
              <label htmlFor="login-user" className="block text-[10px] font-black uppercase tracking-[0.18em] text-[#272E61] mb-2 pl-1">
                Usuario o Correo Electrónico
              </label>
              <div className="group flex items-center gap-3 bg-slate-50 hover:bg-slate-100/70 focus-within:bg-white border-2 border-slate-200/90 focus-within:border-[#272E61] focus-within:ring-4 focus-within:ring-[#272E61]/10 rounded-2xl px-3.5 py-2.5 transition-all">
                <div className="w-9 h-9 rounded-xl bg-[#272E61]/10 text-[#272E61] group-focus-within:bg-[#272E61] group-focus-within:text-white flex items-center justify-center transition-colors shrink-0">
                  <User size={17} strokeWidth={2.3} />
                </div>
                <input
                  id="login-user"
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  placeholder="Introduce tu usuario"
                  value={u}
                  onChange={e => setU(e.target.value)}
                  disabled={isAuthenticating}
                  className="atm-login-field w-full bg-transparent text-[#272E61] font-bold text-sm placeholder-slate-400 outline-none py-1.5"
                />
              </div>
            </div>

            {/* CAMPO 2: CONTRASEÑA CON BOTÓN MOSTRAR/OCULTAR */}
            <div>
              <label htmlFor="login-pass" className="block text-[10px] font-black uppercase tracking-[0.18em] text-[#272E61] mb-2 pl-1">
                Contraseña de Acceso
              </label>
              <div className="group flex items-center gap-3 bg-slate-50 hover:bg-slate-100/70 focus-within:bg-white border-2 border-slate-200/90 focus-within:border-[#CB3524] focus-within:ring-4 focus-within:ring-[#CB3524]/10 rounded-2xl px-3.5 py-2.5 transition-all">
                <div className="w-9 h-9 rounded-xl bg-[#CB3524]/10 text-[#CB3524] group-focus-within:bg-[#CB3524] group-focus-within:text-white flex items-center justify-center transition-colors shrink-0">
                  <Key size={17} strokeWidth={2.3} />
                </div>
                <input
                  id="login-pass"
                  name="password"
                  type={showPass ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  placeholder="••••••••••••"
                  value={p}
                  onChange={e => setP(e.target.value)}
                  disabled={isAuthenticating}
                  className="atm-login-field w-full bg-transparent text-[#272E61] font-bold text-sm placeholder-slate-400 outline-none py-1.5"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  tabIndex={-1}
                  className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-colors shrink-0 flex items-center gap-1 ${
                    showPass
                      ? 'bg-[#272E61] text-white'
                      : 'text-slate-400 hover:text-[#272E61] hover:bg-slate-200/60'
                  }`}
                  title={showPass ? "Ocultar contraseña" : "Ver contraseña"}
                >
                  <Eye size={15} />
                </button>
              </div>
            </div>

            {/* Mensaje de Error */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-2xl px-4 py-3 flex items-center gap-2.5 animate-in fade-in slide-in-from-top-2">
                <AlertCircle size={17} className="text-[#CB3524] shrink-0" />
                <p className="text-[#CB3524] text-xs font-bold">{String(error)}</p>
              </div>
            )}

            {/* Botón Principal Corporativo Rojiblanco */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isAuthenticating || isEntering}
                className="relative w-full bg-gradient-to-r from-[#CB3524] to-[#E02424] hover:from-[#b52c1d] hover:to-[#CB3524] text-white font-black text-xs py-4 rounded-2xl uppercase tracking-[0.2em] shadow-[0_12px_28px_rgba(203,53,36,0.35)] transition-all hover:scale-[1.01] overflow-hidden group disabled:opacity-80 disabled:scale-100 flex items-center justify-center gap-2 h-14 cursor-pointer"
              >
                <div className="absolute top-0 -left-[100%] w-1/2 h-full bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-[-20deg] group-hover:animate-shimmer" />
                {isAuthenticating ? (
                  <div className="w-5 h-5 border-3 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span className="relative z-10">Iniciar Sesión</span>
                    <ArrowRight size={16} className="relative z-10 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Pie de Tarjeta */}
          <div className="mt-7 pt-5 border-t border-slate-100 text-center flex items-center justify-center gap-3">
            <div className="h-px w-8 bg-gradient-to-r from-transparent to-[#CB3524]" />
            <p className="text-[#272E61]/70 text-[10px] font-black italic tracking-widest uppercase">
              "Donde empieza nuestra defensa"
            </p>
            <div className="h-px w-8 bg-gradient-to-l from-transparent to-[#272E61]" />
          </div>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// COMPONENTES UI BÁSICOS Y SKELETONS
// ==========================================

const SkeletonCard = () => (
  <div className="animate-pulse rounded-[3rem] border border-slate-200 dark:border-slate-700 bg-slate-200 dark:bg-slate-800/50 h-64 w-full"></div>
);

const SkeletonMatch = () => (
  <div className="animate-pulse rounded-[3rem] border border-slate-200 dark:border-slate-700 bg-slate-200 dark:bg-slate-800/50 h-72 w-full"></div>
);

// Ítem Premium de Barra Lateral (Estilo BiblioKeepers ATM con acento rojo lateral y tipografía 13px)
const SidebarNavBtn = ({ collapsed, icon, label, active, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    title={collapsed ? label : undefined}
    className={`group relative w-full flex items-center ${
      collapsed ? 'justify-center px-0 py-2.5' : 'gap-3.5 px-4 py-2.5'
    } rounded-2xl transition-all duration-200 cursor-pointer ${
      active
        ? 'bg-gradient-to-r from-white/[0.15] to-white/[0.07] text-white border border-white/15 shadow-[inset_0_1px_1px_rgba(255,255,255,0.18),0_6px_18px_rgba(8,13,34,0.28)]'
        : 'text-[#97ABD4] hover:text-white hover:bg-white/[0.05] border border-transparent'
    }`}
  >
    {/* Acento vertical rojo brillante a la izquierda cuando está activo */}
    {active && (
      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3.5px] h-6 rounded-r-full bg-[#FF4D42] shadow-[0_0_10px_#FF4D42]" />
    )}

    <span className={`shrink-0 transition-colors ${active ? 'text-[#FF5A4F]' : 'text-[#7F95C4] group-hover:text-blue-100'}`}>
      {React.cloneElement(icon, {
        size: 17,
        strokeWidth: active ? 2.2 : 1.75
      })}
    </span>

    {!collapsed && (
      <span className={`text-[13px] tracking-[-0.01em] truncate ${active ? 'font-extrabold text-white' : 'font-medium'}`}>
        {label}
      </span>
    )}
  </button>
);

// Modal Buscador Rápido (Ctrl + K) integrado en la Barra Lateral
const QuickCommandPalette = ({ isOpen, onClose, gks = [], rivals = [], onSelectGk, onNavigate }) => {
  const [q, setQ] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setQ('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  if (!isOpen) return null;
  const term = q.trim().toLowerCase();

  const sections = [
    { id: 'inicio', label: 'Ir a Inicio · Matchday' },
    { id: 'porteros', label: 'Ir a Plantilla de Porteros' },
    { id: 'partidos', label: 'Ir a Calendario de Partidos' },
    { id: 'rivales', label: 'Ir a Directorio de Clubes Rivales' },
    { id: 'comparador', label: 'Ir a Comparador de Rendimiento' },
    { id: 'informes', label: 'Ir a Centro de Informes PDF' },
    { id: 'ajustes', label: 'Ir a Ajustes y Perfil' }
  ].filter(s => !term || s.label.toLowerCase().includes(term));

  const matchedGks = gks.filter(g => !term || `${g.name} ${g.team || ''}`.toLowerCase().includes(term)).slice(0, 5);
  const matchedRivals = term ? rivals.filter(r => (r.name || '').toLowerCase().includes(term)).slice(0, 4) : [];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[9998] bg-[#0a1026]/70 backdrop-blur-md flex items-start justify-center pt-20 p-4 no-print animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-[1.75rem] bg-gradient-to-b from-[#1E2B5E] to-[#141D42] text-white border border-white/20 shadow-[0_25px_70px_rgba(5,10,28,0.65)] overflow-hidden"
      >
        <div className="px-4 py-3.5 border-b border-white/12 flex items-center gap-3">
          <Search size={17} className="text-sky-300 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar portero, categoría, club rival o módulo..."
            className="w-full bg-transparent text-sm font-semibold text-white placeholder-blue-200/50 outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-black text-blue-200 hover:text-white cursor-pointer"
          >
            ESC
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2.5 space-y-3 custom-scrollbar">
          {matchedGks.length > 0 && (
            <div>
              <span className="block px-3 py-1 text-[9px] font-black uppercase tracking-[0.2em] text-sky-300/80">
                Porteros
              </span>
              {matchedGks.map(g => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => { onSelectGk(g.id); onClose(); }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-white/10 flex items-center justify-between text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={g.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${g.name}`}
                      alt=""
                      className="w-7 h-7 rounded-lg object-cover bg-slate-800 shrink-0"
                      style={{ objectPosition: 'center 15%' }}
                    />
                    <span className="text-[13px] font-bold text-white truncate">{g.name}</span>
                  </div>
                  <span className="text-[10px] font-bold text-blue-200/75 shrink-0">{g.team}</span>
                </button>
              ))}
            </div>
          )}

          {matchedRivals.length > 0 && (
            <div>
              <span className="block px-3 py-1 text-[9px] font-black uppercase tracking-[0.2em] text-rose-300/80">
                Clubes Rivales
              </span>
              {matchedRivals.map(r => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => { onNavigate('rivales'); onClose(); }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-white/10 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                >
                  <div className="w-6 h-6 rounded-md bg-white p-0.5 flex items-center justify-center shrink-0">
                    {r.shieldUrl ? <img src={r.shieldUrl} alt="" className="w-full h-full object-contain" /> : <Swords size={12} className="text-slate-600" />}
                  </div>
                  <span className="text-[13px] font-medium text-blue-100 truncate">{r.name}</span>
                </button>
              ))}
            </div>
          )}

          {sections.length > 0 && (
            <div>
              <span className="block px-3 py-1 text-[9px] font-black uppercase tracking-[0.2em] text-blue-200/60">
                Módulos
              </span>
              {sections.map(s => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => { onNavigate(s.id); onClose(); }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-white/10 flex items-center justify-between text-left text-[13px] font-medium text-blue-100 hover:text-white transition-colors cursor-pointer"
                >
                  <span>{s.label}</span>
                  <ChevronRight size={14} className="text-blue-200/50" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const BottomNavItem = ({ icon, label, active, onClick }) => (
  <button onClick={onClick} className={`flex flex-col items-center justify-center w-full h-full gap-1 transition-colors ${active ? 'text-red-500' : 'text-slate-400 hover:text-slate-300'}`}>
    {React.cloneElement(icon, { size: active ? 22 : 20, strokeWidth: active ? 2.5 : 2 })}
    <span className={`text-[9px] font-bold ${active ? 'font-black tracking-widest uppercase' : ''}`}>{label}</span>
  </button>
);

// Icono Vectorial de Guante de Portero (nítido en todos los dispositivos)
const GkGloveIcon = ({ size = 14, className = "" }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v0" />
    <path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v6" />
    <path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8" />
    <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
  </svg>
);

const MatchScoreboardCard = ({ match, rival, gks, onEdit, onDelete, theme, layout = 'grid' }) => {
  const convocados = (gks || []).filter(gk => match.goalkeeperIds?.includes(gk.id));
  const enlaceRFFM = typeof ENLACES_RFFM !== 'undefined' ? ENLACES_RFFM[match.myTeam] : null;

  const hasScore = match.goalsMyTeam !== undefined && match.goalsMyTeam !== '' && match.goalsRival !== undefined && match.goalsRival !== '';
  const gAtm = parseInt(match.goalsMyTeam);
  const gRiv = parseInt(match.goalsRival);

  let outcomeBadge = null;
  if (hasScore && !isNaN(gAtm) && !isNaN(gRiv)) {
    if (gAtm > gRiv) outcomeBadge = { text: 'VICTORIA', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30' };
    else if (gAtm === gRiv) outcomeBadge = { text: 'EMPATE', cls: 'bg-sky-500/20 text-sky-300 border-sky-400/30' };
    else outcomeBadge = { text: 'DERROTA', cls: 'bg-rose-500/20 text-rose-300 border-rose-400/30' };
  }

  const renderVenueIcon = () => {
    if (match.locationType === 'Visitante') {
      return (
        <svg className="w-3 h-3 text-sky-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>
        </svg>
      );
    }
    if (match.locationType === 'Sede') {
      return (
        <svg className="w-3 h-3 text-amber-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="2" width="16" height="20" rx="2" /><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>
        </svg>
      );
    }
    if (match.locationType === 'Local') {
      return <Home size={12} className="text-emerald-400 shrink-0" />;
    }
    return <MapPin size={12} className="text-emerald-400 shrink-0" />;
  };

  return (
    <div className={`rounded-[1.75rem] bg-gradient-to-br from-[#1d3168] via-[#15244d] to-[#0e1938] text-white border border-sky-300/25 hover:border-sky-300/55 shadow-[inset_0_1px_1px_rgba(255,255,255,0.18),0_14px_34px_rgba(7,11,24,0.32)] hover:shadow-[inset_0_1px_1px_rgba(255,255,255,0.26),0_20px_42px_rgba(10,20,52,0.5)] hover:-translate-y-1 transition-all duration-300 overflow-hidden relative flex flex-col group ${layout === 'wide' ? 'md:col-span-2' : ''}`}>
      {/* Brillo ambiental superior */}
      <div className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-56 h-32 rounded-full bg-sky-400/15 blur-2xl group-hover:bg-sky-400/25 transition-colors duration-500" />

      {/* CABECERA COMPACTA: COMPETICIÓN + ACCIONES */}
      <div className="px-4 py-2.5 bg-white/[0.04] border-b border-white/10 flex items-center justify-between gap-2 relative z-10">
        <div className="flex items-center gap-1.5 min-w-0">
          {match.matchday && (
            <span className="px-2 py-0.5 rounded-md bg-sky-500/20 border border-sky-400/30 text-[9px] font-black text-sky-300 uppercase shrink-0">
              J{match.matchday}
            </span>
          )}
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300 truncate" title={`${match.league || ''} ${match.group || ''}`}>
            {match.league || 'Competición'}{match.group ? ` · ${match.group}` : ''}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {match.gkCoachAttending && (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 text-[9px] font-black uppercase tracking-wider shadow-sm"
              title="Asiste Entrenador de Porteros a este partido"
            >
              <GkGloveIcon size={11} className="shrink-0" />
              <span>EDP</span>
            </span>
          )}
          {enlaceRFFM && enlaceRFFM !== "" && !enlaceRFFM.includes("AQUI_URL") && (
            <a
              href={enlaceRFFM}
              target="_blank"
              rel="noopener noreferrer"
              className="w-6 h-6 rounded-full bg-amber-400/15 hover:bg-amber-400/30 border border-amber-400/35 flex items-center justify-center transition-colors"
              title="Ver clasificación en RFFM"
              onClick={(e) => e.stopPropagation()}
            >
              <Trophy size={11} className="text-amber-300" />
            </a>
          )}
          {onEdit && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onEdit(match); }}
              className="w-6 h-6 rounded-full bg-white/8 hover:bg-sky-500/30 border border-white/15 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
              title="Editar partido"
            >
              <Edit2 size={11} />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onDelete(match.id); }}
              className="w-6 h-6 rounded-full bg-white/8 hover:bg-red-500/35 border border-white/15 text-slate-300 hover:text-red-200 flex items-center justify-center transition-colors"
              title="Eliminar partido"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {/* PÍLDORA DE CAMPO Y FECHA */}
      <div className="px-4 pt-3.5 pb-1 flex justify-center relative z-10">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 max-w-full">
          {renderVenueIcon()}
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-200 truncate max-w-[155px]" title={match.field}>
            {match.field || 'Campo por definir'}
          </span>
          <span className="text-white/25 text-[10px]">·</span>
          <span className="text-[10px] font-extrabold text-sky-300 shrink-0 tabular-nums">
            {formatDate(match.date)}
          </span>
        </div>
      </div>

      {/* ENFRENTAMIENTO CENTRAL (3 COLUMNAS EQUILIBRADAS CON MEDALLÓN PERLA) */}
      <div className="px-4 py-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2 relative z-10 flex-1">
        {/* Mi Equipo */}
        <div className="flex flex-col items-center text-center min-w-0">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-b from-white via-slate-100 to-slate-200/95 border border-white/90 ring-4 ring-white/[0.07] flex items-center justify-center p-2 shadow-[0_8px_20px_rgba(0,0,0,0.32),inset_0_1px_1px_#ffffff] group-hover:scale-105 transition-transform">
            <img src={ESCUDO_ATM_URL} alt="Atleti" className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(15,23,42,0.25)]" />
          </div>
          <span className="mt-2.5 text-[11px] font-black uppercase tracking-tight text-white leading-tight line-clamp-2">
            {match.myTeam || 'ATLETI'}
          </span>
        </div>

        {/* Marcador o Hora */}
        <div className="flex flex-col items-center px-1">
          {hasScore ? (
            <>
              <div className="px-3.5 py-2 rounded-2xl bg-slate-950/45 border border-white/20 backdrop-blur-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)] flex items-center gap-2">
                <span className="text-xl font-black text-white tabular-nums leading-none">{match.goalsMyTeam}</span>
                <span className="text-xs font-bold text-slate-400">-</span>
                <span className="text-xl font-black text-rose-400 tabular-nums leading-none">{match.goalsRival}</span>
              </div>
              {outcomeBadge ? (
                <span className={`mt-1.5 px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest border ${outcomeBadge.cls}`}>
                  {outcomeBadge.text}
                </span>
              ) : (
                <span className="mt-1.5 text-[8px] font-bold uppercase tracking-widest text-slate-300">Final</span>
              )}
            </>
          ) : (
            <>
              <div className="px-3.5 py-2 rounded-2xl bg-white/[0.12] border border-white/20 backdrop-blur-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.28)]">
                <span className="text-lg sm:text-xl font-black text-white tracking-wider tabular-nums leading-none">
                  {match.time || '--:--'}
                </span>
              </div>
              <span className="mt-1.5 text-[8px] font-black uppercase tracking-[0.2em] text-sky-200/75">
                Hora
              </span>
            </>
          )}
        </div>

        {/* Rival */}
        <div className="flex flex-col items-center text-center min-w-0">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-b from-white via-slate-100 to-slate-200/95 border border-white/90 ring-4 ring-white/[0.07] flex items-center justify-center p-2 shadow-[0_8px_20px_rgba(0,0,0,0.32),inset_0_1px_1px_#ffffff] group-hover:scale-105 transition-transform">
            {rival?.shieldUrl ? (
              <img src={rival.shieldUrl} className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(15,23,42,0.28)]" alt="Rival" />
            ) : (
              <Swords className="w-7 h-7 text-slate-500" />
            )}
          </div>
          <span className="mt-2.5 text-[11px] font-extrabold uppercase tracking-tight text-slate-100 leading-tight line-clamp-2" title={getMatchRivalName(rival, match)}>
            {getMatchRivalName(rival, match)}
          </span>
        </div>
      </div>

      {/* FOOTER COMPACTO: CONVOCATORIA + RACHA RIVAL */}
      <div className="px-4 py-2.5 bg-black/25 border-t border-white/10 flex items-center justify-between gap-2 relative z-10 mt-auto">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">Porteros</span>
          {convocados.length > 0 ? (
            <div className="flex -space-x-2">
              {convocados.map(gk => {
                const isStarter = match.gkStarter?.[gk.id] === true || String(match.gkStarter?.[gk.id]) === 'true';
                const mins = match.gkMinutes?.[gk.id];
                return (
                  <img
                    key={gk.id}
                    src={gk.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${gk.name}`}
                    title={`${gk.name}${mins ? ` · ${mins} min` : ''}`}
                    className={`w-7 h-7 rounded-full object-cover border-2 bg-slate-800 ${isStarter ? 'border-emerald-400' : 'border-[#0f1833]'}`}
                    style={{ objectPosition: 'center 15%' }}
                    alt=""
                  />
                );
              })}
            </div>
          ) : (
            <span className="text-[10px] text-slate-500 font-semibold italic">Sin asignar</span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">Racha Rival</span>
          <StreakDisplay streak={match.streak} />
        </div>
      </div>
    </div>
  );
};

const StreakDisplay = ({ streak }) => {
  if (!streak || streak.length === 0) return <span className="text-[10px] font-black text-slate-500">---</span>;
  return (
    <div className="flex gap-1 items-center">
      {streak.map((res, i) => (
        <div key={i} className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black text-white shadow-sm ring-1 ring-white/15 ${res === 'V' ? 'bg-emerald-500' : res === 'E' ? 'bg-sky-500' : 'bg-rose-500'}`}>
          <span className="leading-none">{res}</span>
        </div>
      ))}
    </div>
  );
};

// ==========================================
// VESTUARIO VIRTUAL 2.5D INTERACTIVO (REDISEÑO PREMIUM + MINUTOS Y GOLES DINÁMICOS)
// ==========================================
function VestuarioVirtual({ gks, matches, onOpenPlan, theme }) {
  const todayStr = new Date().toISOString().split('T')[0];

  // Algoritmo para calcular minutos y goles desde el calendario
  const calcularStatsReales = (gk) => {
    if (!matches) return { mins: gk.stats?.minutes || 0, goals: gk.stats?.goalsConceded || 0 };
    const pastGkMatches = matches.filter(m => m.date < todayStr && m.goalkeeperIds?.includes(gk.id));
    
    let dynamicMins = 0;
    let dynamicGoals = 0;
    let hasDynamic = false;
    
    pastGkMatches.forEach(m => {
       const mins = parseInt(m.gkMinutes?.[gk.id]);
       if (!isNaN(mins) && mins > 0) {
           dynamicMins += mins;
           hasDynamic = true;
           
           // LÓGICA CORREGIDA Y PRECISA
           let golesEncajados = 0;
           if (m.gkGoalsConceded && m.gkGoalsConceded[gk.id] !== undefined && m.gkGoalsConceded[gk.id] !== '') {
               golesEncajados = parseInt(m.gkGoalsConceded[gk.id]) || 0;
           } else {
               const jugaron = (m.goalkeeperIds || []).filter(id => parseInt(m.gkMinutes?.[id]) > 0);
               if (jugaron.length === 1 && jugaron.includes(gk.id)) {
                   golesEncajados = parseInt(m.goalsRival) || 0;
               }
           }
           dynamicGoals += golesEncajados;
       }
    });
    
    return {
      mins: hasDynamic ? dynamicMins : (gk.stats?.minutes || 0),
      goals: hasDynamic ? dynamicGoals : (gk.stats?.goalsConceded || 0)
    };
  };

  return (
    <div className="w-full bg-[#030712] rounded-[3rem] p-6 md:p-10 border border-slate-800 shadow-[inset_0_0_100px_rgba(0,0,0,0.8)] relative overflow-hidden">
      {/* Ambiente lumínico de vestuario profesional */}
      <div className="absolute top-0 left-1/4 w-1/2 h-full bg-gradient-to-b from-blue-600/10 via-transparent to-transparent blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-[-10%] left-[-5%] w-[40%] h-[40%] bg-red-600/10 blur-[100px] rounded-full pointer-events-none"></div>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 px-2 relative z-10">
        <div>
          <h3 className="text-sm md:text-base font-black uppercase tracking-[0.2em] text-white flex items-center gap-3">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-red-600"></span>
            </span>
            Centro de Mando: Vestuario
          </h3>
          <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-2">Selecciona la taquilla para diseñar el plan de partido</p>
        </div>
        <div className="mt-4 md:mt-0 flex items-center gap-2 bg-slate-900 border border-slate-700/80 backdrop-blur-md px-4 py-2 rounded-2xl shadow-lg">
            <img src={ESCUDO_ATM_URL} alt="" className="w-4 h-4 object-contain" />
            <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">KMP Tactic Room</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
        {gks.map(gk => {
          const statsReales = calcularStatsReales(gk);

          return (
          <div 
            key={gk.id} 
            onClick={() => onOpenPlan(gk)}
            className="group cursor-pointer relative flex flex-col w-full aspect-[3/4] rounded-[2rem] overflow-hidden bg-gradient-to-b from-slate-800 to-slate-950 border border-slate-700 hover:border-red-500 transition-all duration-500 shadow-[0_15px_35px_rgba(0,0,0,0.5)] hover:shadow-[0_0_40px_rgba(220,38,38,0.4)] hover:-translate-y-2"
          >
            {/* Placa Metálica de la Taquilla */}
            <div className="absolute top-0 left-0 w-full h-12 bg-gradient-to-b from-slate-700 to-slate-800/90 border-b border-slate-600/50 flex items-center justify-between px-4 z-30 shadow-md">
               <div className="flex items-center gap-2">
                 <div className="w-2 h-2 rounded-full bg-red-500 group-hover:shadow-[0_0_8px_#ef4444] transition-all"></div>
                 <span className="text-[9px] font-black text-slate-300 uppercase tracking-[0.2em] truncate max-w-[110px]">{gk.team}</span>
               </div>
               <span className="text-xl font-black italic text-white drop-shadow-md">{gk.number}</span>
            </div>

            {/* Luz interior de la taquilla */}
            <div className="absolute top-12 left-1/2 -translate-x-1/2 w-3/4 h-40 bg-white/5 blur-3xl group-hover:bg-red-500/20 transition-all duration-700 z-10"></div>

            {/* Imagen del portero */}
            <div className="absolute inset-0 pt-12 z-10">
              <img 
                src={gk.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${gk.name}`} 
                alt={gk.name}
                className="w-full h-full object-cover grayscale-[0.7] opacity-80 group-hover:grayscale-0 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700"
                style={{ objectPosition: 'center 10%' }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#030712] via-[#030712]/80 to-transparent h-full"></div>
            </div>

            {/* HUD Overlay (Pizarra Táctica) */}
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-slate-950/40 backdrop-blur-[2px]">
               <div className="w-16 h-16 rounded-full border-2 border-red-500 flex items-center justify-center bg-slate-900 text-red-500 mb-3 shadow-[0_0_20px_rgba(220,38,38,0.7)] transform scale-75 group-hover:scale-100 transition-transform duration-500">
                  <Target size={28} strokeWidth={2.5} />
               </div>
               <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white drop-shadow-lg">Pizarra Táctica</span>
            </div>

            {/* Panel de Info Inferior */}
            <div className="mt-auto relative z-30 p-4 sm:p-5 flex flex-col justify-end">
               <h4 className="text-xl md:text-2xl font-black italic uppercase tracking-tighter text-white leading-none drop-shadow-md mb-4">{gk.name}</h4>

               <div className="grid grid-cols-3 gap-1 p-2 bg-slate-900/90 rounded-xl border border-slate-700/80 backdrop-blur-md shadow-inner">
                 <div className="flex flex-col items-center justify-center p-1 border-r border-slate-700">
                   <span className="text-[7px] sm:text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1">Forma</span>
                   <span className="text-xs sm:text-sm font-black text-emerald-400">{gk.form || '5.0'}</span>
                 </div>
                 <div className="flex flex-col items-center justify-center p-1 border-r border-slate-700">
                   <span className="text-[7px] sm:text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1">Minutos</span>
                   <span className="text-xs sm:text-sm font-black text-white">{statsReales.mins}</span>
                 </div>
                 <div className="flex flex-col items-center justify-center p-1">
                   <span className="text-[7px] sm:text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1 text-center leading-tight">G. Encaj.</span>
                   <span className="text-xs sm:text-sm font-black text-red-400">{statsReales.goals}</span>
                 </div>
               </div>
            </div>
          </div>
        )})}
      </div>
    </div>
  );
}

// ==========================================
// MODAL DE PLAN DE PARTIDO DESDE EL VESTUARIO
// ==========================================
function LockerPlanModal({ gk, onClose, theme, darkMode }) {
  const recommendation = gk.technicalDecision || { title: 'PENDIENTE', reason: 'Sin valoración técnica actualmente.' };
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-blue-950/95 backdrop-blur-md p-4 no-print animate-fade-in">
      <div className={`w-full max-w-4xl rounded-[3rem] border ${theme.border} bg-slate-950 text-white shadow-2xl flex flex-col max-h-[92vh] overflow-hidden`}>
        {/* Encabezado Táctico */}
        <div className="p-8 border-b border-slate-850 flex justify-between items-center bg-gradient-to-r from-red-950/30 to-blue-950/30">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-red-500 bg-slate-900 flex-shrink-0 shadow-lg">
              <img src={gk.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${gk.name}`} className="w-full h-full object-cover" style={{ objectPosition: 'center 15%' }} alt=""/>
            </div>
            <div>
              <h2 className="text-2xl font-black italic uppercase tracking-tighter leading-none">{gk.name}</h2>
              <p className="text-xs font-black text-red-500 uppercase tracking-widest mt-1">PLAN DE PARTIDO PERSONALIZADO</p>
            </div>
          </div>
          <button onClick={onClose} className="w-10 h-10 flex items-center justify-center bg-slate-900 hover:bg-red-900 text-slate-400 hover:text-white rounded-full transition-colors shadow-lg"><X size={20}/></button>
        </div>

        {/* Contenido Planificación */}
        <div className="p-8 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-6 custom-scrollbar">
          <div className="space-y-6">
            <div className="bg-slate-900/60 p-5 rounded-[2rem] border border-slate-800 shadow-inner">
              <div className="flex items-center gap-2 mb-3 border-b border-slate-800 pb-2">
                <Shield size={18} className="text-red-500" />
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">Objetivo Defensivo</span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed font-medium">{gk.matchPlan?.defensive || 'No definido.'}</p>
            </div>

            <div className="bg-slate-900/60 p-5 rounded-[2rem] border border-slate-800 shadow-inner">
              <div className="flex items-center gap-2 mb-3 border-b border-slate-800 pb-2">
                <Swords size={18} className="text-emerald-500" />
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">Objetivo Ofensivo</span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed font-medium">{gk.matchPlan?.offensive || 'No definido.'}</p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-slate-900/60 p-5 rounded-[2rem] border border-slate-800 shadow-inner">
              <div className="flex items-center gap-2 mb-3 border-b border-slate-800 pb-2">
                <GitCompare size={18} className="text-blue-500" />
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">Objetivo Táctico</span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed font-medium">{gk.matchPlan?.tactical || 'No definido.'}</p>
            </div>

            <div className="bg-slate-900/60 p-5 rounded-[2rem] border border-slate-800 shadow-inner">
              <div className="flex items-center gap-2 mb-3 border-b border-slate-800 pb-2">
                <Goal size={18} className="text-yellow-500" />
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">Aspectos Claves</span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed font-medium">{gk.matchPlan?.keyAspects || 'No definido.'}</p>
            </div>
          </div>

          {/* Tarjeta de Decisión Técnica al final */}
          <div className="col-span-1 md:col-span-2 bg-gradient-to-r from-red-950/20 to-slate-900 border border-red-900/40 p-6 rounded-[2rem] shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex-1">
              <span className="text-[9px] font-black text-red-500 uppercase tracking-widest block mb-1">Recomendación de Titularidad</span>
              <h4 className="text-xl font-black italic tracking-tighter text-slate-200 uppercase leading-tight mb-2">{recommendation.title}</h4>
              <p className="text-xs text-slate-400 font-medium">{recommendation.reason}</p>
            </div>
            <div className="shrink-0 flex items-center justify-center w-24 h-24 rounded-full bg-slate-950/80 border border-slate-800 shadow-inner">
              <span className="text-4xl">🧤</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-850 flex justify-end bg-slate-950/40">
          <button onClick={onClose} className="px-8 py-3 bg-red-600 hover:bg-red-700 text-white font-black text-xs uppercase tracking-widest rounded-2xl transition-all shadow-lg shadow-red-900/30">
            Confirmar Plan
          </button>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// MÓDULOS DE LA APLICACIÓN
// ==========================================
function ModuleInicio({ gks, matches, rivals, theme, setModule, onSelectGk, darkMode, onEditMatch, onDeleteMatch, isDataLoading, currentUserData, role, allowedTeams = null, showNotification }) {
  const [isQuickCloseOpen, setIsQuickCloseOpen] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const displayedTeamsList = (Array.isArray(allowedTeams) && allowedTeams.length > 0)
    ? TEAMS_LIST.filter(t => allowedTeams.some(at => at.toUpperCase() === t.toUpperCase()))
    : TEAMS_LIST;

  // Reloj interno cada 60s para activar automáticamente el Cierre Exprés exactamente 2h después del inicio del partido
  useEffect(() => {
    const iv = setInterval(() => setNowTick(Date.now()), 60000);
    return () => clearInterval(iv);
  }, []);

  const parseSafeDate = (d, t) => {
    if (!d) return 0;
    const [y, mo, day] = d.split('-').map(Number);
    const [h, mi] = (t || '00:00').split(':').map(Number);
    return new Date(y, (mo || 1) - 1, day || 1, h || 0, mi || 0).getTime();
  };

  const normalizeStr = (str) => (str || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const todayStr = getLocalTodayStr();

  const upcomingMatches = [...matches]
    .filter(m => !isMatchPlayed(m, todayStr))
    .sort((a, b) => parseSafeDate(a.date, a.time) - parseSafeDate(b.date, b.time));

  // Detección inteligente: partidos de días pasados O partidos de hoy cuando han pasado 2 horas desde su hora de inicio (ej: 10:00 -> 12:00)
  const pendingClosureMatches = useMemo(() => {
    const teamOrder = ["ALEVÍN A", "BENJAMÍN A", "BENJAMÍN B", "PREBENJAMÍN A"];
    const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

    return [...matches]
      .filter(m => {
        if (!m.date || m.date > todayStr) return false;
        const hasScore = String(m.goalsMyTeam ?? '').trim() !== '' && String(m.goalsRival ?? '').trim() !== '';
        const hasGkMinutes = (m.goalkeeperIds || []).some(id => parseInt(m.gkMinutes?.[id]) > 0);

        if (m.date === todayStr) {
          const kickOffMs = m.time ? parseSafeDate(m.date, m.time) : 0;
          const twoHoursElapsed = kickOffMs > 0 && nowTick >= (kickOffMs + TWO_HOURS_MS);
          // En el día de hoy sale a las +2h del inicio (o antes si ya se empezó a rellenar el marcador parcial)
          if (!twoHoursElapsed && !hasScore && !hasGkMinutes) return false;
        }

        return !hasScore || !hasGkMinutes;
      })
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        const idxA = teamOrder.indexOf((a.myTeam || '').toUpperCase());
        const idxB = teamOrder.indexOf((b.myTeam || '').toUpperCase());
        return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
      });
  }, [matches, todayStr, nowTick]);

  const [weatherData, setWeatherData] = useState({
    temp: '--',
    desc: 'CARGANDO...',
    city: 'MADRID',
    isRainy: false,
    isCloudy: false,
    windGusts: 0,
    humidity: 0,
    precipProb: 0,
    sunset: '--:--'
  });
  const [countdown, setCountdown] = useState('');

  // Clima Táctico en tiempo real (Open-Meteo Madrid)
  useEffect(() => {
    const fetchWeather = async () => {
      try {
        const url = 'https://api.open-meteo.com/v1/forecast?latitude=40.4168&longitude=-3.7038&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,wind_gusts_10m&daily=sunset,precipitation_probability_max&timezone=Europe%2FMadrid&forecast_days=1';
        const weatherRes = await fetch(url);
        const wData = await weatherRes.json();
        const cur = wData.current || {};
        const code = cur.weather_code ?? 0;

        let desc = 'DESPEJADO';
        let isRainy = false;
        let isCloudy = false;

        if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code)) {
          desc = 'LLUVIA';
          isRainy = true;
        } else if ([71, 73, 75, 77, 85, 86].includes(code)) {
          desc = 'NIEVE';
          isRainy = true;
        } else if ([45, 48].includes(code)) {
          desc = 'NIEBLA';
          isCloudy = true;
        } else if ([1, 2, 3].includes(code)) {
          desc = 'NUBLADO';
          isCloudy = true;
        }

        const sunsetRaw = wData.daily?.sunset?.[0] || '';
        const sunsetTime = sunsetRaw.includes('T') ? sunsetRaw.split('T')[1].substring(0, 5) : '17:55';

        setWeatherData({
          temp: cur.temperature_2m !== undefined ? String(Math.round(cur.temperature_2m)) : '--',
          desc,
          city: 'MADRID',
          isRainy,
          isCloudy,
          windGusts: Math.round(cur.wind_gusts_10m ?? cur.wind_speed_10m ?? 0),
          humidity: Math.round(cur.relative_humidity_2m ?? 0),
          precipProb: Math.round(wData.daily?.precipitation_probability_max?.[0] ?? 0),
          sunset: sunsetTime
        });
      } catch (e) {
        setWeatherData({
          temp: '--', desc: 'SIN SEÑAL', city: 'MADRID',
          isRainy: false, isCloudy: false, windGusts: 0, humidity: 0, precipProb: 0, sunset: '--:--'
        });
      }
    };
    fetchWeather();
  }, []);

  // Cuenta atrás instantánea (sin parpadeo inicial en --h --m)
  const nextMatchObj = upcomingMatches[0] || null;
  useEffect(() => {
    if (!nextMatchObj || !nextMatchObj.date) {
      setCountdown('');
      return;
    }
    const [year, month, day] = nextMatchObj.date.split('-').map(Number);
    const [hours, minutes] = (nextMatchObj.time || '00:00').split(':').map(Number);
    const mDate = new Date(year, (month || 1) - 1, day || 1, hours || 0, minutes || 0);

    const updateClock = () => {
      const diff = mDate.getTime() - Date.now();
      if (diff <= 0) {
        setCountdown('EN JUEGO');
        return;
      }
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const m = Math.floor((diff / 1000 / 60) % 60);
      setCountdown(`${d > 0 ? d + 'd ' : ''}${h}h ${m}m`);
    };

    updateClock();
    const timer = setInterval(updateClock, 30000);
    return () => clearInterval(timer);
  }, [nextMatchObj?.id, nextMatchObj?.date, nextMatchObj?.time]);

  const hour = new Date().getHours();
  let greeting = "BUENOS DÍAS";
  if (hour >= 13 && hour < 20) greeting = "BUENAS TARDES";
  else if (hour >= 20 || hour < 5) greeting = "BUENAS NOCHES";

  const userName = currentUserData?.name ? currentUserData.name.split(' ')[0].toUpperCase() : 'ENTRENADOR';

  const nextMatchDate = nextMatchObj ? new Date(nextMatchObj.date) : null;
  const daysToNextMatch = nextMatchDate ? (nextMatchDate - new Date()) / (1000 * 60 * 60 * 24) : 999;
  const isGameday = daysToNextMatch <= 7;

  // --- CÁLCULO AUTOMÁTICO AL INSTANTE: MURO ATLÉTICO (KPIs Globales del Departamento) ---
  const pastMatchesAll = matches.filter(m => isMatchPlayed(m, todayStr));
  let totalCleanSheets = 0;
  let totalAppearances = 0;
  let totalGoalsConceded = 0;
  let totalPenSaved = 0;
  let totalPenFaced = 0;
  let totalMatchesWithData = 0;

  pastMatchesAll.forEach(m => {
    const gkIds = m.goalkeeperIds || [];
    const playedGkIds = gkIds.filter(id => parseInt(m.gkMinutes?.[id]) > 0);
    const hasTeamScore = String(m.goalsRival ?? '').trim() !== '';

    if (playedGkIds.length > 0 || hasTeamScore) {
      totalMatchesWithData += 1;
    }

    if (playedGkIds.length > 0) {
      playedGkIds.forEach(gkId => {
        totalAppearances += 1;
        const gEnc = resolveGkGoalsInMatch(m, gkId);
        totalGoalsConceded += gEnc;
        if (gEnc === 0) totalCleanSheets += 1;

        const pS = parseInt(m.gkPenaltiesSaved?.[gkId]);
        const pF = parseInt(m.gkPenaltiesFaced?.[gkId]);
        if (!isNaN(pS)) totalPenSaved += pS;
        if (!isNaN(pF)) totalPenFaced += pF;
      });
    } else if (hasTeamScore) {
      totalGoalsConceded += parseInt(m.goalsRival) || 0;
    }
  });

  const cleanSheetPct = totalAppearances > 0 ? Math.round((totalCleanSheets / totalAppearances) * 100) : 0;
  const avgGoalsPerMatch = totalMatchesWithData > 0 ? (totalGoalsConceded / totalMatchesWithData).toFixed(2) : '0.00';
  const penSavePct = totalPenFaced > 0 ? Math.round((totalPenSaved / totalPenFaced) * 100) : 0;

  // Indicadores dinámicos del Clima Táctico
  const needsWetGlove = weatherData.isRainy || weatherData.precipProb >= 40 || weatherData.humidity >= 75;
  const aerialAlert = weatherData.windGusts >= 25;
  const fastPitch = weatherData.isRainy || weatherData.humidity >= 70 || weatherData.precipProb >= 35;

  const renderConditionTag = (locType) => {
    if (locType === 'Visitante') {
      return (
        <span className="inline-flex items-center gap-1 text-sky-300">
          <svg className="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>
          </svg>
          Visitante
        </span>
      );
    }
    if (locType === 'Sede') {
      return (
        <span className="inline-flex items-center gap-1 text-amber-300">
          <svg className="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4" y="2" width="16" height="20" rx="2" /><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>
          </svg>
          Sede
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-emerald-300">
        <Home size={11} className="shrink-0" /> Local
      </span>
    );
  };

  if (isDataLoading) {
    return (
      <div className="space-y-6">
        <SkeletonMatch />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8"><SkeletonCard /></div>
          <div className="lg:col-span-4"><SkeletonCard /></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ========================================================= */}
      {/* NIVEL 1 · BANNER MATCHDAY CON BOTÓN BRIEFING JORNADA      */}
      {/* ========================================================= */}
      {isGameday && nextMatchObj ? (
        <div className="bg-gradient-to-r from-[#1c1229] via-[#132247] to-[#0e1936] rounded-[2.25rem] p-7 md:p-10 flex flex-col justify-center relative overflow-hidden shadow-2xl border border-white/15 group min-h-[300px]">
          <div className="absolute top-[-50%] left-[-10%] w-[55%] h-[150%] bg-red-600/20 blur-[120px] rounded-full pointer-events-none group-hover:bg-red-600/30 transition-colors duration-700" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-sky-400/15 blur-[100px] rounded-full pointer-events-none" />
          <div className="absolute bottom-[-50%] right-[-10%] w-[55%] h-[150%] bg-blue-500/20 blur-[120px] rounded-full pointer-events-none group-hover:bg-blue-500/30 transition-colors duration-700" />

          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8 h-full">
            {/* 1. Info Izquierda + Acciones (Ver Partidos & Briefing Jornada) */}
            <div className="flex flex-col items-center md:items-start w-full md:w-5/12 text-center md:text-left">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-4">
                <span className="px-3 py-1 bg-red-600 text-white text-[10px] font-black uppercase tracking-widest rounded-lg flex items-center gap-2 shadow-lg">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
                  </span>
                  Matchday
                </span>

                {nextMatchObj.gkCoachAttending && (
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/45 text-emerald-200 text-[10px] font-black uppercase tracking-wider shadow-lg backdrop-blur-md"
                    title="El Entrenador de Porteros asiste a este partido"
                  >
                    <GkGloveIcon size={13} className="text-emerald-300 shrink-0" />
                    <span>Con Entr. Porteros</span>
                  </span>
                )}
              </div>
              <h2 className="text-3xl lg:text-4xl xl:text-5xl font-black uppercase italic tracking-tighter text-white leading-none drop-shadow-lg mb-2">
                {nextMatchObj.myTeam || 'ATLETI'} <span className="text-red-500 text-2xl lg:text-4xl mx-1">VS</span><br />
                {getMatchRivalName(rivals.find(r => r.id === nextMatchObj.rivalId), nextMatchObj)}
              </h2>
              <p className="text-slate-300/80 font-bold text-xs lg:text-sm tracking-widest uppercase mb-6">
                {nextMatchObj.league || 'Competición Oficial'}
              </p>

              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                <button
                  onClick={() => setModule('partidos')}
                  className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-amber-950 px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-[0_0_20px_rgba(245,158,11,0.3)] hover:scale-105 border border-amber-400/50"
                >
                  <CalendarDays size={16} /> Ver Partidos
                </button>
                <button
                  onClick={() => exportarBriefingPDF(upcomingMatches, rivals, gks, showNotification)}
                  className="flex items-center gap-2 bg-white/12 hover:bg-white/25 backdrop-blur-xl text-white px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all border border-white/25 shadow-lg"
                  title="Descargar PDF con las tarjetas de los partidos de la jornada"
                >
                  <Download size={16} className="text-sky-300" /> Descargar Jornada
                </button>
              </div>
            </div>

            {/* 2. Escudos Enfrentados Centrales con Medallón Perla VisionOS */}
            <div className="flex items-center justify-center gap-4 md:gap-6 w-full md:w-3/12">
              <div className="w-24 h-24 md:w-28 md:h-28 rounded-[1.75rem] bg-gradient-to-b from-white via-slate-100 to-slate-200/95 p-3.5 border border-white/90 ring-4 ring-white/10 shadow-[0_14px_35px_rgba(0,0,0,0.45),0_0_25px_rgba(239,68,68,0.2)] flex items-center justify-center transform hover:scale-105 transition-transform shrink-0">
                <img src={ESCUDO_ATM_URL} className="w-full h-full object-contain drop-shadow-[0_3px_6px_rgba(15,23,42,0.28)]" alt="Atleti" />
              </div>

              <span className="text-xl md:text-2xl text-sky-200/80 font-black italic drop-shadow-md">VS</span>

              <div className="w-24 h-24 md:w-28 md:h-28 rounded-[1.75rem] bg-gradient-to-b from-white via-slate-100 to-slate-200/95 p-3.5 border border-white/90 ring-4 ring-white/10 shadow-[0_14px_35px_rgba(0,0,0,0.45),0_0_25px_rgba(56,189,248,0.2)] flex items-center justify-center transform hover:scale-105 transition-transform shrink-0">
                {rivals.find(r => r.id === nextMatchObj.rivalId)?.shieldUrl ? (
                  <img src={rivals.find(r => r.id === nextMatchObj.rivalId).shieldUrl} className="w-full h-full object-contain drop-shadow-[0_3px_6px_rgba(15,23,42,0.28)]" alt="Rival" />
                ) : (
                  <Swords className="w-12 h-12 text-slate-500" />
                )}
              </div>
            </div>

            {/* 3. Cuenta Atrás y Línea de Tiempo Derecha */}
            <div className="flex flex-col items-center md:items-end w-full md:w-4/12">
              <div className="bg-slate-950/60 backdrop-blur-xl border border-white/15 px-5 py-3.5 rounded-2xl flex flex-col items-center mb-2 shadow-inner min-w-[190px]">
                <span className="text-[10px] text-sky-200/80 uppercase font-black tracking-[0.3em] mb-1">Inicia en</span>
                <span className="text-3xl lg:text-4xl font-black text-white italic tracking-tighter tabular-nums drop-shadow-md">
                  {countdown || '--h --m'}
                </span>
              </div>

              {upcomingMatches.length > 1 && (
                <div className="w-full flex flex-col gap-3 mt-3 relative before:absolute before:inset-0 before:ml-3 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-white/25 before:to-transparent">
                  {upcomingMatches.slice(1, 4).map((m) => {
                    const rInfo = rivals.find(r => r.id === m.rivalId);
                    return (
                      <div key={m.id} className="relative flex items-center justify-between md:justify-center group">
                        <div className="absolute left-0 md:left-1/2 w-5 h-5 rounded-full border-4 border-[#111c3b] bg-slate-600 group-hover:bg-red-500 transition-colors z-10 transform -translate-x-1/2 ml-3 md:ml-0 flex items-center justify-center">
                          <div className="w-1.5 h-1.5 bg-white rounded-full" />
                        </div>

                        <div className="pl-9 md:pl-0 md:w-1/2 md:pr-6 flex flex-col md:items-end justify-center w-full">
                          <div className="flex items-center gap-2 justify-start md:justify-end bg-white/[0.08] border border-white/15 p-2 rounded-xl backdrop-blur-md shadow-md">
                            <div className="w-6 h-6 rounded-md bg-gradient-to-b from-white to-slate-200 p-0.5 flex items-center justify-center shrink-0 shadow-sm">
                              <img src={ESCUDO_ATM_URL} className="w-full h-full object-contain" alt="Atleti" />
                            </div>
                            <span className="text-[8px] text-slate-300 font-black italic">VS</span>
                            <div className="w-6 h-6 rounded-md bg-gradient-to-b from-white to-slate-200 p-0.5 flex items-center justify-center shrink-0 shadow-sm">
                              {rInfo?.shieldUrl ? (
                                <img src={rInfo.shieldUrl} className="w-full h-full object-contain" alt="Rival" />
                              ) : (
                                <Swords className="w-3.5 h-3.5 text-slate-500" />
                              )}
                            </div>
                            <div className="ml-1 pl-2 border-l border-white/15 flex flex-col text-left">
                              <span className="text-white text-[11px] font-black uppercase truncate max-w-[105px]">{m.myTeam || 'ATLETI'}</span>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-rose-400 text-[9px] font-black tracking-widest">{m.time || '--:--'}</span>
                                {m.gkCoachAttending && (
                                  <span
                                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400/45 text-emerald-300 text-[8px] font-black uppercase tracking-wider leading-none"
                                    title="Asiste Entrenador de Porteros"
                                  >
                                    <GkGloveIcon size={9} className="shrink-0" />
                                    <span>EDP</span>
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="hidden md:flex md:w-1/2 md:pl-6 text-left justify-start">
                          <div className="flex flex-col items-start gap-1">
                            <span className="text-slate-400 text-[9px] font-black uppercase tracking-widest">{formatDate(m.date)}</span>
                            <span className="px-2 py-0.5 bg-white/10 backdrop-blur-md text-slate-200 text-[9px] font-black rounded uppercase border border-white/15 flex items-center gap-1 max-w-[140px] truncate">
                              <MapPin size={9} className="text-sky-400 shrink-0" />
                              <span className="truncate">{m.field || 'Por definir'}</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* CABECERA VISION OS CUANDO NO HAY PARTIDO EN 7 DÍAS */
        <div className="rounded-[2.25rem] p-7 md:p-9 bg-gradient-to-r from-[#172554] via-[#111c44] to-[#24163b] text-white border border-white/15 shadow-[0_18px_40px_rgba(10,16,41,0.3)] flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
          <div className="pointer-events-none absolute -right-10 -top-10 opacity-10">
            <Shield size={180} />
          </div>
          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-400/15 border border-sky-300/25 text-[10px] font-black uppercase tracking-widest text-sky-300 mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400" /> Centro de Alto Rendimiento
            </span>
            <h2 className="text-3xl md:text-4xl font-black uppercase italic tracking-tighter text-white leading-none">
              {greeting}, {userName}
            </h2>
            <p className="text-xs text-slate-300/85 font-medium mt-2">
              Control semanal de competición, condiciones de campo y rendimiento global de porteros.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 relative z-10">
            <button
              onClick={() => setModule('partidos')}
              className="flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white px-5 py-2.5 rounded-2xl font-black text-xs uppercase tracking-widest transition-all"
            >
              <CalendarDays size={15} /> Calendario
            </button>
            {upcomingMatches.length > 0 && (
              <button
                onClick={() => exportarBriefingPDF(upcomingMatches, rivals, gks, showNotification)}
                className="flex items-center gap-2 bg-[#CB3524] hover:bg-red-500 text-white px-5 py-2.5 rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-lg shadow-red-600/25"
              >
                <Download size={15} /> Descargar Jornada
              </button>
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* BANNER INTELIGENTE · CIERRE DE JORNADA EXPRÉS (AUTO)      */}
      {/* ========================================================= */}
      {role !== 'staff' && pendingClosureMatches.length > 0 && (
        <div className="rounded-[1.75rem] p-4 sm:px-6 sm:py-4.5 bg-gradient-to-r from-[#272E61] via-[#2B3D8C] to-[#A62622] text-white border border-amber-300/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.22),0_14px_34px_rgba(39,46,97,0.28)] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 relative overflow-hidden">
          <div className="pointer-events-none absolute -left-10 top-1/2 -translate-y-1/2 w-44 h-44 rounded-full bg-amber-400/20 blur-3xl" />

          <div className="flex items-start sm:items-center gap-3.5 relative z-10 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center text-amber-300 shrink-0 shadow-inner">
              <Zap size={22} className="animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-white">
                  Cierre de Jornada Exprés
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400/25 border border-amber-300/45 text-[9px] font-black uppercase tracking-widest text-amber-200">
                  {pendingClosureMatches.length} {pendingClosureMatches.length === 1 ? 'partido pendiente' : 'partidos pendientes'}
                </span>
              </div>
              <p className="text-[11px] font-medium text-blue-100/90 mt-0.5">
                Rellena marcadores, titularidades, minutos y goles encajados en una sola ventana sin abrir partido por partido.
              </p>
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                {pendingClosureMatches.slice(0, 4).map(pm => (
                  <span key={pm.id} className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/12 border border-white/20 text-[9px] font-extrabold uppercase tracking-wider text-white">
                    {pm.myTeam} · {formatDate(pm.date)}
                  </span>
                ))}
                {pendingClosureMatches.length > 4 && (
                  <span className="text-[10px] font-black text-amber-200 pl-1">
                    +{pendingClosureMatches.length - 4} más
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsQuickCloseOpen(true)}
            className="w-full lg:w-auto inline-flex items-center justify-center gap-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-widest shadow-[0_8px_22px_rgba(245,158,11,0.35)] hover:scale-[1.02] transition-all shrink-0 relative z-10 cursor-pointer"
          >
            <Zap size={15} /> Completar en 30s <ArrowRight size={14} />
          </button>
        </div>
      )}

      {/* ========================================================= */}
      {/* NIVEL 2 · CLIMA TÁCTICO (2/3) + MURO ATLÉTICO KPIs (1/3)  */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 1. MÓDULO CLIMA TÁCTICO · MADRID (2/3 ANCHO) */}
        <div className="lg:col-span-8 rounded-[2rem] p-6 sm:p-7 bg-gradient-to-br from-[#0284c7] via-[#2563eb] to-[#1e293b] text-white border border-white/25 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_18px_40px_rgba(30,58,138,0.28)] flex flex-col justify-between relative overflow-hidden">
          <div className="pointer-events-none absolute -top-20 -left-16 w-64 h-64 rounded-full bg-cyan-300/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 right-0 w-72 h-56 rounded-full bg-slate-950/35 blur-3xl" />

          {/* Fila Superior: Icono + Temperatura + Recomendación de Guante */}
          <div className="flex flex-wrap items-center justify-between gap-4 relative z-10">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-white/15 border border-white/25 backdrop-blur-md flex items-center justify-center shadow-inner shrink-0">
                {weatherData.isRainy ? (
                  <CloudRain size={32} className="text-cyan-200" />
                ) : (
                  <Sun size={32} className="text-amber-300" />
                )}
              </div>
              <div>
                <p className="text-[10px] sm:text-[11px] font-black uppercase tracking-[0.22em] text-sky-100/90">
                  Clima Táctico · {weatherData.city}
                </p>
                <div className="flex items-baseline gap-2.5 mt-1">
                  <span className="text-4xl sm:text-5xl font-black tracking-tight text-white leading-none tabular-nums">
                    {weatherData.temp}°
                  </span>
                  <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-white/95">
                    {weatherData.desc}
                  </span>
                </div>
              </div>
            </div>

            {/* Píldora Automática de Guante */}
            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full backdrop-blur-md border text-[11px] font-black uppercase tracking-wider shadow-sm ${
              needsWetGlove
                ? 'bg-cyan-400/25 border-cyan-200/40 text-white'
                : 'bg-white/15 border-white/25 text-white'
            }`}>
              <svg className="w-4 h-4 text-cyan-200 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v0M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v6M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8" />
                <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
              </svg>
              <span>{needsWetGlove ? 'Guante de Agua' : 'Grip Seco'}</span>
            </div>
          </div>

          {/* Fila Inferior: 3 Sub-tarjetas Tácticas */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mt-6 relative z-10">
            {/* 1. Rachas de Viento */}
            <div className="rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-sky-100/85">Rachas Viento</span>
                <svg className="w-4 h-4 text-amber-300 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2" />
                  <path d="M9.6 4.6A2 2 0 1 1 11 8H2" />
                  <path d="M12.6 19.4A2 2 0 1 0 14 16H2" />
                </svg>
              </div>
              <div className="my-2 flex items-baseline gap-1">
                <span className="text-2xl font-black text-white tabular-nums">{weatherData.windGusts}</span>
                <span className="text-xs font-bold text-sky-100/80">km/h</span>
              </div>
              <span className={`text-[10px] font-black uppercase tracking-wider ${aerialAlert ? 'text-amber-300' : 'text-emerald-200'}`}>
                {aerialAlert ? '⚠ Alerta Juego Aéreo' : '✓ Juego Aéreo Estable'}
              </span>
            </div>

            {/* 2. Humedad / Lluvia */}
            <div className="rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-sky-100/85">Humedad / Lluvia</span>
                <svg className="w-4 h-4 text-cyan-300 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                </svg>
              </div>
              <div className="my-2 flex items-baseline gap-1.5">
                <span className="text-2xl font-black text-white tabular-nums">{weatherData.humidity}%</span>
                <span className="text-xs font-extrabold text-cyan-200 tabular-nums">· {weatherData.precipProb}%</span>
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider text-sky-100">
                {fastPitch ? 'Césped Rápido' : 'Bote Normal'}
              </span>
            </div>

            {/* 3. Ocaso Solar */}
            <div className="rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-sky-100/85">Ocaso Solar</span>
                <svg className="w-4 h-4 text-amber-300 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 10V2" /><path d="m4.93 10.93 1.41 1.41" /><path d="M2 18h2" /><path d="M20 18h2" /><path d="m19.07 10.93-1.41 1.41" /><path d="M22 22H2" /><path d="m16 6-4 4-4-4" /><path d="M16 18a4 4 0 0 0-8 0" />
                </svg>
              </div>
              <div className="my-2 flex items-baseline gap-1">
                <span className="text-2xl font-black text-white tabular-nums">{weatherData.sunset}</span>
                <span className="text-xs font-bold text-sky-100/80">h</span>
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                Control de Focos
              </span>
            </div>
          </div>
        </div>

        {/* 2. MURO ATLÉTICO · KPIs GLOBALES DEL DEPARTAMENTO (1/3 ANCHO) */}
        <div className="lg:col-span-4 rounded-[2rem] p-6 bg-gradient-to-br from-[#152246] via-[#0f1833] to-[#0a1024] text-white border border-blue-400/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.15),0_18px_40px_rgba(7,11,24,0.35)] flex flex-col justify-between relative overflow-hidden">
          <div className="pointer-events-none absolute -top-16 -right-16 w-44 h-44 rounded-full bg-red-500/15 blur-3xl" />

          <div className="flex items-center justify-between gap-2 mb-4 relative z-10">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-red-500/20 border border-red-400/30 flex items-center justify-center text-red-400 shrink-0">
                <Shield size={17} />
              </div>
              <div>
                <h3 className="text-xs font-black uppercase tracking-widest text-white leading-tight">Muro Atlético</h3>
                <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">Rendimiento Global</p>
              </div>
            </div>
            <button
              onClick={() => setModule('porteros')}
              className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[10px] font-black text-sky-300 transition-colors"
            >
              {gks.length} GK →
            </button>
          </div>

          <div className="space-y-2.5 relative z-10 flex-1 flex flex-col justify-center">
            {/* KPI 1: Porterías a 0 */}
            <div className="p-3.5 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-between">
              <div>
                <span className="block text-[9px] font-black uppercase tracking-widest text-slate-400">Porterías a Cero</span>
                <span className="text-[11px] font-semibold text-emerald-300 mt-0.5 block">
                  {cleanSheetPct}% de actuaciones imbatido
                </span>
              </div>
              <span className="text-2xl font-black text-emerald-400 tabular-nums">{totalCleanSheets}</span>
            </div>

            {/* KPI 2: Promedio Goles Encajados */}
            <div className="p-3.5 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-between">
              <div>
                <span className="block text-[9px] font-black uppercase tracking-widest text-slate-400">Promedio Encajado</span>
                <span className="text-[11px] font-semibold text-slate-300 mt-0.5 block">
                  {totalGoalsConceded} goles en {totalMatchesWithData} partidos
                </span>
              </div>
              <span className="text-2xl font-black text-white tabular-nums">{avgGoalsPerMatch}</span>
            </div>

            {/* KPI 3: Efectividad en Penaltis */}
            <div className="p-3.5 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-between">
              <div>
                <span className="block text-[9px] font-black uppercase tracking-widest text-slate-400">Penaltis Parados</span>
                <span className="text-[11px] font-semibold text-cyan-300 mt-0.5 block">
                  {totalPenFaced > 0 ? `${penSavePct}% efectividad (${totalPenSaved}/${totalPenFaced})` : 'Sin penaltis registrados'}
                </span>
              </div>
              <span className="text-2xl font-black text-cyan-400 tabular-nums">{totalPenSaved}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* NIVEL 3 · CARTELERA FIJA "TU JORNADA POR CATEGORÍAS"      */}
      {/* ========================================================= */}
      <div className="space-y-4 pt-1">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-600/10 dark:bg-sky-500/15 border border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-sky-400">
              <CalendarDays size={16} />
            </div>
            <div>
              <h3 className="text-sm font-black uppercase tracking-widest text-blue-950 dark:text-white leading-none">
                Tu Jornada por Categorías
              </h3>
              <p className={`text-[10px] font-semibold ${theme.textMuted} mt-1`}>
                Pulsa cualquier categoría para editar convocatoria, titularidad o resultado al instante
              </p>
            </div>
          </div>

          <button
            onClick={() => setModule('partidos')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-slate-200/80 dark:border-white/10 text-[10px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-sky-400 transition-all shadow-sm"
          >
            Ver calendario completo →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {displayedTeamsList.map((teamName) => {
            const teamMatches = matches.filter(m => normalizeStr(m.myTeam) === normalizeStr(teamName));
            const todayPlayedM = [...teamMatches]
              .filter(m => m.date === todayStr && isMatchPlayed(m, todayStr))
              .sort((a, b) => parseSafeDate(b.date, b.time) - parseSafeDate(a.date, a.time))[0];
            const nextM = [...teamMatches]
              .filter(m => !isMatchPlayed(m, todayStr))
              .sort((a, b) => parseSafeDate(a.date, a.time) - parseSafeDate(b.date, b.time))[0];
            const lastM = [...teamMatches]
              .filter(m => isMatchPlayed(m, todayStr))
              .sort((a, b) => parseSafeDate(b.date, b.time) - parseSafeDate(a.date, a.time))[0];

            const targetMatch = todayPlayedM || nextM || lastM || null;
            const isNext = !todayPlayedM && Boolean(nextM);
            const isToday = Boolean(targetMatch?.date === todayStr && isNext);
            const rivalObj = targetMatch ? rivals.find(r => r.id === targetMatch.rivalId) : null;
            const convocados = targetMatch ? gks.filter(gk => targetMatch.goalkeeperIds?.includes(gk.id)) : [];

            const hasScore = targetMatch && targetMatch.goalsMyTeam !== '' && targetMatch.goalsMyTeam !== undefined && targetMatch.goalsRival !== '' && targetMatch.goalsRival !== undefined;
            const gAtm = hasScore ? parseInt(targetMatch.goalsMyTeam) : null;
            const gRiv = hasScore ? parseInt(targetMatch.goalsRival) : null;

            let resColor = 'bg-white/10 text-slate-300 border-white/15';
            if (hasScore && !isNaN(gAtm) && !isNaN(gRiv)) {
              if (gAtm > gRiv) resColor = 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30';
              else if (gAtm === gRiv) resColor = 'bg-sky-500/20 text-sky-300 border-sky-400/30';
              else resColor = 'bg-rose-500/20 text-rose-300 border-rose-400/30';
            }

            return (
              <div
                key={teamName}
                onClick={() => {
                  if (targetMatch && role !== 'staff' && onEditMatch) onEditMatch(targetMatch);
                  else setModule('partidos');
                }}
                className="cursor-pointer rounded-[1.75rem] bg-gradient-to-br from-[#1d3168] via-[#15244d] to-[#0e1938] text-white border border-sky-300/25 hover:border-sky-300/55 shadow-[inset_0_1px_1px_rgba(255,255,255,0.18),0_14px_32px_rgba(7,11,24,0.32)] hover:shadow-[inset_0_1px_1px_rgba(255,255,255,0.26),0_20px_42px_rgba(10,20,52,0.5)] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between overflow-hidden group relative"
              >
                {/* Cabecera de Categoría */}
                <div className="px-4 py-3 bg-white/[0.05] border-b border-white/10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-5 h-5 rounded-md bg-gradient-to-b from-white to-slate-200 p-0.5 flex items-center justify-center shrink-0 shadow-sm">
                      <img src={ESCUDO_ATM_URL} alt="" className="w-full h-full object-contain" />
                    </div>
                    <span className="text-xs font-black uppercase tracking-wider text-white truncate">
                      {teamName}
                    </span>
                    {targetMatch?.gkCoachAttending && (
                      <span
                        className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-500/25 border border-emerald-400/50 text-emerald-300 shrink-0 shadow-sm"
                        title="Asiste Entrenador de Porteros"
                      >
                        <GkGloveIcon size={11} />
                      </span>
                    )}
                  </div>

                  {targetMatch ? (
                    isToday ? (
                      <span className="px-2 py-0.5 rounded-full bg-red-500/25 border border-red-400/40 text-[9px] font-black uppercase tracking-widest text-red-200 animate-pulse shrink-0">
                        Hoy
                      </span>
                    ) : isNext ? (
                      <span className="px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/30 text-[9px] font-black uppercase tracking-wider text-sky-300 shrink-0">
                        Próximo {targetMatch.matchday ? `· J${targetMatch.matchday}` : ''}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-[9px] font-black uppercase tracking-wider text-amber-300 shrink-0">
                        Descansa · Últ.
                      </span>
                    )
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-white/8 border border-white/10 text-[9px] font-bold uppercase text-slate-400 shrink-0">
                      Sin agenda
                    </span>
                  )}
                </div>

                {/* Cuerpo Central del Partido con Medallón Perla Compacto (56x56px fijos) */}
                {targetMatch ? (
                  <div className="p-4 flex-1 flex flex-col items-center justify-center text-center">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-white via-slate-100 to-slate-200/95 border border-white/90 ring-4 ring-white/[0.08] flex items-center justify-center p-2 shadow-[0_8px_18px_rgba(0,0,0,0.32),inset_0_1px_1px_#ffffff] group-hover:scale-105 transition-transform shrink-0">
                      {rivalObj?.shieldUrl ? (
                        <img src={rivalObj.shieldUrl} alt={rivalObj.name} className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(15,23,42,0.28)]" />
                      ) : (
                        <Swords className="w-7 h-7 text-slate-500" />
                      )}
                    </div>

                    <h4 className="mt-2.5 text-xs font-extrabold uppercase tracking-tight text-white line-clamp-1" title={rivalObj ? getMatchRivalName(rivalObj, targetMatch) : 'Rival por definir'}>
                      {rivalObj ? getMatchRivalName(rivalObj, targetMatch) : 'Rival por definir'}
                    </h4>

                    {/* Condición Local/Visitante/Sede + Campo */}
                    <div className="mt-1.5 flex items-center justify-center gap-1.5 text-[10px] font-bold text-slate-300 max-w-full px-2">
                      {renderConditionTag(targetMatch.locationType)}
                      <span className="text-white/25">·</span>
                      <span className="truncate max-w-[125px] text-slate-400" title={targetMatch.field}>
                        {targetMatch.field || 'Por definir'}
                      </span>
                    </div>

                    {/* Hora (Próximo) o Resultado (Último si descansa) */}
                    {isNext ? (
                      <div className="mt-3.5 px-3.5 py-1.5 rounded-xl bg-white/[0.08] border border-white/15 backdrop-blur-md flex items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-300 tabular-nums">{formatDate(targetMatch.date)}</span>
                        <span className="text-white/25">·</span>
                        <span className="text-sm font-black text-sky-300 tabular-nums">{targetMatch.time || '--:--'}</span>
                      </div>
                    ) : (
                      <div className={`mt-3.5 px-3.5 py-1.5 rounded-xl border backdrop-blur-md flex items-center gap-2 ${resColor}`}>
                        <span className="text-[10px] font-black uppercase tracking-wider">
                          {hasScore ? `ATM ${targetMatch.goalsMyTeam} - ${targetMatch.goalsRival} RIV` : formatDate(targetMatch.date)}
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-6 flex-1 flex flex-col items-center justify-center text-center">
                    <CalendarDays size={26} className="text-slate-500 mb-2 opacity-60" />
                    <p className="text-[11px] font-bold text-slate-400">Sin partidos registrados</p>
                    <span className="mt-2 text-[10px] font-black uppercase tracking-wider text-sky-400 group-hover:underline">
                      Ir a Partidos →
                    </span>
                  </div>
                )}

                {/* Footer: Porteros Convocados + Acceso Rápido Edición */}
                <div className="px-4 py-2.5 bg-black/25 border-t border-white/10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {targetMatch ? (
                      convocados.length > 0 ? (
                        <div className="flex items-center gap-2">
                          <div className="flex -space-x-2">
                            {convocados.map(gk => {
                              const isTit = targetMatch.gkStarter?.[gk.id] === true || String(targetMatch.gkStarter?.[gk.id]) === 'true';
                              return (
                                <img
                                  key={gk.id}
                                  src={gk.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${gk.name}`}
                                  title={`${gk.name} (${isTit ? 'TIT' : 'SUP'})`}
                                  className={`w-7 h-7 rounded-full object-cover border-2 bg-slate-800 ${isTit ? 'border-emerald-400' : 'border-[#0f1833]'}`}
                                  style={{ objectPosition: 'center 15%' }}
                                  alt=""
                                />
                              );
                            })}
                          </div>
                          <span className="text-[9px] font-bold text-slate-400 truncate">
                            {convocados.length} conv.
                          </span>
                        </div>
                      ) : (
                        <span className="text-[10px] font-black text-amber-300/90 uppercase tracking-wider">
                          ⚠ Sin convocar
                        </span>
                      )
                    ) : (
                      <span className="text-[10px] font-medium text-slate-500">---</span>
                    )}
                  </div>

                  {role !== 'staff' && targetMatch && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/5 group-hover:bg-sky-500/25 border border-white/10 group-hover:border-sky-400/35 text-[9px] font-black uppercase tracking-wider text-slate-300 group-hover:text-white transition-colors shrink-0">
                      <Edit2 size={10} /> Editar
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================= */}
      {/* NIVEL 4 · TERMÓMETRO DE ROTACIÓN + CURVA EVOLUTIVA        */}
      {/* ========================================================= */}
      <InicioAnalyticsSection
        gks={gks}
        matches={matches}
        theme={theme}
        onSelectGk={onSelectGk}
        teamsToShow={displayedTeamsList}
      />

      {/* MODAL UNIFICADO: CIERRE DE JORNADA EXPRÉS */}
      {isQuickCloseOpen && (
        <QuickMatchdayCloseModal
          pendingMatches={pendingClosureMatches}
          rivals={rivals}
          gks={gks}
          theme={theme}
          onClose={() => setIsQuickCloseOpen(false)}
          showNotification={showNotification}
        />
      )}
    </div>
  );
}

// ==========================================
// MODAL UNIFICADO: CIERRE DE JORNADA EXPRÉS EN 30 SEGUNDOS
// ==========================================
function QuickMatchdayCloseModal({ pendingMatches = [], rivals = [], gks = [], theme, onClose, showNotification }) {
  const [saving, setSaving] = useState(false);

  const normalizeStr = (str) => (str || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

  const getMatchDuration = (teamName) => {
    const t = normalizeStr(teamName);
    if (t.includes('prebenjamin')) return 40;
    if (t.includes('benjamin')) return 50;
    if (t.includes('alevin')) return 50;
    if (t.includes('infantil')) return 70;
    if (t.includes('cadete')) return 80;
    return 90;
  };

  // Inicializar borradores con porteros pre-asignados de su categoría si estaban vacíos
  const [drafts, setDrafts] = useState(() => {
    const init = {};
    pendingMatches.forEach((m) => {
      const teamGks = gks
        .filter(g => normalizeStr(g.team) === normalizeStr(m.myTeam))
        .sort((a, b) => (parseInt(a.number) || 99) - (parseInt(b.number) || 99));

      const existingIds = Array.isArray(m.goalkeeperIds) && m.goalkeeperIds.length > 0
        ? [...m.goalkeeperIds]
        : teamGks.map(g => g.id);

      const starterMap = { ...(m.gkStarter || {}) };
      const hasAnyStarter = existingIds.some(id => starterMap[id] === true || String(starterMap[id]) === 'true');
      if (!hasAnyStarter && existingIds.length > 0) {
        existingIds.forEach((id, idx) => { starterMap[id] = idx === 0; });
      } else {
        existingIds.forEach((id) => { starterMap[id] = starterMap[id] === true || String(starterMap[id]) === 'true'; });
      }

      init[m.id] = {
        goalsMyTeam: m.goalsMyTeam !== undefined && m.goalsMyTeam !== null ? String(m.goalsMyTeam) : '',
        goalsRival: m.goalsRival !== undefined && m.goalsRival !== null ? String(m.goalsRival) : '',
        goalkeeperIds: existingIds,
        gkStarter: starterMap,
        gkMinutes: { ...(m.gkMinutes || {}) },
        gkGoalsConceded: { ...(m.gkGoalsConceded || {}) }
      };
    });
    return init;
  });

  const updateScore = (matchId, field, value) => {
    setDrafts(prev => {
      const cur = prev[matchId];
      if (!cur) return prev;
      const next = { ...cur, [field]: value };

      // Si es Goles Rival = 0, rellenar automáticamente 0 en G.E. de los porteros con minutos
      if (field === 'goalsRival' && value !== '') {
        const gRiv = parseInt(value);
        const activeGks = cur.goalkeeperIds.filter(id => parseInt(cur.gkMinutes?.[id]) > 0);
        const nextConceded = { ...cur.gkGoalsConceded };
        if (gRiv === 0) {
          cur.goalkeeperIds.forEach(id => { nextConceded[id] = '0'; });
          next.gkGoalsConceded = nextConceded;
        } else if (!isNaN(gRiv) && activeGks.length === 1) {
          nextConceded[activeGks[0]] = String(gRiv);
          next.gkGoalsConceded = nextConceded;
        }
      }
      return { ...prev, [matchId]: next };
    });
  };

  const toggleGkCalled = (matchId, gkId) => {
    setDrafts(prev => {
      const cur = prev[matchId];
      if (!cur) return prev;
      const exists = cur.goalkeeperIds.includes(gkId);
      const nextIds = exists
        ? cur.goalkeeperIds.filter(id => id !== gkId)
        : [...cur.goalkeeperIds, gkId];
      return {
        ...prev,
        [matchId]: { ...cur, goalkeeperIds: nextIds }
      };
    });
  };

  const toggleStarter = (matchId, gkId) => {
    setDrafts(prev => {
      const cur = prev[matchId];
      if (!cur) return prev;
      return {
        ...prev,
        [matchId]: {
          ...cur,
          gkStarter: { ...cur.gkStarter, [gkId]: !cur.gkStarter?.[gkId] }
        }
      };
    });
  };

  const updateGkField = (matchId, mapName, gkId, val) => {
    setDrafts(prev => {
      const cur = prev[matchId];
      if (!cur) return prev;
      return {
        ...prev,
        [matchId]: {
          ...cur,
          [mapName]: { ...(cur[mapName] || {}), [gkId]: val }
        }
      };
    });
  };

  // Botón rápido 50% / 50% (reparte automáticamente minutos mitad y mitad + TIT/SUP)
  const applySplitMinutes = (matchId, totalDuration) => {
    setDrafts(prev => {
      const cur = prev[matchId];
      if (!cur || cur.goalkeeperIds.length === 0) return prev;
      const ids = cur.goalkeeperIds;
      const share = Math.round(totalDuration / ids.length);
      const nextMins = { ...cur.gkMinutes };
      const nextStarter = { ...cur.gkStarter };
      const nextConceded = { ...cur.gkGoalsConceded };

      ids.forEach((id, idx) => {
        nextMins[id] = String(idx === ids.length - 1 ? totalDuration - share * (ids.length - 1) : share);
        nextStarter[id] = idx === 0;
        if (cur.goalsRival === '0' && (nextConceded[id] === undefined || nextConceded[id] === '')) {
          nextConceded[id] = '0';
        }
      });

      return {
        ...prev,
        [matchId]: { ...cur, gkMinutes: nextMins, gkStarter: nextStarter, gkGoalsConceded: nextConceded }
      };
    });
  };

  // Botón rápido 100% al Titular
  const applyFullMatchToStarter = (matchId, totalDuration) => {
    setDrafts(prev => {
      const cur = prev[matchId];
      if (!cur || cur.goalkeeperIds.length === 0) return prev;
      const ids = cur.goalkeeperIds;
      const starterId = ids.find(id => cur.gkStarter?.[id]) || ids[0];
      const nextMins = { ...cur.gkMinutes };
      const nextStarter = { ...cur.gkStarter };
      const nextConceded = { ...cur.gkGoalsConceded };

      ids.forEach((id) => {
        const isTit = id === starterId;
        nextStarter[id] = isTit;
        nextMins[id] = isTit ? String(totalDuration) : '0';
        if (isTit && cur.goalsRival !== '') {
          nextConceded[id] = String(cur.goalsRival);
        } else if (!isTit) {
          nextConceded[id] = '0';
        }
      });

      return {
        ...prev,
        [matchId]: { ...cur, gkMinutes: nextMins, gkStarter: nextStarter, gkGoalsConceded: nextConceded }
      };
    });
  };

  const handleSaveAll = async () => {
    if (!db) return;
    setSaving(true);
    try {
      const ops = [];
      pendingMatches.forEach((m) => {
        const d = drafts[m.id];
        if (!d) return;
        const hasScore = d.goalsMyTeam.trim() !== '' || d.goalsRival.trim() !== '';
        const playedIds = d.goalkeeperIds.filter(id => parseInt(d.gkMinutes?.[id]) > 0);
        if (!hasScore && playedIds.length === 0) return;

        // Autocompletar Goles Encajados si hay 0 goles rivales o jugó un único portero
        const finalConceded = { ...d.gkGoalsConceded };
        if (d.goalsRival.trim() !== '') {
          const gRiv = parseInt(d.goalsRival) || 0;
          if (gRiv === 0) {
            playedIds.forEach(id => {
              if (finalConceded[id] === undefined || finalConceded[id] === '') finalConceded[id] = '0';
            });
          } else if (playedIds.length === 1 && (finalConceded[playedIds[0]] === undefined || finalConceded[playedIds[0]] === '')) {
            finalConceded[playedIds[0]] = String(gRiv);
          }
        }

        const matchRef = doc(db, 'artifacts', appId, 'public', 'data', 'matches', m.id);
        ops.push(setDoc(matchRef, {
          goalsMyTeam: d.goalsMyTeam.trim(),
          goalsRival: d.goalsRival.trim(),
          goalkeeperIds: d.goalkeeperIds,
          gkStarter: d.gkStarter,
          gkMinutes: d.gkMinutes,
          gkGoalsConceded: finalConceded
        }, { merge: true }));
      });

      if (ops.length === 0) {
        if (showNotification) showNotification("Rellena al menos un resultado o minutos para guardar", "error");
        setSaving(false);
        return;
      }

      await Promise.all(ops);
      if (showNotification) showNotification(`¡Cierre completado! ${ops.length} ${ops.length === 1 ? 'partido actualizado' : 'partidos actualizados'}`);
      onClose();
    } catch (err) {
      console.error("Error guardando cierre exprés:", err);
      if (showNotification) showNotification("Error al guardar el cierre de jornada", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1430]/80 backdrop-blur-md p-3 sm:p-5 no-print animate-in fade-in duration-200">
      <div className={`w-full max-w-5xl rounded-[2.25rem] border ${theme.border} bg-[#f4f6fc] dark:bg-[#192554] shadow-2xl flex flex-col max-h-[92vh] overflow-hidden`}>
        {/* Cabecera Corporativa visionOS */}
        <div className="px-6 sm:px-8 py-5 bg-gradient-to-r from-[#142042] via-[#101936] to-[#1a1635] text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center text-amber-300 shrink-0">
              <Zap size={20} />
            </div>
            <div>
              <h2 className="text-base sm:text-xl font-black italic tracking-tight uppercase text-white leading-none">
                Cierre de Jornada Exprés
              </h2>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-200/80 mt-1">
                Resultados, titularidades, minutos y goles encajados en una sola pantalla
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-red-500/35 text-white/80 hover:text-white flex items-center justify-center transition-colors shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* Lista Unificada de Partidos Pendientes */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4 custom-scrollbar">
          {pendingMatches.map((m) => {
            const d = drafts[m.id] || { goalsMyTeam: '', goalsRival: '', goalkeeperIds: [], gkStarter: {}, gkMinutes: {}, gkGoalsConceded: {} };
            const rival = rivals.find(r => r.id === m.rivalId);
            const fullDuration = getMatchDuration(m.myTeam);
            const halfDuration = Math.round(fullDuration / 2);

            const teamGks = gks.filter(g => normalizeStr(g.team) === normalizeStr(m.myTeam));
            const extraCalledGks = gks.filter(g => d.goalkeeperIds.includes(g.id) && !teamGks.some(tg => tg.id === g.id));
            const candidateGks = [...teamGks, ...extraCalledGks].sort(
              (a, b) => (parseInt(a.number) || 99) - (parseInt(b.number) || 99)
            );

            return (
              <div
                key={m.id}
                className="rounded-[1.75rem] bg-gradient-to-br from-[#1d3168] via-[#15244d] to-[#0e1938] text-white border border-white/20 shadow-lg overflow-hidden"
              >
                {/* Sub-barra Superior: Categoría + Atajos de Reparto de Minutos en 1 Clic */}
                <div className="px-4 sm:px-5 py-2.5 bg-white/[0.06] border-b border-white/12 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded-md bg-white p-0.5 flex items-center justify-center shrink-0">
                      <img src={ESCUDO_ATM_URL} alt="" className="w-full h-full object-contain" />
                    </div>
                    <span className="text-xs font-black uppercase tracking-wider text-white">
                      {m.myTeam}
                    </span>
                    <span className="text-white/30">·</span>
                    <span className="text-[11px] font-bold text-sky-300 tabular-nums">
                      {formatDate(m.date)} {m.matchday ? `· J${m.matchday}` : ''}
                    </span>
                  </div>

                  {/* Botones de Reparto Rápido */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => applySplitMinutes(m.id, fullDuration)}
                      className="px-2.5 py-1 rounded-full bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/35 text-[10px] font-black uppercase tracking-wider text-sky-200 hover:text-white transition-colors cursor-pointer"
                      title="Asignar mitad de partido a cada portero convocado"
                    >
                      ⚡ 50/50 ({halfDuration}'/{halfDuration}')
                    </button>
                    <button
                      type="button"
                      onClick={() => applyFullMatchToStarter(m.id, fullDuration)}
                      className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[10px] font-black uppercase tracking-wider text-blue-100 hover:text-white transition-colors cursor-pointer"
                      title="Asignar el partido completo al portero titular"
                    >
                      ⚡ Completo ({fullDuration}' TIT)
                    </button>
                  </div>
                </div>

                {/* Cuerpo en 2 Columnas: Marcador Izquierda + Porteros Derecha */}
                <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                  {/* 1. MARCADOR DEL ENCUENTRO (5/12) */}
                  <div className="lg:col-span-5 flex items-center justify-between gap-2 bg-black/20 border border-white/10 rounded-2xl p-3.5">
                    <div className="flex flex-col items-center text-center w-20 shrink-0">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-b from-white to-slate-200 p-1.5 flex items-center justify-center shadow-md">
                        <img src={ESCUDO_ATM_URL} alt="ATM" className="w-full h-full object-contain" />
                      </div>
                      <span className="text-[9px] font-black uppercase tracking-tight text-white mt-1.5 line-clamp-1">
                        {m.myTeam}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div>
                        <span className="block text-[8px] font-black uppercase tracking-widest text-blue-200/70 text-center mb-1">ATM</span>
                        <input
                          type="number"
                          min="0"
                          placeholder="-"
                          value={d.goalsMyTeam}
                          onChange={(e) => updateScore(m.id, 'goalsMyTeam', e.target.value)}
                          className="w-14 h-12 rounded-xl bg-white/15 focus:bg-white/25 border border-white/25 focus:border-sky-300 text-center text-xl font-black text-white placeholder-white/40 outline-none tabular-nums"
                        />
                      </div>
                      <span className="text-lg font-black text-white/40 pt-3">-</span>
                      <div>
                        <span className="block text-[8px] font-black uppercase tracking-widest text-rose-300 text-center mb-1">RIV</span>
                        <input
                          type="number"
                          min="0"
                          placeholder="-"
                          value={d.goalsRival}
                          onChange={(e) => updateScore(m.id, 'goalsRival', e.target.value)}
                          className="w-14 h-12 rounded-xl bg-rose-500/20 focus:bg-rose-500/30 border border-rose-400/40 focus:border-rose-300 text-center text-xl font-black text-rose-200 placeholder-rose-200/40 outline-none tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col items-center text-center w-24 shrink-0">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-b from-white to-slate-200 p-1.5 flex items-center justify-center shadow-md">
                        {rival?.shieldUrl ? (
                          <img src={rival.shieldUrl} alt="Rival" className="w-full h-full object-contain" />
                        ) : (
                          <Swords size={18} className="text-slate-500" />
                        )}
                      </div>
                      <span className="text-[9px] font-extrabold uppercase tracking-tight text-blue-100 mt-1.5 line-clamp-2 leading-tight" title={getMatchRivalName(rival, m)}>
                        {getMatchRivalName(rival, m)}
                      </span>
                    </div>
                  </div>

                  {/* 2. RENDIMIENTO DE PORTEROS DE LA CATEGORÍA (7/12) */}
                  <div className="lg:col-span-7 space-y-2.5">
                    {candidateGks.length > 0 ? (
                      candidateGks.map((gk) => {
                        const isCalled = d.goalkeeperIds.includes(gk.id);
                        const isTit = Boolean(d.gkStarter?.[gk.id]);
                        const minsVal = d.gkMinutes?.[gk.id] !== undefined ? d.gkMinutes[gk.id] : '';
                        const geVal = d.gkGoalsConceded?.[gk.id] !== undefined ? d.gkGoalsConceded[gk.id] : '';

                        return (
                          <div
                            key={gk.id}
                            className={`rounded-2xl px-3.5 py-2.5 border transition-all flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 ${
                              isCalled
                                ? 'bg-white/[0.09] border-white/20'
                                : 'bg-black/15 border-white/5 opacity-55'
                            }`}
                          >
                            {/* Avatar + Check Convocado + Nombre */}
                            <div
                              onClick={() => toggleGkCalled(m.id, gk.id)}
                              className="flex items-center gap-2.5 cursor-pointer min-w-0 flex-1"
                              title="Pulsar para activar/desactivar de la convocatoria"
                            >
                              <div className="relative shrink-0">
                                <img
                                  src={gk.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${gk.name}`}
                                  alt={gk.name}
                                  className="w-10 h-10 rounded-xl object-cover border border-white/25 bg-slate-800"
                                  style={{ objectPosition: 'center 15%' }}
                                />
                                {isCalled && (
                                  <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border border-[#272E61] flex items-center justify-center">
                                    <CheckCircle2 size={10} className="text-white" />
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0">
                                <span className="block text-xs font-extrabold text-white truncate">
                                  {gk.name}
                                </span>
                                <span className="block text-[9px] font-bold uppercase tracking-wider text-blue-200/70">
                                  {isCalled ? 'Convocado' : 'No convocado'}
                                </span>
                              </div>
                            </div>

                            {/* Controles en línea: TIT/SUP + Minutos + Goles Encajados */}
                            {isCalled && (
                              <div className="flex items-center gap-2 shrink-0 ml-auto">
                                <button
                                  type="button"
                                  onClick={() => toggleStarter(m.id, gk.id)}
                                  className={`px-3 h-9 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all cursor-pointer ${
                                    isTit
                                      ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50 shadow-sm'
                                      : 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                                  }`}
                                  title="Cambiar entre Titular y Suplente"
                                >
                                  {isTit ? 'TIT' : 'SUP'}
                                </button>

                                <div className="flex items-center gap-1 bg-black/25 border border-white/15 rounded-xl px-2.5 h-9">
                                  <input
                                    type="number"
                                    min="0"
                                    placeholder="0"
                                    value={minsVal}
                                    onChange={(e) => updateGkField(m.id, 'gkMinutes', gk.id, e.target.value)}
                                    className="w-10 bg-transparent text-center text-xs font-black text-white placeholder-white/35 outline-none tabular-nums"
                                  />
                                  <span className="text-[9px] font-black uppercase text-sky-300">min</span>
                                </div>

                                <div className="flex items-center gap-1 bg-rose-500/15 border border-rose-400/35 rounded-xl px-2.5 h-9" title="Goles encajados por este portero">
                                  <input
                                    type="number"
                                    min="0"
                                    placeholder="0"
                                    value={geVal}
                                    onChange={(e) => updateGkField(m.id, 'gkGoalsConceded', gk.id, e.target.value)}
                                    className="w-8 bg-transparent text-center text-xs font-black text-rose-200 placeholder-rose-200/40 outline-none tabular-nums"
                                  />
                                  <span className="text-[9px] font-black uppercase text-rose-300">G.E.</span>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <p className="text-xs text-blue-200/75 italic px-2">
                        No hay porteros asignados a {m.myTeam}.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Pie del Modal con Guardado en Lote */}
        <div className="px-6 sm:px-8 py-4 bg-white dark:bg-[#141E46] border-t border-slate-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] font-bold text-slate-500 dark:text-blue-200/75">
            Tip: usa <strong className="text-[#272E61] dark:text-sky-300">⚡ 50/50</strong> para repartir minutos e indicar titular/suplente en 1 clic.
          </span>

          <div className="flex items-center gap-3 ml-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-5 py-2.5 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500 dark:text-blue-200 hover:text-[#272E61] dark:hover:text-white transition-colors"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={saving}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl font-black text-xs uppercase tracking-widest bg-gradient-to-r from-[#CB3524] to-[#E02424] hover:from-[#b52c1d] hover:to-[#CB3524] text-white shadow-lg shadow-[#CB3524]/30 transition-all disabled:opacity-60 cursor-pointer"
            >
              <CheckCircle2 size={16} />
              {saving ? 'Guardando...' : 'Guardar Cierre Exprés'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// ANALÍTICA EN VIVO DE INICIO (ROTACIÓN + CURVA APPLE FITNESS)
// ==========================================
function InicioAnalyticsSection({ gks = [], matches = [], theme, onSelectGk, teamsToShow = TEAMS_LIST }) {
  const [evoFilter, setEvoFilter] = useState(() => (teamsToShow.length === 1 ? teamsToShow[0] : 'Todos'));

  useEffect(() => {
    if (teamsToShow.length === 1 && evoFilter !== teamsToShow[0]) {
      setEvoFilter(teamsToShow[0]);
    }
  }, [teamsToShow, evoFilter]);

  const normalizeStr = (str) => (str || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const todayStr = getLocalTodayStr();

  const formatShortName = (fullName = '') => {
    const parts = String(fullName).trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'Portero';
    if (parts.length === 1) return parts[0];
    const compound = ['jose', 'juan', 'miguel', 'luis', 'carlos'];
    if (parts.length >= 3 && compound.includes(normalizeStr(parts[0]))) {
      return `${parts[0]} ${parts[1]}`;
    }
    return `${parts[0]} ${parts[1][0]}.`;
  };

  // 1. CÁLCULO AUTOMÁTICO: TERMÓMETRO DE ROTACIÓN POR CATEGORÍA
  const rotationCards = useMemo(() => {
    return teamsToShow.map((teamName) => {
      const teamNorm = normalizeStr(teamName);
      const teamGksRaw = gks.filter(g => normalizeStr(g.team) === teamNorm);

      const hasTeamDynamic = matches.some(
        m => normalizeStr(m.myTeam) === teamNorm &&
          (m.date < todayStr || Object.values(m.gkMinutes || {}).some(v => parseInt(v) > 0))
      );

      const gksWithStats = teamGksRaw
        .map(gk => {
          const gkPlayed = matches.filter(
            m => m.goalkeeperIds?.includes(gk.id) &&
              (m.date < todayStr || parseInt(m.gkMinutes?.[gk.id]) > 0)
          );
          let mins = 0;
          let starts = 0;

          gkPlayed.forEach(m => {
            const mVal = parseInt(m.gkMinutes?.[gk.id]);
            if (!isNaN(mVal) && mVal > 0) {
              mins += mVal;
              const isTit = m.gkStarter?.[gk.id] === true || String(m.gkStarter?.[gk.id]) === 'true';
              if (isTit) starts += 1;
            }
          });

          if (!hasTeamDynamic && gkPlayed.length === 0) {
            mins = parseInt(gk.stats?.minutes) || 0;
            starts = parseInt(gk.stats?.starts) || 0;
          }

          return { ...gk, liveMins: mins, liveStarts: starts };
        })
        .sort((a, b) => (parseInt(a.number) || 99) - (parseInt(b.number) || 99) || (a.name || '').localeCompare(b.name || ''));

      const gkA = gksWithStats[0] || null;
      const gkB = gksWithStats[1] || null;
      const pairMins = (gkA?.liveMins || 0) + (gkB?.liveMins || 0);

      let pctA = 50;
      let pctB = 50;
      if (gkA && gkB && pairMins > 0) {
        pctA = Math.round((gkA.liveMins / pairMins) * 100);
        pctB = 100 - pctA;
      } else if (gkA && !gkB) {
        pctA = 100;
        pctB = 0;
      }

      const diffPct = (gkA && gkB && pairMins > 0) ? Math.abs(pctA - pctB) : 0;
      const diffMins = (gkA && gkB) ? Math.abs(gkA.liveMins - gkB.liveMins) : 0;
      const isUnbalanced = Boolean(gkA && gkB && pairMins > 0 && diffPct > 20);
      const needsMinutesGk = (gkA && gkB) ? (gkA.liveMins <= gkB.liveMins ? gkA : gkB) : null;

      return {
        teamName,
        gkA,
        gkB,
        extraCount: Math.max(0, gksWithStats.length - 2),
        pairMins,
        pctA,
        pctB,
        diffPct,
        diffMins,
        isUnbalanced,
        needsMinutesGk
      };
    });
  }, [gks, matches, todayStr]);

  // 2. CÁLCULO AUTOMÁTICO: CURVA EVOLUTIVA (JORNADA 1 -> ACTUAL)
  const { chartData, summaryStats } = useMemo(() => {
    const relevantMatches = evoFilter === 'Todos'
      ? matches
      : matches.filter(m => normalizeStr(m.myTeam) === normalizeStr(evoFilter));

    const playedMatches = [...relevantMatches]
      .filter(m => {
        const playedGkIds = (m.goalkeeperIds || []).filter(id => parseInt(m.gkMinutes?.[id]) > 0);
        const hasScore = m.goalsRival !== undefined && m.goalsRival !== '' && !isNaN(parseInt(m.goalsRival));
        return m.date <= todayStr && (playedGkIds.length > 0 || hasScore);
      })
      .sort((a, b) => new Date(a.date) - new Date(b.date));

    const teamSeqFallback = {};
    const bucketsMap = new Map();

    playedMatches.forEach(m => {
      const tKey = normalizeStr(m.myTeam || 'atm');
      teamSeqFallback[tKey] = (teamSeqFallback[tKey] || 0) + 1;

      const parsedMd = String(m.matchday || '').match(/\d+/);
      const mdNum = parsedMd ? parseInt(parsedMd[0], 10) : teamSeqFallback[tKey];

      if (!bucketsMap.has(mdNum)) {
        bucketsMap.set(mdNum, {
          mdNum,
          jornada: `J${mdNum}`,
          golesEncajados: 0,
          porteriasCero: 0,
          partidos: 0
        });
      }

      const bucket = bucketsMap.get(mdNum);
      bucket.partidos += 1;

      const gkIds = m.goalkeeperIds || [];
      const playedGkIds = gkIds.filter(id => parseInt(m.gkMinutes?.[id]) > 0);
      const hasTeamScore = m.goalsRival !== undefined && m.goalsRival !== '' && !isNaN(parseInt(m.goalsRival));
      const anyExplicitGkGoals = playedGkIds.some(
        id => m.gkGoalsConceded && m.gkGoalsConceded[id] !== undefined && m.gkGoalsConceded[id] !== ''
      );

      if (playedGkIds.length > 0 && anyExplicitGkGoals) {
        playedGkIds.forEach(gkId => {
          const gEnc = parseInt(m.gkGoalsConceded?.[gkId]) || 0;
          bucket.golesEncajados += gEnc;
          if (gEnc === 0) bucket.porteriasCero += 1;
        });
      } else if (playedGkIds.length > 0 && hasTeamScore) {
        const teamGoals = parseInt(m.goalsRival) || 0;
        bucket.golesEncajados += teamGoals;
        if (teamGoals === 0) {
          bucket.porteriasCero += playedGkIds.length;
        }
      } else if (hasTeamScore) {
        const teamGoals = parseInt(m.goalsRival) || 0;
        bucket.golesEncajados += teamGoals;
        if (teamGoals === 0) bucket.porteriasCero += 1;
      } else if (playedGkIds.length > 0) {
        bucket.porteriasCero += playedGkIds.length;
      }
    });

    const sortedPoints = Array.from(bucketsMap.values())
      .sort((a, b) => a.mdNum - b.mdNum)
      .map(pt => ({
        ...pt,
        promedio: pt.partidos > 0 ? Number((pt.golesEncajados / pt.partidos).toFixed(2)) : 0
      }));

    const totalGoals = sortedPoints.reduce((acc, p) => acc + p.golesEncajados, 0);
    const totalCS = sortedPoints.reduce((acc, p) => acc + p.porteriasCero, 0);
    const totalGames = sortedPoints.reduce((acc, p) => acc + p.partidos, 0);

    let trendBadge = { text: 'Solidez Estable →', cls: 'bg-sky-500/20 text-sky-200 border-sky-400/35' };
    if (sortedPoints.length >= 2) {
      const mid = Math.floor(sortedPoints.length / 2);
      const firstHalf = sortedPoints.slice(0, mid);
      const secondHalf = sortedPoints.slice(mid);
      const firstGames = firstHalf.reduce((a, x) => a + x.partidos, 0) || 1;
      const secondGames = secondHalf.reduce((a, x) => a + x.partidos, 0) || 1;
      const avgFirst = firstHalf.reduce((a, x) => a + x.golesEncajados, 0) / firstGames;
      const avgSecond = secondHalf.reduce((a, x) => a + x.golesEncajados, 0) / secondGames;

      if (avgSecond < avgFirst - 0.1) {
        trendBadge = { text: 'Solidez en Mejora ↗', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35' };
      } else if (avgSecond > avgFirst + 0.15) {
        trendBadge = { text: 'Alerta Goles Enc. ↘', cls: 'bg-rose-500/20 text-rose-300 border-rose-400/35' };
      }
    }

    return {
      chartData: sortedPoints,
      summaryStats: {
        totalGoals,
        totalCS,
        totalGames,
        avgPerGame: totalGames > 0 ? (totalGoals / totalGames).toFixed(2) : '0.00',
        trendBadge
      }
    };
  }, [matches, evoFilter, todayStr]);

  return (
    <div className="space-y-6 pt-2">
      {/* ========================================================= */}
      {/* 1. TERMÓMETRO DE ROTACIÓN Y REPARTO DE MINUTOS (4 COLS)   */}
      {/* ========================================================= */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#272E61]/10 dark:bg-sky-500/15 border border-[#272E61]/20 dark:border-sky-400/25 flex items-center justify-center text-[#272E61] dark:text-sky-300">
              <GitCompare size={16} />
            </div>
            <div>
              <h3 className="text-sm font-black uppercase tracking-widest text-blue-950 dark:text-white leading-none">
                Termómetro de Rotación y Reparto de Minutos
              </h3>
              <p className={`text-[10px] font-semibold ${theme.textMuted} mt-1`}>
                Equilibrio automático entre parejas de porteros · Umbral de alerta al superar el 20% de diferencia
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-[10px] font-black uppercase tracking-wider">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> ≤20% Equilibrado
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-700 dark:text-amber-300">
              <span className="w-2 h-2 rounded-full bg-amber-500" /> &gt;20% Descompensado
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {rotationCards.map((card) => (
            <div
              key={card.teamName}
              className="rounded-[1.75rem] bg-gradient-to-br from-[#1d3168] via-[#15244d] to-[#0e1938] text-white border border-sky-300/25 shadow-[inset_0_1px_1px_rgba(255,255,255,0.18),0_14px_32px_rgba(15,23,56,0.28)] flex flex-col justify-between overflow-hidden relative"
            >
              {/* Cabecera Categoría + Semáforo Equilibrio */}
              <div className="px-4 py-3 bg-white/[0.05] border-b border-white/10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-5 h-5 rounded-md bg-gradient-to-b from-white to-slate-200 p-0.5 flex items-center justify-center shrink-0 shadow-sm">
                    <img src={ESCUDO_ATM_URL} alt="" className="w-full h-full object-contain" />
                  </div>
                  <span className="text-xs font-black uppercase tracking-wider text-white truncate">
                    {card.teamName}
                  </span>
                </div>

                {card.gkA && card.gkB ? (
                  card.pairMins === 0 ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[9px] font-black uppercase tracking-wider text-slate-300 shrink-0">
                      Sin minutos
                    </span>
                  ) : card.isUnbalanced ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/25 border border-amber-400/45 text-[9px] font-black uppercase tracking-wider text-amber-200 shrink-0">
                      ⚠ Descompensado
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400/40 text-[9px] font-black uppercase tracking-wider text-emerald-200 shrink-0">
                      ✓ Equilibrado
                    </span>
                  )
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[9px] font-bold uppercase tracking-wider text-slate-300 shrink-0">
                    {card.gkA ? '1 Portero' : 'Sin asignar'}
                  </span>
                )}
              </div>

              {/* Cuerpo Comparativo de la Pareja */}
              {card.gkA ? (
                <div className="p-4 space-y-3.5 flex-1 flex flex-col justify-center">
                  <div className="flex items-center justify-between gap-2">
                    {/* Portero Izquierda */}
                    <div
                      onClick={() => onSelectGk && onSelectGk(card.gkA.id)}
                      className="flex items-center gap-2.5 min-w-0 cursor-pointer group/gk"
                      title={`Ver informe de ${card.gkA.name}`}
                    >
                      <img
                        src={card.gkA.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${card.gkA.name}`}
                        alt={card.gkA.name}
                        className="w-9 h-9 rounded-xl object-cover border-2 border-sky-400 bg-slate-800 shrink-0 group-hover/gk:scale-105 transition-transform"
                        style={{ objectPosition: 'center 15%' }}
                      />
                      <div className="min-w-0">
                        <span className="block text-[11px] font-extrabold text-white group-hover/gk:text-sky-300 truncate transition-colors">
                          {formatShortName(card.gkA.name)}
                        </span>
                        <span className="block text-[9px] font-bold text-blue-200/80 tabular-nums">
                          {card.gkA.liveMins}' · {card.gkA.liveStarts} TIT
                        </span>
                      </div>
                    </div>

                    {/* Portero Derecha */}
                    {card.gkB ? (
                      <div
                        onClick={() => onSelectGk && onSelectGk(card.gkB.id)}
                        className="flex items-center gap-2.5 min-w-0 text-right cursor-pointer group/gk"
                        title={`Ver informe de ${card.gkB.name}`}
                      >
                        <div className="min-w-0">
                          <span className="block text-[11px] font-extrabold text-white group-hover/gk:text-rose-300 truncate transition-colors">
                            {formatShortName(card.gkB.name)}
                          </span>
                          <span className="block text-[9px] font-bold text-blue-200/80 tabular-nums">
                            {card.gkB.liveMins}' · {card.gkB.liveStarts} TIT
                          </span>
                        </div>
                        <img
                          src={card.gkB.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${card.gkB.name}`}
                          alt={card.gkB.name}
                          className="w-9 h-9 rounded-xl object-cover border-2 border-[#FF5A4F] bg-slate-800 shrink-0 group-hover/gk:scale-105 transition-transform"
                          style={{ objectPosition: 'center 15%' }}
                        />
                      </div>
                    ) : (
                      <span className="text-[10px] font-semibold text-blue-200/60 italic">Único efectivo</span>
                    )}
                  </div>

                  {/* Porcentajes + Barra Enfrentada con Marca Central del 50% */}
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between">
                      <span className="text-lg font-black text-sky-300 tabular-nums leading-none">
                        {card.pctA}%
                      </span>
                      <span className="text-[9px] font-black uppercase tracking-widest text-blue-200/70">
                        Dif. {card.diffPct}%
                      </span>
                      <span className="text-lg font-black text-[#FF6B61] tabular-nums leading-none">
                        {card.gkB ? `${card.pctB}%` : '--'}
                      </span>
                    </div>

                    <div className="h-3 w-full rounded-full bg-black/30 border border-white/15 p-0.5 flex items-center gap-0.5 relative overflow-hidden">
                      {/* Guía visual exacta del 50% */}
                      <div className="pointer-events-none absolute left-1/2 top-0 bottom-0 w-0.5 -translate-x-1/2 bg-white/50 z-10" />
                      <div
                        className="h-full rounded-l-full bg-gradient-to-r from-sky-500 to-cyan-300 shadow-[0_0_10px_rgba(56,189,248,0.45)] transition-all duration-500"
                        style={{ width: `${card.pctA}%` }}
                      />
                      {card.gkB && (
                        <div
                          className="h-full rounded-r-full bg-gradient-to-l from-[#CB3524] to-[#FF6B61] shadow-[0_0_10px_rgba(255,107,97,0.4)] transition-all duration-500"
                          style={{ width: `${card.pctB}%` }}
                        />
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-6 flex-1 flex flex-col items-center justify-center text-center">
                  <Users size={24} className="text-blue-200/40 mb-1.5" />
                  <p className="text-[11px] font-bold text-blue-200/70">Sin porteros en esta categoría</p>
                </div>
              )}

              {/* Pie de Recomendación Rápida para el Fin de Semana */}
              <div className="px-4 py-2.5 bg-black/25 border-t border-white/10 flex items-center justify-between gap-2 text-[10px]">
                <span className="font-bold text-blue-200/75 tabular-nums">
                  Total: {card.pairMins}' {card.extraCount > 0 ? `(+${card.extraCount} GK)` : ''}
                </span>
                {card.gkA && card.gkB && card.pairMins > 0 ? (
                  card.isUnbalanced && card.needsMinutesGk ? (
                    <span className="font-black text-amber-300 truncate" title={`Diferencia de ${card.diffMins} minutos`}>
                      Priorizar: {formatShortName(card.needsMinutesGk.name)} (-{card.diffMins}')
                    </span>
                  ) : (
                    <span className="font-black text-emerald-300 truncate">
                      Rotación óptima ({card.diffMins}' dif.)
                    </span>
                  )
                ) : (
                  <span className="font-semibold text-blue-200/50">---</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. CURVA EVOLUTIVA DEL DEPARTAMENTO (ESTILO APPLE FITNESS) */}
      {/* ========================================================= */}
      <div className="rounded-[2rem] p-6 sm:p-7 bg-gradient-to-br from-[#1d3168] via-[#15244d] to-[#0e1938] text-white border border-sky-300/25 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2),0_20px_45px_rgba(15,23,56,0.32)] relative overflow-hidden">
        {/* Halos luminosos estilo Apple Fitness */}
        <div className="pointer-events-none absolute -top-24 left-1/4 w-72 h-72 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-1/4 w-72 h-72 rounded-full bg-rose-500/10 blur-3xl" />

        {/* Cabecera + Filtro por Categoría */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-white/12 relative z-10">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-400/25 to-sky-500/25 border border-emerald-300/35 flex items-center justify-center text-emerald-300 shrink-0 shadow-inner">
              <Activity size={21} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-black uppercase tracking-wider text-white">
                  Curva Evolutiva del Departamento · Jornada 1 → Actual
                </h3>
                <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${summaryStats.trendBadge.cls}`}>
                  {summaryStats.trendBadge.text}
                </span>
              </div>
              <p className="text-[11px] font-medium text-blue-100/80 mt-1">
                Evolución acumulada jornada a jornada de porterías a cero y goles encajados
              </p>
            </div>
          </div>

          {/* Selector interactivo de vista (Global o Categoría Asignada) */}
          <div className="flex flex-wrap items-center gap-1.5 bg-black/25 p-1 rounded-2xl border border-white/12 self-start lg:self-auto">
            {(teamsToShow.length > 1 ? ['Todos', ...teamsToShow] : teamsToShow).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setEvoFilter(opt)}
                className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                  evoFilter === opt
                    ? 'bg-white text-[#272E61] shadow-md'
                    : 'text-blue-100/80 hover:text-white hover:bg-white/10'
                }`}
              >
                {opt === 'Todos' ? '4 Categorías' : opt}
              </button>
            ))}
          </div>
        </div>

        {/* Anillos / Píldoras Resumen Apple Fitness */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 my-5 relative z-10">
          <div className="rounded-2xl bg-white/[0.06] border border-white/12 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="w-3.5 h-3.5 rounded-full bg-emerald-400 shadow-[0_0_12px_#34d399] ring-4 ring-emerald-400/20" />
              <div>
                <span className="block text-[9px] font-black uppercase tracking-widest text-blue-200/80">Porterías a Cero</span>
                <span className="text-[11px] font-semibold text-emerald-300">Actuaciones imbatido</span>
              </div>
            </div>
            <span className="text-2xl font-black text-emerald-300 tabular-nums">{summaryStats.totalCS}</span>
          </div>

          <div className="rounded-2xl bg-white/[0.06] border border-white/12 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="w-3.5 h-3.5 rounded-full bg-[#FF5A4F] shadow-[0_0_12px_#FF5A4F] ring-4 ring-rose-500/20" />
              <div>
                <span className="block text-[9px] font-black uppercase tracking-widest text-blue-200/80">Goles Encajados</span>
                <span className="text-[11px] font-semibold text-rose-200">Total en {summaryStats.totalGames} partidos</span>
              </div>
            </div>
            <span className="text-2xl font-black text-white tabular-nums">{summaryStats.totalGoals}</span>
          </div>

          <div className="rounded-2xl bg-white/[0.06] border border-white/12 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="w-3.5 h-3.5 rounded-full bg-sky-400 shadow-[0_0_12px_#38bdf8] ring-4 ring-sky-400/20" />
              <div>
                <span className="block text-[9px] font-black uppercase tracking-widest text-blue-200/80">Media Defensiva</span>
                <span className="text-[11px] font-semibold text-sky-200">Goles por encuentro</span>
              </div>
            </div>
            <span className="text-2xl font-black text-sky-300 tabular-nums">{summaryStats.avgPerGame}</span>
          </div>
        </div>

        {/* Gráfica de Área Suavizada Estilo Apple Fitness */}
        {chartData.length > 0 ? (
          <div className="w-full h-[250px] sm:h-[280px] relative z-10 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 16, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="fitnessCleanSheets" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#34d399" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#34d399" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="fitnessGoalsConceded" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FF5A4F" stopOpacity={0.42} />
                    <stop offset="95%" stopColor="#FF5A4F" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" stroke="rgba(255,255,255,0.1)" vertical={false} />
                <XAxis
                  dataKey="jornada"
                  stroke="rgba(219,234,254,0.75)"
                  fontSize={11}
                  fontWeight="800"
                  tickLine={false}
                  axisLine={false}
                  dy={6}
                />
                <YAxis
                  stroke="rgba(219,234,254,0.65)"
                  fontSize={11}
                  fontWeight="700"
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <RechartsTooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload || !payload.length) return null;
                    const row = payload[0]?.payload || {};
                    return (
                      <div className="rounded-2xl bg-[#18224B]/95 backdrop-blur-xl border border-white/20 px-4 py-3 shadow-2xl text-white">
                        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-1.5 mb-2">
                          <span className="text-xs font-black uppercase tracking-wider text-white">{label}</span>
                          <span className="text-[10px] font-bold text-sky-300">{row.partidos} part.</span>
                        </div>
                        <div className="space-y-1 text-xs font-bold">
                          <div className="flex items-center justify-between gap-4 text-emerald-300">
                            <span>● Porterías a 0:</span>
                            <span className="font-black tabular-nums">{row.porteriasCero}</span>
                          </div>
                          <div className="flex items-center justify-between gap-4 text-[#FF6B61]">
                            <span>● Goles Encajados:</span>
                            <span className="font-black tabular-nums">{row.golesEncajados}</span>
                          </div>
                          <div className="flex items-center justify-between gap-4 text-blue-200/80 pt-1 border-t border-white/10 text-[10px]">
                            <span>Media jornada:</span>
                            <span className="font-black tabular-nums">{row.promedio} g/p</span>
                          </div>
                        </div>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="porteriasCero"
                  name="Porterías a 0"
                  stroke="#34d399"
                  strokeWidth={3.5}
                  fillOpacity={1}
                  fill="url(#fitnessCleanSheets)"
                  dot={{ r: 4, fill: '#10b981', stroke: '#ffffff', strokeWidth: 2 }}
                  activeDot={{ r: 6.5, fill: '#34d399', stroke: '#ffffff', strokeWidth: 2.5 }}
                />
                <Area
                  type="monotone"
                  dataKey="golesEncajados"
                  name="Goles Encajados"
                  stroke="#FF5A4F"
                  strokeWidth={3.5}
                  fillOpacity={1}
                  fill="url(#fitnessGoalsConceded)"
                  dot={{ r: 4, fill: '#CB3524', stroke: '#ffffff', strokeWidth: 2 }}
                  activeDot={{ r: 6.5, fill: '#FF5A4F', stroke: '#ffffff', strokeWidth: 2.5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="py-14 text-center relative z-10">
            <Activity className="w-10 h-10 text-blue-200/40 mx-auto mb-2" />
            <p className="text-xs font-black uppercase tracking-widest text-blue-200/75">
              Aún no hay jornadas disputadas para dibujar la curva evolutiva
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// TARJETA SCOUTING VISION OS CON MINI RADAR
// ==========================================
function GkScoutingCard({ gk, matches = [], role, onSelect, onEdit, onDelete, onToggleStatus }) {
  const isInactive = gk.status === 'inactive';
  // 1. Cálculo automático e instantáneo desde el calendario (incluye partidos jugados hoy mismo)
  const todayStr = getLocalTodayStr();
  const normalizeStr = (str) => (str || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const gkTeamNorm = normalizeStr(gk.team);

  const pastTeamMatches = matches.filter(m => normalizeStr(m.myTeam) === gkTeamNorm && isMatchPlayed(m, todayStr));
  const pastGkMatches = matches.filter(m => m.goalkeeperIds?.includes(gk.id) && isMatchPlayed(m, todayStr));
  const hasDynamicMatches = pastTeamMatches.length > 0 || pastGkMatches.length > 0;

  let dMins = 0, dGoals = 0, dCleanSheets = 0;

  pastGkMatches.forEach(m => {
    const minsJugados = parseInt(m.gkMinutes?.[gk.id]);
    if (!isNaN(minsJugados) && minsJugados > 0) {
      dMins += minsJugados;
      const golesEncajados = resolveGkGoalsInMatch(m, gk.id);
      dGoals += golesEncajados;
      if (golesEncajados === 0) dCleanSheets += 1;
    }
  });

  const stats = {
    form: Number(gk.form || 5.0).toFixed(1).replace('.', ','),
    mins: hasDynamicMatches ? dMins : (parseInt(gk.stats?.minutes) || 0),
    goals: hasDynamicMatches ? dGoals : (parseInt(gk.stats?.goalsConceded) || 0),
    cleanSheets: hasDynamicMatches ? dCleanSheets : (parseInt(gk.stats?.cleanSheets) || 0)
  };

  // 2. Edad automática según año de nacimiento
  const parsedBirth = parseInt(gk.birthYear);
  const computedAge = (!isNaN(parsedBirth) && parsedBirth > 1950)
    ? (new Date().getFullYear() - parsedBirth)
    : (gk.age || null);

  // 3. Geometría SVG del Mini Radar Técnico
  const skillsList = (Array.isArray(gk.skills) && gk.skills.length >= 3) ? gk.skills : DUMMY_GOALKEEPER.skills;
  const totalAxes = skillsList.length;
  const cx = 50, cy = 50, maxR = 38;

  const buildPolygonPoints = (scaleFn) =>
    skillsList.map((s, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / totalAxes;
      const r = maxR * scaleFn(s, i);
      return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
    }).join(' ');

  const dataVertices = skillsList.map((s, i) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / totalAxes;
    const norm = Math.max(0.15, Math.min(1, (Number(s.A) || 50) / 100));
    return {
      x: (cx + maxR * norm * Math.cos(angle)).toFixed(1),
      y: (cy + maxR * norm * Math.sin(angle)).toFixed(1)
    };
  });

  const natLower = normalizeStr(gk.nationality);
  const isSpain = !natLower || natLower.includes('espan');

  return (
    <div
      onClick={onSelect}
      className="cursor-pointer rounded-[1.75rem] p-5 sm:p-6 bg-gradient-to-br from-[#152246] via-[#0f1833] to-[#0a1024] border border-blue-400/20 hover:border-sky-400/50 shadow-[inset_0_1px_1px_rgba(255,255,255,0.12),0_16px_36px_rgba(7,11,24,0.4)] hover:shadow-[inset_0_1px_1px_rgba(255,255,255,0.2),0_22px_45px_rgba(10,20,52,0.65)] hover:-translate-y-1 transition-all duration-300 group relative overflow-hidden text-white"
    >
      {/* Brillo ambiental interior */}
      <div className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-blue-500/10 blur-3xl group-hover:bg-sky-500/20 transition-colors duration-500" />

      {/* PARTE SUPERIOR: FOTO + DATOS + MINI RADAR */}
      <div className="flex items-center gap-4 sm:gap-5 relative z-10">
        {/* Foto cuadrada redondeada con estudio azul */}
        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-b from-[#33589e] via-[#223d72] to-[#132347] border border-sky-300/30 shadow-[0_8px_20px_rgba(0,0,0,0.4)] overflow-hidden shrink-0 relative">
          <img
            src={gk.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${gk.name}`}
            alt={gk.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            style={{ objectPosition: 'center 15%' }}
          />
          {gk.number && (
            <span className="absolute bottom-0 right-0 bg-[#0a1024]/85 backdrop-blur-md text-[10px] font-black text-sky-300 px-1.5 py-0.5 rounded-tl-lg border-t border-l border-white/15">
              #{gk.number}
            </span>
          )}
        </div>

        {/* Identidad y Etiquetas */}
        <div className="flex-1 min-w-0 text-left">
          <h3 className="text-base sm:text-xl font-extrabold text-white tracking-tight leading-snug line-clamp-2 group-hover:text-sky-200 transition-colors">
            {gk.name}
          </h3>

          <div className="flex items-center gap-1.5 flex-wrap text-xs text-slate-200/95 font-medium mt-1">
            <NationalityFlag nationality={gk.nationality} />
            <span>
              Portero · {gk.team || 'Academia'}{computedAge ? ` · ${computedAge} años` : ''}
            </span>
          </div>

          {/* Píldoras de Equipo, Estado de Baja y Edición / Reactivación */}
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-slate-200">
              <img src={ESCUDO_ATM_URL} alt="" className="w-3.5 h-3.5 object-contain" />
              {gk.team || 'Atleti'}
            </span>

            {isInactive ? (
              <span
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-[10px] font-black uppercase tracking-wider text-amber-200"
                title={gk.inactiveReason || 'Baja del club'}
              >
                BAJA {gk.inactiveDate ? `· ${formatDate(gk.inactiveDate)}` : ''}
              </span>
            ) : (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-semibold text-slate-300 truncate max-w-[140px]">
                {gk.league || 'RFFM'}
              </span>
            )}

            {isInactive && onToggleStatus && role !== 'staff' && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onToggleStatus(gk); }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-[10px] font-black uppercase tracking-wider text-emerald-300 hover:text-white transition-colors cursor-pointer"
                title="Reactivar portero en la plantilla actual"
              >
                <RotateCcw size={11} /> Reactivar
              </button>
            )}

            {onEdit && role !== 'staff' && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onEdit(gk); }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-500/15 hover:bg-sky-500/30 border border-sky-400/25 text-[10px] font-bold text-sky-300 hover:text-white transition-colors cursor-pointer"
                title="Editar ficha o estado en el club"
              >
                <Edit2 size={11} /> Editar
              </button>
            )}
            {onDelete && role === 'admin' && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onDelete(gk.id); }}
                className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-red-500/15 hover:bg-red-500/35 border border-red-400/25 text-red-400 hover:text-white transition-colors cursor-pointer"
                title="Eliminar definitivamente de la base de datos"
              >
                <X size={12} />
              </button>
            )}
          </div>
          {isInactive && gk.inactiveReason && (
            <p className="text-[10px] font-bold text-amber-200/80 mt-1.5 truncate">
              Motivo: {gk.inactiveReason}
            </p>
          )}
        </div>

        {/* Mini Radar SVG Evolutivo (Foto Inicial punteada ámbar + Actual azul brillante) */}
        <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
            {[0.35, 0.68, 1].map((lvl, idx) => (
              <polygon
                key={idx}
                points={buildPolygonPoints(() => lvl)}
                fill="none"
                stroke="rgba(148, 163, 184, 0.2)"
                strokeWidth="1"
              />
            ))}
            {skillsList.map((_, i) => {
              const angle = -Math.PI / 2 + (2 * Math.PI * i) / totalAxes;
              return (
                <line
                  key={i}
                  x1={cx}
                  y1={cy}
                  x2={(cx + maxR * Math.cos(angle)).toFixed(1)}
                  y2={(cy + maxR * Math.sin(angle)).toFixed(1)}
                  stroke="rgba(148, 163, 184, 0.16)"
                  strokeWidth="1"
                />
              );
            })}
            {Array.isArray(gk.initialSkills) && gk.initialSkills.length > 0 && (
              <polygon
                points={buildPolygonPoints((s, idx) => {
                  const initV = resolveInitialSkillValue(s, idx, gk.initialSkills);
                  const val = initV !== null ? initV : (Number(s.A) || 50);
                  return Math.max(0.15, Math.min(1, val / 100));
                })}
                fill="rgba(251, 191, 36, 0.12)"
                stroke="#fbbf24"
                strokeWidth="1.4"
                strokeDasharray="3 2"
                strokeLinejoin="round"
              />
            )}
            <polygon
              points={buildPolygonPoints((s) => Math.max(0.15, Math.min(1, (Number(s.A) || 50) / 100)))}
              fill="rgba(56, 189, 248, 0.3)"
              stroke="#60a5fa"
              strokeWidth="2"
              strokeLinejoin="round"
              className="drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]"
            />
            {dataVertices.map((pt, idx) => (
              <circle
                key={idx}
                cx={pt.x}
                cy={pt.y}
                r="2.6"
                fill="#ffffff"
                stroke="#3b82f6"
                strokeWidth="1"
              />
            ))}
          </svg>
        </div>
      </div>

      {/* LÍNEA DIVISORIA */}
      <div className="h-px bg-white/10 my-4 relative z-10" />

      {/* PARTE INFERIOR: 4 MÉTRICAS AUTOMÁTICAS CON SEPARADORES VERTICALES */}
      <div className="grid grid-cols-4 divide-x divide-white/10 text-left relative z-10">
        <div className="pr-2 sm:pr-4">
          <span className="block text-lg sm:text-2xl font-extrabold text-sky-400 tracking-tight leading-none">
            {stats.form}
          </span>
          <span className="block text-[10px] sm:text-xs font-medium text-slate-400 mt-1.5 truncate">
            Forma
          </span>
        </div>
        <div className="px-2 sm:px-4">
          <span className="block text-lg sm:text-2xl font-extrabold text-white tracking-tight leading-none">
            {stats.mins}
          </span>
          <span className="block text-[10px] sm:text-xs font-medium text-slate-400 mt-1.5 truncate">
            Minutos
          </span>
        </div>
        <div className="px-2 sm:px-4">
          <span className="block text-lg sm:text-2xl font-extrabold text-white tracking-tight leading-none">
            {stats.goals}
          </span>
          <span className="block text-[10px] sm:text-xs font-medium text-slate-400 mt-1.5 truncate">
            Goles Enc.
          </span>
        </div>
        <div className="pl-2 sm:pl-4">
          <span className="block text-lg sm:text-2xl font-extrabold text-white tracking-tight leading-none">
            {stats.cleanSheets}
          </span>
          <span className="block text-[10px] sm:text-xs font-medium text-slate-400 mt-1.5 truncate">
            Porterías a 0
          </span>
        </div>
      </div>
    </div>
  );
}

function ModulePorteros({ gks, matches = [], activeSeason, role, onSelect, onNew, onEdit, onDelete, onToggleStatus, onOpenPromotion, isDataLoading }) {
  const [statusView, setStatusView] = useState('active'); // 'active' | 'inactive'

  if (isDataLoading) return <div className="grid grid-cols-1 lg:grid-cols-2 gap-6"><SkeletonCard /><SkeletonCard /></div>;

  const activeGks = gks.filter(g => g.status !== 'inactive');
  const inactiveGks = gks.filter(g => g.status === 'inactive');
  const displayedGks = statusView === 'inactive' ? inactiveGks : activeGks;

  return (
    <div className="space-y-6">
      {/* Cabecera limpia estilo visionOS con Pestañas Activos / Bajas + Promoción de Temporada */}
      <div className="rounded-[1.75rem] p-5 sm:p-6 bg-gradient-to-r from-[#142042] via-[#101936] to-[#1a1635] text-white border border-white/15 shadow-[0_15px_35px_rgba(10,16,41,0.25)] flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
        <div>
          <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-white">
            Tus Porteros · Planificación del Plantel
          </h2>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mt-1">
            Departamento de Porteros · Atlético de Madrid {activeSeason ? `· Temp. ${activeSeason}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full xl:w-auto">
          {/* Selector En Plantilla vs Histórico / Bajas */}
          <div className="flex items-center bg-black/30 p-1 rounded-full border border-white/15">
            <button
              type="button"
              onClick={() => setStatusView('active')}
              className={`px-3.5 py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                statusView === 'active'
                  ? 'bg-sky-500 text-white shadow-md'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              En Plantilla ({activeGks.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusView('inactive')}
              className={`px-3.5 py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                statusView === 'inactive'
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Histórico / Bajas ({inactiveGks.length})
            </button>
          </div>

          {role === 'admin' && onOpenPromotion && (
            <button
              type="button"
              onClick={onOpenPromotion}
              className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 px-4 py-2 rounded-full font-black text-[11px] uppercase tracking-wider transition-all shadow-lg shadow-amber-500/20 cursor-pointer"
              title="Asistente de cambio de temporada, promoción automática de categorías y archivo de bajas"
            >
              <Zap size={14} /> Promoción Temporada
            </button>
          )}

          {role === 'admin' && (
            <button
              type="button"
              onClick={onNew}
              className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white px-4 py-2 rounded-full font-black text-[11px] uppercase tracking-wider transition-all shadow-lg shadow-red-600/25 cursor-pointer"
            >
              <Plus size={14} /> Añadir Portero
            </button>
          )}
        </div>
      </div>

      {statusView === 'inactive' && inactiveGks.length > 0 && (
        <div className="rounded-2xl px-4 py-3 bg-amber-500/10 border border-amber-500/25 flex items-center justify-between gap-3 text-xs font-bold text-amber-800 dark:text-amber-200">
          <span>
            Archivo Histórico: estos porteros no aparecen en convocatorias nuevas, rotaciones ni comparativas actuales, pero conservan intactos sus partidos e informes pasados.
          </span>
        </div>
      )}

      {/* Grid directo de Tarjetas Scouting */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {displayedGks.map(gk => (
          <GkScoutingCard
            key={gk.id}
            gk={gk}
            matches={matches}
            role={role}
            onSelect={() => onSelect(gk.id)}
            onEdit={onEdit}
            onDelete={onDelete}
            onToggleStatus={onToggleStatus}
          />
        ))}
        {displayedGks.length === 0 && (
          <div className="col-span-full py-20 text-center text-slate-400 font-black uppercase tracking-widest border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-[2rem]">
            {statusView === 'inactive'
              ? 'No hay porteros registrados en el histórico de bajas.'
              : 'No hay porteros activos en plantilla.'}
          </div>
        )}
      </div>
    </div>
  );
}

function ModulePartidos({ matches, rivals, gks, role, onNew, onEdit, onDelete, theme, darkMode, isDataLoading }) {
  const [equipoFiltro, setEquipoFiltro] = useState('Todos');

  const todayStr = getLocalTodayStr();

  const ordenDeseado = ["ALEVÍN A", "BENJAMÍN A", "BENJAMÍN B", "PREBENJAMÍN A"];
  const equiposUnicos = Array.from(new Set(matches.map(m => m.myTeam).filter(Boolean)));
  equiposUnicos.sort((a, b) => {
    const indexA = ordenDeseado.indexOf(a.toUpperCase());
    const indexB = ordenDeseado.indexOf(b.toUpperCase());
    if (indexA === -1 && indexB === -1) return a.localeCompare(b);
    if (indexA === -1) return 1;
    if (indexB === -1) return -1;
    return indexA - indexB;
  });
  const equiposDisponibles = ['Todos', ...equiposUnicos];

  const filteredMatches = equipoFiltro === 'Todos'
    ? matches
    : matches.filter(m => m.myTeam === equipoFiltro);

  const upcomingMatches = [...filteredMatches]
    .filter(m => !isMatchPlayed(m, todayStr))
    .sort((a, b) => new Date(a.date) - new Date(b.date) || (a.time || '').localeCompare(b.time || ''));

  const pastMatches = [...filteredMatches]
    .filter(m => isMatchPlayed(m, todayStr))
    .sort((a, b) => new Date(b.date) - new Date(a.date) || (b.time || '').localeCompare(a.time || ''));

  if (isDataLoading) return <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"><SkeletonMatch/><SkeletonMatch/><SkeletonMatch/></div>;

  return (
    <div className="space-y-8">
      {/* CABECERA VISION OS */}
      <div className="rounded-[1.75rem] p-5 sm:p-6 bg-gradient-to-r from-[#142042] via-[#101936] to-[#1a1635] text-white border border-white/15 shadow-[0_15px_35px_rgba(10,16,41,0.25)] flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-white">
            Calendario de Competición · Gestión de Partidos
          </h2>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mt-1">
            Convocatorias, sedes y resultados · Atlético de Madrid
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <span className="px-3.5 py-2 rounded-full bg-sky-500/15 border border-sky-400/25 text-[11px] font-bold text-sky-300">
            {upcomingMatches.length} Próximos
          </span>
          <span className="px-3.5 py-2 rounded-full bg-white/8 border border-white/15 text-[11px] font-bold text-slate-300">
            {pastMatches.length} Jugados
          </span>

          {role !== 'staff' && (
            <button
              onClick={onNew}
              className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white px-4 py-2 rounded-full font-black text-[11px] uppercase tracking-wider transition-all shadow-lg shadow-red-600/25 ml-auto lg:ml-1"
            >
              <Plus size={14} /> Añadir Partido
            </button>
          )}
        </div>
      </div>

      {/* BARRA DE FILTRO POR CATEGORÍA (PÍLDORAS CRISTAL) */}
      {equiposDisponibles.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {equiposDisponibles.map(equipo => (
            <button
              key={equipo}
              onClick={() => setEquipoFiltro(equipo)}
              className={`px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-full transition-all border ${
                equipoFiltro === equipo
                  ? 'bg-[#142042] dark:bg-sky-500 text-white border-blue-400/40 shadow-md'
                  : 'bg-white/80 dark:bg-slate-800/70 backdrop-blur-md border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:text-blue-950 dark:hover:text-white'
              }`}
            >
              {equipo}
            </button>
          ))}
        </div>
      )}

      {/* SECCIÓN PRÓXIMOS PARTIDOS (3 COLUMNAS COMPACTAS) */}
      <div className="space-y-4">
        <div className="flex items-center gap-2.5 px-1">
          <div className="w-8 h-8 rounded-xl bg-red-500/10 dark:bg-red-500/20 border border-red-500/20 flex items-center justify-center text-red-600 dark:text-red-400">
            <CalendarDays size={16} />
          </div>
          <h3 className="text-sm font-black uppercase tracking-widest text-blue-950 dark:text-white">
            Próximos Partidos
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {upcomingMatches.map(match => {
            const rival = rivals.find(r => r.id === match.rivalId);
            return (
              <MatchScoreboardCard
                key={match.id}
                match={match}
                rival={rival}
                gks={gks}
                onEdit={role !== 'staff' ? onEdit : null}
                onDelete={role !== 'staff' ? onDelete : null}
                theme={theme}
                darkMode={darkMode}
              />
            );
          })}

          {upcomingMatches.length === 0 && (
            <div className={`col-span-full py-12 text-center flex flex-col items-center justify-center rounded-[1.75rem] border ${theme.border} ${theme.card}`}>
              <CalendarDays className="w-10 h-10 text-slate-400 mb-3 opacity-60" />
              <p className="text-slate-500 dark:text-slate-400 font-black uppercase tracking-widest text-xs">
                No hay próximos partidos programados
              </p>
            </div>
          )}
        </div>
      </div>

      {/* SECCIÓN HISTORIAL DE PARTIDOS (3 COLUMNAS COMPACTAS) */}
      {matches.some(m => m.date < todayStr) && (
        <div className="pt-6 border-t border-slate-200/70 dark:border-white/10 space-y-4">
          <div className="flex items-center gap-2.5 px-1">
            <div className="w-8 h-8 rounded-xl bg-slate-500/10 dark:bg-white/10 border border-slate-400/20 flex items-center justify-center text-slate-600 dark:text-slate-300">
              <RotateCcw size={15} />
            </div>
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-600 dark:text-slate-300">
              Historial de Partidos
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {pastMatches.map(match => {
              const rival = rivals.find(r => r.id === match.rivalId);
              return (
                <MatchScoreboardCard
                  key={match.id}
                  match={match}
                  rival={rival}
                  gks={gks}
                  onEdit={role !== 'staff' ? onEdit : null}
                  onDelete={role !== 'staff' ? onDelete : null}
                  theme={theme}
                  darkMode={darkMode}
                />
              );
            })}
            {pastMatches.length === 0 && (
              <div className="col-span-full py-8 text-center text-slate-400 font-bold text-xs uppercase tracking-widest">
                No hay partidos jugados con este filtro.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// COMPARADOR DE RENDIMIENTO VISION OS (CON DATOS REALES DEL CALENDARIO)
// ==========================================
function ModuleComparador({ gks = [], matches = [], activeSeason, theme, darkMode }) {
  const [catFilter, setCatFilter] = useState('Todos');
  const [gk1Id, setGk1Id] = useState(gks[0]?.id || '');
  const [gk2Id, setGk2Id] = useState(gks[1]?.id || '');

  const normalizeStr = (str) => (str || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

  // Asegurar selección válida al cargar porteros
  useEffect(() => {
    if (gks.length > 0 && (!gk1Id || !gks.some(g => g.id === gk1Id))) {
      setGk1Id(gks[0]?.id || '');
    }
    if (gks.length > 1 && (!gk2Id || !gks.some(g => g.id === gk2Id) || gk2Id === gk1Id)) {
      const second = gks.find(g => g.id !== (gk1Id || gks[0]?.id));
      if (second) setGk2Id(second.id);
    }
  }, [gks]);

  // Filtro rápido por categoría que empareja automáticamente a los dos porteros del equipo
  const handleCategorySelect = (cat) => {
    setCatFilter(cat);
    if (cat === 'Todos') return;
    const teamGks = gks.filter(g => normalizeStr(g.team) === normalizeStr(cat));
    if (teamGks.length >= 2) {
      setGk1Id(teamGks[0].id);
      setGk2Id(teamGks[1].id);
    } else if (teamGks.length === 1) {
      setGk1Id(teamGks[0].id);
      const other = gks.find(g => g.id !== teamGks[0].id);
      if (other) setGk2Id(other.id);
    }
  };

  const selectableGks = catFilter === 'Todos'
    ? gks
    : gks.filter(g => normalizeStr(g.team) === normalizeStr(catFilter));

  const gk1 = gks.find(g => g.id === gk1Id);
  const gk2 = gks.find(g => g.id === gk2Id);

  // Cálculo 100% automático y sincronizado con el calendario de partidos
  const computeGkLiveStats = (gk) => {
    if (!gk) return { form: 5.0, minutes: 0, starts: 0, subs: 0, played: 0, callUps: 0, goalsConceded: 0, cleanSheets: 0, avgGoals: 0, penaltiesSaved: 0, penaltiesFaced: 0 };

    const todayStr = getLocalTodayStr();
    const gkTeamNorm = normalizeStr(gk.team);

    const pastTeamMatches = matches.filter(m => normalizeStr(m.myTeam) === gkTeamNorm && isMatchPlayed(m, todayStr));
    const gkMatchesPlayedOrPast = matches.filter(
      m => m.goalkeeperIds?.includes(gk.id) && isMatchPlayed(m, todayStr)
    );

    const hasDynamicMatches = pastTeamMatches.length > 0 || gkMatchesPlayedOrPast.length > 0;

    let dMins = 0, dStarts = 0, dSubs = 0, dGoals = 0, dCleanSheets = 0;
    let dCallUps = 0, dPenSaved = 0, dPenFaced = 0;

    gkMatchesPlayedOrPast.forEach(m => {
      dCallUps += 1;
      const minsJugados = parseInt(m.gkMinutes?.[gk.id]);

      if (!isNaN(minsJugados) && minsJugados > 0) {
        dMins += minsJugados;
        const isTitular = m.gkStarter?.[gk.id] === true || String(m.gkStarter?.[gk.id]) === 'true';
        if (isTitular) dStarts += 1; else dSubs += 1;

        const golesEncajados = resolveGkGoalsInMatch(m, gk.id);

        dGoals += golesEncajados;
        if (golesEncajados === 0) dCleanSheets += 1;

        const penSaved = parseInt(m.gkPenaltiesSaved?.[gk.id]);
        const penFaced = parseInt(m.gkPenaltiesFaced?.[gk.id]);
        if (!isNaN(penSaved)) dPenSaved += penSaved;
        if (!isNaN(penFaced)) dPenFaced += penFaced;
      }
    });

    const minutes = hasDynamicMatches ? dMins : (parseInt(gk.stats?.minutes) || 0);
    const starts = hasDynamicMatches ? dStarts : (parseInt(gk.stats?.starts) || 0);
    const subs = hasDynamicMatches ? dSubs : (parseInt(gk.stats?.subs) || 0);
    const played = starts + subs;
    const callUps = hasDynamicMatches ? dCallUps : (parseInt(gk.stats?.calledUpMatches) || 0);
    const goalsConceded = hasDynamicMatches ? dGoals : (parseInt(gk.stats?.goalsConceded) || 0);
    const cleanSheets = hasDynamicMatches ? dCleanSheets : (parseInt(gk.stats?.cleanSheets) || 0);
    const penaltiesSaved = hasDynamicMatches ? dPenSaved : (parseInt(gk.stats?.penaltiesSaved) || 0);
    const penaltiesFaced = hasDynamicMatches ? dPenFaced : (parseInt(gk.stats?.penaltiesFaced) || 0);
    const avgGoals = played > 0 ? Number((goalsConceded / played).toFixed(2)) : 0;

    return {
      form: Number(parseFloat(gk.form || 5.0).toFixed(1)),
      minutes,
      starts,
      subs,
      played,
      callUps,
      goalsConceded,
      cleanSheets,
      avgGoals,
      penaltiesSaved,
      penaltiesFaced
    };
  };

  const stats1 = useMemo(() => computeGkLiveStats(gk1), [gk1, matches]);
  const stats2 = useMemo(() => computeGkLiveStats(gk2), [gk2, matches]);

  const normalizeSkillKey = (str) =>
    String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

  const radarData = useMemo(() => {
    if (!gk1 || !gk2) return [];
    const baseSkills1 = (Array.isArray(gk1.skills) && gk1.skills.length > 0) ? gk1.skills : DUMMY_GOALKEEPER.skills;
    const baseSkills2 = (Array.isArray(gk2.skills) && gk2.skills.length > 0) ? gk2.skills : DUMMY_GOALKEEPER.skills;

    const map2 = new Map();
    baseSkills2.forEach(s => {
      const k = normalizeSkillKey(s.subject);
      if (k && !map2.has(k)) map2.set(k, s);
    });

    const seenKeys = new Set();
    const merged = [];

    baseSkills1.forEach(s1 => {
      const k = normalizeSkillKey(s1.subject);
      if (!k || seenKeys.has(k)) return;
      seenKeys.add(k);
      const s2 = map2.get(k);
      merged.push({
        subject: String(s1.subject || '').trim(),
        A: Number(s1.A) || 0,
        B: s2 ? (Number(s2.A) || 0) : 0,
        fullMark: 100
      });
    });

    baseSkills2.forEach(s2 => {
      const k = normalizeSkillKey(s2.subject);
      if (!k || seenKeys.has(k)) return;
      seenKeys.add(k);
      merged.push({
        subject: String(s2.subject || '').trim(),
        A: 0,
        B: Number(s2.A) || 0,
        fullMark: 100
      });
    });

    return merged;
  }, [gk1, gk2]);

  return (
    <div className="space-y-6">
      {/* CABECERA VISION OS + PÍLDORAS DE CATEGORÍA */}
      <div className="rounded-[1.75rem] p-5 sm:p-6 bg-gradient-to-r from-[#142042] via-[#101936] to-[#1a1635] text-white border border-white/15 shadow-[0_15px_35px_rgba(10,16,41,0.25)] flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-white flex items-center gap-2">
            <GitCompare size={18} className="text-sky-400" /> Laboratorio de Rendimiento · Comparador
          </h2>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mt-1">
            Datos en tiempo real sincronizados con el calendario {activeSeason ? `· Temp. ${activeSeason}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['Todos', ...TEAMS_LIST].map(cat => (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategorySelect(cat)}
              className={`px-3.5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider transition-all border ${
                catFilter === cat
                  ? 'bg-sky-500 text-white border-sky-300/50 shadow-md shadow-sky-500/20'
                  : 'bg-white/8 hover:bg-white/15 text-slate-300 border-white/10'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* SELECTORES DUALES DE PORTEROS ESTILO VISION OS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 relative">
        <CompareProfileCard
          gk={gk1}
          stats={stats1}
          accent="sky"
          selectedId={gk1Id}
          disabledId={gk2Id}
          options={selectableGks.length >= 2 ? selectableGks : gks}
          onChange={(id) => setGk1Id(id)}
        />
        <CompareProfileCard
          gk={gk2}
          stats={stats2}
          accent="rose"
          selectedId={gk2Id}
          disabledId={gk1Id}
          options={selectableGks.length >= 2 ? selectableGks : gks}
          onChange={(id) => setGk2Id(id)}
        />
      </div>

      {/* PANEL ANALÍTICO CARA A CARA: RADAR + BARRAS DE COMPETICIÓN */}
      {gk1 && gk2 ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 1. RADAR TÉCNICO SUPERPUESTO (5/12) */}
          <div className="lg:col-span-5 rounded-[2rem] bg-gradient-to-br from-[#152246] via-[#0f1833] to-[#0a1024] text-white border border-blue-400/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.14),0_18px_40px_rgba(7,11,24,0.35)] p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
            <div className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-56 h-36 rounded-full bg-sky-500/10 blur-3xl" />

            <div>
              <h3 className="text-xs font-black uppercase tracking-widest text-white text-center">
                Atributos Técnicos Superpuestos
              </h3>
              <div className="flex flex-wrap justify-center items-center gap-4 mt-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-sky-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]" />
                  {gk1.name}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-rose-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]" />
                  {gk2.name}
                </span>
              </div>
            </div>

            <div className="w-full h-[290px] my-2">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                  <PolarGrid stroke="rgba(148, 163, 184, 0.22)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#cbd5e1', fontSize: 10, fontWeight: '800' }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar name={gk1.name} dataKey="A" stroke="#38bdf8" fill="#38bdf8" fillOpacity={0.32} strokeWidth={2.5} />
                  <Radar name={gk2.name} dataKey="B" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.32} strokeWidth={2.5} />
                  <RechartsTooltip
                    contentStyle={{ backgroundColor: '#0a1024', borderColor: 'rgba(255,255,255,0.15)', borderRadius: '14px', color: '#fff' }}
                    itemStyle={{ fontWeight: 'bold', fontSize: '12px' }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            {/* Desglose rápido numérico de skills */}
            <div className={`grid gap-1.5 pt-3 border-t border-white/10 ${radarData.length <= 5 ? 'grid-cols-3 sm:grid-cols-5' : 'grid-cols-3 sm:grid-cols-4'}`}>
              {radarData.map((item, idx) => {
                const shortLabel = String(item.subject || '')
                  .trim()
                  .replace(/^juego\s+de\s+/i, 'J. ')
                  .replace(/^juego\s+/i, 'J. ');
                return (
                  <div key={idx} className="bg-white/[0.04] border border-white/10 rounded-xl p-2 text-center">
                    <span className="block text-[8px] font-black uppercase tracking-wider text-slate-400 truncate" title={item.subject}>
                      {shortLabel}
                    </span>
                    <div className="flex items-center justify-center gap-1 mt-1 text-[11px] font-black tabular-nums">
                      <span className="text-sky-400">{item.A}</span>
                      <span className="text-white/25">/</span>
                      <span className="text-rose-400">{item.B}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. DUELO ESTADÍSTICO DE TEMPORADA (7/12) */}
          <div className="lg:col-span-7 rounded-[2rem] bg-gradient-to-br from-[#152246] via-[#0f1833] to-[#0a1024] text-white border border-blue-400/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.14),0_18px_40px_rgba(7,11,24,0.35)] p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Activity size={16} className="text-emerald-400" />
                <h3 className="text-xs font-black uppercase tracking-widest text-white">
                  Cara a Cara en Competición
                </h3>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-[9px] font-black uppercase tracking-wider text-emerald-300">
                <Zap size={10} /> Sincronizado con Partidos
              </span>
            </div>

            <div className="space-y-4 my-4 flex-1 flex flex-col justify-center">
              <StatRow
                label="Estado de Forma"
                val1={stats1.form}
                val2={stats2.form}
                suffix="/10"
                isHigherBetter={true}
              />
              <StatRow
                label="Minutos Jugados"
                val1={stats1.minutes}
                val2={stats2.minutes}
                suffix=" min"
                isHigherBetter={true}
              />
              <StatRow
                label="Partidos Jugados (Titular)"
                val1={stats1.played}
                val2={stats2.played}
                display1={`${stats1.played} (${stats1.starts} TIT)`}
                display2={`${stats2.played} (${stats2.starts} TIT)`}
                isHigherBetter={true}
              />
              <StatRow
                label="Porterías a Cero"
                val1={stats1.cleanSheets}
                val2={stats2.cleanSheets}
                isHigherBetter={true}
              />
              <StatRow
                label="Goles Encajados"
                val1={stats1.goalsConceded}
                val2={stats2.goalsConceded}
                isHigherBetter={false}
                bothActive={stats1.played > 0 && stats2.played > 0}
              />
              <StatRow
                label="Promedio Goles / Partido"
                val1={stats1.avgGoals}
                val2={stats2.avgGoals}
                display1={stats1.avgGoals.toFixed(2)}
                display2={stats2.avgGoals.toFixed(2)}
                isHigherBetter={false}
                bothActive={stats1.played > 0 && stats2.played > 0}
              />
              <StatRow
                label="Penaltis Parados"
                val1={stats1.penaltiesSaved}
                val2={stats2.penaltiesSaved}
                display1={`${stats1.penaltiesSaved}/${stats1.penaltiesFaced}`}
                display2={`${stats2.penaltiesSaved}/${stats2.penaltiesFaced}`}
                isHigherBetter={true}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className={`py-16 text-center rounded-[2rem] border ${theme.border} ${theme.card}`}>
          <GitCompare className="w-10 h-10 text-slate-400 mx-auto mb-3 opacity-60" />
          <p className="text-xs font-black uppercase tracking-widest text-slate-400">
            Selecciona dos porteros para iniciar la comparativa
          </p>
        </div>
      )}
    </div>
  );
}

const CompareProfileCard = ({ gk, stats, accent = 'sky', selectedId, disabledId, options = [], onChange }) => {
  const isSky = accent === 'sky';

  return (
    <div className={`rounded-[1.75rem] p-5 bg-gradient-to-br from-[#152246] via-[#0f1833] to-[#0a1024] text-white border ${isSky ? 'border-sky-400/35' : 'border-rose-400/35'} shadow-[inset_0_1px_1px_rgba(255,255,255,0.14),0_14px_34px_rgba(7,11,24,0.35)] relative overflow-hidden`}>
      <div className={`pointer-events-none absolute -top-16 -right-16 w-44 h-44 rounded-full blur-3xl ${isSky ? 'bg-sky-500/15' : 'bg-rose-500/15'}`} />

      <div className="flex items-center gap-4 relative z-10">
        {/* Foto Estudio */}
        <div className={`w-18 h-18 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-b from-[#33589e] via-[#223d72] to-[#132347] border ${isSky ? 'border-sky-400/50' : 'border-rose-400/50'} shadow-lg overflow-hidden shrink-0 relative`}>
          {gk ? (
            <img
              src={gk.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${gk.name}`}
              alt={gk.name}
              className="w-full h-full object-cover"
              style={{ objectPosition: 'center 15%' }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-400">
              <User size={28} />
            </div>
          )}
          {gk?.number && (
            <span className="absolute bottom-0 right-0 bg-[#0a1024]/90 text-[10px] font-black px-1.5 py-0.5 rounded-tl-lg border-t border-l border-white/15 text-white">
              #{gk.number}
            </span>
          )}
        </div>

        {/* Selector + Info */}
        <div className="flex-1 min-w-0">
          <span className={`text-[9px] font-black uppercase tracking-[0.2em] block mb-1 ${isSky ? 'text-sky-300' : 'text-rose-300'}`}>
            {isSky ? 'Portero A' : 'Portero B'}
          </span>

          <div className="relative">
            <select
              value={selectedId}
              onChange={(e) => onChange(e.target.value)}
              className={`w-full appearance-none bg-white/[0.08] hover:bg-white/[0.12] border ${isSky ? 'border-sky-400/30 focus:border-sky-400' : 'border-rose-400/30 focus:border-rose-400'} rounded-xl pl-3.5 pr-9 py-2.5 text-sm font-extrabold text-white outline-none cursor-pointer transition-colors truncate`}
            >
              <option value="" className="text-slate-900">Seleccionar portero...</option>
              {options.map(g => (
                <option key={g.id} value={g.id} disabled={g.id === disabledId} className="text-slate-900">
                  {g.name} ({g.team || 'Atleti'})
                </option>
              ))}
            </select>
            <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none" />
          </div>

          {gk && (
            <div className="flex flex-wrap items-center gap-2 mt-2.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold text-slate-200">
                <img src={ESCUDO_ATM_URL} alt="" className="w-3 h-3 object-contain" />
                {gk.team || 'Academia'}
              </span>
              <span className="text-[10px] font-semibold text-slate-400">
                Convocado: {stats.callUps} · Pie {gk.foot || 'Derecho'}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const StatRow = ({ label, val1, val2, display1, display2, suffix = '', isHigherBetter = true, bothActive = true }) => {
  const n1 = parseFloat(val1) || 0;
  const n2 = parseFloat(val2) || 0;
  const isTie = n1 === n2 || !bothActive;
  const gk1Wins = !isTie && (isHigherBetter ? n1 > n2 : n1 < n2);
  const gk2Wins = !isTie && (isHigherBetter ? n2 > n1 : n2 < n1);

  const total = n1 + n2;
  const pct1 = total > 0 ? Math.round((n1 / total) * 100) : 50;
  const pct2 = total > 0 ? 100 - pct1 : 50;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className={`font-black tabular-nums px-2 py-0.5 rounded-md ${
          gk1Wins ? 'bg-sky-500/20 text-sky-300 border border-sky-400/30' : 'text-slate-300'
        }`}>
          {display1 !== undefined ? display1 : `${val1}${suffix}`}
        </span>

        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 text-center px-2">
          {label}
        </span>

        <span className={`font-black tabular-nums px-2 py-0.5 rounded-md ${
          gk2Wins ? 'bg-rose-500/20 text-rose-300 border border-rose-400/30' : 'text-slate-300'
        }`}>
          {display2 !== undefined ? display2 : `${val2}${suffix}`}
        </span>
      </div>

      {/* Barra Dual Enfrentada */}
      <div className="h-2 w-full rounded-full bg-white/[0.06] overflow-hidden flex gap-0.5 p-0.5 border border-white/10">
        <div
          className={`h-full rounded-l-full transition-all duration-500 ${total === 0 ? 'bg-slate-600/40' : gk1Wins ? 'bg-sky-400 shadow-[0_0_8px_#38bdf8]' : 'bg-sky-500/45'}`}
          style={{ width: `${pct1}%` }}
        />
        <div
          className={`h-full rounded-r-full transition-all duration-500 ${total === 0 ? 'bg-slate-600/40' : gk2Wins ? 'bg-rose-500 shadow-[0_0_8px_#f43f5e]' : 'bg-rose-500/45'}`}
          style={{ width: `${pct2}%` }}
        />
      </div>
    </div>
  );
};

// ==========================================
// DIRECTORIO DE RIVALES VISION OS (CLUB MATRIZ + ESCUDO ÚNICO)
// ==========================================
function ModuleRivales({ rivals = [], matches = [], allMatches = [], role, onNew, onEdit, onDelete, onUnify, theme, darkMode, isDataLoading }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [teamFilter, setTeamFilter] = useState('Todos');

  const normalizeStr = (str) => (str || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const todayStr = new Date().toISOString().split('T')[0];

  // Detectar si existen clubes repetidos o con letra incrustada pendientes de limpiar
  const pendingCleanCount = useMemo(() => {
    const seenKeys = new Map();
    let count = 0;
    rivals.forEach(r => {
      const { baseName, letter } = parseClubAndLetter(r.name, r.category);
      const key = normalizeClubKey(baseName || r.name);
      if (seenKeys.has(key)) {
        count += 1;
      } else {
        seenKeys.set(key, true);
        if (letter || r.category) count += 1;
      }
    });
    return count;
  }, [rivals]);

  const filteredRivals = useMemo(() => {
    return rivals.filter(r => {
      const matchesSearch = !searchTerm.trim() || normalizeStr(`${r.name} ${r.category || ''}`).includes(normalizeStr(searchTerm));
      if (!matchesSearch) return false;

      if (teamFilter === 'Todos') return true;
      return matches.some(m => m.rivalId === r.id && normalizeStr(m.myTeam) === normalizeStr(teamFilter));
    }).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [rivals, matches, searchTerm, teamFilter]);

  if (isDataLoading) return <div className="grid grid-cols-2 md:grid-cols-4 gap-5"><SkeletonCard/><SkeletonCard/><SkeletonCard/><SkeletonCard/></div>;

  return (
    <div className="space-y-6">
      {/* CABECERA VISION OS CON BUSCADOR, BOTÓN UNIFICAR Y AÑADIR CLUB */}
      <div className="rounded-[1.75rem] p-5 sm:p-6 bg-gradient-to-r from-[#142042] via-[#101936] to-[#1a1635] text-white border border-white/15 shadow-[0_15px_35px_rgba(10,16,41,0.25)] flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-white flex items-center gap-2">
            <Swords size={18} className="text-red-400" /> Directorio de Clubes · Escudo Único
          </h2>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mt-1">
            Un solo club por escudo · La letra (A, B, C...) se asigna en cada partido · {rivals.length} clubes
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          {/* Buscador Cristal */}
          <div className="relative flex-1 sm:w-56">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar club..."
              className="w-full bg-white/10 border border-white/15 focus:border-sky-400/60 rounded-full pl-9 pr-4 py-2 text-xs font-semibold text-white placeholder-slate-400 outline-none backdrop-blur-md transition-colors"
            />
          </div>

          {/* Botón Unificar Duplicados / Limpiar Letras */}
          {role !== 'staff' && onUnify && pendingCleanCount > 0 && (
            <button
              type="button"
              onClick={onUnify}
              className="flex items-center justify-center gap-1.5 bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 text-amber-200 px-3.5 py-2 rounded-full font-black text-[10px] uppercase tracking-wider transition-all shrink-0"
              title="Fusionar clubes repetidos y mover letras A/B/C a sus partidos"
            >
              <Zap size={13} className="text-amber-300" /> Unificar Clubes ({pendingCleanCount})
            </button>
          )}

          {role !== 'staff' && (
            <button
              onClick={onNew}
              className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white px-4 py-2 rounded-full font-black text-[11px] uppercase tracking-wider transition-all shadow-lg shadow-red-600/25 shrink-0"
            >
              <Plus size={14} /> Añadir Club
            </button>
          )}
        </div>
      </div>

      {/* FILTRO RÁPIDO POR CATEGORÍA DE ENFRENTAMIENTO */}
      <div className="flex flex-wrap items-center gap-2">
        {['Todos', ...TEAMS_LIST].map(cat => (
          <button
            key={cat}
            type="button"
            onClick={() => setTeamFilter(cat)}
            className={`px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-full transition-all border ${
              teamFilter === cat
                ? 'bg-[#142042] dark:bg-sky-500 text-white border-blue-400/40 shadow-md'
                : 'bg-white/80 dark:bg-slate-800/70 backdrop-blur-md border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:text-blue-950 dark:hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* GRID COMPACTO VISION OS DE CLUBES */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
        {filteredRivals.map(rival => {
          const rivalMatches = matches.filter(m => m.rivalId === rival.id);
          const nextVs = [...rivalMatches].filter(m => !isMatchPlayed(m, todayStr)).sort((a, b) => new Date(a.date) - new Date(b.date))[0];
          const lastVs = [...rivalMatches].filter(m => isMatchPlayed(m, todayStr)).sort((a, b) => new Date(b.date) - new Date(a.date))[0];

          const { baseName, letter: embeddedLetter } = parseClubAndLetter(rival.name, rival.category);

          // Recopilar automáticamente todas las letras (A, B, C...) contra las que hemos jugado de este club
          const lettersSet = new Set();
          if (embeddedLetter) lettersSet.add(embeddedLetter);
          (allMatches.length ? allMatches : matches)
            .filter(m => m.rivalId === rival.id)
            .forEach(m => {
              if (m.rivalLetter && m.rivalLetter !== 'NONE') {
                lettersSet.add(String(m.rivalLetter).trim().toUpperCase());
              }
            });
          const lettersPlayed = Array.from(lettersSet).sort();

          const nextLetter = nextVs?.rivalLetter && nextVs.rivalLetter !== 'NONE' ? `'${nextVs.rivalLetter}'` : (embeddedLetter ? `'${embeddedLetter}'` : '');
          const lastLetter = lastVs?.rivalLetter && lastVs.rivalLetter !== 'NONE' ? `'${lastVs.rivalLetter}'` : (embeddedLetter ? `'${embeddedLetter}'` : '');

          return (
            <div
              key={rival.id}
              className="rounded-[1.75rem] bg-gradient-to-br from-[#152246] via-[#0f1833] to-[#0a1024] text-white border border-blue-400/20 hover:border-sky-400/50 shadow-[inset_0_1px_1px_rgba(255,255,255,0.14),0_14px_30px_rgba(7,11,24,0.32)] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between overflow-hidden relative group"
            >
              {/* Barra Superior: Equipos enfrentados + Botones Edición */}
              <div className="px-3.5 pt-3.5 flex items-center justify-between gap-1 relative z-10">
                <div className="flex flex-wrap items-center gap-1 min-w-0">
                  {lettersPlayed.length > 0 ? (
                    lettersPlayed.slice(0, 3).map(ltr => (
                      <span key={ltr} className="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-[9px] font-black uppercase tracking-wider text-sky-300">
                        Eq. {ltr}
                      </span>
                    ))
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[9px] font-bold uppercase tracking-widest text-slate-400">
                      Club
                    </span>
                  )}
                </div>

                {role !== 'staff' && (
                  <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity shrink-0">
                    <button
                      onClick={() => onEdit(rival)}
                      className="w-6 h-6 rounded-full bg-white/8 hover:bg-sky-500/30 border border-white/15 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
                      title="Editar club"
                    >
                      <Edit2 size={11} />
                    </button>
                    <button
                      onClick={() => onDelete(rival.id)}
                      className="w-6 h-6 rounded-full bg-white/8 hover:bg-red-500/35 border border-white/15 text-slate-300 hover:text-red-200 flex items-center justify-center transition-colors"
                      title="Eliminar club"
                    >
                      <X size={12} />
                    </button>
                  </div>
                )}
              </div>

              {/* Pedestal Perla VisionOS para el Escudo */}
              <div className="px-4 py-5 flex flex-col items-center text-center relative z-10 flex-1 justify-center">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-b from-white via-slate-100 to-slate-200/95 border border-white/90 ring-4 ring-white/[0.07] flex items-center justify-center p-3 shadow-[0_10px_24px_rgba(0,0,0,0.35),inset_0_1px_1px_#ffffff] group-hover:scale-105 transition-transform duration-300">
                  {rival.shieldUrl ? (
                    <img src={rival.shieldUrl} alt={baseName || rival.name} className="w-full h-full object-contain drop-shadow-[0_2px_5px_rgba(15,23,42,0.28)]" />
                  ) : (
                    <Swords className="w-9 h-9 text-slate-500" />
                  )}
                </div>

                <h3 className="mt-3.5 font-extrabold text-xs sm:text-sm uppercase tracking-tight text-white leading-snug line-clamp-2" title={baseName || rival.name}>
                  {baseName || rival.name}
                </h3>
              </div>

              {/* Pie Automático con Contexto de Enfrentamiento */}
              <div className="px-3.5 py-2.5 bg-black/25 border-t border-white/10 flex items-center justify-center text-center relative z-10">
                {nextVs ? (
                  <span className="text-[9px] font-black uppercase tracking-wider text-sky-300 truncate">
                    Próx: {formatDate(nextVs.date)} {nextLetter && `vs ${nextLetter}`} · {nextVs.myTeam}
                  </span>
                ) : lastVs ? (
                  <span className="text-[9px] font-bold uppercase tracking-wider text-slate-300 truncate">
                    Últ {lastLetter}: {lastVs.goalsMyTeam !== '' && lastVs.goalsMyTeam !== undefined ? `ATM ${lastVs.goalsMyTeam}-${lastVs.goalsRival}` : formatDate(lastVs.date)}
                  </span>
                ) : (
                  <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">
                    Escudo disponible
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {filteredRivals.length === 0 && (
          <div className={`col-span-full text-center py-16 rounded-[2rem] border ${theme.border} ${theme.card}`}>
            <Swords className="w-10 h-10 text-slate-400 mx-auto mb-3 opacity-60" />
            <p className="text-xs font-black uppercase tracking-widest text-slate-400">
              No se encontraron clubes con este filtro
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// MÓDULO DE AJUSTES Y USUARIOS VISION OS
// ==========================================
function ModuleAjustes({ users, currentUserData, role, onNewUser, onEditUser, onSaveProfile, onBackup, theme, darkMode }) {
  const [profileData, setProfileData] = useState(currentUserData);
  useEffect(() => {
    setProfileData(currentUserData);
  }, [currentUserData?.id]);

  const handleImageUpload = useImageUploader((base64) => setProfileData(prev => ({ ...prev, photoUrl: base64 })));
  const glassInput = "w-full bg-white/[0.07] hover:bg-white/[0.1] focus:bg-white/[0.12] border border-white/15 focus:border-sky-400 rounded-2xl px-4 py-3 text-sm font-semibold text-white placeholder-slate-400 outline-none transition-all";

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      {/* CABECERA VISION OS */}
      <div className="rounded-[1.75rem] p-5 sm:p-6 bg-gradient-to-r from-[#142042] via-[#101936] to-[#1a1635] text-white border border-white/15 shadow-[0_15px_35px_rgba(10,16,41,0.25)] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-white flex items-center gap-2">
            <Settings size={18} className="text-sky-400" /> Centro de Configuración · Perfil y Accesos
          </h2>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mt-1">
            Credenciales personales, seguridad y administración · Atlético de Madrid
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="px-3.5 py-1.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-[10px] font-black uppercase tracking-widest text-sky-300">
            Rol: {role === 'admin' ? 'Administrador' : role === 'staff' ? 'Cuerpo Técnico' : 'Entrenador'}
          </span>
          {role === 'admin' && (
            <button
              onClick={onBackup}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[10px] font-black uppercase tracking-wider text-white transition-all"
              title="Descargar copia de seguridad JSON"
            >
              <Download size={13} className="text-emerald-300" /> Backup Rápido
            </button>
          )}
        </div>
      </div>

      {/* TARJETA 1: MI PERFIL (DEEP NAVY GLASS) */}
      <div className="rounded-[2rem] p-6 sm:p-8 bg-gradient-to-br from-[#152246] via-[#0f1833] to-[#0a1024] text-white border border-blue-400/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.14),0_18px_40px_rgba(7,11,24,0.35)] relative overflow-hidden">
        <div className="pointer-events-none absolute -top-20 -right-20 w-60 h-60 rounded-full bg-sky-500/10 blur-3xl" />

        <div className="flex items-center gap-2.5 mb-6 pb-4 border-b border-white/10 relative z-10">
          <div className="w-8 h-8 rounded-xl bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sky-300">
            <User size={16} />
          </div>
          <h3 className="text-xs sm:text-sm font-black uppercase tracking-widest text-white">Mi Perfil Personal</h3>
        </div>

        <div className="flex flex-col md:flex-row gap-8 items-center md:items-start relative z-10">
          {/* Avatar Estudio + Control de Encuadre */}
          <div className="flex flex-col items-center shrink-0">
            <label className="w-32 h-32 rounded-[2rem] bg-gradient-to-b from-[#33589e] via-[#223d72] to-[#132347] border-2 border-sky-300/35 ring-4 ring-white/[0.06] flex items-center justify-center cursor-pointer overflow-hidden relative group shadow-xl">
              {profileData.photoUrl ? (
                <img
                  src={profileData.photoUrl}
                  className="w-full h-full object-cover"
                  style={{ objectPosition: `center ${profileData.photoOffsetY ?? 50}%` }}
                  alt="Perfil"
                />
              ) : (
                <User size={44} className="text-sky-200/70" />
              )}
              <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-xs flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Upload size={22} className="text-white mb-1.5" />
                <span className="text-[9px] text-white font-black uppercase tracking-widest">Cambiar Foto</span>
              </div>
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>

            {profileData.photoUrl && (
              <div className="w-32 mt-4 bg-white/[0.05] border border-white/10 rounded-xl p-2.5">
                <span className="block text-[8px] font-black text-slate-300 uppercase tracking-widest text-center mb-1.5">
                  Ajustar Encuadre
                </span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={profileData.photoOffsetY ?? 50}
                  onChange={(e) => setProfileData({ ...profileData, photoOffsetY: e.target.value })}
                  className="w-full h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-sky-400"
                />
              </div>
            )}
          </div>

          {/* Campos del Perfil */}
          <div className="flex-1 w-full space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-300 mb-1.5 pl-1">Nombre Completo</label>
                <input type="text" value={profileData.name || ''} onChange={e => setProfileData({ ...profileData, name: e.target.value })} className={glassInput} placeholder="Tu nombre" />
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-300 mb-1.5 pl-1">Email</label>
                <input type="email" value={profileData.email || ''} onChange={e => setProfileData({ ...profileData, email: e.target.value })} className={glassInput} placeholder="correo@atleti.com" />
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-300 mb-1.5 pl-1">Usuario de Acceso</label>
                <input type="text" value={profileData.username || ''} onChange={e => setProfileData({ ...profileData, username: e.target.value })} className={glassInput} placeholder="usuario" />
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-300 mb-1.5 pl-1">Nueva Contraseña (Opcional)</label>
                <input type="password" value={profileData.newPassword || ''} onChange={e => setProfileData({ ...profileData, newPassword: e.target.value })} className={glassInput} placeholder="••••••••" />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => { onSaveProfile(profileData); setProfileData({ ...profileData, newPassword: '' }); }}
                className="inline-flex items-center gap-2 px-7 py-3.5 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white text-xs font-black uppercase tracking-widest rounded-2xl transition-all shadow-lg shadow-blue-600/25"
              >
                <CheckCircle2 size={16} /> Guardar Perfil
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* SECCIÓN EXCLUSIVA ADMINISTRADOR */}
      {role === 'admin' && (
        <>
          {/* TARJETA 2: COPIA DE SEGURIDAD BENTO */}
          <div className={`rounded-[2rem] p-6 sm:p-7 border ${theme.border} ${theme.card} flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5`}>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
                <Database size={22} />
              </div>
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-blue-950 dark:text-white">
                  Copia de Seguridad Integral (JSON)
                </h3>
                <p className={`text-xs font-medium ${theme.textMuted} mt-1 max-w-xl`}>
                  Descarga una instantánea completa con todos los porteros, partidos, clubes rivales, informes y usuarios registrados.
                </p>
              </div>
            </div>

            <button
              onClick={onBackup}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#142042] hover:bg-blue-900 dark:bg-sky-500 dark:hover:bg-sky-400 text-white px-6 py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider transition-all shadow-md shrink-0"
            >
              <Download size={16} /> Exportar Backup
            </button>
          </div>

          {/* TARJETA 3: DIRECTORIO DE USUARIOS DEL SISTEMA */}
          <div className="rounded-[2rem] p-6 sm:p-8 bg-gradient-to-br from-[#152246] via-[#0f1833] to-[#0a1024] text-white border border-blue-400/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.14),0_18px_40px_rgba(7,11,24,0.35)]">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 pb-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
                  <Key size={17} />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-black uppercase tracking-widest text-white">
                    Gestión de Usuarios y Permisos
                  </h3>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mt-0.5">
                    {users.length} cuentas registradas en la plataforma
                  </p>
                </div>
              </div>

              <button
                onClick={onNewUser}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white px-5 py-2.5 rounded-full font-black text-[11px] uppercase tracking-wider transition-all shadow-lg shadow-red-600/25"
              >
                <Plus size={14} /> Nuevo Usuario
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {users.map(u => {
                const roleBadge = u.role === 'admin'
                  ? { label: 'Administrador', cls: 'bg-red-500/20 text-red-300 border-red-400/30' }
                  : u.role === 'staff'
                    ? { label: 'Cuerpo Técnico', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30' }
                    : { label: 'Entrenador', cls: 'bg-sky-500/20 text-sky-300 border-sky-400/30' };

                return (
                  <div
                    key={u.id}
                    className="p-4 rounded-2xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 transition-all flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img
                        src={u.photoUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${u.name}`}
                        className="w-12 h-12 rounded-2xl bg-slate-800 border border-white/15 object-cover shrink-0"
                        style={{ objectPosition: `center ${u.photoOffsetY ?? 50}%` }}
                        alt=""
                      />
                      <div className="min-w-0">
                        <div className="font-extrabold text-sm text-white truncate">
                          {u.name || 'Sin Nombre'}
                        </div>
                        <div className="text-[11px] font-medium text-slate-400 truncate">
                          {u.username || u.email}
                        </div>
                        <span className={`inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${roleBadge.cls}`}>
                          {roleBadge.label}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => onEditUser(u)}
                      className="w-9 h-9 rounded-full bg-white/10 hover:bg-sky-500/30 border border-white/15 text-slate-200 hover:text-white flex items-center justify-center transition-colors shrink-0"
                      title="Editar usuario"
                    >
                      <Edit2 size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// --- VISTA DETALLADA DEL PORTERO (DASHBOARD VISION OS) ---
function DashboardView({ gk, allGks, matches, rivals, theme, darkMode, onEditTechDec, onEditStats, onEditMatchPlan, activeSeason, isDataLoading, exportTrigger, resetExportTrigger, showNotification, role }) {
  
  useEffect(() => {
    if (exportTrigger > 0) {
      exportarPDFVectorial(gk, matches, rivals, activeSeason, showNotification, darkMode).finally(() => {
        if (resetExportTrigger) resetExportTrigger();
      });
    }
  }, [exportTrigger]);

  if (isDataLoading) return <div className="space-y-6"><SkeletonCard/><SkeletonCard/></div>;
  if (!gk) return null;

  const todayStr = getLocalTodayStr();
  const gkMatches = matches.filter(m => m.goalkeeperIds?.includes(gk.id)).sort((a, b) => new Date(a.date) - new Date(b.date));
  const nextMatch = gkMatches.filter(m => !isMatchPlayed(m, todayStr))[0];
  const nextMatchRival = nextMatch ? rivals.find(r => r.id === nextMatch.rivalId) : null;
  const enlaceRFFM = (nextMatch && typeof ENLACES_RFFM !== 'undefined') ? ENLACES_RFFM[nextMatch.myTeam] : null;
  const convocadosNext = nextMatch ? (allGks && allGks.length ? allGks : [gk]).filter(g => nextMatch.goalkeeperIds?.includes(g.id)) : [];

  const getGkState = (formScore) => {
    if (formScore >= 8.0) return { text: 'EN FORMA', dot: 'bg-emerald-400 shadow-[0_0_12px_#34d399]', pill: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30', color: 'text-emerald-500 dark:text-emerald-400' };
    if (formScore >= 5.0) return { text: 'REGULAR', dot: 'bg-amber-400 shadow-[0_0_12px_#fbbf24]', pill: 'bg-amber-500/15 text-amber-300 border-amber-400/30', color: 'text-amber-500 dark:text-amber-400' };
    return { text: 'BAJO', dot: 'bg-red-500 shadow-[0_0_12px_#ef4444]', pill: 'bg-red-500/15 text-red-300 border-red-400/30', color: 'text-red-500 dark:text-red-400' };
  };
  const gkState = getGkState(gk.form || 5);

  const getTrend = (perfData) => {
    if (!perfData || perfData.length < 2) return { text: 'ESTABLE →', color: 'text-slate-500 dark:text-slate-300', bg: 'bg-slate-500/10 border border-slate-400/20' };
    const last = perfData[perfData.length - 1].goals;
    const prev = perfData[perfData.length - 2].goals;
    if (last < prev) return { text: 'EN MEJORA ↗', color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500/10 border border-emerald-500/25' };
    if (last > prev) return { text: 'EN DECLIVE ↘', color: 'text-red-600 dark:text-red-400', bg: 'bg-red-500/10 border border-red-500/25' };
    return { text: 'ESTABLE →', color: 'text-sky-600 dark:text-sky-400', bg: 'bg-sky-500/10 border border-sky-500/25' };
  };
  const gkTrend = getTrend(gk.performanceData);

  const recommendation = gk.technicalDecision || { title: 'PENDIENTE', reason: 'Aún no se ha introducido una valoración técnica para este portero.' };

  // --- CÁLCULO 100% AUTOMÁTICO E INSTANTÁNEO DESDE LOS PARTIDOS ---
  const normalizeStr = (str) => (str || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const gkTeamNorm = normalizeStr(gk.team);

  const pastTeamMatches = matches.filter(m => normalizeStr(m.myTeam) === gkTeamNorm && isMatchPlayed(m, todayStr));
  const pastGkMatches = matches.filter(m => m.goalkeeperIds?.includes(gk.id) && isMatchPlayed(m, todayStr));
  const hasDynamicMatches = pastTeamMatches.length > 0 || pastGkMatches.length > 0;

  const getMatchDuration = (teamName) => {
     const t = normalizeStr(teamName);
     if (t.includes('juvenil') || t.includes('aficionado') || t.includes('primer equipo')) return 90;
     if (t.includes('cadete')) return 80;
     if (t.includes('infantil')) return 70;
     if (t.includes('alevin')) return 50; 
     if (t.includes('prebenjamin')) return 40; 
     if (t.includes('benjamin')) return 50; 
     return 90; 
  };
  const minsPerMatch = getMatchDuration(gk.team);

  let dMins = 0, dStarts = 0, dSubs = 0, dGoals = 0, dCleanSheets = 0;
  let dConvocatorias = 0, finalPenaltiesSaved = 0, finalPenaltiesFaced = 0;

  pastGkMatches.forEach(m => {
      dConvocatorias += 1;
      const minsJugados = parseInt(m.gkMinutes?.[gk.id]);
      
      if (!isNaN(minsJugados) && minsJugados > 0) {
          dMins += minsJugados;
          const isTitular = m.gkStarter?.[gk.id] === true || String(m.gkStarter?.[gk.id]) === 'true';
          if (isTitular) dStarts += 1; else dSubs += 1;
          
          const golesEncajados = resolveGkGoalsInMatch(m, gk.id);

          dGoals += golesEncajados;
          if (golesEncajados === 0) dCleanSheets += 1; 

          const penSaved = parseInt(m.gkPenaltiesSaved?.[gk.id]);
          const penFaced = parseInt(m.gkPenaltiesFaced?.[gk.id]);
          if (!isNaN(penSaved)) finalPenaltiesSaved += penSaved;
          if (!isNaN(penFaced)) finalPenaltiesFaced += penFaced;
      }
  });

  const finalTeamMatches = hasDynamicMatches ? pastTeamMatches.length : (parseInt(gk.stats?.teamMatches) || 0);
  const finalTeamMinutes = hasDynamicMatches ? (finalTeamMatches * minsPerMatch) : (parseInt(gk.stats?.teamMinutes) || 0);
  
  const finalMinutes = hasDynamicMatches ? dMins : (parseInt(gk.stats?.minutes) || 0);
  const finalStarts = hasDynamicMatches ? dStarts : (parseInt(gk.stats?.starts) || 0);
  const finalSubs = hasDynamicMatches ? dSubs : (parseInt(gk.stats?.subs) || 0);
  const finalGoals = hasDynamicMatches ? dGoals : (parseInt(gk.stats?.goalsConceded) || 0);
  const finalCleanSheets = hasDynamicMatches ? dCleanSheets : (parseInt(gk.stats?.cleanSheets) || 0);
  const finalConvocatorias = hasDynamicMatches ? dConvocatorias : (parseInt(gk.stats?.calledUpMatches) || 0);

  const finalPlayedMatches = finalStarts + finalSubs;
  const safeTeamMatches = finalTeamMatches > 0 ? finalTeamMatches : 1;
  const safeTeamMinutes = finalTeamMinutes > 0 ? finalTeamMinutes : 1;
  const safePlayedMatches = finalPlayedMatches > 0 ? finalPlayedMatches : 1;

  const minsPercent = Math.min(100, Math.round((finalMinutes / safeTeamMinutes) * 100));
  const startsPercent = Math.min(100, Math.round((finalStarts / safeTeamMatches) * 100));
  const subsPercent = Math.min(100, Math.round((finalSubs / safeTeamMatches) * 100));
  const goalsPercent = finalPlayedMatches > 0 ? Math.min(100, Math.round((finalGoals / safePlayedMatches) * 50)) : 0;
  const cleanSheetsPercent = finalPlayedMatches > 0 ? Math.min(100, Math.round((finalCleanSheets / safePlayedMatches) * 100)) : 0;
  const penaltiesPercent = finalPenaltiesFaced > 0 ? Math.round((finalPenaltiesSaved / finalPenaltiesFaced) * 100) : 0;

  // Estado en el último partido
  const lastPlayedMatch = [...pastGkMatches].sort((a, b) => new Date(b.date) - new Date(a.date))[0];
  let lastMatchCond = null;
  if (lastPlayedMatch) {
      const isTit = lastPlayedMatch.gkStarter?.[gk.id] === true || String(lastPlayedMatch.gkStarter?.[gk.id]) === 'true';
      const mins = parseInt(lastPlayedMatch.gkMinutes?.[gk.id]) || 0;
      if (mins === 0) lastMatchCond = 'NO JUGÓ';
      else lastMatchCond = isTit ? 'TITULAR' : 'SUPLENTE';
  }

  // Edad y nacionalidad
  const parsedBirth = parseInt(gk.birthYear);
  const computedAge = (!isNaN(parsedBirth) && parsedBirth > 1950)
    ? (new Date().getFullYear() - parsedBirth)
    : (gk.age || null);
  const natLower = normalizeStr(gk.nationality);
  const isSpain = !natLower || natLower.includes('espan');

  return (
    <div className="flex flex-col gap-6 relative">
      {/* FILA SUPERIOR HERO: PERFIL VISION OS + PRÓXIMO PARTIDO */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 print:grid-cols-12">
        
        {/* 1. TARJETA DE IDENTIDAD DEL PORTERO (DEEP NAVY GLASS) */}
        <div className="xl:col-span-5 rounded-[2rem] bg-gradient-to-br from-[#152246] via-[#0f1833] to-[#0a1024] text-white border border-blue-400/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.15),0_20px_45px_rgba(7,11,24,0.35)] p-6 sm:p-7 relative overflow-hidden flex flex-col justify-between">
          <div className="pointer-events-none absolute -top-20 -right-16 w-56 h-56 rounded-full bg-sky-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-16 w-56 h-56 rounded-full bg-red-600/10 blur-3xl" />
          <span className="pointer-events-none select-none absolute right-5 top-3 text-8xl font-black italic text-white/[0.04]">
            {gk.number}
          </span>

          {/* Cabecera Foto + Identidad */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 relative z-10">
            <div className="w-28 h-32 sm:w-32 sm:h-36 rounded-2xl bg-gradient-to-b from-[#33589e] via-[#223d72] to-[#132347] border border-sky-300/35 shadow-[0_12px_28px_rgba(0,0,0,0.45)] overflow-hidden shrink-0 relative">
              <img
                src={gk.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${gk.name}`}
                alt={gk.name}
                className="w-full h-full object-cover"
                style={{ objectPosition: 'center 15%' }}
                crossOrigin="anonymous"
              />
              {gk.number && (
                <span className="absolute bottom-0 right-0 bg-[#0a1024]/90 backdrop-blur-md text-xs font-black text-sky-300 px-2.5 py-1 rounded-tl-xl border-t border-l border-white/15">
                  #{gk.number}
                </span>
              )}
            </div>

            <div className="flex-1 min-w-0 text-center sm:text-left">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-sky-300/90 mb-1">
                <img src={ESCUDO_ATM_URL} alt="" className="w-3.5 h-3.5 object-contain" />
                Ficha Oficial
              </span>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white leading-tight break-words">
                {gk.name}
              </h2>

              <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap text-xs text-slate-200 font-medium mt-1.5">
                <NationalityFlag nationality={gk.nationality} />
                <span>Portero{computedAge ? ` · ${computedAge} años` : ''}</span>
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/20 border border-red-400/30 text-[11px] font-bold text-red-200">
                  {gk.team || 'Atlético de Madrid'}
                </span>
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-slate-200">
                  {gk.league || 'Competición'}{gk.group ? ` · ${gk.group}` : ''}
                </span>
              </div>
            </div>
          </div>

          {/* Atributos Físicos / Técnicos en Cristal */}
          <div className="grid grid-cols-2 gap-3 my-5 relative z-10">
            <div className="p-3 rounded-2xl bg-white/[0.05] border border-white/10 backdrop-blur-md">
              <span className="block text-[9px] font-black uppercase tracking-widest text-slate-400">Pie Dominante</span>
              <span className="block text-sm font-bold text-white mt-0.5">{gk.foot || 'Derecho'}</span>
            </div>
            <div className="p-3 rounded-2xl bg-white/[0.05] border border-white/10 backdrop-blur-md">
              <span className="block text-[9px] font-black uppercase tracking-widest text-slate-400">Mano Dominante</span>
              <span className="block text-sm font-bold text-white mt-0.5">{gk.hand || 'Derecha'}</span>
            </div>
          </div>

          {/* Barra Inferior: Forma + Último Partido */}
          <div className="p-4 rounded-2xl bg-white/[0.07] border border-white/15 backdrop-blur-xl flex flex-wrap items-center justify-between gap-3 relative z-10">
            <div className="flex items-center gap-3">
              <div>
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Forma Actual</p>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-3xl font-black text-sky-400 leading-none">{gk.form || '5.0'}</span>
                  <span className="text-xs font-bold text-slate-400">/10</span>
                </div>
              </div>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${gkState.pill}`}>
                <span className={`w-2 h-2 rounded-full ${gkState.dot}`} />
                {gkState.text}
              </span>
            </div>

            <div className="flex flex-col items-end gap-1.5">
              {gk.lastMatches && gk.lastMatches.length > 0 && (
                <div className="flex gap-1.5">
                  {gk.lastMatches.map((m, i) => (
                    <div key={i} className={`w-3 h-3 rounded-full ${m === 'W' ? 'bg-emerald-400' : m === 'D' ? 'bg-sky-400' : 'bg-red-400'}`} />
                  ))}
                </div>
              )}
              {lastMatchCond && (
                <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-lg border ${
                  lastMatchCond === 'TITULAR'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                    : lastMatchCond === 'SUPLENTE'
                      ? 'bg-amber-500/20 text-amber-300 border-amber-400/30'
                      : 'bg-white/10 text-slate-300 border-white/15'
                }`}>
                  Últ. Partido: {lastMatchCond}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 2. WIDGET DE PRÓXIMO PARTIDO (VISION OS MATCHDAY GLASS) */}
        <div className="xl:col-span-7 h-full">
          {nextMatch ? (
            <div className="h-full rounded-[2rem] bg-gradient-to-br from-[#1d3168] via-[#15244d] to-[#0e1938] text-white border border-sky-300/25 shadow-[inset_0_1px_1px_rgba(255,255,255,0.18),0_20px_45px_rgba(7,11,24,0.35)] overflow-hidden flex flex-col justify-between relative">
              <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-80 h-40 bg-sky-400/15 blur-3xl" />

              {/* Cabecera Competición */}
              <div className="bg-white/[0.05] border-b border-white/10 px-5 py-3.5 flex flex-wrap items-center justify-center gap-2 relative z-10">
                <span className="text-[10px] sm:text-xs font-black uppercase tracking-[0.15em] text-sky-300 text-center">
                  {nextMatch.league || 'Competición por definir'} {nextMatch.group && `· ${nextMatch.group}`} {nextMatch.matchday && `· JORNADA ${nextMatch.matchday}`}
                </span>
                <span className="bg-white/10 border border-white/15 text-slate-200 text-[9px] px-2.5 py-0.5 rounded-full font-black uppercase">
                  {nextMatch.season || activeSeason}
                </span>
                {enlaceRFFM && enlaceRFFM !== "" && !enlaceRFFM.includes("AQUI_URL") && (
                  <a
                    href={enlaceRFFM}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-amber-400/20 hover:bg-amber-400/35 border border-amber-400/40 p-1.5 rounded-full transition-colors flex items-center justify-center"
                    title="Ver clasificación en RFFM"
                  >
                    <Trophy size={13} className="text-amber-300" />
                  </a>
                )}
              </div>

              {/* Cuerpo Central Enfrentamiento */}
              <div className="px-6 py-6 flex-1 flex flex-col justify-center relative z-10">
                <div className="flex flex-col items-center mb-5">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 text-[11px] font-black uppercase tracking-wider">
                    <MapPin size={13} />
                    <span className="truncate max-w-[230px]">{nextMatch.field || 'Campo por definir'}</span>
                  </div>
                  <span className="text-xs font-bold text-slate-200 mt-1.5 tracking-wider">{formatDate(nextMatch.date)}</span>
                </div>

                <div className="flex items-center justify-between gap-4 sm:px-6">
                  {/* Escudo Atleti con Medallón Perla */}
                  <div className="flex flex-col items-center flex-1">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-[1.5rem] bg-gradient-to-b from-white via-slate-100 to-slate-200/95 p-3 border border-white/90 ring-4 ring-white/[0.08] shadow-[0_10px_25px_rgba(0,0,0,0.4)] flex items-center justify-center">
                      <img src={ESCUDO_ATM_URL} alt="Atleti" className="w-full h-full object-contain drop-shadow-[0_2px_5px_rgba(15,23,42,0.25)]" />
                    </div>
                    <span className="font-black text-[11px] sm:text-xs text-white uppercase text-center mt-3 tracking-wide">
                      {nextMatch.myTeam || 'Atleti'}
                    </span>
                  </div>

                  {/* Hora / Marcador Cristal */}
                  <div className="flex flex-col items-center px-2">
                    <div className="px-5 py-3 sm:px-7 sm:py-3.5 rounded-2xl bg-white/[0.12] border border-white/20 backdrop-blur-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.28)]">
                      <span className="text-2xl sm:text-3xl font-black text-white tracking-widest">
                        {nextMatch.time || '--:--'}
                      </span>
                    </div>
                    <span className="text-[9px] font-black uppercase tracking-[0.25em] text-sky-200/80 mt-2">Hora</span>
                  </div>

                  {/* Escudo Rival con Medallón Perla */}
                  <div className="flex flex-col items-center flex-1">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-[1.5rem] bg-gradient-to-b from-white via-slate-100 to-slate-200/95 p-3 border border-white/90 ring-4 ring-white/[0.08] shadow-[0_10px_25px_rgba(0,0,0,0.4)] flex items-center justify-center">
                      {nextMatchRival?.shieldUrl ? (
                        <img src={nextMatchRival.shieldUrl} alt="Rival" className="w-full h-full object-contain drop-shadow-[0_2px_5px_rgba(15,23,42,0.28)]" />
                      ) : (
                        <Swords className="w-10 h-10 text-slate-500" />
                      )}
                    </div>
                    <span className="font-black text-[11px] sm:text-xs text-white uppercase text-center mt-3 tracking-wide max-w-[140px]">
                      {getMatchRivalName(nextMatchRival, nextMatch)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Footer Convocatoria y Racha */}
              <div className="bg-black/25 border-t border-white/10 px-6 py-4 flex flex-wrap items-center justify-between gap-4 relative z-10">
                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">Convocatoria</span>
                  <div className="flex -space-x-2.5">
                    {convocadosNext.map(convGk => (
                      <img
                        key={convGk.id}
                        src={convGk.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${convGk.name}`}
                        title={convGk.name}
                        className={`w-9 h-9 rounded-full object-cover border-2 ${convGk.id === gk.id ? 'border-sky-400 ring-2 ring-sky-400/30' : 'border-slate-800'} bg-slate-800`}
                        style={{ objectPosition: 'center 15%' }}
                        alt=""
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">Racha Rival</span>
                  <StreakDisplay streak={nextMatch.streak} />
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[320px] rounded-[2rem] bg-gradient-to-br from-[#1d3168] via-[#15244d] to-[#0e1938] text-white border border-sky-300/25 shadow-[0_20px_45px_rgba(7,11,24,0.3)] p-8 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center mb-4">
                <CalendarDays size={32} className="text-sky-300" />
              </div>
              <p className="text-sm font-black uppercase tracking-widest text-white">Sin partidos inminentes</p>
              <p className="text-xs text-slate-300 mt-1.5 max-w-xs">Este portero no figura en ninguna convocatoria futura por ahora.</p>
            </div>
          )}
        </div>
      </div>

      {/* SECCIÓN ESTADÍSTICAS BENTO VISION OS */}
      <div className="space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-3 px-1">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-600/10 dark:bg-sky-500/15 border border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-sky-400">
              <Activity size={16} />
            </div>
            <h3 className="text-sm font-black uppercase tracking-widest text-blue-950 dark:text-white">
              Estadísticas Temporada {activeSeason}
            </h3>
          </div>

          {role !== 'staff' && (
            <div className="flex items-center gap-2.5">
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 text-[10px] font-black uppercase tracking-wider rounded-full">
                <Zap size={12} /> Calculado del Calendario
              </span>
              <button
                onClick={onEditStats}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/85 dark:bg-slate-800/85 backdrop-blur-md border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-blue-950 hover:text-white dark:hover:bg-sky-500 transition-all shadow-sm text-[10px] font-black uppercase tracking-wider no-print"
                title="Editar Estado de Forma"
              >
                <Edit2 size={12} /> Editar Forma
              </button>
            </div>
          )}
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 print:grid-cols-4">
          <StatCard title="Minutos Jugados" value={finalMinutes} subtitle="min. jugados" color="stroke-sky-500" percent={minsPercent} showPercentInside={true} theme={theme} darkMode={darkMode} />
          <StatCard title="Partidos Titular" value={finalStarts} subtitle={`${finalStarts} de ${finalTeamMatches} partidos`} color="stroke-indigo-500" percent={startsPercent} showPercentInside={true} theme={theme} darkMode={darkMode} />
          <StatCard title="Partidos Suplente" value={finalSubs} subtitle={`${finalSubs} de ${finalTeamMatches} partidos`} color="stroke-violet-500" percent={subsPercent} showPercentInside={true} theme={theme} darkMode={darkMode} />
          <StatCard title="Goles Encajados" value={finalGoals} subtitle={`Promedio: ${finalPlayedMatches ? (finalGoals / finalPlayedMatches).toFixed(2) : '0.00'}`} color="stroke-rose-500" percent={goalsPercent} theme={theme} darkMode={darkMode} />
          <StatCard title="Porterías a Cero" value={finalCleanSheets} subtitle="Ratio clean sheets" color="stroke-emerald-500" percent={cleanSheetsPercent} showPercentInside={true} theme={theme} darkMode={darkMode} />
          <StatCard title="Penaltis Parados" value={finalPenaltiesSaved} subtitle={`de ${finalPenaltiesFaced} penaltis`} color="stroke-cyan-500" percent={penaltiesPercent} showPercentInside={finalPenaltiesFaced > 0} theme={theme} darkMode={darkMode} />
          
          {/* Tarjeta 7: Datos Globales */}
          <div className={`p-5 rounded-[1.75rem] border ${theme.border} ${theme.card} flex flex-col justify-between relative overflow-hidden`}>
            <h4 className={`text-[10px] uppercase tracking-widest font-black ${theme.textMuted} mb-3`}>Datos Globales</h4>
            <div className="space-y-2.5 flex-1 flex flex-col justify-center">
              <div className="flex justify-between items-center border-b border-slate-200/60 dark:border-white/10 pb-2">
                <span className={`text-[10px] font-bold ${theme.textMuted} uppercase`}>Convocatorias</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black text-blue-950 dark:text-white">{finalConvocatorias}/{finalTeamMatches}</span>
                  <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-400">{finalTeamMatches > 0 ? Math.round((finalConvocatorias / finalTeamMatches) * 100) : 0}%</span>
                </div>
              </div>
              <div className="flex justify-between items-center border-b border-slate-200/60 dark:border-white/10 pb-2">
                <span className={`text-[10px] font-bold ${theme.textMuted} uppercase`}>Jugados</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black text-blue-950 dark:text-white">{finalPlayedMatches}/{finalTeamMatches}</span>
                  <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">{finalTeamMatches > 0 ? Math.round((finalPlayedMatches / finalTeamMatches) * 100) : 0}%</span>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className={`text-[10px] font-bold ${theme.textMuted} uppercase`}>Min. Equipo</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black text-blue-950 dark:text-white">{finalMinutes}/{finalTeamMinutes}</span>
                  <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-600 dark:text-violet-400">{finalTeamMinutes > 0 ? Math.round((finalMinutes / finalTeamMinutes) * 100) : 0}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Tarjeta 8: Semáforo de Rendimiento VisionOS */}
          <div className={`p-5 rounded-[1.75rem] border ${theme.border} ${theme.card} flex flex-col justify-center items-center text-center relative overflow-hidden`}>
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-2.5 border ${
              (gk.form || 5) >= 8 ? 'bg-emerald-500/15 border-emerald-500/30' : (gk.form || 5) >= 5 ? 'bg-amber-500/15 border-amber-500/30' : 'bg-red-500/15 border-red-500/30'
            }`}>
              <div className={`w-5 h-5 rounded-full ${gkState.dot}`} />
            </div>
            <span className={`text-xs font-black uppercase tracking-widest ${gkState.color}`}>{gkState.text}</span>
            <span className={`text-[10px] font-semibold ${theme.textMuted} mt-1`}>Valoración {gk.form || '5.0'} / 10</span>
          </div>
        </div>
      </div>

      {/* PLAN DE PARTIDO (PANEL CRISTAL AZUL PROFUNDO VISION OS) */}
      <div className="rounded-[2rem] bg-gradient-to-r from-[#142042] via-[#101936] to-[#171533] text-white border border-blue-400/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.14),0_20px_45px_rgba(10,16,41,0.28)] p-6 sm:p-8 flex flex-col relative overflow-hidden">
        <div className="pointer-events-none absolute -top-20 right-10 w-64 h-64 bg-sky-500/10 rounded-full blur-3xl" />
        
        <div className="flex justify-between items-center mb-6 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sky-300">
              <Target size={18} />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-black uppercase tracking-widest text-white">Plan de Partido</h3>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Directrices tácticas individuales</p>
            </div>
          </div>
          {role !== 'staff' && (
            <button
              onClick={onEditMatchPlan}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white transition-all no-print"
              title="Editar Plan de Partido"
            >
              <Edit2 size={13} /> Editar Plan
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 relative z-10">
          <MatchPlanBox title="Objetivo Defensivo" icon={<Shield size={16} className="text-rose-400"/>} content={gk.matchPlan?.defensive} />
          <MatchPlanBox title="Objetivo Ofensivo" icon={<Swords size={16} className="text-emerald-400"/>} content={gk.matchPlan?.offensive} />
          <MatchPlanBox title="Objetivo Táctico" icon={<GitCompare size={16} className="text-sky-400"/>} content={gk.matchPlan?.tactical} />
          <MatchPlanBox title="Aspectos Claves" icon={<Goal size={16} className="text-amber-400"/>} content={gk.matchPlan?.keyAspects} />
        </div>
      </div>

      {/* GRÁFICOS ANALÍTICOS Y DECISIÓN TÉCNICA */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 print:grid-cols-12 print:break-inside-avoid">
        
        {/* RADAR: HABILIDADES */}
        <div className={`xl:col-span-3 rounded-[2rem] border ${theme.border} ${theme.card} p-6 sm:p-7 flex flex-col items-center justify-center`}>
          <h3 className="text-xs font-black uppercase tracking-widest mb-3 w-full text-center text-blue-950 dark:text-white">Perfil Técnico</h3>
          <div className="w-full h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={gk.skills || DUMMY_GOALKEEPER.skills}>
                <PolarGrid stroke={darkMode ? 'rgba(148,163,184,0.2)' : '#cbd5e1'} />
                <PolarAngleAxis dataKey="subject" tick={{ fill: darkMode ? '#cbd5e1' : '#475569', fontSize: 10, fontWeight: '800' }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                <Radar name={gk.name} dataKey="A" stroke="#0284c7" fill="#38bdf8" fillOpacity={0.35} strokeWidth={2.5} />
                <RechartsTooltip contentStyle={{ backgroundColor: darkMode ? '#0f172a' : '#fff', borderColor: darkMode ? '#334155' : '#e2e8f0', borderRadius: '14px' }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* LÍNEA: EVOLUCIÓN Y TENDENCIA */}
        <div className={`xl:col-span-6 rounded-[2rem] border ${theme.border} ${theme.card} p-6 sm:p-7 flex flex-col`}>
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xs font-black uppercase tracking-widest text-blue-950 dark:text-white">Evolución (Últimos 5)</h3>
            <span className={`text-[10px] font-black px-3.5 py-1 rounded-full ${gkTrend.bg} ${gkTrend.color}`}>{gkTrend.text}</span>
          </div>
          <div className="flex-1 min-h-[195px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={gk.performanceData || DUMMY_GOALKEEPER.performanceData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? 'rgba(148,163,184,0.15)' : '#e2e8f0'} vertical={false} />
                <XAxis dataKey="match" stroke={darkMode ? '#94a3b8' : '#64748b'} fontSize={11} tickLine={false} axisLine={false} fontWeight="bold" />
                <YAxis stroke={darkMode ? '#94a3b8' : '#64748b'} fontSize={11} tickLine={false} axisLine={false} domain={[0, 'auto']} fontWeight="bold" />
                <RechartsTooltip contentStyle={{ backgroundColor: darkMode ? '#0f172a' : '#fff', borderColor: darkMode ? '#334155' : '#e2e8f0', borderRadius: '14px', color: darkMode ? '#fff' : '#0f172a' }} itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}/>
                <Line type="monotone" dataKey="goals" name="Goles Encajados" stroke="#ef4444" strokeWidth={3.5} dot={{ r: 4.5, fill: '#ef4444', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6.5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-6 mt-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500 shadow-sm" />
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">Goles Encajados</span>
            </div>
          </div>
        </div>

        {/* RECOMENDACIÓN TÉCNICA (TARJETA CRISTAL OSCURA DESTACADA) */}
        <div className="xl:col-span-3 rounded-[2rem] bg-gradient-to-br from-[#1b1635] via-[#121936] to-[#0b1024] text-white border border-red-400/25 shadow-[inset_0_1px_1px_rgba(255,255,255,0.14),0_18px_40px_rgba(10,16,41,0.3)] p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="pointer-events-none absolute -top-12 -right-12 w-36 h-36 bg-red-500/20 rounded-full blur-2xl" />
          
          <div className="flex justify-between items-center mb-4 relative z-10">
            <h3 className="text-xs font-black uppercase tracking-widest text-red-300 flex items-center gap-2">
              <BarChart2 size={16} /> Decisión Técnica
            </h3>
            {role !== 'staff' && (
              <button
                onClick={onEditTechDec}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-slate-200 hover:text-white transition-all no-print"
                title="Editar Decisión"
              >
                <Edit2 size={13} />
              </button>
            )}
          </div>
          
          <div className="flex-1 flex flex-col justify-center relative z-10">
            <div className="bg-white/[0.07] border border-white/15 backdrop-blur-md p-4 rounded-2xl mb-4">
              <span className="text-[9px] text-red-300/90 uppercase font-black tracking-widest block mb-1">Recomendación</span>
              <span className="text-lg font-black italic tracking-tight text-white leading-snug uppercase block">
                {recommendation.title}
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed font-medium">
              <strong className="text-white block mb-1 uppercase text-[10px] tracking-wider">Justificación:</strong>
              {recommendation.reason}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

const MatchPlanBox = ({ title, icon, content }) => (
  <div className="bg-white/[0.06] hover:bg-white/[0.1] border border-white/12 p-5 rounded-2xl backdrop-blur-md transition-all flex flex-col h-full">
    <div className="flex items-center gap-2.5 mb-3 border-b border-white/10 pb-2.5">
      <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
        {icon}
      </div>
      <span className="text-[10px] font-black uppercase tracking-widest text-slate-200">{title}</span>
    </div>
    <p className="text-xs font-medium text-slate-300 leading-relaxed whitespace-pre-wrap flex-1">
      {content || <span className="text-slate-500 italic">No definido...</span>}
    </p>
  </div>
);

function MatchPlanModal({ initialData, onClose, onSave, theme }) {
  const [formData, setFormData] = useState({ 
    defensive: initialData?.matchPlan?.defensive || '', 
    offensive: initialData?.matchPlan?.offensive || '',
    tactical: initialData?.matchPlan?.tactical || '',
    keyAspects: initialData?.matchPlan?.keyAspects || ''
  });
  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const inputClass = "w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl px-5 py-4 outline-none text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-600 focus:ring-2 focus:ring-blue-900 transition-colors shadow-inner text-xs resize-none font-medium";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-blue-950/80 backdrop-blur-md p-4 no-print">
      <div className={`w-full max-w-4xl rounded-[3rem] border ${theme.border} bg-white dark:bg-slate-800 shadow-2xl flex flex-col max-h-[90vh]`}>
        <div className={`p-8 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-blue-50 dark:bg-blue-900/10 rounded-t-[3rem]`}>
          <h2 className="text-2xl font-black italic uppercase tracking-tighter flex items-center gap-3 text-blue-950 dark:text-white"><Target className="text-blue-600 w-8 h-8" /> Plan de Partido</h2>
          <button onClick={onClose} className="w-10 h-10 flex items-center justify-center bg-white dark:bg-slate-700 text-slate-400 hover:text-red-500 rounded-full transition-colors shadow-sm"><X size={20}/></button>
        </div>
        <div className="p-8 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-6 custom-scrollbar">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">Objetivo Defensivo</label>
            <textarea name="defensive" value={formData.defensive} onChange={handleChange} rows={4} className={inputClass} placeholder="Ej: Cerrar espacios en bloque bajo..." />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">Objetivo Ofensivo</label>
            <textarea name="offensive" value={formData.offensive} onChange={handleChange} rows={4} className={inputClass} placeholder="Ej: Salida rápida por bandas..." />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">Objetivo Táctico</label>
            <textarea name="tactical" value={formData.tactical} onChange={handleChange} rows={4} className={inputClass} placeholder="Ej: Mantener línea adelantada..." />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">Aspectos Claves</label>
            <textarea name="keyAspects" value={formData.keyAspects} onChange={handleChange} rows={4} className={inputClass} placeholder="Ej: Sonreír, disfrutar, transmitir seguridad..." />
          </div>
        </div>
        <div className={`p-8 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-3 bg-slate-50 dark:bg-slate-900/50 rounded-b-[3rem]`}>
          <button onClick={onClose} className="px-6 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500 bg-white dark:bg-slate-800 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors shadow-sm border border-slate-200 dark:border-slate-700">Cancelar</button>
          <button onClick={() => onSave(formData)} className="px-8 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest bg-blue-600 hover:bg-blue-700 text-white transition-colors shadow-lg shadow-blue-900/20">Guardar Plan</button>
        </div>
      </div>
    </div>
  );
}

function AddSeasonModal({ onClose, onSave, theme }) {
  const [seasonText, setSeasonText] = useState('');
  const inputClass = "w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl px-5 py-4 outline-none text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-600 focus:ring-2 focus:ring-blue-900 transition-colors shadow-inner font-black text-sm";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-blue-950/80 backdrop-blur-md p-4 no-print">
      <div className={`w-full max-w-sm rounded-[3rem] border ${theme.border} bg-white dark:bg-slate-800 shadow-2xl flex flex-col`}>
        <div className={`p-8 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-blue-50 dark:bg-blue-900/10 rounded-t-[3rem]`}>
          <h2 className="text-xl font-black italic uppercase tracking-tighter flex items-center gap-3 text-blue-950 dark:text-white"><CalendarDays className="text-blue-600 w-6 h-6" /> Nueva Temporada</h2>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center bg-white dark:bg-slate-700 text-slate-400 hover:text-red-500 rounded-full transition-colors shadow-sm"><X size={18}/></button>
        </div>
        <div className="p-8 space-y-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">Introduce el nombre de la nueva temporada:</p>
          <input 
            type="text" 
            value={seasonText} 
            onChange={(e) => setSeasonText(e.target.value)} 
            placeholder="Ej: 2027/28" 
            className={inputClass} 
            autoFocus
            onKeyDown={(e) => e.key === 'Enter' && seasonText.trim() && onSave(seasonText.trim())}
          />
        </div>
        <div className={`p-8 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-3 bg-slate-50 dark:bg-slate-900/50 rounded-b-[3rem]`}>
          <button onClick={onClose} className="px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500 bg-white dark:bg-slate-800 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors shadow-sm border border-slate-200 dark:border-slate-700">Cancelar</button>
          <button onClick={() => seasonText.trim() && onSave(seasonText.trim())} className="px-8 py-3 rounded-2xl font-black text-xs uppercase tracking-widest bg-blue-600 hover:bg-blue-700 text-white transition-colors shadow-lg shadow-blue-900/20">Añadir</button>
        </div>
      </div>
    </div>
  );
}

function GkStatsModal({ initialData, onClose, onSave, theme }) {
  const [form, setForm] = useState(initialData?.form || 5.0);

  const handleSubmit = () => { 
    // Solo guardamos el 'form'. Respetamos las stats anteriores para no romper nada,
    // aunque en la vista ya se ignoran por estar automatizadas.
    onSave({ form: parseFloat(form) || 5.0, stats: initialData?.stats || {} }); 
  };

  const inputClass = "w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 outline-none text-slate-800 dark:text-white font-black focus:border-emerald-500 transition-colors shadow-inner text-center";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-blue-950/80 backdrop-blur-md p-4 no-print">
      <div className={`w-full max-w-sm rounded-[3rem] border ${theme.border} bg-white dark:bg-slate-800 shadow-2xl flex flex-col`}>
        <div className={`p-8 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-emerald-50 dark:bg-emerald-900/10 rounded-t-[3rem]`}>
          <h2 className="text-xl font-black italic uppercase tracking-tighter flex items-center gap-3 text-emerald-950 dark:text-white"><Activity className="text-emerald-500 w-6 h-6" /> Estado de Forma</h2>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center bg-white dark:bg-slate-700 text-slate-400 hover:text-red-500 rounded-full transition-colors shadow-sm"><X size={16}/></button>
        </div>
        <div className="p-8 flex flex-col items-center">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-6 text-center">
            Valora el estado actual de <strong className="text-slate-800 dark:text-white uppercase">{initialData?.name}</strong>.
            <br/><span className="text-[9px] uppercase tracking-widest opacity-70 mt-2 block">(El resto de estadísticas se calcula automáticamente desde los partidos)</span>
          </p>
          
          <div className="w-1/2">
            <label className="block text-[10px] text-center font-black uppercase tracking-widest text-slate-400 mb-2">Puntuación (0-10)</label>
            <input type="number" step="0.1" min="0" max="10" value={form} onChange={(e) => setForm(e.target.value)} className={`${inputClass} text-emerald-600 dark:text-emerald-400 text-2xl`} />
          </div>
        </div>
        <div className={`p-8 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-3 bg-slate-50 dark:bg-slate-900/50 rounded-b-[3rem]`}>
          <button onClick={onClose} className="px-6 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm">Cancelar</button>
          <button onClick={handleSubmit} className="px-6 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest bg-emerald-500 hover:bg-emerald-600 text-white transition-colors shadow-lg shadow-emerald-500/30">Guardar</button>
        </div>
      </div>
    </div>
  );
}

function TechDecisionModal({ initialData, onClose, onSave, theme }) {
  const [formData, setFormData] = useState({ title: initialData?.technicalDecision?.title || '', reason: initialData?.technicalDecision?.reason || '' });
  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const inputClass = "w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl px-5 py-4 outline-none text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-600 focus:ring-2 focus:ring-blue-900 transition-colors shadow-inner";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-blue-950/80 backdrop-blur-md p-4 no-print">
      <div className={`w-full max-w-lg rounded-[3rem] border ${theme.border} bg-white dark:bg-slate-800 shadow-2xl flex flex-col max-h-[90vh]`}>
        <div className={`p-8 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-blue-50 dark:bg-blue-900/10 rounded-t-[3rem]`}>
          <h2 className="text-2xl font-black italic uppercase tracking-tighter flex items-center gap-3 text-blue-950 dark:text-white"><BarChart2 className="text-blue-600 w-8 h-8" /> Decisión Técnica</h2>
          <button onClick={onClose} className="w-10 h-10 flex items-center justify-center bg-white dark:bg-slate-700 text-slate-400 hover:text-red-500 rounded-full transition-colors shadow-sm"><X size={20}/></button>
        </div>
        <div className="p-8 space-y-6 overflow-y-auto flex-1 custom-scrollbar">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-2">Introduce la recomendación técnica para <strong className="text-slate-800 dark:text-white uppercase font-black">{initialData?.name}</strong>. Visible internamente.</p>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">Recomendación (Título)</label>
            <input type="text" name="title" value={formData.title} onChange={handleChange} placeholder="Ej: Titular Indiscutible..." className={`${inputClass} font-black text-blue-950 dark:text-blue-400`} />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">Motivo / Justificación</label>
            <textarea name="reason" value={formData.reason} onChange={handleChange} placeholder="Ej: Mejor estado de forma..." rows={4} className={`${inputClass} font-medium resize-none`} />
          </div>
        </div>
        <div className={`p-8 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-3 bg-slate-50 dark:bg-slate-900/50 rounded-b-[3rem]`}>
          <button onClick={onClose} className="px-6 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500 bg-white dark:bg-slate-800 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors shadow-sm border border-slate-200 dark:border-slate-700">Cancelar</button>
          <button onClick={() => onSave(formData)} className="px-8 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest bg-blue-600 hover:bg-blue-700 text-white transition-colors shadow-lg shadow-blue-900/20">Guardar</button>
        </div>
      </div>
    </div>
  );
}

function MatchFormModal({ initialData, matches = [], rivals, gks, onClose, onSave, theme, darkMode, activeSeason }) {
  const [step, setStep] = useState(1);

  // Calcula automáticamente la siguiente jornada numérica para un equipo (ej: última 8 -> sugiere 9)
  const getNextMatchdayForTeam = (teamName) => {
    const norm = (s) => String(s || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
    const target = norm(teamName);
    const teamMatches = (matches || []).filter(m => norm(m.myTeam) === target);
    let maxMd = 0;
    teamMatches.forEach(m => {
      const parsed = String(m.matchday || '').match(/\d+/);
      if (parsed) {
        const num = parseInt(parsed[0], 10);
        if (!isNaN(num) && num > maxMd) maxMd = num;
      }
    });
    return String(maxMd + 1);
  };

  const initialRivalObj = initialData?.rivalId ? rivals.find(r => r.id === initialData.rivalId) : null;
  const inferredInitialLetter = initialData?.rivalLetter !== undefined
    ? initialData.rivalLetter
    : (initialRivalObj ? (parseClubAndLetter(initialRivalObj.name, initialRivalObj.category).letter || 'NONE') : 'A');

  const [formData, setFormData] = useState(() => {
    const defaultTeam = initialData?.myTeam || TEAMS_LIST[0];
    const autoMatchday = initialData?.matchday !== undefined && initialData?.matchday !== ''
      ? String(initialData.matchday)
      : getNextMatchdayForTeam(defaultTeam);

    return {
      date: '', time: '', field: '', locationType: 'Local', gkCoachAttending: false, rivalId: '', rivalLetter: 'A', goalkeeperIds: [],
      gkMinutes: {}, gkGoalsConceded: {}, gkStarter: {}, gkPenaltiesSaved: {}, gkPenaltiesFaced: {},
      streak: [], goalsMyTeam: '', goalsRival: '', goalsScored: '',
      season: activeSeason || '2026/27', league: '', group: '', matchday: autoMatchday, myTeam: defaultTeam,
      ...(initialData || {}),
      matchday: autoMatchday,
      rivalLetter: inferredInitialLetter
    };
  });

  const [isCustomField, setIsCustomField] = useState(initialData?.field ? !['CD ATM Alcalá de Henares', 'CD Cerro Del Espino Majadahonda'].includes(initialData.field) : false);
  const [rivalSearch, setRivalSearch] = useState('');
  const [isRivalDropdownOpen, setIsRivalDropdownOpen] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'myTeam' && !initialData) {
      // Al cambiar de equipo en un partido nuevo, recalcula automáticamente su siguiente jornada
      setFormData(prev => ({
        ...prev,
        myTeam: value,
        matchday: getNextMatchdayForTeam(value)
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  // Helpers para selector rápido de Hora (HH:MM)
  const [curHour, curMin] = (formData.time || '').includes(':') ? formData.time.split(':') : ['', ''];
  const updateTimePart = (part, val) => {
    const h = part === 'h' ? val : (curHour || '10');
    const m = part === 'm' ? val : (curMin || '00');
    setFormData(prev => ({ ...prev, time: h ? `${h}:${m}` : '' }));
  };
  const QUICK_HOURS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '16:00', '17:00'];
  const HOURS_LIST = Array.from({ length: 15 }, (_, i) => String(i + 8).padStart(2, '0')); // 08 a 22
  const MINS_LIST = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

  const sortedRivals = useMemo(() => {
    const keyCounts = new Map();
    rivals.forEach(r => {
      const k = normalizeClubKey(parseClubAndLetter(r.name, r.category).baseName);
      keyCounts.set(k, (keyCounts.get(k) || 0) + 1);
    });
    return [...rivals]
      .map(r => {
        const { baseName, letter } = parseClubAndLetter(r.name, r.category);
        const isDup = (keyCounts.get(normalizeClubKey(baseName)) || 0) > 1;
        return {
          ...r,
          displayLabel: isDup && letter ? `${baseName} (${letter})` : (baseName || r.name)
        };
      })
      .sort((a, b) => a.displayLabel.localeCompare(b.displayLabel));
  }, [rivals]);

  const filteredRivals = useMemo(() => {
    const q = normalizeClubKey(rivalSearch);
    if (!q) return sortedRivals;
    return sortedRivals.filter(r => normalizeClubKey(r.displayLabel).includes(q));
  }, [sortedRivals, rivalSearch]);

  const selectedRivalObj = rivals.find(r => r.id === formData.rivalId) || null;
  const quickLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

  const handlePickRival = (rObj) => {
    const embedded = rObj ? parseClubAndLetter(rObj.name, rObj.category).letter : '';
    setFormData(prev => ({
      ...prev,
      rivalId: rObj.id,
      rivalLetter: embedded || (prev.rivalLetter || 'A')
    }));
    setRivalSearch('');
    setIsRivalDropdownOpen(false);
  };

  const toggleGk = (id) => {
    setFormData(prev => {
      const isSelected = prev.goalkeeperIds.includes(id);
      const newIds = isSelected ? prev.goalkeeperIds.filter(gkId => gkId !== id) : [...prev.goalkeeperIds, id];
      let newLeague = prev.league; let newGroup = prev.group;
      if (!isSelected) { const gk = gks.find(g => g.id === id); if (gk) { newLeague = gk.league || newLeague; newGroup = gk.group || newGroup; } }
      return { ...prev, goalkeeperIds: newIds, league: newLeague, group: newGroup };
    });
  };

  const addStreak = (res) => { if ((formData.streak || []).length >= 5) return; setFormData(prev => ({ ...prev, streak: [...(prev.streak || []), res] })); };
  const clearStreak = () => setFormData(prev => ({ ...prev, streak: [] }));

  const handleSubmit = () => {
    if (!formData.date || !formData.rivalId) return alert("Fecha y Club Rival son obligatorios");
    onSave({ ...formData, id: initialData?.id });
  };

  const inputClass = "w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-slate-800 dark:text-white font-medium placeholder-slate-400 dark:placeholder-slate-500 outline-none focus:ring-2 focus:ring-blue-900 dark:focus:ring-sky-500 transition-colors";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b18]/80 backdrop-blur-md p-4 no-print">
      <div className={`w-full max-w-2xl rounded-[2.25rem] border ${theme.border} bg-white dark:bg-slate-800 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden`}>
        {/* Cabecera visionOS */}
        <div className="px-7 py-5 bg-gradient-to-r from-[#142042] via-[#101936] to-[#1a1635] text-white flex justify-between items-center">
          <h2 className="text-xl font-black italic tracking-tight uppercase flex items-center gap-2.5 text-white">
            <CalendarDays className="text-red-400" size={22} /> {initialData ? 'Editar Partido' : 'Nuevo Partido'}
          </h2>
          <button onClick={onClose} className="w-9 h-9 flex items-center justify-center bg-white/10 hover:bg-red-500/30 text-slate-300 hover:text-white rounded-full transition-colors">
            <X size={18}/>
          </button>
        </div>
        
        <div className="flex px-8 pt-6 pb-3">
          {['Contexto', 'Fecha & Lugar', 'Rival & Resultados'].map((title, idx) => (
             <div key={idx} onClick={() => setStep(idx + 1)} className={`cursor-pointer flex-1 text-center text-[10px] font-black uppercase tracking-widest pb-3 border-b-4 rounded-b-sm transition-colors ${step === idx + 1 ? 'border-red-600 text-red-600 dark:text-red-400' : 'border-slate-100 dark:border-slate-700 text-slate-400 hover:text-slate-600'}`}>
                <span className="hidden sm:inline">{title}</span><span className="sm:hidden">Paso {idx+1}</span>
             </div>
          ))}
        </div>

        <div className="p-7 overflow-y-auto flex-1 custom-scrollbar">
          {step === 1 && (
            <div className="space-y-5 animate-in fade-in slide-in-from-right-4">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">Mi Equipo</label>
                <select name="myTeam" value={formData.myTeam} onChange={handleChange} className={`${inputClass} font-bold text-blue-950 dark:text-white cursor-pointer`}>
                  {TEAMS_LIST.map(team => <option key={team} value={team}>{team}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">Temporada</label>
                  <input type="text" name="season" value={formData.season} onChange={handleChange} className={inputClass} placeholder="Ej: 2026/27" />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2 px-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Jornada</label>
                    {!initialData && (
                      <span className="text-[9px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        ⚡ Auto-detectada
                      </span>
                    )}
                  </div>
                  <select name="matchday" value={formData.matchday} onChange={handleChange} className={`${inputClass} font-bold text-blue-950 dark:text-white cursor-pointer`}>
                    {Array.from({ length: 38 }, (_, i) => String(i + 1)).map(num => (
                      <option key={num} value={num}>Jornada {num}</option>
                    ))}
                    <option value="Amistoso">Amistoso</option>
                    <option value="Torneo">Torneo</option>
                    <option value="Copa">Copa</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 gap-5 animate-in fade-in slide-in-from-right-4">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
                {/* Fecha */}
                <div className="sm:col-span-5">
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">Fecha *</label>
                  <input type="date" name="date" value={formData.date} onChange={handleChange} className={`${inputClass} [color-scheme:light] dark:[color-scheme:dark]`} required />
                </div>

                {/* Hora Rápida (HH : MM) sin scroll infinito */}
                <div className="sm:col-span-7">
                  <div className="flex items-center justify-between mb-2 px-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Hora del Partido</label>
                    {formData.time && (
                      <span className="text-[10px] font-black text-[#CB3524] dark:text-sky-300 tabular-nums">{formData.time} h</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={curHour}
                      onChange={(e) => updateTimePart('h', e.target.value)}
                      className={`${inputClass} !py-3 text-center font-black text-base cursor-pointer tabular-nums`}
                    >
                      <option value="">HH</option>
                      {HOURS_LIST.map(h => <option key={h} value={h}>{h} h</option>)}
                    </select>
                    <span className="font-black text-slate-400 text-lg">:</span>
                    <select
                      value={curMin}
                      onChange={(e) => updateTimePart('m', e.target.value)}
                      className={`${inputClass} !py-3 text-center font-black text-base cursor-pointer tabular-nums`}
                    >
                      <option value="">MM</option>
                      {MINS_LIST.map(m => <option key={m} value={m}>{m} min</option>)}
                    </select>
                  </div>
                </div>
              </div>

              {/* Atajos en 1 clic de las horas más habituales */}
              <div className="-mt-2">
                <span className="block text-[9px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">
                  Horas frecuentes (1 clic)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_HOURS.map(qh => {
                    const isPicked = formData.time === qh;
                    return (
                      <button
                        key={qh}
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, time: qh }))}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-black tabular-nums border transition-all cursor-pointer ${
                          isPicked
                            ? 'bg-[#CB3524] text-white border-[#CB3524] shadow-md shadow-[#CB3524]/25'
                            : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#272E61] dark:hover:border-sky-400'
                        }`}
                      >
                        {qh}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Condición Local / Visitante / Sede */}
              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">Condición del Encuentro</label>
                <div className="grid grid-cols-3 gap-2.5">
                  {['Local', 'Visitante', 'Sede'].map(cond => (
                    <button
                      key={cond}
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, locationType: cond }))}
                      className={`py-2.5 px-3 rounded-2xl text-xs font-black uppercase tracking-wider border transition-all ${
                        (formData.locationType || 'Local') === cond
                          ? 'bg-[#142042] dark:bg-sky-500 text-white border-blue-400/40 shadow-md'
                          : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-blue-400'
                      }`}
                    >
                      {cond}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">Campo</label>
                {!isCustomField ? (
                  <select
                    name="field"
                    value={formData.field}
                    onChange={(e) => {
                      if (e.target.value === 'Otro') {
                        setIsCustomField(true);
                        setFormData({ ...formData, field: '' });
                      } else {
                        setFormData({ ...formData, field: e.target.value, locationType: formData.locationType || 'Local' });
                      }
                    }}
                    className={`${inputClass} font-bold text-blue-950 dark:text-white cursor-pointer`}
                  >
                    <option value="">-- Selecciona campo --</option>
                    <option value="CD ATM Alcalá de Henares">CD ATM Alcalá de Henares</option>
                    <option value="CD Cerro Del Espino Majadahonda">CD Cerro Del Espino Majadahonda</option>
                    <option value="Otro">Otro (Especificar manual)</option>
                  </select>
                ) : (
                  <div className="flex gap-2">
                    <input type="text" name="field" value={formData.field} onChange={handleChange} className={inputClass} placeholder="Escribe el nombre del campo" />
                    <button type="button" onClick={() => { setIsCustomField(false); setFormData({...formData, field: ''}); }} className="px-4 py-3 bg-slate-100 dark:bg-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white rounded-2xl transition-colors"><RotateCcw size={16}/></button>
                  </div>
                )}
              </div>

              {/* Interruptor: Asistencia de Entrenador de Porteros */}
              <div
                onClick={() => setFormData(prev => ({ ...prev, gkCoachAttending: !prev.gkCoachAttending }))}
                className={`cursor-pointer rounded-2xl p-4 border-2 transition-all flex items-center justify-between gap-4 select-none ${
                  formData.gkCoachAttending
                    ? 'bg-emerald-500/10 border-emerald-500/60 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-emerald-400/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                    formData.gkCoachAttending
                      ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/25'
                      : 'bg-slate-200/80 dark:bg-slate-800 text-slate-400'
                  }`}>
                    <GkGloveIcon size={20} />
                  </div>
                  <div>
                    <span className={`block text-xs font-black uppercase tracking-wider ${
                      formData.gkCoachAttending ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-600 dark:text-slate-300'
                    }`}>
                      Asiste Entrenador de Porteros
                    </span>
                    <span className="block text-[10px] font-semibold text-slate-400 mt-0.5">
                      Mostrará el icono del guante en Matchday, Tarjetas y PDF de Jornada
                    </span>
                  </div>
                </div>

                {/* Switch visual estilo iOS/visionOS */}
                <div className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 flex items-center ${
                  formData.gkCoachAttending ? 'bg-emerald-500 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
                }`}>
                  <div className="w-5 h-5 rounded-full bg-white shadow-sm" />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
              {/* BLOQUE CLUB MATRIZ + SELECTOR RÁPIDO DE LETRA */}
              <div className="p-5 rounded-[1.75rem] bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                  <div className="md:col-span-8 relative">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-1">
                      Club Rival * (Buscador rápido)
                    </label>
                    <div className="relative">
                      <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                      <input
                        type="text"
                        value={isRivalDropdownOpen ? rivalSearch : (selectedRivalObj ? (sortedRivals.find(r => r.id === selectedRivalObj.id)?.displayLabel || selectedRivalObj.name) : rivalSearch)}
                        onFocus={() => {
                          setIsRivalDropdownOpen(true);
                          setRivalSearch('');
                        }}
                        onChange={(e) => {
                          setRivalSearch(e.target.value);
                          setIsRivalDropdownOpen(true);
                        }}
                        placeholder="Escribe para buscar club (ej: Leganés, Rayo...)"
                        className={`${inputClass} !bg-white dark:!bg-slate-800 !pl-10 !pr-9 font-bold text-blue-950 dark:text-white`}
                      />
                      {(rivalSearch || formData.rivalId) && (
                        <button
                          type="button"
                          onClick={() => {
                            setRivalSearch('');
                            setFormData(prev => ({ ...prev, rivalId: '' }));
                            setIsRivalDropdownOpen(true);
                          }}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-400 hover:text-red-500 flex items-center justify-center cursor-pointer"
                          title="Limpiar búsqueda"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>

                    {isRivalDropdownOpen && (
                      <div className="absolute z-40 left-0 right-0 mt-1.5 max-h-56 overflow-y-auto rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xl p-1.5 space-y-1 custom-scrollbar">
                        {filteredRivals.length > 0 ? (
                          filteredRivals.map(r => {
                            const isPicked = formData.rivalId === r.id;
                            return (
                              <button
                                key={r.id}
                                type="button"
                                onMouseDown={(e) => { e.preventDefault(); handlePickRival(r); }}
                                className={`w-full px-3 py-2 rounded-xl flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                                  isPicked
                                    ? 'bg-[#272E61] text-white'
                                    : 'hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-white'
                                }`}
                              >
                                <div className="w-7 h-7 rounded-lg bg-white p-1 border border-slate-200/80 flex items-center justify-center shrink-0">
                                  {r.shieldUrl ? (
                                    <img src={r.shieldUrl} alt="" className="w-full h-full object-contain" />
                                  ) : (
                                    <Swords size={13} className="text-slate-400" />
                                  )}
                                </div>
                                <span className="text-xs font-extrabold uppercase truncate flex-1">{r.displayLabel}</span>
                                {isPicked && <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />}
                              </button>
                            );
                          })
                        ) : (
                          <div className="py-4 text-center text-xs font-bold text-slate-400">
                            No se encontró ningún club con "{rivalSearch}"
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Vista previa en vivo con escudo */}
                  <div className="md:col-span-4">
                    <div className="h-[48px] px-3.5 rounded-2xl bg-[#142042] text-white border border-blue-400/25 flex items-center gap-2.5 shadow-inner overflow-hidden">
                      {selectedRivalObj?.shieldUrl ? (
                        <img src={selectedRivalObj.shieldUrl} alt="" className="w-7 h-7 object-contain shrink-0" />
                      ) : (
                        <Swords size={18} className="text-slate-400 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <span className="block text-[8px] font-black uppercase tracking-widest text-sky-300">Enfrentamiento</span>
                        <span className="block text-[11px] font-extrabold uppercase truncate">
                          {selectedRivalObj ? getMatchRivalName(selectedRivalObj, formData) : 'Selecciona club'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Selector de Letra del Equipo Rival */}
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-1">
                    Equipo / Letra del Rival al que nos enfrentamos
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {quickLetters.map(ltr => {
                      const isActive = String(formData.rivalLetter || '').toUpperCase() === ltr;
                      return (
                        <button
                          key={ltr}
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, rivalLetter: ltr }))}
                          className={`w-10 h-10 rounded-xl font-black text-xs uppercase transition-all border ${
                            isActive
                              ? 'bg-red-600 text-white border-red-500 shadow-md shadow-red-600/25 scale-105'
                              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-red-400'
                          }`}
                        >
                          {ltr}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, rivalLetter: 'NONE' }))}
                      className={`px-3.5 h-10 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all border ${
                        formData.rivalLetter === 'NONE' || formData.rivalLetter === ''
                          ? 'bg-[#142042] dark:bg-sky-500 text-white border-blue-400/40 shadow-md'
                          : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                      }`}
                    >
                      Sin letra
                    </button>

                    <input
                      type="text"
                      maxLength={6}
                      placeholder="Otra (H, Fem...)"
                      value={
                        formData.rivalLetter &&
                        formData.rivalLetter !== 'NONE' &&
                        !quickLetters.includes(String(formData.rivalLetter).toUpperCase())
                          ? formData.rivalLetter
                          : ''
                      }
                      onChange={(e) => setFormData(prev => ({ ...prev, rivalLetter: e.target.value.toUpperCase() || 'NONE' }))}
                      className="w-28 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 text-xs font-black uppercase text-slate-800 dark:text-white placeholder-slate-400 outline-none focus:border-red-500"
                    />
                  </div>
                </div>
              </div>

              {/* RESULTADO FINAL Y GOLES ALEVÍN A */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">Resultado Final (Opcional)</label>
                  <div className="flex items-center gap-4">
                     <input type="number" name="goalsMyTeam" value={formData.goalsMyTeam} onChange={handleChange} className={`${inputClass} text-center font-black text-xl bg-slate-100 dark:bg-slate-800`} placeholder="ATM" />
                     <span className="font-black text-slate-400">-</span>
                     <input type="number" name="goalsRival" value={formData.goalsRival} onChange={handleChange} className={`${inputClass} text-center font-black text-xl text-red-500 bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-900/50 focus:ring-red-500`} placeholder="RIV" />
                  </div>
                </div>

                {formData.myTeam && formData.myTeam.toUpperCase().includes('ALEVÍN A') && (
                  <div className="animate-in fade-in slide-in-from-top-2">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-amber-600 dark:text-amber-500 mb-2 pl-2">Goles Totales Rival (Solo Alevín A)</label>
                    <input type="number" name="goalsScored" value={formData.goalsScored} onChange={handleChange} className={`${inputClass} bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-900/50 focus:ring-amber-500`} placeholder="Ej: 45" />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">Racha del Rival (Tras el partido)</label>
                <div className="flex flex-col gap-3">
                   <div className="flex gap-3">
                      <button type="button" onClick={() => addStreak('V')} className="flex-1 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black shadow-md transition-colors">V</button>
                      <button type="button" onClick={() => addStreak('E')} className="flex-1 py-3 rounded-2xl bg-blue-500 hover:bg-blue-600 text-white font-black shadow-md transition-colors">E</button>
                      <button type="button" onClick={() => addStreak('D')} className="flex-1 py-3 rounded-2xl bg-red-500 hover:bg-red-600 text-white font-black shadow-md transition-colors">D</button>
                   </div>
                   <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl px-5 py-3 h-14">
                      {formData.streak && formData.streak.map((res, i) => (
                        <div key={i} className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-black text-white shadow-sm ${res === 'V' ? 'bg-emerald-500' : res === 'E' ? 'bg-blue-500' : 'bg-red-500'}`}>
                           <span className="leading-none pt-[1px]">{res}</span>
                        </div>
                      ))}
                      {(!formData.streak || formData.streak.length === 0) && <span className="text-xs text-slate-400 italic font-medium">Pulsa los botones para añadir...</span>}
                      <div className="flex-1"></div>
                      <button type="button" onClick={clearStreak} className="text-slate-400 hover:text-red-500 transition-colors p-2"><RotateCcw size={18}/></button>
                   </div>
                </div>
              </div>

              <div>
                <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-100 dark:border-slate-700 pb-3 mb-4">Porteros Convocados y Rendimiento</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {gks.map(gk => {
                    const isSelected = formData.goalkeeperIds.includes(gk.id);
                    return (
                      <div key={gk.id} className={`p-4 rounded-[2rem] border-2 flex flex-col items-center gap-2 transition-all ${isSelected ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 shadow-md' : 'border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-blue-200 hover:shadow-sm'}`}>
                         <div onClick={() => toggleGk(gk.id)} className="cursor-pointer relative flex flex-row items-center w-full gap-4">
                           <div className="relative shrink-0">
                             <img src={gk.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${gk.name}`} className="w-12 h-12 rounded-full object-cover border-2 border-white dark:border-slate-800 bg-slate-100 dark:bg-slate-900 shadow-sm" style={{ objectPosition: 'center 15%' }} alt=""/>
                             {isSelected && <div className="absolute -bottom-1 -right-1 bg-blue-600 rounded-full p-0.5 border-2 border-white dark:border-slate-800 shadow-sm"><CheckCircle2 size={12} className="text-white" strokeWidth={3}/></div>}
                           </div>
                           <span className={`text-xs font-black uppercase truncate flex-1 ${isSelected ? 'text-blue-700 dark:text-blue-400' : 'text-slate-600 dark:text-slate-300'}`}>{gk.name}</span>
                         </div>
                         
                         {isSelected && (
                           <div className="w-full mt-2 pt-3 border-t border-blue-200 dark:border-blue-800/50 grid grid-cols-5 gap-2">
                             <div>
                               <label className="text-[8px] uppercase font-black tracking-widest text-slate-500 block mb-1 text-center truncate">Cond.</label>
                               <select 
                                 value={formData.gkStarter?.[gk.id] === true || String(formData.gkStarter?.[gk.id]) === 'true' ? 'true' : 'false'} 
                                 onChange={(e) => setFormData(prev => ({...prev, gkStarter: {...(prev.gkStarter || {}), [gk.id]: e.target.value === 'true'}}))} 
                                 className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-1 py-2 text-center text-[10px] font-bold text-blue-950 dark:text-white outline-none focus:border-blue-500 cursor-pointer"
                                 onClick={(e) => e.stopPropagation()}
                               >
                                 <option value="true">TIT</option>
                                 <option value="false">SUP</option>
                               </select>
                             </div>
                             <div>
                               <label className="text-[8px] uppercase font-black tracking-widest text-slate-500 block mb-1 text-center truncate">Min.</label>
                               <input 
                                 type="number" placeholder="0" 
                                 value={formData.gkMinutes?.[gk.id] !== undefined ? formData.gkMinutes[gk.id] : ''} 
                                 onChange={(e) => setFormData(prev => ({...prev, gkMinutes: {...(prev.gkMinutes || {}), [gk.id]: e.target.value}}))} 
                                 className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-1 py-2 text-center text-[10px] font-bold text-blue-950 dark:text-white outline-none focus:border-blue-500" 
                                 onClick={(e) => e.stopPropagation()} 
                               />
                             </div>
                             <div>
                               <label className="text-[8px] uppercase font-black tracking-widest text-red-500 block mb-1 text-center truncate" title="Goles Encajados">G.E.</label>
                               <input 
                                 type="number" placeholder="0" 
                                 value={formData.gkGoalsConceded?.[gk.id] !== undefined ? formData.gkGoalsConceded[gk.id] : ''} 
                                 onChange={(e) => setFormData(prev => ({...prev, gkGoalsConceded: {...(prev.gkGoalsConceded || {}), [gk.id]: e.target.value}}))} 
                                 className="w-full bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/50 rounded-xl px-1 py-2 text-center text-[10px] font-bold text-red-600 dark:text-red-400 outline-none focus:border-red-500" 
                                 onClick={(e) => e.stopPropagation()} 
                               />
                             </div>
                             <div>
                               <label className="text-[8px] uppercase font-black tracking-widest text-cyan-600 block mb-1 text-center truncate" title="Penaltis Parados">P. Par</label>
                               <input 
                                 type="number" placeholder="0" 
                                 value={formData.gkPenaltiesSaved?.[gk.id] !== undefined ? formData.gkPenaltiesSaved[gk.id] : ''} 
                                 onChange={(e) => setFormData(prev => ({...prev, gkPenaltiesSaved: {...(prev.gkPenaltiesSaved || {}), [gk.id]: e.target.value}}))} 
                                 className="w-full bg-cyan-50 dark:bg-cyan-900/10 border border-cyan-200 dark:border-cyan-900/50 rounded-xl px-1 py-2 text-center text-[10px] font-bold text-cyan-600 dark:text-cyan-400 outline-none focus:border-cyan-500" 
                                 onClick={(e) => e.stopPropagation()} 
                               />
                             </div>
                             <div>
                               <label className="text-[8px] uppercase font-black tracking-widest text-cyan-600 block mb-1 text-center truncate" title="Penaltis Totales (Recibidos)">P. Tot</label>
                               <input 
                                 type="number" placeholder="0" 
                                 value={formData.gkPenaltiesFaced?.[gk.id] !== undefined ? formData.gkPenaltiesFaced[gk.id] : ''} 
                                 onChange={(e) => setFormData(prev => ({...prev, gkPenaltiesFaced: {...(prev.gkPenaltiesFaced || {}), [gk.id]: e.target.value}}))} 
                                 className="w-full bg-cyan-50 dark:bg-cyan-900/10 border border-cyan-200 dark:border-cyan-900/50 rounded-xl px-1 py-2 text-center text-[10px] font-bold text-cyan-600 dark:text-cyan-400 outline-none focus:border-cyan-500" 
                                 onClick={(e) => e.stopPropagation()} 
                               />
                             </div>
                           </div>
                         )}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-7 py-5 border-t border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50">
          {step > 1 ? (
             <button onClick={() => setStep(step - 1)} className="px-6 py-3 rounded-2xl font-black text-xs uppercase text-slate-500 hover:text-blue-950 dark:text-slate-400 dark:hover:text-white flex items-center gap-2 bg-white dark:bg-slate-800 shadow-sm border border-slate-200 dark:border-slate-700"><ArrowLeft size={16} strokeWidth={3}/> Atrás</button>
          ) : (
             <button onClick={onClose} className="px-6 py-3 rounded-2xl font-black text-xs uppercase text-slate-400 hover:text-red-500">Cancelar</button>
          )}

          {step < 3 ? (
             <button onClick={() => setStep(step + 1)} className="px-8 py-3 rounded-2xl font-black text-xs uppercase bg-[#142042] hover:bg-blue-900 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-900 flex items-center gap-2 shadow-lg">Siguiente <ArrowRight size={16} strokeWidth={3}/></button>
          ) : (
             <button onClick={handleSubmit} className="px-8 py-3 rounded-2xl font-black text-xs uppercase bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white flex items-center gap-2 shadow-lg shadow-red-600/25"><CheckCircle2 size={18} strokeWidth={3}/> Guardar Partido</button>
          )}
        </div>
      </div>
    </div>
  );
}

function GkFormModal({ initialData, users, onClose, onSave, theme, darkMode }) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: initialData?.name || '', number: initialData?.number || '', team: initialData?.team || '', photoUrl: initialData?.photoUrl || '', 
    birthYear: initialData?.birthYear || '', nationality: initialData?.nationality || '', foot: initialData?.foot || 'Derecho', hand: initialData?.hand || 'Derecha',
    assignedTo: initialData?.assignedTo || ['all'], league: initialData?.league || '', group: initialData?.group || '',
    skills: initialData?.skills || [ { subject: 'Reflejos', A: 50, fullMark: 100 }, { subject: 'Juego Aéreo', A: 50, fullMark: 100 }, { subject: '1 vs 1', A: 50, fullMark: 100 }, { subject: 'Distribución', A: 50, fullMark: 100 }, { subject: 'Anticipación', A: 50, fullMark: 100 } ]
  });
  
  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleSkillChange = (index, value) => {
    const newSkills = [...formData.skills];
    newSkills[index].A = parseInt(value) || 0;
    setFormData({ ...formData, skills: newSkills });
  };
  const handleImageUpload = useImageUploader((base64) => setFormData(prev => ({ ...prev, photoUrl: base64 })));

  const toggleAssign = (userId) => {
    let newAssigned = [...(Array.isArray(formData.assignedTo) ? formData.assignedTo : [formData.assignedTo])];
    if (userId === 'all') {
      newAssigned = ['all'];
    } else {
      newAssigned = newAssigned.filter(id => id !== 'all');
      if (newAssigned.includes(userId)) newAssigned = newAssigned.filter(id => id !== userId);
      else newAssigned.push(userId);
      
      if (newAssigned.length === 0) newAssigned = ['all'];
    }
    setFormData({ ...formData, assignedTo: newAssigned });
  };

  const handleSubmit = () => { if(!formData.name) return; onSave({ ...formData, id: initialData?.id }); };

  const inputClass = "w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-slate-800 dark:text-white font-medium placeholder-slate-400 dark:placeholder-slate-500 focus:ring-2 focus:ring-blue-900 outline-none transition-all";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-blue-950/80 backdrop-blur-md p-4 no-print">
      <div className={`w-full max-w-2xl rounded-[3rem] border ${theme.border} bg-white dark:bg-slate-800 shadow-2xl flex flex-col max-h-[90vh]`}>
        <div className={`p-8 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center`}>
          <h2 className="text-2xl font-black italic tracking-tighter uppercase flex items-center gap-3 text-blue-950 dark:text-white"><User className="text-red-500" /> {initialData ? 'Editar Portero' : 'Crear Portero'}</h2>
          <button onClick={onClose} className="w-10 h-10 flex items-center justify-center bg-slate-100 dark:bg-slate-700 text-slate-400 hover:text-red-500 rounded-full transition-colors"><X size={20}/></button>
        </div>

        <div className="flex px-8 pt-8 pb-4">
          {['Identidad', 'Físico & Liga', 'Atributos'].map((title, idx) => (
             <div key={idx} className={`flex-1 text-center text-[10px] font-black uppercase tracking-widest pb-3 border-b-4 rounded-b-sm ${step === idx + 1 ? 'border-red-600 text-red-600' : 'border-slate-100 dark:border-slate-700 text-slate-400'}`}>
                <span className="hidden sm:inline">{title}</span><span className="sm:hidden">Paso {idx+1}</span>
             </div>
          ))}
        </div>

        <div className="p-8 overflow-y-auto flex-1 custom-scrollbar">
          {step === 1 && (
            <div className="space-y-5 animate-in fade-in slide-in-from-right-4">
              <div className="col-span-1 md:col-span-2 flex justify-center mb-6">
                <label className="flex flex-col items-center justify-center w-36 h-36 border-4 border-slate-100 dark:border-slate-700 border-dashed rounded-full cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900 transition-all overflow-hidden bg-white dark:bg-slate-800 shadow-sm">
                  {formData.photoUrl ? (
                    <img src={formData.photoUrl} alt="Preview" className="h-full w-full object-cover" style={{objectPosition:'center 15%'}} />
                  ) : (
                    <div className="flex flex-col items-center text-slate-400"><Upload className="mb-2 w-8 h-8"/> <span className="text-[10px] font-black uppercase tracking-widest text-center leading-tight">Subir<br/>Foto</span></div>
                  )}
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div><label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">Nombre Completo *</label><input type="text" name="name" value={formData.name} onChange={handleChange} className={inputClass} placeholder="Ej: Jan Oblak" required/></div>
                <div><label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">Dorsal</label><input type="number" name="number" value={formData.number} onChange={handleChange} className={inputClass} placeholder="Ej: 13"/></div>
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">Asignar Visibilidad (Entrenadores y Staff)</label>
                  <div className="flex flex-wrap gap-2 p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl">
                    <button type="button" onClick={() => toggleAssign('all')} className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-colors shadow-sm ${(Array.isArray(formData.assignedTo) ? formData.assignedTo : [formData.assignedTo]).includes('all') ? 'bg-blue-600 text-white border-blue-600' : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-600'}`}>Público (Todos)</button>
                    {users.filter(u => u.role === 'trainer' || u.role === 'staff').map(u => {
                      const isSelected = (Array.isArray(formData.assignedTo) ? formData.assignedTo : [formData.assignedTo]).includes(u.id);
                      return (
                        <button key={u.id} type="button" onClick={() => toggleAssign(u.id)} className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-colors shadow-sm flex items-center gap-1 ${isSelected ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-600'}`}>
                          {isSelected && <CheckCircle2 size={12}/>} {u.name} ({u.role === 'staff' ? 'Staff' : 'Entrenador'})
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-in fade-in slide-in-from-right-4">
              <div><label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">Equipo (Categoría)</label><input type="text" name="team" value={formData.team} onChange={handleChange} placeholder="Ej: Alevín A" className={inputClass} /></div>
              <div><label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">Liga / Competición</label><input type="text" name="league" value={formData.league} onChange={handleChange} placeholder="Ej: 1ª Autonómica" className={inputClass} /></div>
              <div><label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">Grupo</label><input type="text" name="group" value={formData.group} onChange={handleChange} placeholder="Ej: Grupo 2" className={inputClass} /></div>
              <div><label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">Año Nacimiento</label><input type="number" name="birthYear" value={formData.birthYear} onChange={handleChange} placeholder="Ej: 2012" className={inputClass} /></div>
              <div><label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">Nacionalidad</label><input type="text" name="nationality" value={formData.nationality} onChange={handleChange} placeholder="Ej: España" className={inputClass} /></div>
              <div><label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">Pie Dominante</label>
                <select name="foot" value={formData.foot} onChange={handleChange} className={`${inputClass} font-bold text-blue-950 dark:text-white cursor-pointer`}>
                  <option value="Derecho">Derecho</option><option value="Izquierdo">Izquierdo</option><option value="Ambidiestro">Ambidiestro</option>
                </select>
              </div>
              <div><label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-2">Mano Dominante</label>
                <select name="hand" value={formData.hand} onChange={handleChange} className={`${inputClass} font-bold text-blue-950 dark:text-white cursor-pointer`}>
                  <option value="Derecha">Derecha</option><option value="Izquierda">Izquierda</option><option value="Ambidiestro">Ambidiestro</option>
                </select>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5 animate-in fade-in slide-in-from-right-4">
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 font-medium">Ajusta los atributos técnicos base del portero para alimentar su gráfico de perfil analítico.</p>
              {formData.skills.map((skill, index) => (
                <div key={index} className="flex items-center gap-5 bg-slate-50 dark:bg-slate-900 p-4 rounded-[2rem] border border-slate-100 dark:border-slate-700 shadow-sm">
                  <span className="w-28 text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-300">{skill.subject}</span>
                  <input type="range" min="0" max="100" value={skill.A} onChange={(e) => handleSkillChange(index, e.target.value)} className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-red-600" />
                  <span className="w-10 text-right text-base font-black text-red-600 dark:text-red-400">{skill.A}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={`p-6 md:p-8 border-t border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50 rounded-b-[3rem]`}>
          {step > 1 ? (
             <button onClick={() => setStep(step - 1)} className="px-6 py-3.5 rounded-2xl font-black text-xs uppercase text-slate-500 hover:text-blue-950 dark:text-slate-400 dark:hover:text-white flex items-center gap-2 bg-white dark:bg-slate-800 shadow-sm border border-slate-200 dark:border-slate-700"><ArrowLeft size={16} strokeWidth={3}/> Atrás</button>
          ) : (
             <button onClick={onClose} className="px-6 py-3.5 rounded-2xl font-black text-xs uppercase text-slate-400 hover:text-red-500">Cancelar</button>
          )}

          {step < 3 ? (
             <button onClick={() => setStep(step + 1)} className="px-8 py-3.5 rounded-2xl font-black text-xs uppercase bg-blue-950 hover:bg-blue-900 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-900 flex items-center gap-2 shadow-lg">Siguiente <ArrowRight size={16} strokeWidth={3}/></button>
          ) : (
             <button onClick={handleSubmit} className="px-8 py-3.5 rounded-2xl font-black text-xs uppercase bg-red-600 hover:bg-red-700 text-white flex items-center gap-2 shadow-lg shadow-red-900/20"><CheckCircle2 size={18} strokeWidth={3}/> Guardar</button>
          )}
        </div>
      </div>
    </div>
  );
}

function RivalFormModal({ initialData, onClose, onSave, theme }) {
  const initialBaseName = initialData ? (parseClubAndLetter(initialData.name, initialData.category).baseName || initialData.name) : '';
  const [formData, setFormData] = useState({
    ...(initialData || {}),
    name: initialBaseName,
    category: '',
    shieldUrl: initialData?.shieldUrl || ''
  });

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleImageUpload = useImageUploader((base64) => setFormData(prev => ({ ...prev, shieldUrl: base64 })));

  const handleSubmit = () => {
    if (!formData.name || !formData.name.trim()) return alert("El nombre del club es obligatorio");
    const { baseName } = parseClubAndLetter(formData.name, '');
    onSave({
      ...formData,
      name: (baseName || formData.name).trim(),
      category: '',
      id: initialData?.id
    });
  };

  const inputClass = "w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 outline-none font-bold text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:ring-2 focus:ring-blue-900 dark:focus:ring-sky-500 transition-colors";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b18]/80 backdrop-blur-md p-4 no-print">
      <div className={`w-full max-w-md rounded-[2.25rem] border ${theme.border} bg-white dark:bg-slate-800 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden`}>
        <div className="px-7 py-5 bg-gradient-to-r from-[#142042] via-[#101936] to-[#1a1635] text-white flex justify-between items-center">
          <h2 className="text-xl font-black italic tracking-tight uppercase flex items-center gap-2.5 text-white">
            <Swords className="text-red-400" size={22} /> {initialData ? 'Editar Club Rival' : 'Añadir Club Rival'}
          </h2>
          <button onClick={onClose} className="w-9 h-9 flex items-center justify-center bg-white/10 hover:bg-red-500/30 text-slate-300 hover:text-white rounded-full transition-colors">
            <X size={18}/>
          </button>
        </div>

        <div className="p-7 space-y-5 overflow-y-auto custom-scrollbar">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-1">
              Nombre del Club Matriz *
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Ej: A.D. ALCORCÓN, RAYO VALLECANO..."
              className={inputClass}
            />
            <p className="text-[10px] font-medium text-slate-400 mt-2 pl-1 leading-relaxed">
              Crea el club una única vez sin letra. La letra del equipo (<strong className="text-slate-600 dark:text-slate-300">A, B, C...</strong>) se selecciona al crear cada partido.
            </p>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 pl-1">
              Escudo Oficial del Club
            </label>
            <label className="flex flex-col items-center justify-center w-full h-36 border-2 border-slate-200 dark:border-slate-700 border-dashed rounded-[1.75rem] cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors bg-slate-50/50 dark:bg-slate-900/30">
              {formData.shieldUrl ? (
                <img src={formData.shieldUrl} className="h-full p-4 object-contain drop-shadow-md" alt="Escudo" />
              ) : (
                <div className="text-slate-400 dark:text-slate-500 flex flex-col items-center">
                  <Upload className="mb-2 w-7 h-7"/>
                  <span className="text-[10px] uppercase font-black tracking-widest">Subir Escudo</span>
                </div>
              )}
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
          </div>
        </div>

        <div className="px-7 py-5 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-3 bg-slate-50 dark:bg-slate-900/50">
          <button onClick={onClose} className="px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500 bg-white dark:bg-slate-800 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors border border-slate-200 dark:border-slate-700">
            Cancelar
          </button>
          <button onClick={handleSubmit} className="px-7 py-3 rounded-2xl font-black text-xs uppercase tracking-widest bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white transition-all shadow-lg shadow-red-600/25">
            Guardar Club
          </button>
        </div>
      </div>
    </div>
  );
}

function UserFormModal({ initialData, onClose, onSave, theme }) {
  const [formData, setFormData] = useState(() => {
    const base = initialData || {
      name: '',
      email: '',
      username: '',
      password: '123',
      role: 'trainer',
      photoUrl: '',
      photoOffsetY: 50,
      assignedTeams: [TEAMS_LIST[0] || 'ALEVÍN A']
    };
    const rawTeams = base.assignedTeams || (base.assignedTeam ? [base.assignedTeam] : []);
    const normalizedTeams = (Array.isArray(rawTeams) && rawTeams.length > 0)
      ? rawTeams
      : (base.role === 'staff' ? ['all'] : [TEAMS_LIST[0] || 'ALEVÍN A']);
    return { ...base, assignedTeams: normalizedTeams };
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const next = { ...prev, [name]: value };
      // Al cambiar a Cuerpo Técnico por primera vez en un usuario nuevo, preselecciona el primer equipo
      if (name === 'role' && value === 'staff' && (!prev.assignedTeams || prev.assignedTeams.length === 0)) {
        next.assignedTeams = [TEAMS_LIST[0] || 'ALEVÍN A'];
      }
      return next;
    });
  };

  const handleImageUpload = useImageUploader((base64) => setFormData(prev => ({ ...prev, photoUrl: base64 })));

  const currentTeams = Array.isArray(formData.assignedTeams) ? formData.assignedTeams : [];
  const isAllTeams = currentTeams.includes('all');

  const selectAllTeamsForStaff = () => {
    setFormData(prev => ({ ...prev, assignedTeams: ['all'] }));
  };

  const toggleStaffTeam = (teamName) => {
    setFormData(prev => {
      const clean = (prev.assignedTeams || []).filter(t => t !== 'all');
      const exists = clean.includes(teamName);
      const next = exists ? clean.filter(t => t !== teamName) : [...clean, teamName];
      return {
        ...prev,
        assignedTeams: next.length > 0 ? next : [teamName]
      };
    });
  };

  const handleSubmitSave = () => {
    const payload = { ...formData };
    if (payload.role !== 'staff') {
      payload.assignedTeams = ['all'];
    } else if (!Array.isArray(payload.assignedTeams) || payload.assignedTeams.length === 0) {
      payload.assignedTeams = [TEAMS_LIST[0] || 'ALEVÍN A'];
    }
    onSave(payload);
  };

  const inputClass = "w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 outline-none font-bold text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:ring-2 focus:ring-blue-900 dark:focus:ring-sky-500 transition-colors";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b18]/80 backdrop-blur-md p-4 no-print">
      <div className={`w-full max-w-md rounded-[2.25rem] border ${theme.border} bg-white dark:bg-slate-800 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden`}>
        <div className="px-7 py-5 bg-gradient-to-r from-[#142042] via-[#101936] to-[#1a1635] text-white flex justify-between items-center">
          <h2 className="text-xl font-black italic tracking-tight uppercase flex items-center gap-2.5 text-white">
            <Key className="text-emerald-400" size={20} /> {initialData ? 'Editar Usuario' : 'Crear Usuario'}
          </h2>
          <button onClick={onClose} className="w-9 h-9 flex items-center justify-center bg-white/10 hover:bg-red-500/30 text-slate-300 hover:text-white rounded-full transition-colors cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <div className="p-7 space-y-4 overflow-y-auto custom-scrollbar">
          <div className="flex flex-col items-center justify-center mb-2">
            <label className="w-24 h-24 rounded-[1.5rem] border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 flex items-center justify-center cursor-pointer overflow-hidden relative group shadow-md">
              {formData.photoUrl ? (
                <img src={formData.photoUrl} className="w-full h-full object-cover" style={{ objectPosition: `center ${formData.photoOffsetY ?? 50}%` }} alt="Perfil" />
              ) : (
                <User size={36} className="text-slate-300 dark:text-slate-600" />
              )}
              <div className="absolute inset-0 bg-blue-950/60 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Upload size={18} className="text-white" />
              </div>
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
            {formData.photoUrl && (
              <div className="w-32 mt-3">
                <div className="flex justify-center text-[9px] font-black tracking-widest uppercase text-slate-400 mb-1">Ajustar encuadre</div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={formData.photoOffsetY ?? 50}
                  onChange={(e) => setFormData({ ...formData, photoOffsetY: e.target.value })}
                  className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 pl-1">Nombre Completo</label>
            <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="Ej: Pablo Fernández" className={inputClass} />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 pl-1">Usuario</label>
            <input type="text" name="username" value={formData.username} onChange={handleChange} placeholder="Ej: pablo.f" className={inputClass} />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 pl-1">Email</label>
            <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="usuario@atleti.com" className={inputClass} />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 pl-1">Contraseña</label>
            <input type="text" name="password" value={formData.password} onChange={handleChange} placeholder="Contraseña de acceso" className={inputClass} />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 pl-1">Rol del Sistema</label>
            <select name="role" value={formData.role} onChange={handleChange} className={`${inputClass} cursor-pointer`}>
              <option value="trainer">Entrenador (Edita sus porteros)</option>
              <option value="staff">Cuerpo Técnico (Solo lectura)</option>
              <option value="admin">Administrador (Control total)</option>
            </select>
          </div>

          {/* PANEL EXCLUSIVO PARA CUERPO TÉCNICO: ASIGNACIÓN DE EQUIPO(S) */}
          {formData.role === 'staff' && (
            <div className="rounded-2xl p-4 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 space-y-3 animate-in fade-in duration-200">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-[#272E61] dark:text-sky-300">
                  Equipo Asignado (Visibilidad Exclusiva)
                </label>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                  Este miembro del cuerpo técnico verá únicamente los porteros, partidos, gráficas e informes de la categoría marcada.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {TEAMS_LIST.map((team) => {
                  const isSelected = !isAllTeams && currentTeams.includes(team);
                  return (
                    <button
                      key={team}
                      type="button"
                      onClick={() => toggleStaffTeam(team)}
                      className={`px-3 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#272E61] dark:bg-sky-500 text-white border-[#272E61] dark:border-sky-400 shadow-md'
                          : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#272E61]'
                      }`}
                    >
                      <Shield size={12} className={isSelected ? 'text-[#FF5A4F] dark:text-white' : 'text-slate-400'} />
                      <span>{team}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={selectAllTeamsForStaff}
                className={`w-full py-2 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all cursor-pointer ${
                  isAllTeams
                    ? 'bg-[#CB3524] text-white border-[#CB3524] shadow-md'
                    : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:text-[#272E61]'
                }`}
              >
                Coordinación · Ver Todas las Categorías
              </button>
            </div>
          )}
        </div>

        <div className="px-7 py-5 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-3 bg-slate-50 dark:bg-slate-900/50">
          <button
            onClick={onClose}
            className="px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500 bg-white dark:bg-slate-800 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors border border-slate-200 dark:border-slate-700 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            onClick={handleSubmitSave}
            className="px-7 py-3 rounded-2xl font-black text-xs uppercase tracking-widest bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white transition-all shadow-lg shadow-emerald-500/25 cursor-pointer"
          >
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
}

// --- COMPONENTES UI PEQUEÑOS ---
const SidebarItem = ({ icon, label, active, onClick, collapsed }) => (
  <button 
    onClick={onClick}
    title={collapsed ? label : ''}
    className={`w-full flex items-center ${collapsed ? 'justify-center px-2' : 'justify-start px-3.5'} py-2.5 rounded-2xl transition-all duration-200 group relative
      ${active 
        ? 'bg-white/15 backdrop-blur-md text-white border border-white/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.25),0_4px_12px_rgba(0,0,0,0.15)] font-extrabold' 
        : 'text-blue-100/85 hover:text-white hover:bg-white/10 border border-transparent font-semibold'}
    `}
  >
    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all
      ${active 
        ? 'bg-[#CB3524]/30 text-[#FF6B61] border border-[#FF6B61]/40 shadow-inner' 
        : 'text-blue-200/75 group-hover:text-white'}
    `}>
      {React.cloneElement(icon, { size: 19, strokeWidth: active ? 2.4 : 2 })}
    </div>
    {!collapsed && (
      <span className="ml-3 text-[15px] tracking-wide truncate">{label}</span>
    )}
  </button>
);

const ProfileRow = ({ label, value, theme }) => (
  <div className="flex justify-between items-end border-b border-slate-200 dark:border-slate-700/50 pb-2">
    <span className={`text-[10px] font-black uppercase tracking-widest ${theme.textMuted}`}>{label}</span>
    <span className="font-bold text-sm text-blue-950 dark:text-white">{value}</span>
  </div>
);

const StatCard = ({ title, value, subtitle, color, percent, showPercentInside, theme, darkMode }) => (
  <div className={`p-5 rounded-[1.75rem] border ${theme.border} ${theme.card} hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between relative overflow-hidden`}>
    <div className="flex justify-between items-start gap-2 mb-3 relative z-10">
      <h4 className={`text-[10px] uppercase tracking-widest font-extrabold ${theme.textMuted} leading-snug`}>{title}</h4>
      <div className="w-11 h-11 relative flex-shrink-0">
        <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
          <path className={darkMode ? "stroke-slate-700/70" : "stroke-slate-200/80"} strokeWidth="3.8" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
          {percent > 0 && (
            <path className={`${color}`} strokeWidth="3.8" strokeLinecap="round" fill="none" strokeDasharray={`${percent}, 100`} d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
          )}
        </svg>
        {showPercentInside && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className={`text-[9px] font-black ${darkMode ? 'text-slate-100' : 'text-slate-700'}`}>{percent}%</span>
          </div>
        )}
      </div>
    </div>
    <div className="relative z-10">
      <p className="text-3xl font-extrabold tracking-tight text-blue-950 dark:text-white leading-none">{value}</p>
      <p className={`text-[10px] font-semibold ${theme.textMuted} truncate mt-1.5`}>{subtitle}</p>
    </div>
  </div>
);
// ==========================================
// MÓDULO DE INFORMES VISION OS (Con Historial Filtrable, Pestañas Cristal, Borrador, Edición y PDF)
// ==========================================
function ModuleInformes({ gks, matches = [], rivals = [], activeSeason = '2026/27', theme, darkMode, role, onSave, onDelete, existingReports = [], showNotification }) {
  const isReadOnlyStaff = role === 'staff';
  const [activeTab, setActiveTab] = useState(() => (role === 'staff' ? 'historial' : 'formulario')); // 'formulario' | 'historial'
  const [informeEditId, setInformeEditId] = useState(null);

  useEffect(() => {
    if (isReadOnlyStaff && activeTab !== 'historial') {
      setActiveTab('historial');
    }
  }, [isReadOnlyStaff, activeTab]);
  const [histTypeFilter, setHistTypeFilter] = useState('todos');
  const [histSearch, setHistSearch] = useState('');

  const [tipoInforme, setTipoInforme] = useState('trimestral');
  const [porteroSeleccionado, setPorteroSeleccionado] = useState('');

  const MATCHDAY_OPTIONS = [
    'Grupos J1', 'Grupos J2', 'Grupos J3', 'Grupos J4', 'Grupos J5',
    'Grupos J6', 'Grupos J7', 'Grupos J8', '1/16 final', '1/8 final',
    '1/4 final', 'Semifinal', 'Final', '3º-4º puesto'
  ];

  const REPORT_TYPES_META = [
    { id: 'trimestral', label: 'Trimestral', fullLabel: 'Informe Trimestral', badge: 'bg-cyan-500/25 text-cyan-200 border-cyan-300/40', iconColor: 'text-cyan-300 bg-cyan-400/15 border-cyan-300/25' },
    { id: 'parcial', label: 'Hasta la Fecha', fullLabel: 'Corte Acumulado Hasta la Fecha', badge: 'bg-teal-500/25 text-teal-200 border-teal-300/45', iconColor: 'text-teal-300 bg-teal-400/15 border-teal-300/25' },
    { id: 'final', label: 'Final Temp.', fullLabel: 'Informe Final de Temporada', badge: 'bg-amber-400/25 text-amber-200 border-amber-300/45', iconColor: 'text-amber-300 bg-amber-400/15 border-amber-300/25' },
    { id: 'partido', label: 'Partido', fullLabel: 'Informe de Partido', badge: 'bg-sky-500/20 text-sky-300 border-sky-400/30', iconColor: 'text-sky-300 bg-sky-400/15 border-sky-300/25' },
    { id: 'semestral', label: 'Semestral', fullLabel: 'Evaluación Semestral', badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/30', iconColor: 'text-indigo-300 bg-indigo-400/15 border-indigo-300/25' },
    { id: 'torneo', label: 'Torneo', fullLabel: 'Informe de Torneo', badge: 'bg-amber-500/20 text-amber-300 border-amber-400/30', iconColor: 'text-amber-400 bg-amber-500/15 border-amber-400/25' },
    { id: 'flash', label: 'Flash Scouting', fullLabel: 'Scouting Flash', badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30', iconColor: 'text-emerald-300 bg-emerald-400/15 border-emerald-300/25' },
    { id: 'objetivos', label: 'Objetivos', fullLabel: 'Plan de Objetivos', badge: 'bg-rose-500/20 text-rose-300 border-rose-400/30', iconColor: 'text-rose-300 bg-rose-400/15 border-rose-300/25' }
  ];

  const renderModalityIcon = (typeId, size = 14) => {
    const props = {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2.2",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      className: "shrink-0"
    };
    switch (typeId) {
      case 'trimestral': // Calendario por bloques trimestrales
        return (
          <svg {...props}>
            <rect x="3" y="4" width="18" height="18" rx="3" />
            <path d="M16 2v4M8 2v4M3 10h18" />
            <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01" />
          </svg>
        );
      case 'parcial': // Reloj / corte acumulado al día
        return (
          <svg {...props}>
            <circle cx="12" cy="12" r="9" />
            <polyline points="12 7 12 12 15.5 14" />
          </svg>
        );
      case 'final': // Medalla de cierre de temporada
        return (
          <svg {...props}>
            <circle cx="12" cy="8" r="5" />
            <path d="M8.5 12.2 7 21l5-2.5L17 21l-1.5-8.8" />
          </svg>
        );
      case 'partido': // Terreno de juego / partido oficial
        return (
          <svg {...props}>
            <rect x="2" y="5" width="20" height="14" rx="2" />
            <line x1="12" y1="5" x2="12" y2="19" />
            <circle cx="12" cy="12" r="2.8" />
            <path d="M2 9h3v6H2M22 9h-3v6h3" />
          </svg>
        );
      case 'semestral': // Expediente / evaluación semestral
        return (
          <svg {...props}>
            <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
            <rect x="9" y="3" width="6" height="4" rx="1" />
            <path d="M9 14l2 2 4-4" />
          </svg>
        );
      case 'torneo': // Copa / trofeo de torneo
        return (
          <svg {...props}>
            <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
            <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
            <path d="M4 22h16" />
            <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
            <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
            <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
          </svg>
        );
      case 'flash': // Rayo / scouting flash
        return (
          <svg {...props}>
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
          </svg>
        );
      case 'objetivos': // Diana de objetivos
        return (
          <svg {...props}>
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="5" />
            <circle cx="12" cy="12" r="1.5" fill="currentColor" />
          </svg>
        );
      default:
        return null;
    }
  };

  const defaultTrim1 = getTrimesterDefaultDates('1º Trimestre', activeSeason || '2026/27');
  const initialFormState = {
    fecha: new Date().toISOString().split('T')[0],
    titulo: '', contenido: '', rival: '', nota: '5',
    // Trimestral / Corte Parcial / Final Integral 360°
    trimestrePeriodo: '1º Trimestre',
    trimTemporada: activeSeason || '2026/27',
    trimFechaDesde: defaultTrim1.from,
    trimFechaHasta: defaultTrim1.to,
    trimValTecnica: '4',
    trimValTactica: '4',
    trimValFisica: '4',
    trimValMental: '4',
    trimEvolucion: '',
    trimAspectosMejora: '',
    trimObjetivosProx: '',
    // Semestral
    jornadaActual: '', convocatorias: '', titular: '', minPos1: '', minPos2: '', golesEncajados: '', ausenciaLesion: '', ausenciaDisciplina: '', ausenciaDecTecnica: '', torneosAsistidos: '', torneosConvocado: '', repTecDefensivo: '3', repTecOfensivo: '3', adecuacionRecursos: '3', nivelCompetitivo: '3', constanciaRendimiento: '3', comprensionJuego: '3', implicacionEntrenamientos: '3', liderazgoGrupo: '3', destrezaGeneral: '3', concienciaObjetivos: '3', motivacionIndividual: '3', comportamientoActitudinal: '3', posicionBasica: '3', blocaje: '3', colocacion: '3', desplazamientosCaidas: '3', dominioArea: '3', reinicioJuego: '3', unoContraUno: '3', velocidadEspecifica: '3', agilidad: '3', ataque: '3', transDef: '3', defensa: '3', transOf: '3', obsTecnicoTacticas: '', sociabilidad: '3', constanciaAct: '3', disciplina: '3', actitud: '3', compromiso: '3', evolucion: '3', obsActitudinales: '', eval1Media: '', eval1Asig: '', eval1Susp: '', eval2Media: '', eval2Asig: '', eval2Susp: '', eval3Media: '', eval3Asig: '', eval3Susp: '', valoracionGeneral: 'MEDIA',
    // Partido
    partidoCompeticion: '', partidoJornada: '', partidoResultado: '', partidoTitular: 'Titular', partidoMinutos: '', statParadas: 0, statGoles: 0, statSalidas: 0, statCentros: 0, statPases: 0, stat1v1: 0, statErrores: 0, statABP: 0,
    valParadas: '', obsParadas: '', valGoles: '', obsGoles: '', valAereo: '', obsAereo: '', valPies: '', obsPies: '', valFueraArea: '', obsFueraArea: '', val1v1: '', obs1v1: '', valABP: '', obsABP: '', valComunicacion: '', obsComunicacion: '', valMental: '', obsMental: '',
    partidoCronologiaList: [], partidoVideos: '', partidoComparativa: '', valTecnicoPartido: '3', valTacticoPartido: '3', valFisicoPartido: '3', valMentalPartido: '3', planFortalezas: '', planDebilidades: '', planObjetivos: '',
    // Torneo
    ubicacionTorneo: '', hotelTorneo: '', logoTorneo: '', partidosTorneo: [], ctxNivel: '3', ctxLogistica: '3', ctxCarga: '3', ctxInstalaciones: '3', medInicial: '', medIncidencias: '', valPersonalidad: '3', valMando: '3', valConc: '3', valError: '3', valConfianza: '3', valMentalidad: '3', valActitudGol: '3', valPrimerUltimo: '3', valRitmo: '3', valMejoraBajon: '3', valEntorno: '3', val1v1: '3', valOrg: '3', valCom: '3', obsPenaltis: '', obsDecisivas: '', obsPos: '', obsImprovements: '',
    // Flash
    flashTipo: '', flashAltura: '', flashNivel: '', flashPotencial: '', flashPersonalidad: '', flashComunicacionTipo: '', flashComunicacionNota: '3', flashConcentracionNota: '3', flashResilienciaNota: '3', flashObsOf: '', flashObsDef: '', flashEstado: '', flashPropuesta: '', flashJustificacion: '',
    // Objetivos
    objDefBlocajeFrontal: '', objDefBlocajeLatRaso: '', objDefBlocajeLatMed: '', objDefDesvioRaso: '', objDefDesvioMed: '', objDefReduccion: '', objDefApertura: '', objDefReincorp: '', objDefBlocajeAereo: '', objDefDespeje: '', objOfPaseManoRaso: '', objOfPaseManoAlto: '', objOfPaseManoPicado: '', objOfPerfilamiento: '', objOfPaseRasoPie: '', objOfPaseAltoPie: '', objOfVoleas: '', objObservacionFinal: '', objetivo1: '', objetivo2: '', objetivo3: ''
  };

  const [formData, setFormData] = useState(initialFormState);

  const handleChange = (e) => setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  const handleCounter = (field, delta) => setFormData(prev => ({ ...prev, [field]: Math.max(0, (parseInt(prev[field]) || 0) + delta) }));

  const handleCopyData = (reportId) => {
    const report = existingReports.find(r => r.id === reportId);
    if (report) {
      setFormData(prev => ({
        ...prev, titulo: report.titulo || '', fecha: report.fecha || prev.fecha, ubicacionTorneo: report.ubicacionTorneo || '',
        hotelTorneo: report.hotelTorneo || '', logoTorneo: report.logoTorneo || '',
        partidosTorneo: (report.partidosTorneo || []).map(m => ({
          ...m,
          id: Date.now() + Math.random(),
          goalsConcededByGk: '-',
          minutes: ''
        }))
      }));
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => { setFormData(prev => ({ ...prev, logoTorneo: reader.result })); };
      reader.readAsDataURL(file);
    }
  };

  const addMatch = () => setFormData(prev => ({
    ...prev,
    partidosTorneo: [
      ...prev.partidosTorneo,
      {
        id: Date.now(),
        matchday: 'Grupos J1',
        rival: '',
        country: 'España',
        goalsATM: '-',
        goalsRival: '-',
        goalsConcededByGk: '-',
        minutes: '',
        penATM: '-',
        penRival: '-',
        penOutcome: ''
      }
    ]
  }));
  const removeMatch = (id) => setFormData(prev => ({ ...prev, partidosTorneo: prev.partidosTorneo.filter(m => m.id !== id) }));
  const updateMatch = (id, field, value) => setFormData(prev => ({ ...prev, partidosTorneo: prev.partidosTorneo.map(m => m.id === id ? { ...m, [field]: value } : m) }));

  const handleEdit = (report) => {
    setTipoInforme(report.tipo);
    setPorteroSeleccionado(report.gkId);
    setInformeEditId(report.id);
    setFormData({ ...initialFormState, ...report });
    setActiveTab('formulario');
  };

  const resetForm = () => {
    setInformeEditId(null);
    setPorteroSeleccionado('');
    setFormData(initialFormState);
  };

  const handleSaveSubmit = async (e, isDraft = false) => {
    e.preventDefault();
    if (!porteroSeleccionado) { showNotification("Debes seleccionar un portero", "error"); return; }

    const gkInfo = gks.find(g => g.id === porteroSeleccionado);
    const isDossierType = tipoInforme === 'trimestral' || tipoInforme === 'parcial' || tipoInforme === 'final';
    const snapshotExtra = isDossierType ? {
      snapshotSkills: (informeEditId && Array.isArray(formData.snapshotSkills) && formData.snapshotSkills.length > 0)
        ? formData.snapshotSkills
        : (Array.isArray(gkInfo?.skills) ? gkInfo.skills.map(s => ({ ...s })) : []),
      snapshotForm: (informeEditId && formData.snapshotForm !== undefined && formData.snapshotForm !== '')
        ? formData.snapshotForm
        : (gkInfo?.form ?? 5.0)
    } : {};

    const informeAguardar = {
      ...formData,
      ...snapshotExtra,
      tipo: tipoInforme,
      gkId: porteroSeleccionado,
      gkName: gkInfo?.name || 'Desconocido',
      category: gkInfo?.team || '',
      fechaCreacion: new Date().toISOString(),
      isDraft: isDraft
    };

    if (informeEditId) informeAguardar.id = informeEditId;

    const savedId = await onSave(informeAguardar);

    if (!isDraft && savedId !== null) {
      if (!informeAguardar.id) informeAguardar.id = savedId;
      exportarInformePDFVectorial(gkInfo, informeAguardar, darkMode, showNotification, matches, rivals, activeSeason);
    }

    resetForm();
    setActiveTab('historial');
  };

  // Clases estilizadas estilo visionOS que alimentan automáticamente todos los sub-formularios
  const inputClass = "w-full bg-white/90 dark:bg-slate-900/70 backdrop-blur-md border border-slate-200/90 dark:border-white/10 rounded-2xl px-4 py-3 text-slate-800 dark:text-white font-semibold placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-400 outline-none transition-all text-sm shadow-sm";
  const sectionTitleClass = "text-xs font-black uppercase tracking-widest text-blue-950 dark:text-sky-300 border-b border-slate-200/80 dark:border-white/10 pb-2.5 mb-5 mt-8 flex items-center gap-2";
  const labelClass = "block text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5 pl-1";

  const renderRadioGroup = (name, max, label) => (
    <div className="flex items-center justify-between p-3.5 bg-white/75 dark:bg-slate-900/50 backdrop-blur-md rounded-2xl border border-slate-200/70 dark:border-white/10 flex-wrap gap-2 shadow-xs">
      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 w-full sm:w-1/2 leading-tight">{label}</span>
      <div className="flex gap-1.5 w-full sm:w-auto justify-end">
        {Array.from({ length: max }, (_, i) => i + 1).map(num => (
          <div
            key={num}
            onClick={() => setFormData(prev => ({ ...prev, [name]: String(num) }))}
            className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black cursor-pointer transition-all select-none ${
              formData[name] === String(num)
                ? 'bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-md shadow-blue-500/25 scale-105'
                : 'bg-slate-100/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/80 dark:border-white/10 hover:border-sky-400'
            }`}
          >
            {num}
          </div>
        ))}
      </div>
    </div>
  );

  const renderColoredRadioGroup = (name, label) => {
    const getColorClass = (num, isSelected) => {
      if (!isSelected) return 'bg-slate-100/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200/80 dark:border-white/10 hover:border-slate-400';
      if (num === 1 || num === 2) return 'bg-red-600 text-white shadow-md border-red-500 scale-105';
      if (num === 3) return 'bg-orange-500 text-white shadow-md border-orange-400 scale-105';
      if (num === 4) return 'bg-amber-400 text-blue-950 shadow-md border-amber-300 scale-105';
      if (num === 5) return 'bg-emerald-500 text-white shadow-md border-emerald-400 scale-105';
      return '';
    };

    return (
      <div className="flex items-center justify-between p-3.5 bg-white/75 dark:bg-slate-900/50 backdrop-blur-md rounded-2xl border border-slate-200/70 dark:border-white/10 flex-wrap gap-2 shadow-xs">
        <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 w-full sm:w-1/2 leading-tight">{label}</span>
        <div className="flex gap-1.5 w-full sm:w-auto justify-end">
          {[1, 2, 3, 4, 5].map(num => (
            <div
              key={num}
              onClick={() => setFormData(prev => ({ ...prev, [name]: String(num) }))}
              className={`border w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black cursor-pointer transition-all select-none ${getColorClass(num, formData[name] === String(num))}`}
            >
              {num}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const torneosPrevios = existingReports.filter(r => r.tipo === 'torneo');

  const cronoOptions = useMemo(() => {
    const opts = [];
    for (let i = 1; i <= 45; i++) opts.push(`1T - ${i}'`);
    opts.push(`1T - 45+'`);
    for (let i = 46; i <= 90; i++) opts.push(`2T - ${i}'`);
    opts.push(`2T - 90+'`);
    opts.push(`Prórroga`);
    opts.push(`Penaltis`);
    return opts;
  }, []);

  const addCronologia = () => setFormData(prev => ({ ...prev, partidoCronologiaList: [...(prev.partidoCronologiaList || []), { id: Date.now(), minuto: "1T - 1'", accion: '' }] }));
  const removeCronologia = (id) => setFormData(prev => ({ ...prev, partidoCronologiaList: prev.partidoCronologiaList.filter(c => c.id !== id) }));
  const updateCronologia = (id, field, value) => setFormData(prev => ({ ...prev, partidoCronologiaList: prev.partidoCronologiaList.map(c => c.id === id ? { ...c, [field]: value } : c) }));

  const renderPartidoField = (num, title, stateValName, stateObsName, type, options) => (
    <div className="bg-white/70 dark:bg-slate-900/50 backdrop-blur-md p-5 rounded-[1.75rem] border border-slate-200/80 dark:border-white/10 shadow-xs flex flex-col gap-3">
      <label className={labelClass}>{num} — {title}</label>
      {type === 'select' ? (
        <select value={formData[stateValName]} onChange={handleChange} name={stateValName} className={`${inputClass} !py-2.5 font-bold cursor-pointer`}>
          <option value="">- Seleccionar -</option>
          {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
        </select>
      ) : (
        <div className="flex flex-wrap gap-2">
          {options.map(opt => (
            <button
              type="button"
              key={opt}
              onClick={() => setFormData(prev => ({ ...prev, [stateValName]: opt }))}
              className={`px-3 py-2 text-[10px] font-black uppercase tracking-wider rounded-xl border transition-all flex-1 min-w-[115px] ${
                formData[stateValName] === opt
                  ? 'bg-[#142042] dark:bg-sky-500 border-blue-400/40 text-white shadow-md'
                  : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-sky-400'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      )}
      <input
        type="text"
        name={stateObsName}
        value={formData[stateObsName]}
        onChange={handleChange}
        placeholder="Observación táctica opcional..."
        className={`${inputClass} !py-2.5 !text-xs`}
      />
    </div>
  );

  const selectedGkPreview = gks.find(g => g.id === porteroSeleccionado) || null;
  const draftsCount = existingReports.filter(r => r.isDraft).length;
  const completedCount = existingReports.length - draftsCount;

  const filteredReports = useMemo(() => {
    return [...existingReports]
      .filter(rep => {
        if (isReadOnlyStaff && rep.isDraft) return false;
        if (histTypeFilter !== 'todos' && rep.tipo !== histTypeFilter) return false;
        if (histSearch.trim()) {
          const gk = gks.find(g => g.id === rep.gkId);
          const haystack = `${gk?.name || rep.gkName || ''} ${rep.titulo || ''} ${rep.rival || ''} ${rep.tipo || ''}`.toLowerCase();
          if (!haystack.includes(histSearch.toLowerCase().trim())) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.fechaCreacion) - new Date(a.fechaCreacion));
  }, [existingReports, histTypeFilter, histSearch, gks]);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* CABECERA VISION OS + PESTAÑAS SEGMENTADAS EN CRISTAL */}
      <div className="rounded-[1.75rem] p-5 sm:p-6 bg-gradient-to-r from-[#142042] via-[#101936] to-[#1a1635] text-white border border-white/15 shadow-[0_15px_35px_rgba(10,16,41,0.25)] flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-white flex items-center gap-2">
            <FileText size={18} className="text-sky-400" /> Centro de Informes · Evaluación Técnica
          </h2>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mt-1">
            Seguimiento individual, torneos, scouting y exportación PDF · {completedCount} emitidos {draftsCount > 0 ? `· ${draftsCount} borradores` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          {isReadOnlyStaff ? (
            <div className="flex items-center gap-2">
              <span className="px-4 py-2 rounded-full bg-sky-500/20 border border-sky-400/35 text-[11px] font-black uppercase tracking-wider text-sky-200">
                📚 Historial ({completedCount})
              </span>
              <span className="px-3.5 py-2 rounded-full bg-white/10 border border-white/15 text-[10px] font-black uppercase tracking-widest text-blue-200">
                Solo Lectura
              </span>
            </div>
          ) : (
            <div className="flex bg-black/30 p-1 rounded-full border border-white/15 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setActiveTab('formulario')}
                className={`flex-1 sm:flex-initial px-5 py-2 rounded-full text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                  activeTab === 'formulario'
                    ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {informeEditId ? '✏️ Editando' : '📝 Nuevo Informe'}
              </button>
              <button
                type="button"
                onClick={() => { setActiveTab('historial'); resetForm(); }}
                className={`flex-1 sm:flex-initial px-5 py-2 rounded-full text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                  activeTab === 'historial'
                    ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                📚 Historial ({existingReports.length})
              </button>
            </div>
          )}
        </div>
      </div>

      {/* PESTAÑA HISTORIAL EN TARJETAS SCOUTING VISION OS */}
      {activeTab === 'historial' && (
        <div className="space-y-5 mb-12 animate-in fade-in slide-in-from-bottom-4">
          {/* Barra de Filtros y Buscador */}
          <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {[{ id: 'todos', label: 'Todos' }, ...REPORT_TYPES_META].map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setHistTypeFilter(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[10px] font-black uppercase tracking-widest border transition-all cursor-pointer ${
                    histTypeFilter === t.id
                      ? 'bg-[#142042] dark:bg-sky-500 text-white border-blue-400/40 shadow-md'
                      : 'bg-white/80 dark:bg-slate-800/70 backdrop-blur-md border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:text-blue-950 dark:hover:text-white'
                  }`}
                >
                  {t.id !== 'todos' && renderModalityIcon(t.id, 12)}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            <div className="relative md:w-64">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={histSearch}
                onChange={(e) => setHistSearch(e.target.value)}
                placeholder="Buscar por portero o rival..."
                className="w-full bg-white/85 dark:bg-slate-800/80 backdrop-blur-md border border-slate-200/80 dark:border-white/15 rounded-full pl-9 pr-4 py-2 text-xs font-semibold text-slate-800 dark:text-white placeholder-slate-400 outline-none focus:border-sky-400"
              />
            </div>
          </div>

          {filteredReports.length === 0 ? (
            <div className={`text-center py-16 rounded-[2rem] border ${theme.border} ${theme.card}`}>
              <FileText className="w-10 h-10 text-slate-400 mx-auto mb-3 opacity-60" />
              <p className="text-xs font-black uppercase tracking-widest text-slate-400">
                No hay informes que coincidan con este filtro
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredReports.map(rep => {
                const gk = gks.find(g => g.id === rep.gkId) || { name: rep.gkName || 'Desconocido', photoUrl: '', team: '' };
                const fParts = (rep.fecha || '').split('-');
                const fStr = fParts.length === 3 ? `${fParts[2]}/${fParts[1]}/${fParts[0]}` : rep.fecha;
                const meta = REPORT_TYPES_META.find(m => m.id === rep.tipo) || REPORT_TYPES_META[0];
                const contextSub = rep.tipo === 'final'
                  ? `Temporada Completa · ${rep.trimTemporada || activeSeason}`
                  : rep.tipo === 'parcial'
                    ? `Corte Acumulado · Temp. ${rep.trimTemporada || activeSeason}`
                    : rep.tipo === 'trimestral'
                      ? `${rep.trimestrePeriodo || '1º Trimestre'} · Temp. ${rep.trimTemporada || activeSeason}`
                      : rep.tipo === 'torneo' && rep.titulo
                        ? rep.titulo
                        : rep.tipo === 'partido' && rep.rival
                          ? `vs ${rep.rival}`
                          : (gk.team || 'Atlético de Madrid');

                // Resolver Logo del Torneo (o Escudo Rival si es Informe de Partido)
                const tournamentLogo = rep.tipo === 'torneo' ? (rep.logoTorneo || '') : '';
                const matchRivalLogo = (rep.tipo === 'partido' && rep.rival && typeof resolveTournamentMatchShieldUrl === 'function')
                  ? resolveTournamentMatchShieldUrl({ rival: rep.rival, rivalId: rep.rivalId }, rivals)
                  : '';
                const centerBadgeImg = tournamentLogo || matchRivalLogo;

                return (
                  <div
                    key={rep.id}
                    className="group rounded-[1.75rem] p-5 bg-gradient-to-br from-[#1d3168] via-[#15244d] to-[#0e1938] text-white border border-sky-300/25 hover:border-sky-300/55 shadow-[inset_0_1px_1px_rgba(255,255,255,0.16),0_14px_32px_rgba(7,11,24,0.32)] hover:-translate-y-0.5 transition-all flex items-center justify-between gap-3.5"
                  >
                    {/* Izquierda: Foto Portero + Info del Informe */}
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-[#33589e] via-[#223d72] to-[#132347] border border-sky-300/35 overflow-hidden shrink-0 shadow-md">
                        <img
                          src={gk.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${gk.name}`}
                          className="w-full h-full object-cover"
                          style={{ objectPosition: 'center 15%' }}
                          alt=""
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${meta.badge}`}>
                            {meta.label}
                          </span>
                          {rep.tipo === 'torneo' && rep.posFinalTorneo && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-300/35 text-[9px] font-black uppercase tracking-wider text-amber-200">
                              {rep.posFinalTorneo}
                            </span>
                          )}
                          {rep.isDraft && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-500/25 border border-amber-400/40 text-[9px] font-black uppercase tracking-wider text-amber-200">
                              Borrador
                            </span>
                          )}
                        </div>

                        <div className="font-extrabold text-sm sm:text-base text-white truncate">
                          {gk.name}
                        </div>
                        <div className="text-[11px] font-semibold text-slate-300 truncate mt-0.5" title={`${contextSub} · ${fStr}`}>
                          {contextSub} · <span className="text-sky-300 font-bold tabular-nums">{fStr}</span>
                        </div>

                        {rep.tipo === 'torneo' && Array.isArray(rep.partidosTorneo) && (() => {
                          const penMatches = rep.partidosTorneo
                            .map(pm => ({ pm, info: resolveTournamentPenaltyInfo(pm) }))
                            .filter(x => x.info);
                          if (penMatches.length === 0) return null;
                          return (
                            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                              {penMatches.map(({ pm, info }, pIdx) => (
                                <span
                                  key={pIdx}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${
                                    info.isAtmWin
                                      ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                                      : 'bg-rose-500/20 text-rose-200 border-rose-400/40'
                                  }`}
                                  title={`${pm.matchday || 'Partido'} vs ${pm.rival || 'Rival'}: ${pm.goalsATM}-${pm.goalsRival} (${info.penShortBadge}) · ${info.statusText}`}
                                >
                                  ⚽ {pm.matchday ? `${pm.matchday}: ` : ''}{pm.goalsATM}-{pm.goalsRival} ({info.penShortBadge} · {info.isAtmWin ? 'PASA ATM' : 'ATM ELIM.'})
                                </span>
                              ))}
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                    {/* Derecha: Medallón Perla con Logo del Torneo + Botones de Acción */}
                    <div className="flex items-center gap-3 shrink-0">
                      {centerBadgeImg ? (
                        <div
                          className="w-12 h-12 rounded-2xl bg-gradient-to-b from-white via-slate-50 to-slate-200/95 border border-white/90 ring-4 ring-white/[0.08] p-1.5 flex items-center justify-center shadow-[0_8px_18px_rgba(0,0,0,0.32),inset_0_1px_1px_#ffffff] group-hover:scale-105 transition-transform shrink-0"
                          title={rep.titulo || rep.rival || 'Competición'}
                        >
                          <img
                            src={centerBadgeImg}
                            alt={rep.titulo || 'Logo'}
                            className="w-full h-full object-contain drop-shadow-[0_2px_3px_rgba(15,23,42,0.2)]"
                          />
                        </div>
                      ) : rep.tipo === 'torneo' ? (
                        <div
                          className="w-12 h-12 rounded-2xl bg-amber-400/12 border border-amber-300/30 flex items-center justify-center text-amber-300 shadow-inner shrink-0"
                          title={rep.titulo || 'Torneo'}
                        >
                          <Trophy size={20} />
                        </div>
                      ) : null}

                      <div className="flex items-center gap-1.5">
                        {!rep.isDraft && (
                          <button
                            onClick={() => exportarInformePDFVectorial(gk, rep, darkMode, showNotification, matches, rivals, activeSeason)}
                            className="w-9 h-9 rounded-full bg-sky-500/20 hover:bg-sky-500/40 border border-sky-400/35 text-sky-200 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                            title="Descargar PDF Oficial"
                          >
                            <Download size={15} />
                          </button>
                        )}
                        {!isReadOnlyStaff && (
                          <>
                            <button
                              onClick={() => handleEdit(rep)}
                              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-slate-200 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                              title="Editar informe"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => onDelete(rep.id)}
                              className="w-9 h-9 rounded-full bg-red-500/15 hover:bg-red-500/35 border border-red-400/25 text-red-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                              title="Eliminar informe"
                            >
                              <X size={15} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* PESTAÑA FORMULARIO GENERADOR VISION OS */}
      {!isReadOnlyStaff && activeTab === 'formulario' && (
        <div className={`p-5 sm:p-8 rounded-[2rem] border ${theme.border} ${theme.card} mb-12 animate-in fade-in slide-in-from-bottom-4`}>
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between mb-6 pb-5 border-b border-slate-200/80 dark:border-white/10">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-sky-500/15 border border-sky-500/25 flex items-center justify-center shrink-0 text-sky-600 dark:text-sky-400">
                <FileText size={20} />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-black italic tracking-tight uppercase text-blue-950 dark:text-white leading-none">
                  {informeEditId ? 'Edición de Informe Técnico' : 'Generador de Informes'}
                </h2>
                <p className={`text-[10px] font-bold uppercase tracking-widest ${theme.textMuted} mt-1`}>
                  Selecciona plantilla y portero para cumplimentar la evaluación
                </p>
              </div>
            </div>
            {informeEditId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-red-500/10 border border-red-500/25 text-xs font-black text-red-600 dark:text-red-400 hover:bg-red-500/20 uppercase tracking-wider transition-colors"
              >
                <X size={13} /> Cancelar Edición
              </button>
            )}
          </div>

          <form className="space-y-6">
            {/* PANEL SUPERIOR: SELECTOR DE MODALIDAD + PORTERO EN CRISTAL AZUL */}
            <div className="rounded-[1.75rem] p-5 sm:p-6 bg-gradient-to-br from-[#152246] via-[#0f1833] to-[#0a1024] text-white border border-blue-400/20 shadow-lg space-y-5">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-sky-300 mb-2.5">
                  1. Modalidad de Informe
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {REPORT_TYPES_META.map(t => {
                    const isSelected = tipoInforme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setTipoInforme(t.id);
                          if (!informeEditId) {
                            if (t.id === 'parcial') {
                              const r = getTrimesterDefaultDates('parcial', formData.trimTemporada || activeSeason);
                              setFormData(prev => ({ ...prev, trimFechaDesde: r.from, trimFechaHasta: prev.fecha || r.to }));
                            } else if (t.id === 'trimestral') {
                              const r = getTrimesterDefaultDates(formData.trimestrePeriodo || '1º Trimestre', formData.trimTemporada || activeSeason);
                              setFormData(prev => ({ ...prev, trimFechaDesde: r.from, trimFechaHasta: r.to }));
                            }
                          }
                        }}
                        className={`px-3 py-2.5 rounded-2xl text-[11px] font-black uppercase tracking-wider border transition-all flex items-center justify-center gap-2 cursor-pointer ${
                          isSelected
                            ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white border-sky-300/60 shadow-lg shadow-sky-500/25 scale-[1.01]'
                            : 'bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 border-white/10 hover:border-white/25'
                        }`}
                      >
                        <span className={`w-6 h-6 rounded-lg flex items-center justify-center border shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-white/20 text-white border-white/30'
                            : (t.iconColor || 'bg-white/10 text-sky-300 border-white/15')
                        }`}>
                          {renderModalityIcon(t.id, 13)}
                        </span>
                        <span className="truncate">{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-2 border-t border-white/10">
                <div className="md:col-span-8">
                  <label className="block text-[10px] font-black uppercase tracking-widest text-sky-300 mb-2">
                    2. Portero Evaluado *
                  </label>
                  <select
                    value={porteroSeleccionado}
                    onChange={(e) => setPorteroSeleccionado(e.target.value)}
                    className="w-full bg-white/10 hover:bg-white/15 border border-white/20 focus:border-sky-400 rounded-2xl px-4 py-3 text-sm font-extrabold text-white outline-none cursor-pointer transition-colors"
                    required
                  >
                    <option value="" className="text-slate-900">-- Seleccionar portero de la plantilla --</option>
                    {gks && gks.length > 0 ? gks.filter(g => g.status !== 'inactive' || g.id === porteroSeleccionado).map(g => (
                      <option key={g.id} value={g.id} className="text-slate-900">
                        {g.name.toUpperCase()} ({g.team}){g.status === 'inactive' ? ' · [BAJA]' : ''}
                      </option>
                    )) : null}
                  </select>
                </div>

                <div className="md:col-span-4">
                  <div className="h-[52px] px-3.5 rounded-2xl bg-white/[0.06] border border-white/12 flex items-center gap-3">
                    {selectedGkPreview ? (
                      <>
                        <img
                          src={selectedGkPreview.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedGkPreview.name}`}
                          className="w-9 h-9 rounded-xl object-cover border border-sky-400/40 shrink-0"
                          style={{ objectPosition: 'center 15%' }}
                          alt=""
                        />
                        <div className="min-w-0">
                          <span className="block text-[11px] font-extrabold text-white truncate">{selectedGkPreview.name}</span>
                          <span className="block text-[9px] font-bold uppercase tracking-wider text-sky-300 truncate">
                            {selectedGkPreview.team} · #{selectedGkPreview.number || '-'}
                          </span>
                        </div>
                      </>
                    ) : (
                      <span className="text-[11px] font-medium text-slate-400 italic">
                        Ningún portero seleccionado
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-8 pb-10">

              {/* ============================================================== */}
              {/* DOSSIER 360° (TRIMESTRAL, CORTE HASTA LA FECHA Y FINAL TEMP.)  */}
              {/* ============================================================== */}
              {(tipoInforme === 'trimestral' || tipoInforme === 'parcial' || tipoInforme === 'final') && (() => {
                const isFinalMode = tipoInforme === 'final';
                const isParcialMode = tipoInforme === 'parcial';
                const scopedPreviewMatches = filterMatchesForReportPeriod(
                  matches,
                  { ...formData, tipo: tipoInforme },
                  activeSeason
                );
                const liveTrimStats = selectedGkPreview
                  ? computeGkFullTrimestralStats(selectedGkPreview, scopedPreviewMatches)
                  : null;
                const gkSkills = (selectedGkPreview?.skills && selectedGkPreview.skills.length > 0)
                  ? selectedGkPreview.skills
                  : DUMMY_GOALKEEPER.skills;

                return (
                  <div className="space-y-8 animate-in fade-in slide-in-from-bottom-3">
                    {/* Configuración del Periodo (Trimestre exacto / Corte Hasta la Fecha / Temporada Completa) */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      <div>
                        <label className={labelClass}>
                          {isFinalMode ? 'Alcance del Informe' : isParcialMode ? 'Tipo de Corte' : 'Trimestre Evaluado *'}
                        </label>
                        {isFinalMode ? (
                          <div className="h-[46px] px-4 rounded-2xl bg-gradient-to-r from-[#272E61] to-[#234194] text-white border border-amber-300/40 flex items-center gap-2.5 shadow-md">
                            <Trophy size={16} className="text-amber-300 shrink-0" />
                            <span className="text-xs font-black uppercase tracking-wider truncate">
                              Temporada Completa (Todos los Trim.)
                            </span>
                          </div>
                        ) : isParcialMode ? (
                          <div className="h-[46px] px-4 rounded-2xl bg-gradient-to-r from-teal-700 to-cyan-700 text-white border border-teal-300/40 flex items-center gap-2.5 shadow-md">
                            <CalendarDays size={16} className="text-teal-200 shrink-0" />
                            <span className="text-xs font-black uppercase tracking-wider truncate">
                              Acumulado Hasta la Fecha
                            </span>
                          </div>
                        ) : (
                          <div className="grid grid-cols-3 gap-2">
                            {['1º Trimestre', '2º Trimestre', '3º Trimestre'].map((q) => (
                              <button
                                key={q}
                                type="button"
                                onClick={() => {
                                  const r = getTrimesterDefaultDates(q, formData.trimTemporada || activeSeason);
                                  setFormData(prev => ({
                                    ...prev,
                                    trimestrePeriodo: q,
                                    trimFechaDesde: r.from,
                                    trimFechaHasta: r.to
                                  }));
                                }}
                                className={`py-3 px-2 rounded-2xl text-[11px] font-black uppercase tracking-wider border transition-all cursor-pointer ${
                                  formData.trimestrePeriodo === q
                                    ? 'bg-[#272E61] dark:bg-sky-500 text-white border-blue-400/40 shadow-md'
                                    : 'bg-white/85 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-sky-400'
                                }`}
                              >
                                {q.replace(' Trimestre', ' Trim.')}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      <div>
                        <label className={labelClass}>Temporada</label>
                        <input
                          type="text"
                          name="trimTemporada"
                          value={formData.trimTemporada}
                          onChange={handleChange}
                          placeholder="Ej: 2026/27"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>
                          {isParcialMode ? 'Fecha de Corte (Hasta) *' : 'Fecha de Emisión'}
                        </label>
                        <input
                          type="date"
                          name="fecha"
                          value={formData.fecha}
                          onChange={(e) => {
                            const v = e.target.value;
                            setFormData(prev => ({
                              ...prev,
                              fecha: v,
                              ...(isParcialMode ? { trimFechaHasta: v } : {})
                            }));
                          }}
                          className={`${inputClass} [color-scheme:light] dark:[color-scheme:dark]`}
                          required
                        />
                      </div>
                    </div>

                    {/* Rango exacto de partidos incluidos (editable en Trimestral y Parcial) */}
                    {!isFinalMode && (
                      <div className="rounded-2xl p-4 bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/80 dark:border-white/10 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                        <div className="sm:col-span-4">
                          <span className="block text-[10px] font-black uppercase tracking-widest text-[#272E61] dark:text-sky-300">
                            Filtro Exacto de Partidos
                          </span>
                          <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                            {isParcialMode
                              ? 'Incluye todos los partidos disputados desde inicio de temporada hasta la fecha de corte.'
                              : 'Solo contabiliza los partidos disputados dentro de estas fechas (conserva los números exactos aunque lo descargues meses después).'}
                          </span>
                        </div>
                        <div className="sm:col-span-4">
                          <label className={labelClass}>Desde fecha</label>
                          <input
                            type="date"
                            name="trimFechaDesde"
                            value={formData.trimFechaDesde || ''}
                            onChange={handleChange}
                            className={`${inputClass} !py-2.5 [color-scheme:light] dark:[color-scheme:dark]`}
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <label className={labelClass}>Hasta fecha</label>
                          <input
                            type="date"
                            name="trimFechaHasta"
                            value={formData.trimFechaHasta || ''}
                            onChange={(e) => {
                              const v = e.target.value;
                              setFormData(prev => ({
                                ...prev,
                                trimFechaHasta: v,
                                ...(isParcialMode ? { fecha: v } : {})
                              }));
                            }}
                            className={`${inputClass} !py-2.5 [color-scheme:light] dark:[color-scheme:dark]`}
                          />
                        </div>
                      </div>
                    )}

                    {/* VISTA PREVIA AUTOMÁTICA EN TIEMPO REAL DE TODO LO QUE INCLUIRÁ EL DOSSIER PDF */}
                    {selectedGkPreview && liveTrimStats ? (
                      <div className="rounded-[2rem] p-5 sm:p-7 bg-gradient-to-br from-[#1d3168] via-[#15244d] to-[#0e1938] text-white border border-sky-300/30 shadow-xl space-y-6">
                        {/* Cabecera de Ficha del Portero */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/15">
                          <div className="flex items-center gap-4">
                            <div className="w-16 h-20 rounded-2xl bg-gradient-to-b from-[#33589e] to-[#132347] border border-sky-300/40 overflow-hidden shrink-0 shadow-lg">
                              <img
                                src={selectedGkPreview.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedGkPreview.name}`}
                                alt={selectedGkPreview.name}
                                className="w-full h-full object-cover"
                                style={{ objectPosition: 'center 15%' }}
                              />
                            </div>
                            <div>
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/35 text-[9px] font-black uppercase tracking-widest text-emerald-300 mb-1.5">
                                <Zap size={10} /> {isFinalMode ? 'Resumen Anual Completo Sincronizado en el PDF' : 'Datos Sincronizados Automáticamente en el PDF'}
                              </span>
                              <h4 className="text-lg sm:text-xl font-black italic uppercase tracking-tight text-white">
                                {selectedGkPreview.number ? `#${selectedGkPreview.number} · ` : ''}{selectedGkPreview.name}
                              </h4>
                              <div className="flex items-center gap-2 text-xs text-blue-100/90 font-semibold mt-0.5">
                                <NationalityFlag nationality={selectedGkPreview.nationality} />
                                <span>{selectedGkPreview.team} · {selectedGkPreview.league || 'Competición'} · Pie {selectedGkPreview.foot || 'Derecho'}</span>
                              </div>
                            </div>
                          </div>

                          <div className="px-4 py-3 rounded-2xl bg-white/10 border border-white/15 text-center shrink-0">
                            <span className="block text-[9px] font-black uppercase tracking-widest text-sky-200">Estado de Forma</span>
                            <span className="text-2xl font-black text-emerald-300 tabular-nums">{Number(selectedGkPreview.form || 5.0).toFixed(1)}<span className="text-xs text-white/60">/10</span></span>
                          </div>
                        </div>

                        {/* 6 KPIs Acumulados + Convocatorias */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                          {[
                            { l: 'Minutos', v: `${liveTrimStats.minutes}'`, s: `${liveTrimStats.minsPercent}% equipo`, c: 'text-sky-300' },
                            { l: 'Titular', v: liveTrimStats.starts, s: `de ${liveTrimStats.teamMatches} part.`, c: 'text-white' },
                            { l: 'Suplencias', v: liveTrimStats.subs, s: `${liveTrimStats.subsPercent}% part.`, c: 'text-violet-300' },
                            { l: 'Porterías a 0', v: liveTrimStats.cleanSheets, s: `${liveTrimStats.cleanSheetsPercent}% ratio`, c: 'text-emerald-300' },
                            { l: 'Goles Enc.', v: liveTrimStats.goalsConceded, s: `Media ${liveTrimStats.avgGoals}`, c: 'text-rose-300' },
                            { l: 'Penaltis Par.', v: `${liveTrimStats.penaltiesSaved}/${liveTrimStats.penaltiesFaced}`, s: `${liveTrimStats.penaltiesPercent}% efec.`, c: 'text-cyan-300' }
                          ].map((k, idx) => (
                            <div key={idx} className="p-3.5 rounded-2xl bg-white/[0.07] border border-white/12">
                              <span className="block text-[9px] font-black uppercase tracking-wider text-blue-200/80">{k.l}</span>
                              <span className={`block text-xl font-black tabular-nums mt-1 ${k.c}`}>{k.v}</span>
                              <span className="block text-[10px] font-semibold text-blue-200/65 mt-0.5">{k.s}</span>
                            </div>
                          ))}
                        </div>

                        {/* Telaraña en Vivo + Resumen de Partidos Incluidos */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center pt-2">
                          <div className="lg:col-span-5 h-[220px] rounded-2xl bg-black/20 border border-white/10 p-3 flex flex-col">
                            <span className="text-[9px] font-black uppercase tracking-widest text-sky-200 text-center">
                              Telaraña Técnica Incluida
                            </span>
                            <div className="flex-1">
                              <ResponsiveContainer width="100%" height="100%">
                                <RadarChart cx="50%" cy="52%" outerRadius="68%" data={gkSkills}>
                                  <PolarGrid stroke="rgba(255,255,255,0.2)" />
                                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#e2e8f0', fontSize: 9, fontWeight: '800' }} />
                                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                                  <Radar name={selectedGkPreview.name} dataKey="A" stroke="#38bdf8" fill="#38bdf8" fillOpacity={0.38} strokeWidth={2.2} />
                                </RadarChart>
                              </ResponsiveContainer>
                            </div>
                          </div>

                          <div className="lg:col-span-7 rounded-2xl bg-black/20 border border-white/10 p-4">
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-[10px] font-black uppercase tracking-widest text-white flex items-center gap-1.5">
                                <CalendarDays size={13} className="text-sky-300" />
                                {isFinalMode ? `Todos los Partidos de la Temporada (${liveTrimStats.gkMatchesAll.length})` : `Historial de Partidos Incluido (${liveTrimStats.gkMatchesAll.length})`}
                              </span>
                              <span className="text-[9px] font-bold text-blue-200/80">
                                Convocatorias: {liveTrimStats.callUps}/{liveTrimStats.teamMatches}
                              </span>
                            </div>

                            {liveTrimStats.gkMatchesAll.length > 0 ? (
                              <div className="max-h-[165px] overflow-y-auto custom-scrollbar space-y-1.5 pr-1">
                                {liveTrimStats.gkMatchesAll.map((m) => {
                                  const riv = rivals.find(r => r.id === m.rivalId);
                                  const isTit = m.gkStarter?.[selectedGkPreview.id] === true || String(m.gkStarter?.[selectedGkPreview.id]) === 'true';
                                  const minsM = m.gkMinutes?.[selectedGkPreview.id];
                                  const hasRes = m.goalsMyTeam !== undefined && m.goalsMyTeam !== '' && m.goalsRival !== undefined && m.goalsRival !== '';
                                  return (
                                    <div key={m.id} className="px-3 py-2 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-between gap-2 text-[11px]">
                                      <div className="flex items-center gap-2 min-w-0">
                                        <span className="text-[10px] font-bold text-blue-200/80 tabular-nums shrink-0">{formatDate(m.date)}</span>
                                        <span className="font-extrabold text-white truncate">vs {getMatchRivalName(riv, m)}</span>
                                      </div>
                                      <div className="flex items-center gap-2 shrink-0">
                                        <span className="font-black text-sky-200 tabular-nums">{hasRes ? `${m.goalsMyTeam}-${m.goalsRival}` : 'Pend.'}</span>
                                        <span className={`px-2 py-0.5 rounded-md text-[9px] font-black ${isTit ? 'bg-emerald-500/25 text-emerald-300' : 'bg-amber-500/25 text-amber-200'}`}>
                                          {isTit ? 'TIT' : 'SUP'}
                                        </span>
                                        <span className="font-black text-white tabular-nums w-9 text-right">{minsM ? `${minsM}'` : '-'}</span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <p className="text-xs text-blue-200/70 italic py-6 text-center">
                                Aún no hay partidos vinculados a este portero en la temporada activa.
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-6 rounded-2xl bg-sky-500/10 border border-sky-400/25 text-center">
                        <p className="text-xs font-extrabold uppercase tracking-wider text-[#272E61] dark:text-sky-200">
                          👆 Selecciona arriba al portero para cargar al instante toda su información de la temporada
                        </p>
                      </div>
                    )}

                    {/* Valoración Ejecutiva (1 a 5) */}
                    <div>
                      <h3 className={sectionTitleClass}>
                        📊 {isFinalMode ? 'Valoración Ejecutiva de Toda la Temporada (1 a 5)' : 'Valoración Ejecutiva del Trimestre (1 a 5)'}
                      </h3>
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-3">
                        {renderColoredRadioGroup('trimValTecnica', 'Evolución Técnica Global')}
                        {renderColoredRadioGroup('trimValTactica', 'Madurez Táctica y Toma de Decisión')}
                        {renderColoredRadioGroup('trimValFisica', 'Desarrollo Físico y Coordinativo')}
                        {renderColoredRadioGroup('trimValMental', 'Mentalidad, Concentración y Liderazgo')}
                      </div>
                    </div>

                    {/* Conclusiones y Hoja de Ruta */}
                    <div>
                      <h3 className={sectionTitleClass}>
                        📝 {isFinalMode ? 'Balance Final de Temporada y Proyección' : 'Balance Cualitativo y Hoja de Ruta'}
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                        <div>
                          <label className={labelClass}>
                            {isFinalMode ? 'Balance Global y Logros de la Temporada' : 'Evolución y Logros del Trimestre'}
                          </label>
                          <textarea
                            name="trimEvolucion"
                            value={formData.trimEvolucion}
                            onChange={handleChange}
                            rows="4"
                            className={`${inputClass} resize-y`}
                            placeholder={isFinalMode ? "Resumen del año completo, evolución desde inicio de temporada..." : "Aspectos consolidados, crecimiento competitivo, respuesta en partidos..."}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>
                            {isFinalMode ? 'Aspectos Prioritarios a Consolidar' : 'Aspectos Prioritarios de Mejora'}
                          </label>
                          <textarea
                            name="trimAspectosMejora"
                            value={formData.trimAspectosMejora}
                            onChange={handleChange}
                            rows="4"
                            className={`${inputClass} resize-y`}
                            placeholder="Detalles técnicos, tácticos o de concentración a reforzar..."
                          />
                        </div>
                        <div>
                          <label className={labelClass}>
                            {isFinalMode ? 'Proyección y Objetivos Próxima Temporada' : 'Objetivos Próximo Trimestre'}
                          </label>
                          <textarea
                            name="trimObjetivosProx"
                            value={formData.trimObjetivosProx}
                            onChange={handleChange}
                            rows="4"
                            className={`${inputClass} resize-y`}
                            placeholder={isFinalMode ? "Recomendación de etapa y metas para el próximo curso..." : "Metas concretas marcadas para el siguiente bloque trimestral..."}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Calificación Global */}
                    <div>
                      <label className={labelClass}>
                        {isFinalMode ? 'Calificación Final de la Temporada' : 'Calificación Global del Trimestre'}
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-1">
                        {['BAJA', 'MEDIA', 'ALTA', 'EXCEPCIONAL'].map((nivel) => (
                          <button
                            key={nivel}
                            type="button"
                            onClick={() => setFormData(prev => ({ ...prev, valoracionGeneral: nivel }))}
                            className={`py-3 rounded-2xl text-xs font-black uppercase tracking-widest border transition-all cursor-pointer ${
                              formData.valoracionGeneral === nivel
                                ? nivel === 'EXCEPCIONAL'
                                  ? 'bg-emerald-600 text-white border-emerald-400 shadow-lg'
                                  : nivel === 'ALTA'
                                    ? 'bg-[#272E61] dark:bg-sky-500 text-white border-sky-300 shadow-lg'
                                    : nivel === 'MEDIA'
                                      ? 'bg-amber-500 text-white border-amber-300 shadow-lg'
                                      : 'bg-[#CB3524] text-white border-red-300 shadow-lg'
                                : 'bg-white/80 dark:bg-slate-800/70 text-slate-500 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-sky-400'
                            }`}
                          >
                            {nivel}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* ============================================================== */}
              {/* SEGUIMIENTO DE OBJETIVOS                                       */}
              {/* ============================================================== */}
              {tipoInforme === 'objetivos' && (
                <div className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div><label className={labelClass}>Fecha de Evaluación</label><input type="date" name="fecha" value={formData.fecha} onChange={handleChange} className={`${inputClass} [color-scheme:light] dark:[color-scheme:dark]`} required/></div>
                    <div><label className={labelClass}>Título de la Planificación</label><input type="text" name="titulo" value={formData.titulo} onChange={handleChange} placeholder="Ej: Objetivos Mes de Noviembre" className={inputClass} required/></div>
                  </div>

                  <div className="flex flex-wrap justify-center gap-4 bg-white/70 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-200/80 dark:border-white/10">
                    <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-red-600"></div><span className="text-[10px] font-bold uppercase tracking-widest text-slate-600 dark:text-slate-300">1-2: Inc. Inconsciente</span></div>
                    <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-orange-500"></div><span className="text-[10px] font-bold uppercase tracking-widest text-slate-600 dark:text-slate-300">3: Inc. Consciente</span></div>
                    <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-amber-400"></div><span className="text-[10px] font-bold uppercase tracking-widest text-slate-600 dark:text-slate-300">4: Comp. Consciente</span></div>
                    <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-emerald-500"></div><span className="text-[10px] font-bold uppercase tracking-widest text-slate-600 dark:text-slate-300">5: Comp. Inconsciente</span></div>
                  </div>

                  <div>
                    <h3 className={sectionTitleClass}>🛡️ Acciones Defensivas</h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-3">
                      {renderColoredRadioGroup('objDefBlocajeFrontal', 'Blocaje Frontales Medio y Raso')}
                      {renderColoredRadioGroup('objDefBlocajeLatRaso', 'Blocaje lateral raso')}
                      {renderColoredRadioGroup('objDefBlocajeLatMed', 'Blocaje lateral media altura')}
                      {renderColoredRadioGroup('objDefDesvioRaso', 'Desvío raso')}
                      {renderColoredRadioGroup('objDefDesvioMed', 'Desvío a Media Altura')}
                      {renderColoredRadioGroup('objDefReduccion', 'Reducción de espacios y Posición Cruz')}
                      {renderColoredRadioGroup('objDefApertura', 'Apertura')}
                      {renderColoredRadioGroup('objDefReincorp', 'Reincorporaciones')}
                      {renderColoredRadioGroup('objDefBlocajeAereo', 'Blocaje Aéreo')}
                      {renderColoredRadioGroup('objDefDespeje', 'Despeje de Puños')}
                    </div>
                  </div>

                  <div>
                    <h3 className={sectionTitleClass}>⚔️ Acciones Ofensivas</h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-3">
                      {renderColoredRadioGroup('objOfPaseManoRaso', 'Pase mano raso')}
                      {renderColoredRadioGroup('objOfPaseManoAlto', 'Pase mano alto')}
                      {renderColoredRadioGroup('objOfPaseManoPicado', 'Pase mano picado')}
                      {renderColoredRadioGroup('objOfPerfilamiento', 'Perfilamiento y Controles')}
                      {renderColoredRadioGroup('objOfPaseRasoPie', 'Pase Raso con el Pie')}
                      {renderColoredRadioGroup('objOfPaseAltoPie', 'Pase alto con el Pie')}
                      {renderColoredRadioGroup('objOfVoleas', 'Voleas')}
                    </div>
                  </div>

                  <div>
                    <h3 className={sectionTitleClass}>Observación Final del Entrenador</h3>
                    <textarea name="objObservacionFinal" value={formData.objObservacionFinal} onChange={handleChange} rows="4" className={`${inputClass} resize-y`} placeholder="Conclusiones, próximos pasos a trabajar en campo..."></textarea>
                  </div>
                </div>
              )}

              {/* ============================================================== */}
              {/* INFORME DE PARTIDO                                             */}
              {/* ============================================================== */}
              {tipoInforme === 'partido' && (
                <div className="space-y-10">
                  <div>
                    <h3 className={sectionTitleClass}>01 y 02 — Datos del Partido y Portero</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
                      <div><label className={labelClass}>Fecha</label><input type="date" name="fecha" value={formData.fecha} onChange={handleChange} className={`${inputClass} [color-scheme:light] dark:[color-scheme:dark]`} required/></div>
                      <div><label className={labelClass}>Rival</label><input type="text" name="rival" value={formData.rival} onChange={handleChange} placeholder="Ej: Real Madrid 'A'" className={inputClass} required/></div>
                      <div><label className={labelClass}>Competición</label><input type="text" name="partidoCompeticion" value={formData.partidoCompeticion} onChange={handleChange} placeholder="Ej: División de Honor" className={inputClass} /></div>
                      <div><label className={labelClass}>Jornada</label><input type="text" name="partidoJornada" value={formData.partidoJornada} onChange={handleChange} placeholder="Ej: 14" className={inputClass} /></div>

                      <div><label className={labelClass}>Resultado</label><input type="text" name="partidoResultado" value={formData.partidoResultado} onChange={handleChange} placeholder="ATM 2 - 1 RIV" className={inputClass} /></div>
                      <div><label className={labelClass}>Nota Global (0-10)</label><input type="number" step="0.1" name="nota" value={formData.nota} onChange={handleChange} placeholder="Ej: 8.5" className={`${inputClass} font-black text-red-600 dark:text-rose-400`} /></div>

                      <div className="col-span-2 flex gap-4">
                        <div className="flex-1">
                          <label className={labelClass}>Condición</label>
                          <select name="partidoTitular" value={formData.partidoTitular} onChange={handleChange} className={`${inputClass} cursor-pointer`}>
                            <option value="Titular">Titular</option>
                            <option value="Suplente">Suplente</option>
                          </select>
                        </div>
                        <div className="flex-1">
                          <label className={labelClass}>Minutos Jugados</label>
                          <input type="number" name="partidoMinutos" value={formData.partidoMinutos} onChange={handleChange} placeholder="Ej: 50" className={inputClass} />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className={sectionTitleClass}>⚡ Nivel 1 — Registro Rápido de Acciones</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {[{ id: 'statParadas', label: 'Paradas' }, { id: 'statSalidas', label: 'Salidas' }, { id: 'statCentros', label: 'Centros' }, { id: 'statPases', label: 'Pases' }, { id: 'stat1v1', label: '1 vs 1' }, { id: 'statABP', label: 'A.B.P.' }, { id: 'statErrores', label: 'Errores' }, { id: 'statGoles', label: 'Goles Rec.' }].map(stat => (
                        <div key={stat.id} className="bg-white/75 dark:bg-slate-900/55 backdrop-blur-md rounded-2xl p-3.5 flex flex-col items-center border border-slate-200/80 dark:border-white/10 shadow-xs">
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-2">{stat.label}</span>
                          <div className="flex items-center gap-3 w-full justify-center">
                            <button type="button" onClick={() => handleCounter(stat.id, -1)} className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-black text-slate-600 dark:text-slate-300 hover:bg-red-500 hover:text-white transition-colors">-</button>
                            <span className="text-xl font-black text-blue-950 dark:text-white w-8 text-center tabular-nums">{formData[stat.id]}</span>
                            <button type="button" onClick={() => handleCounter(stat.id, 1)} className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-black text-slate-600 dark:text-slate-300 hover:bg-emerald-500 hover:text-white transition-colors">+</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className={sectionTitleClass}>04 al 12 — Análisis Específico Post-Partido</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {renderPartidoField('04', 'Paradas Relevantes', 'valParadas', 'obsParadas', 'radio', ['Sí', 'No'])}
                      {renderPartidoField('05', 'Goles Recibidos', 'valGoles', 'obsGoles', 'select', [...Array(16).keys()])}
                      {renderPartidoField('06', 'Juego Aéreo', 'valAereo', 'obsAereo', 'radio', ['Bien ejecutado', 'Mal ejecutado'])}
                      {renderPartidoField('07', 'Juego con los Pies', 'valPies', 'obsPies', 'radio', ['Bien ejecutado', 'Mal ejecutado'])}
                      {renderPartidoField('08', 'Fuera del Área', 'valFueraArea', 'obsFueraArea', 'radio', ['Bien ejecutado', 'Mal ejecutado'])}
                      {renderPartidoField('09', '1 VS 1', 'val1v1', 'obs1v1', 'radio', ['Bien ejecutado', 'Mal ejecutado'])}
                      {renderPartidoField('10', 'A.B.P.', 'valABP', 'obsABP', 'radio', ['Bien ejecutado', 'Mal ejecutado', 'Bien posic. barrera', 'Mal posic. barrera'])}
                      {renderPartidoField('11', 'Comunicación / Org.', 'valComunicacion', 'obsComunicacion', 'radio', ['Bien ejecutado', 'Mal ejecutado'])}

                      <div className="col-span-1 md:col-span-2">
                        {renderPartidoField('12', 'Aspecto Mental', 'valMental', 'obsMental', 'radio', ['Fuerte', 'Normal', 'Débil'])}
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className={sectionTitleClass}>13 al 15 — Datos Adicionales y Cronología</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-white/70 dark:bg-slate-900/50 backdrop-blur-md p-6 rounded-[1.75rem] border border-slate-200/80 dark:border-white/10 flex flex-col gap-4">
                        <label className={labelClass}>13 — Cronología de Acciones</label>
                        <div className="space-y-3">
                          {(formData.partidoCronologiaList || []).map((crono) => (
                            <div key={crono.id} className="flex gap-2 items-start">
                              <select
                                value={crono.minuto}
                                onChange={(e) => updateCronologia(crono.id, 'minuto', e.target.value)}
                                className={`${inputClass} !py-2.5 !w-32 font-bold !text-xs cursor-pointer`}
                              >
                                {cronoOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                              </select>
                              <input
                                type="text"
                                value={crono.accion}
                                onChange={(e) => updateCronologia(crono.id, 'accion', e.target.value)}
                                placeholder="Descripción..."
                                className={`${inputClass} !py-2.5 flex-1 !text-xs`}
                              />
                              <button type="button" onClick={() => removeCronologia(crono.id)} className="w-10 h-10 flex shrink-0 items-center justify-center bg-red-500/15 text-red-600 dark:text-red-400 hover:bg-red-500 hover:text-white rounded-xl transition-colors"><X size={16}/></button>
                            </div>
                          ))}
                          <button type="button" onClick={addCronologia} className="w-full py-3 border-2 border-dashed border-slate-300 dark:border-white/15 rounded-2xl text-slate-500 dark:text-slate-300 font-black text-xs uppercase tracking-widest hover:border-sky-400 hover:text-sky-500 transition-colors">+ Añadir Acción</button>
                        </div>
                      </div>

                      <div className="flex flex-col gap-6">
                        <div><label className={labelClass}>14 — Enlaces a Vídeos</label><textarea name="partidoVideos" value={formData.partidoVideos} onChange={handleChange} rows="3" className={`${inputClass} resize-y`} placeholder="https://..." /></div>
                        <div><label className={labelClass}>15 — Comparativa (Opcional)</label><textarea name="partidoComparativa" value={formData.partidoComparativa} onChange={handleChange} rows="3" className={`${inputClass} resize-y`} placeholder="..." /></div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className={sectionTitleClass}>16 — Valoración Global (1-5)</h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-3">
                      {renderRadioGroup('valTecnicoPartido', 5, 'Rendimiento Técnico')}
                      {renderRadioGroup('valTacticoPartido', 5, 'Rendimiento Táctico')}
                      {renderRadioGroup('valFisicoPartido', 5, 'Rendimiento Físico')}
                      {renderRadioGroup('valMentalPartido', 5, 'Rendimiento Mental')}
                    </div>
                  </div>

                  <div>
                    <h3 className={sectionTitleClass}>17 — Plan de Mejora (Post-Partido)</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                       <div><label className={labelClass}>Fortalezas mostradas</label><textarea name="planFortalezas" value={formData.planFortalezas} onChange={handleChange} rows="3" className={`${inputClass} resize-y border-emerald-200 focus:ring-emerald-500`} placeholder="..." /></div>
                       <div><label className={labelClass}>Debilidades a corregir</label><textarea name="planDebilidades" value={formData.planDebilidades} onChange={handleChange} rows="3" className={`${inputClass} resize-y border-red-200 focus:ring-red-500`} placeholder="..." /></div>
                       <div><label className={labelClass}>Objetivos para la semana</label><textarea name="planObjetivos" value={formData.planObjetivos} onChange={handleChange} rows="3" className={`${inputClass} resize-y border-blue-200 focus:ring-blue-500`} placeholder="..." /></div>
                    </div>
                  </div>
                </div>
              )}

              {/* ============================================================== */}
              {/* INFORME SEMESTRAL                                              */}
              {/* ============================================================== */}
              {tipoInforme === 'semestral' && (
                <div className="space-y-8">
                  <div>
                    <h3 className={sectionTitleClass}>2. Datos de Competición</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div><label className={labelClass}>Jornada Actual</label><input type="number" name="jornadaActual" value={formData.jornadaActual} onChange={handleChange} className={inputClass} /></div>
                      <div><label className={labelClass}>Convocatorias</label><input type="number" name="convocatorias" value={formData.convocatorias} onChange={handleChange} className={inputClass} /></div>
                      <div><label className={labelClass}>Titular</label><input type="number" name="titular" value={formData.titular} onChange={handleChange} className={inputClass} /></div>
                      <div><label className={labelClass}>Goles Encajados</label><input type="number" name="golesEncajados" value={formData.golesEncajados} onChange={handleChange} className={inputClass} /></div>
                      
                      <div><label className={labelClass}>Min. Pos 1</label><input type="number" name="minPos1" value={formData.minPos1} onChange={handleChange} className={inputClass} /></div>
                      <div><label className={labelClass}>Min. Pos 2</label><input type="number" name="minPos2" value={formData.minPos2} onChange={handleChange} className={inputClass} /></div>
                      <div><label className={labelClass}>Torneos Convocado</label><input type="number" name="torneosConvocado" value={formData.torneosConvocado} onChange={handleChange} className={inputClass} /></div>
                      <div><label className={labelClass}>Torneos Asistidos</label><input type="number" name="torneosAsistidos" value={formData.torneosAsistidos} onChange={handleChange} className={inputClass} /></div>

                      <div><label className={labelClass}>Ausencia Lesión</label><input type="number" name="ausenciaLesion" value={formData.ausenciaLesion} onChange={handleChange} className={inputClass} /></div>
                      <div><label className={labelClass}>Aus. Disciplina</label><input type="number" name="ausenciaDisciplina" value={formData.ausenciaDisciplina} onChange={handleChange} className={inputClass} /></div>
                      <div className="col-span-2"><label className={labelClass}>Aus. Dec. Técnica</label><input type="number" name="ausenciaDecTecnica" value={formData.ausenciaDecTecnica} onChange={handleChange} className={inputClass} /></div>
                    </div>
                  </div>

                  <div>
                    <h3 className={sectionTitleClass}>3. Valoración Deportiva (1-4)</h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-3">
                      <div className="col-span-full mb-2"><span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-md">Cualidades Generales</span></div>
                      {renderRadioGroup('repTecDefensivo', 4, 'Repertorio técnico defensivo')}
                      {renderRadioGroup('repTecOfensivo', 4, 'Repertorio técnico ofensivo')}
                      {renderRadioGroup('adecuacionRecursos', 4, 'Adecuación de uso recursos')}
                      {renderRadioGroup('nivelCompetitivo', 4, 'Nivel competitivo')}
                      {renderRadioGroup('constanciaRendimiento', 4, 'Constancia en el rendimiento')}
                      {renderRadioGroup('comprensionJuego', 4, 'Comprensión del juego')}
                      {renderRadioGroup('implicacionEntrenamientos', 4, 'Implicación entrenamientos')}
                      {renderRadioGroup('liderazgoGrupo', 4, 'Liderazgo con el grupo')}
                      {renderRadioGroup('destrezaGeneral', 4, 'Destreza general etapa')}
                      {renderRadioGroup('concienciaObjetivos', 4, 'Conciencia objetivos')}
                      {renderRadioGroup('motivacionIndividual', 4, 'Motivación individual')}
                      {renderRadioGroup('comportamientoActitudinal', 4, 'Comportamiento actitudinal')}
                      
                      <div className="col-span-full mt-4 mb-2"><span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-md">Cualidades Puesto 1: PORTERO</span></div>
                      {renderRadioGroup('posicionBasica', 4, 'Posición básica')}
                      {renderRadioGroup('blocaje', 4, 'Blocaje')}
                      {renderRadioGroup('colocacion', 4, 'Colocación')}
                      {renderRadioGroup('desplazamientosCaidas', 4, 'Desplazamientos y caídas')}
                      {renderRadioGroup('dominioArea', 4, 'Dominio del área (aéreo)')}
                      {renderRadioGroup('reinicioJuego', 4, 'Reinicio (mano y pie)')}
                      {renderRadioGroup('unoContraUno', 4, 'Uno contra uno')}
                      {renderRadioGroup('velocidadEspecifica', 4, 'Velocidad específica')}
                      {renderRadioGroup('agilidad', 4, 'Agilidad')}
                    </div>
                  </div>

                  <div>
                    <h3 className={sectionTitleClass}>4. Valores por fase de Juego (1-5)</h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                      <div className="space-y-3">
                        {renderRadioGroup('ataque', 5, 'Ataque')}
                        {renderRadioGroup('transDef', 5, 'Transición Defensiva')}
                        {renderRadioGroup('defensa', 5, 'Defensa')}
                        {renderRadioGroup('transOf', 5, 'Transición Ofensiva')}
                      </div>
                      <div className="flex flex-col">
                        <label className={labelClass}>Observaciones Técnico-Tácticas</label>
                        <textarea name="obsTecnicoTacticas" value={formData.obsTecnicoTacticas} onChange={handleChange} rows="6" className={`${inputClass} resize-none h-full`} placeholder="Añade observaciones sobre el desempeño técnico y táctico..."></textarea>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className={sectionTitleClass}>5. Valores Actitudinales (1-5)</h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                      <div className="space-y-3">
                        {renderRadioGroup('sociabilidad', 5, 'Sociabilidad')}
                        {renderRadioGroup('constanciaAct', 5, 'Constancia')}
                        {renderRadioGroup('disciplina', 5, 'Disciplina')}
                        {renderRadioGroup('actitud', 5, 'Actitud')}
                        {renderRadioGroup('compromiso', 5, 'Compromiso')}
                        {renderRadioGroup('evolucion', 5, 'Evolución')}
                      </div>
                      <div className="flex flex-col">
                        <label className={labelClass}>Observaciones Actitudinales</label>
                        <textarea name="obsActitudinales" value={formData.obsActitudinales} onChange={handleChange} rows="6" className={`${inputClass} resize-none h-full`} placeholder="Añade observaciones sobre el comportamiento, actitud, liderazgo..."></textarea>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className={sectionTitleClass}>6. Control Académico</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-3xl p-6 border border-slate-100 dark:border-slate-800">
                        <h4 className="text-center font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-6 border-b border-slate-200 dark:border-slate-700 pb-3">1ª Evaluación</h4>
                        <div className="space-y-4">
                          <div><label className={labelClass}>Nota Media</label><input type="number" step="0.1" name="eval1Media" value={formData.eval1Media} onChange={handleChange} className={inputClass} placeholder="Ej: 7.5" /></div>
                          <div><label className={labelClass}>Nº Asignaturas</label><input type="number" name="eval1Asig" value={formData.eval1Asig} onChange={handleChange} className={inputClass} placeholder="Total materias" /></div>
                          <div><label className={labelClass}>Nº Suspensos</label><input type="number" name="eval1Susp" value={formData.eval1Susp} onChange={handleChange} className={inputClass} placeholder="Materias suspensas" /></div>
                        </div>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-3xl p-6 border border-slate-100 dark:border-slate-800">
                        <h4 className="text-center font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-6 border-b border-slate-200 dark:border-slate-700 pb-3">2ª Evaluación</h4>
                        <div className="space-y-4">
                          <div><label className={labelClass}>Nota Media</label><input type="number" step="0.1" name="eval2Media" value={formData.eval2Media} onChange={handleChange} className={inputClass} placeholder="Ej: 7.5" /></div>
                          <div><label className={labelClass}>Nº Asignaturas</label><input type="number" name="eval2Asig" value={formData.eval2Asig} onChange={handleChange} className={inputClass} placeholder="Total materias" /></div>
                          <div><label className={labelClass}>Nº Suspensos</label><input type="number" name="eval2Susp" value={formData.eval2Susp} onChange={handleChange} className={inputClass} placeholder="Materias suspensas" /></div>
                        </div>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-3xl p-6 border border-slate-100 dark:border-slate-800">
                        <h4 className="text-center font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-6 border-b border-slate-200 dark:border-slate-700 pb-3">3ª Evaluación</h4>
                        <div className="space-y-4">
                          <div><label className={labelClass}>Nota Media</label><input type="number" step="0.1" name="eval3Media" value={formData.eval3Media} onChange={handleChange} className={inputClass} placeholder="Ej: 7.5" /></div>
                          <div><label className={labelClass}>Nº Asignaturas</label><input type="number" name="eval3Asig" value={formData.eval3Asig} onChange={handleChange} className={inputClass} placeholder="Total materias" /></div>
                          <div><label className={labelClass}>Nº Suspensos</label><input type="number" name="eval3Susp" value={formData.eval3Susp} onChange={handleChange} className={inputClass} placeholder="Materias suspensas" /></div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className={sectionTitleClass}>7. Valoración General</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {['BAJA', 'MEDIA', 'ALTA', 'EXCEPCIONAL'].map(val => (
                        <div 
                          key={val} 
                          onClick={() => setFormData(prev => ({ ...prev, valoracionGeneral: val }))} 
                          className={`cursor-pointer border-2 rounded-xl py-4 text-center font-black text-xs uppercase tracking-widest transition-all select-none ${formData.valoracionGeneral === val ? 'border-red-600 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 shadow-md' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:border-slate-300'}`}
                        >
                          {val}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ============================================================== */}
              {/* INFORME TORNEO                                                 */}
              {/* ============================================================== */}
              {tipoInforme === 'torneo' && (
                <div className="space-y-8">
                  {torneosPrevios.length > 0 && (
                     <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-3xl p-5 shadow-inner">
                       <label className="flex items-center gap-2 text-amber-600 dark:text-amber-500 font-bold text-xs uppercase tracking-widest mb-3">
                          <Zap size={16} className="fill-amber-500" /> Copiar datos de un torneo previo (Opcional):
                       </label>
                       <select onChange={(e) => handleCopyData(e.target.value)} className={`${inputClass} border-amber-200 dark:border-amber-500/30 focus:ring-amber-500 cursor-pointer font-bold text-amber-900 dark:text-amber-100`}>
                          <option value="">-- Selecciona un torneo para importar datos generales --</option>
                          {torneosPrevios.map(r => (
                             <option key={r.id} value={r.id}>{r.titulo} - {r.gkName}</option>
                          ))}
                       </select>
                     </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div><label className={labelClass}>Fecha de inicio</label><input type="date" name="fecha" value={formData.fecha} onChange={handleChange} className={`${inputClass} [color-scheme:light] dark:[color-scheme:dark]`} required/></div>
                    <div><label className={labelClass}>Nombre del Torneo</label><input type="text" name="titulo" value={formData.titulo} onChange={handleChange} placeholder="Ej: Torneo MIC 2026" className={inputClass} required/></div>
                    <div><label className={labelClass}>Ubicación</label><input type="text" name="ubicacionTorneo" value={formData.ubicacionTorneo} onChange={handleChange} placeholder="Ciudad / País" className={inputClass} /></div>
                    <div className="grid grid-cols-2 gap-4">
                      <div><label className={labelClass}>Posición Final</label><input type="text" name="posFinalTorneo" value={formData.posFinalTorneo} onChange={handleChange} placeholder="Ej: Campeón" className={inputClass} /></div>
                      <div>
                        <label className={labelClass}>Superficie</label>
                        <select name="superficieTorneo" value={formData.superficieTorneo} onChange={handleChange} className={`${inputClass} cursor-pointer`}>
                          <option value="Césped Natural">Natural</option>
                          <option value="Césped Artificial">Artificial</option>
                          <option value="Fútbol Sala">Sala / Pista</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div>
                     <label className={labelClass}>Logo del Torneo (Opcional)</label>
                     <div className="flex items-center gap-4">
                       {formData.logoTorneo && (
                         <div className="relative shrink-0">
                           <img src={formData.logoTorneo} alt="Logo" className="w-20 h-20 rounded-2xl object-contain bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2 shadow-sm" />
                           <button type="button" onClick={() => setFormData(prev => ({...prev, logoTorneo: ''}))} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1.5 hover:bg-red-600 shadow-md transition-colors"><X size={12} strokeWidth={4}/></button>
                         </div>
                       )}
                       <label className="flex-1 flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-3xl p-6 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group">
                         <UploadCloud size={24} className="text-slate-400 group-hover:text-blue-500 transition-colors" />
                         <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 group-hover:text-blue-500 transition-colors text-center">
                           {formData.logoTorneo ? 'Cambiar logo del torneo' : 'Haz clic para subir el logo'}
                         </span>
                         <input
                           type="file"
                           accept="image/*"
                           className="hidden"
                           onChange={(ev) => {
                             const file = ev.target.files?.[0];
                             if (!file) return;
                             const reader = new FileReader();
                             reader.onload = (loadEv) => {
                               const im = new Image();
                               im.onload = () => {
                                 const canvas = document.createElement('canvas');
                                 const MAX = 260;
                                 let w = im.width, h = im.height;
                                 if (w > h) { if (w > MAX) { h *= MAX / w; w = MAX; } }
                                 else { if (h > MAX) { w *= MAX / h; h = MAX; } }
                                 canvas.width = Math.round(w);
                                 canvas.height = Math.round(h);
                                 canvas.getContext('2d').drawImage(im, 0, 0, canvas.width, canvas.height);
                                 setFormData(prev => ({
                                   ...prev,
                                   logoTorneo: canvas.toDataURL('image/webp', 0.82)
                                 }));
                               };
                               im.src = loadEv.target.result;
                             };
                             reader.readAsDataURL(file);
                           }}
                         />
                       </label>
                     </div>
                  </div>

                  <div>
                     <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <h3 className={`${sectionTitleClass} !mb-0`}>2. Partidos y Rendimiento</h3>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#272E61]/10 dark:bg-sky-500/15 border border-[#272E61]/15 dark:border-sky-400/25 text-[10px] font-black uppercase tracking-wider text-[#272E61] dark:text-sky-300">
                        {formData.partidosTorneo.length} {formData.partidosTorneo.length === 1 ? 'Partido' : 'Partidos'} · Escudo Opcional
                      </span>
                    </div>

                    <div className="space-y-4">
                      {formData.partidosTorneo.map((match, mIdx) => {
                        const resolvedShield = typeof resolveTournamentMatchShieldUrl === 'function'
                          ? resolveTournamentMatchShieldUrl(match, rivals)
                          : (match.shieldUrl || '');
                        const flagPreviewSrc = typeof generateCountryFlagB64 === 'function'
                          ? generateCountryFlagB64(match.country || 'España')
                          : null;

                        const handleMatchShieldUpload = (ev) => {
                          const file = ev.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = (loadEv) => {
                            const im = new Image();
                            im.onload = () => {
                              const canvas = document.createElement('canvas');
                              const MAX = 120;
                              let w = im.width, h = im.height;
                              if (w > h) { if (w > MAX) { h *= MAX / w; w = MAX; } }
                              else { if (h > MAX) { w *= MAX / h; h = MAX; } }
                              canvas.width = Math.round(w); canvas.height = Math.round(h);
                              canvas.getContext('2d').drawImage(im, 0, 0, canvas.width, canvas.height);
                              updateMatch(match.id, 'rivalId', '');
                              updateMatch(match.id, 'shieldUrl', canvas.toDataURL('image/webp', 0.8));
                            };
                            im.src = loadEv.target.result;
                          };
                          reader.readAsDataURL(file);
                        };

                        return (
                          <div
                            key={match.id}
                            className="rounded-[1.75rem] bg-gradient-to-br from-white via-[#f8faff] to-[#eef3fc] dark:from-[#1d3168] dark:via-[#15244d] dark:to-[#0e1938] border border-slate-200/90 dark:border-sky-300/25 shadow-[0_10px_28px_rgba(39,46,97,0.07)] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.16),0_14px_30px_rgba(7,11,24,0.35)] overflow-hidden transition-all"
                          >
                            {/* Sub-cabecera visionOS del Partido */}
                            <div className="px-5 py-2.5 bg-[#272E61]/[0.04] dark:bg-white/[0.06] border-b border-slate-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <span className="px-2.5 py-0.5 rounded-full bg-sky-500/25 border border-sky-300/40 text-sky-200 text-[9px] font-black uppercase tracking-widest">
                                  Partido {mIdx + 1}
                                </span>
                                <span className="text-[11px] font-extrabold uppercase tracking-wider text-white">
                                  {match.matchday || 'Fase de Torneo'}
                                </span>
                              </div>

                              <div className="flex items-center gap-2">
                                {/* Selector rápido opcional para traer club y escudo desde el directorio de Rivales */}
                                {Array.isArray(rivals) && rivals.length > 0 && (
                                  <select
                                    value=""
                                    onChange={(e) => {
                                      const picked = rivals.find(r => r.id === e.target.value);
                                      if (picked) {
                                        updateMatch(match.id, 'rival', picked.name);
                                        updateMatch(match.id, 'rivalId', picked.id);
                                        updateMatch(match.id, 'shieldUrl', '');
                                      }
                                    }}
                                    className="bg-white/90 dark:bg-white/10 border border-slate-200 dark:border-white/15 rounded-full px-3 py-1 text-[10px] font-bold text-slate-600 dark:text-blue-100 outline-none cursor-pointer max-w-[185px]"
                                    title="Autocompletar nombre y escudo desde tu directorio de Clubes Rivales"
                                  >
                                    <option value="" className="text-slate-800">⚡ Traer club guardado...</option>
                                    {[...rivals]
                                      .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
                                      .map(rv => (
                                        <option key={rv.id} value={rv.id} className="text-slate-800">
                                          {rv.name}
                                        </option>
                                      ))}
                                  </select>
                                )}

                                <button
                                  type="button"
                                  onClick={() => removeMatch(match.id)}
                                  className="w-7 h-7 rounded-full bg-red-500/10 hover:bg-[#CB3524] text-[#CB3524] hover:text-white border border-red-500/20 flex items-center justify-center transition-all cursor-pointer shrink-0"
                                  title="Eliminar partido"
                                >
                                  <X size={14} strokeWidth={2.6} />
                                </button>
                              </div>
                            </div>

                            {/* Cuerpo Principal del Partido */}
                            <div className="p-5 space-y-4">
                              {/* FILA 1: Fase + Escudo Opcional & Nombre Rival + País con Bandera HD */}
                              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
                                {/* Fase */}
                                <div className="lg:col-span-3">
                                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-blue-200/75 mb-1.5 pl-1">
                                    Fase / Ronda
                                  </label>
                                  <select
                                    value={match.matchday}
                                    onChange={(e) => updateMatch(match.id, 'matchday', e.target.value)}
                                    className="w-full h-12 bg-white dark:bg-slate-900/75 border border-slate-200/90 dark:border-white/15 focus:border-[#272E61] dark:focus:border-sky-400 rounded-2xl px-3.5 text-xs font-extrabold text-[#272E61] dark:text-white outline-none transition-all cursor-pointer shadow-xs"
                                  >
                                    {MATCHDAY_OPTIONS.map(opt => (
                                      <option key={opt} value={opt} className="text-slate-900">{opt}</option>
                                    ))}
                                  </select>
                                </div>

                                {/* Escudo Opcional (Medallón Perla a la izquierda) + Nombre del Club Rival */}
                                <div className="lg:col-span-5">
                                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-blue-200/75 mb-1.5 pl-1">
                                    Escudo (Opc.) y Club Rival
                                  </label>
                                  <div className="flex items-center gap-2.5">
                                    <div className="relative shrink-0">
                                      <label
                                        className="w-12 h-12 rounded-2xl bg-gradient-to-b from-white to-slate-100 border-2 border-slate-200/90 dark:border-white/80 hover:border-[#CB3524] shadow-sm flex items-center justify-center p-1.5 cursor-pointer group overflow-hidden transition-all"
                                        title="Haz clic para subir el escudo del rival (opcional)"
                                      >
                                        {resolvedShield ? (
                                          <img src={resolvedShield} alt="Escudo" className="w-full h-full object-contain" />
                                        ) : (
                                          <div className="flex flex-col items-center justify-center text-slate-400 group-hover:text-[#CB3524] transition-colors">
                                            <Shield size={16} />
                                            <span className="text-[7px] font-black uppercase leading-none mt-0.5">+Logo</span>
                                          </div>
                                        )}
                                        <input type="file" accept="image/*" onChange={handleMatchShieldUpload} className="hidden" />
                                      </label>
                                      {match.shieldUrl && (
                                        <button
                                          type="button"
                                          onClick={() => updateMatch(match.id, 'shieldUrl', '')}
                                          className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#CB3524] text-white flex items-center justify-center shadow-md cursor-pointer"
                                          title="Quitar escudo subido"
                                        >
                                          <X size={9} strokeWidth={3} />
                                        </button>
                                      )}
                                    </div>

                                    <input
                                      type="text"
                                      placeholder="Ej: Real Madrid C.F. 'A'"
                                      value={match.rival}
                                      onChange={(e) => updateMatch(match.id, 'rival', e.target.value)}
                                      className="flex-1 h-12 bg-white dark:bg-slate-900/75 border border-slate-200/90 dark:border-white/15 focus:border-[#272E61] dark:focus:border-sky-400 rounded-2xl px-4 text-xs font-extrabold text-[#272E61] dark:text-white placeholder-slate-400 outline-none transition-all shadow-xs"
                                    />
                                  </div>
                                </div>

                                {/* País con Vista Previa de su Bandera Real HD */}
                                <div className="lg:col-span-4">
                                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-blue-200/75 mb-1.5 pl-1">
                                    País del Rival
                                  </label>
                                  <div className="flex items-center gap-2.5 h-12 bg-white dark:bg-slate-900/75 border border-slate-200/90 dark:border-white/15 focus-within:border-[#272E61] dark:focus-within:border-sky-400 rounded-2xl px-3.5 shadow-xs">
                                    {flagPreviewSrc && (
                                      <img
                                        src={flagPreviewSrc}
                                        alt="Bandera"
                                        className="w-7 h-[18px] rounded-[3px] object-cover shadow-xs ring-1 ring-black/10 shrink-0"
                                      />
                                    )}
                                    <select
                                      value={match.country || 'España'}
                                      onChange={(e) => updateMatch(match.id, 'country', e.target.value)}
                                      className="w-full bg-transparent text-xs font-extrabold text-[#272E61] dark:text-white outline-none cursor-pointer"
                                    >
                                      <option value="España" className="text-slate-900">España</option>
                                      <option value="Portugal" className="text-slate-900">Portugal</option>
                                      <option value="Francia" className="text-slate-900">Francia</option>
                                      <option value="Italia" className="text-slate-900">Italia</option>
                                      <option value="Inglaterra" className="text-slate-900">Inglaterra</option>
                                      <option value="Alemania" className="text-slate-900">Alemania</option>
                                      <option value="Países Bajos" className="text-slate-900">Países Bajos</option>
                                      <option value="Bélgica" className="text-slate-900">Bélgica</option>
                                      <option value="Croacia" className="text-slate-900">Croacia</option>
                                      <option value="Argentina" className="text-slate-900">Argentina</option>
                                      <option value="Brasil" className="text-slate-900">Brasil</option>
                                      <option value="Uruguay" className="text-slate-900">Uruguay</option>
                                      <option value="Venezuela" className="text-slate-900">Venezuela</option>
                                      <option value="Colombia" className="text-slate-900">Colombia</option>
                                      <option value="México" className="text-slate-900">México</option>
                                      <option value="Estados Unidos" className="text-slate-900">Estados Unidos</option>
                                      <option value="Japón" className="text-slate-900">Japón</option>
                                      <option value="Marruecos" className="text-slate-900">Marruecos</option>
                                    </select>
                                  </div>
                                </div>
                              </div>

                              {/* FILA 2: Marcador Enfrentado ATM vs Rival + Goles Encajados GK + Minutos Jugados */}
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 pt-2 border-t border-slate-200/70 dark:border-white/10">
                                {/* Goles ATM */}
                                <div>
                                  <label className="block text-[10px] font-black uppercase tracking-widest text-sky-300 mb-1.5 pl-1">
                                    Goles ATM
                                  </label>
                                  <select
                                    value={match.goalsATM}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      updateMatch(match.id, 'goalsATM', val);
                                      if (val === '-' || match.goalsRival === '-' || parseInt(val, 10) !== parseInt(match.goalsRival, 10)) {
                                        updateMatch(match.id, 'penATM', '-');
                                        updateMatch(match.id, 'penRival', '-');
                                        updateMatch(match.id, 'penOutcome', '');
                                      }
                                    }}
                                    className="w-full h-11 bg-white dark:bg-slate-900/75 border border-slate-200/90 dark:border-white/15 focus:border-[#272E61] dark:focus:border-sky-400 rounded-xl px-3 text-sm font-black text-[#272E61] dark:text-white outline-none cursor-pointer tabular-nums"
                                  >
                                    <option value="-" className="text-slate-900">-</option>
                                    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map(n => (
                                      <option key={n} value={n} className="text-slate-900">{n}</option>
                                    ))}
                                  </select>
                                </div>

                                {/* Goles Rival */}
                                <div>
                                  <label className="block text-[10px] font-black uppercase tracking-widest text-[#CB3524] dark:text-rose-300 mb-1.5 pl-1">
                                    Goles Rival
                                  </label>
                                  <select
                                    value={match.goalsRival}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      updateMatch(match.id, 'goalsRival', val);
                                      if (val === '-' || parseInt(val) === 0) {
                                        updateMatch(match.id, 'goalsConcededByGk', val === '0' ? '0' : '-');
                                      }
                                      if (val === '-' || match.goalsATM === '-' || parseInt(val, 10) !== parseInt(match.goalsATM, 10)) {
                                        updateMatch(match.id, 'penATM', '-');
                                        updateMatch(match.id, 'penRival', '-');
                                        updateMatch(match.id, 'penOutcome', '');
                                      }
                                    }}
                                    className="w-full h-11 bg-rose-50/70 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/35 focus:border-[#CB3524] rounded-xl px-3 text-sm font-black text-[#CB3524] dark:text-rose-200 outline-none cursor-pointer tabular-nums"
                                  >
                                    <option value="-" className="text-slate-900">-</option>
                                    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map(n => (
                                      <option key={n} value={n} className="text-slate-900">{n}</option>
                                    ))}
                                  </select>
                                </div>

                                {/* Goles Encajados por este Portero */}
                                <div>
                                  <label
                                    className="block text-[10px] font-black uppercase tracking-widest text-amber-600 dark:text-amber-300 mb-1.5 pl-1"
                                    title="Goles que encajó específicamente este portero durante sus minutos"
                                  >
                                    G.E. Portero
                                  </label>
                                  {match.goalsRival !== '-' && parseInt(match.goalsRival) > 0 ? (
                                    <select
                                      value={match.goalsConcededByGk}
                                      onChange={(e) => updateMatch(match.id, 'goalsConcededByGk', e.target.value)}
                                      className="w-full h-11 bg-amber-50 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-400/45 rounded-xl px-3 text-sm font-black text-amber-700 dark:text-amber-200 outline-none cursor-pointer tabular-nums"
                                    >
                                      <option value="-" className="text-slate-900">= Rival ({match.goalsRival})</option>
                                      {Array.from({ length: parseInt(match.goalsRival) + 1 }, (_, i) => i).map(n => (
                                        <option key={n} value={n} className="text-slate-900">{n}</option>
                                      ))}
                                    </select>
                                  ) : (
                                    <div className="w-full h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3 flex items-center justify-center text-xs font-black text-emerald-600 dark:text-emerald-300">
                                      0 (Imbatido)
                                    </div>
                                  )}
                                </div>

                                {/* Minutos Jugados */}
                                <div>
                                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-blue-200/75 mb-1.5 pl-1">
                                    Min. Jugados
                                  </label>
                                  <div className="flex items-center h-11 bg-white dark:bg-slate-900/75 border border-slate-200/90 dark:border-white/15 focus-within:border-[#272E61] dark:focus-within:border-sky-400 rounded-xl px-3">
                                    <input
                                      type="number"
                                      min="0"
                                      placeholder="0"
                                      value={match.minutes}
                                      onChange={(e) => updateMatch(match.id, 'minutes', e.target.value)}
                                      className="w-full bg-transparent text-sm font-black text-[#272E61] dark:text-white placeholder-slate-400 outline-none tabular-nums"
                                    />
                                    <span className="text-[10px] font-black uppercase text-slate-400 dark:text-sky-300 ml-1">min</span>
                                  </div>
                                </div>
                              </div>

                              {/* FILA 3 OPCIONAL (SOLO CUANDO HAY EMPATE): DESEMPATE POR PENALTIS Y ELIMINADO */}
                              {match.goalsATM !== '-' &&
                                match.goalsATM !== undefined &&
                                match.goalsRival !== '-' &&
                                match.goalsRival !== undefined &&
                                parseInt(match.goalsATM, 10) === parseInt(match.goalsRival, 10) && (() => {
                                  const penInfo = resolveTournamentPenaltyInfo(match);
                                  const autoPickOutcome = (nextPenAtm, nextPenRiv) => {
                                    if (nextPenAtm === '-' || nextPenRiv === '-' || nextPenAtm === undefined || nextPenRiv === undefined) return;
                                    const pA = parseInt(nextPenAtm, 10);
                                    const pR = parseInt(nextPenRiv, 10);
                                    if (isNaN(pA) || isNaN(pR) || pA === pR) return;
                                    const phase = String(match.matchday || '').toLowerCase();
                                    const isKo = phase.includes('1/16') || phase.includes('1/8') || phase.includes('1/4') || phase.includes('semi');
                                    const nextOut = pA > pR ? (isKo ? 'ATM_ELIM' : 'ATM_WIN') : (isKo ? 'RIVAL_ELIM' : 'RIVAL_WIN');
                                    updateMatch(match.id, 'penOutcome', nextOut);
                                  };

                                  return (
                                    <div className="mt-3 rounded-2xl p-4 bg-amber-50/70 dark:bg-white/[0.05] border border-amber-300/60 dark:border-sky-300/25 space-y-3">
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="text-[10px] font-black uppercase tracking-widest text-[#272E61] dark:text-amber-300 flex items-center gap-1.5">
                                          ⚽ Tanda de Penaltis tras Empate (Opcional)
                                        </span>
                                        {penInfo && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              updateMatch(match.id, 'penATM', '-');
                                              updateMatch(match.id, 'penRival', '-');
                                              updateMatch(match.id, 'penOutcome', '');
                                            }}
                                            className="text-[9px] font-black uppercase tracking-wider text-slate-500 hover:text-[#CB3524] dark:text-slate-300 dark:hover:text-rose-300 cursor-pointer"
                                          >
                                            Limpiar penaltis
                                          </button>
                                        )}
                                      </div>

                                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                                        <div className="sm:col-span-3">
                                          <label className="block text-[10px] font-black uppercase tracking-widest text-sky-600 dark:text-sky-300 mb-1 pl-1">
                                            Pen. ATM
                                          </label>
                                          <select
                                            value={match.penATM ?? '-'}
                                            onChange={(e) => {
                                              const v = e.target.value;
                                              updateMatch(match.id, 'penATM', v);
                                              autoPickOutcome(v, match.penRival ?? '-');
                                            }}
                                            className="w-full h-10 bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-white/15 rounded-xl px-3 text-xs font-black text-[#272E61] dark:text-white outline-none cursor-pointer tabular-nums"
                                          >
                                            <option value="-" className="text-slate-900">-</option>
                                            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map(n => (
                                              <option key={n} value={String(n)} className="text-slate-900">{n}</option>
                                            ))}
                                          </select>
                                        </div>

                                        <div className="sm:col-span-3">
                                          <label className="block text-[10px] font-black uppercase tracking-widest text-[#CB3524] dark:text-rose-300 mb-1 pl-1">
                                            Pen. Rival
                                          </label>
                                          <select
                                            value={match.penRival ?? '-'}
                                            onChange={(e) => {
                                              const v = e.target.value;
                                              updateMatch(match.id, 'penRival', v);
                                              autoPickOutcome(match.penATM ?? '-', v);
                                            }}
                                            className="w-full h-10 bg-white dark:bg-slate-900/80 border border-rose-200 dark:border-rose-400/35 rounded-xl px-3 text-xs font-black text-[#CB3524] dark:text-rose-200 outline-none cursor-pointer tabular-nums"
                                          >
                                            <option value="-" className="text-slate-900">-</option>
                                            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map(n => (
                                              <option key={n} value={String(n)} className="text-slate-900">{n}</option>
                                            ))}
                                          </select>
                                        </div>

                                        <div className="sm:col-span-6">
                                          <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-blue-200/80 mb-1 pl-1">
                                            Ganador a Penaltis y Eliminado
                                          </label>
                                          <select
                                            value={penInfo?.outcome || match.penOutcome || ''}
                                            onChange={(e) => {
                                              const val = e.target.value;
                                              updateMatch(match.id, 'penOutcome', val);
                                              if (val === '') {
                                                updateMatch(match.id, 'penATM', '-');
                                                updateMatch(match.id, 'penRival', '-');
                                              }
                                            }}
                                            className="w-full h-10 bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-white/15 rounded-xl px-3 text-xs font-extrabold text-[#272E61] dark:text-white outline-none cursor-pointer"
                                          >
                                            <option value="" className="text-slate-900">- Sin tanda de penaltis (Empate) -</option>
                                            <option value="ATM_ELIM" className="text-slate-900">🟢 Gana ATM a Penaltis · Rival Eliminado</option>
                                            <option value="RIVAL_ELIM" className="text-slate-900">🔴 Gana Rival a Penaltis · ATM Eliminado</option>
                                            <option value="ATM_WIN" className="text-slate-900">🟢 Gana ATM a Penaltis (Final / Desempate)</option>
                                            <option value="RIVAL_WIN" className="text-slate-900">🔴 Gana Rival a Penaltis (Final / Desempate)</option>
                                          </select>
                                        </div>
                                      </div>

                                      {penInfo && (
                                        <div
                                          className={`px-3.5 py-2 rounded-xl border text-[11px] font-black uppercase tracking-wider flex flex-wrap items-center justify-between gap-2 ${
                                            penInfo.isAtmWin
                                              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                                              : 'bg-rose-500/15 border-rose-500/35 text-[#CB3524] dark:text-rose-200'
                                          }`}
                                        >
                                          <span>{penInfo.statusText}</span>
                                          <span className="px-2 py-0.5 rounded-md bg-black/10 dark:bg-white/10 tabular-nums">
                                            {match.goalsATM} - {match.goalsRival} ({penInfo.penShortBadge})
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })()}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={addMatch}
                      className="w-full mt-4 py-4 rounded-[1.5rem] border-2 border-dashed border-[#272E61]/25 dark:border-sky-400/30 bg-[#272E61]/[0.03] hover:bg-[#272E61]/[0.08] dark:bg-white/[0.04] dark:hover:bg-white/[0.09] text-[#272E61] dark:text-sky-300 font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <Plus size={16} /> Añadir Partido al Torneo
                    </button>
                  </div>

                  <div>
                    <h3 className={sectionTitleClass}>3. Contexto del Torneo y Estado Físico</h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-3 mb-6">
                      <div className="col-span-full mb-2"><span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-md">Evaluación del Evento (1-5)</span></div>
                      {renderRadioGroup('ctxNivel', 5, 'Nivel de Rivales')}
                      {renderRadioGroup('ctxLogistica', 5, 'Logística y Hotel')}
                      {renderRadioGroup('ctxCarga', 5, 'Tiempos Recuperación')}
                      {renderRadioGroup('ctxInstalaciones', 5, 'Campos / Arbitraje')}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="col-span-full mb-2"><span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-md">Contexto Médico del Portero</span></div>
                      <div><label className={labelClass}>Estado Inicial Médico</label><input type="text" name="medInicial" value={formData.medInicial} onChange={handleChange} placeholder="Ej: Óptimo" className={inputClass} /></div>
                      <div><label className={labelClass}>Incidencias Torneo</label><input type="text" name="medIncidencias" value={formData.medIncidencias} onChange={handleChange} placeholder="Ej: Ninguna" className={inputClass} /></div>
                    </div>
                  </div>

                  <div>
                    <h3 className={sectionTitleClass}>4. Análisis del Portero (1-5)</h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-3">
                      <div className="col-span-full mb-2"><span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-md">Psicología y Liderazgo</span></div>
                      {renderRadioGroup('valPersonalidad', 5, 'Personalidad en Portería')}
                      {renderRadioGroup('valMando', 5, 'Capacidad de Mando')}
                      {renderRadioGroup('valConc', 5, 'Nivel de Concentración')}
                      {renderRadioGroup('valError', 5, 'Gestión del Error')}
                      {renderRadioGroup('valConfianza', 5, 'Confianza')}
                      {renderRadioGroup('valMentalidad', 5, 'Mentalidad Competitiva')}
                      {renderRadioGroup('valActitudGol', 5, 'Actitud tras Gol Encajado')}
                      
                      <div className="col-span-full mt-4 mb-2"><span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-md">Evolución y Adaptación</span></div>
                      {renderRadioGroup('valPrimerUltimo', 5, 'Primer partido vs Último')}
                      {renderRadioGroup('valRitmo', 5, 'Adaptación Ritmo Competitivo')}
                      {renderRadioGroup('valMejoraBajon', 5, 'Mejora o Bajón Rendimiento')}
                      {renderRadioGroup('valEntorno', 5, 'Adaptación Entorno (Viaje...)')}
                      
                      <div className="col-span-full mt-4 mb-2"><span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-md">Técnico / Táctico Específico</span></div>
                      {renderRadioGroup('val1v1', 5, 'Rendimiento en 1vs1')}
                      {renderRadioGroup('valOrg', 5, 'Organización del Equipo')}
                      {renderRadioGroup('valCom', 5, 'Comunicación')}
                    </div>
                  </div>

                  <div>
                    <h3 className={sectionTitleClass}>5. Observaciones Finales</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                       <div><label className={labelClass}>Rendimiento en Penaltis (si los hubo)</label><textarea name="obsPenaltis" value={formData.obsPenaltis} onChange={handleChange} rows="2" className={`${inputClass} resize-y`} placeholder="..." /></div>
                       <div><label className={labelClass}>Acciones decisivas del torneo</label><textarea name="obsDecisivas" value={formData.obsDecisivas} onChange={handleChange} rows="2" className={`${inputClass} resize-y`} placeholder="..." /></div>
                       <div><label className={labelClass}>Puntos positivos Globales</label><textarea name="obsPos" value={formData.obsPos} onChange={handleChange} rows="3" className={`${inputClass} resize-y`} placeholder="..." /></div>
                       <div><label className={labelClass}>Áreas de Mejora / Errores clave</label><textarea name="obsImprovements" value={formData.obsImprovements} onChange={handleChange} rows="3" className={`${inputClass} resize-y`} placeholder="..." /></div>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className={sectionTitleClass}>6. Valoración General del Torneo</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {['BAJA', 'MEDIA', 'ALTA', 'EXCEPCIONAL'].map(val => (
                        <div key={val} onClick={() => setFormData(prev => ({ ...prev, valoracionGeneral: val }))} className={`cursor-pointer border-2 rounded-xl py-4 text-center font-black text-xs uppercase tracking-widest transition-all select-none ${formData.valoracionGeneral === val ? 'border-red-600 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 shadow-md' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:border-slate-300'}`}>
                          {val}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ============================================================== */}
              {/* INFORME FLASH (SCOUTING)                                       */}
              {/* ============================================================== */}
              {tipoInforme === 'flash' && (
                <div className="space-y-8">
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div><label className={labelClass}>Fecha</label><input type="date" name="fecha" value={formData.fecha} onChange={handleChange} className={`${inputClass} [color-scheme:light] dark:[color-scheme:dark]`} required/></div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                     <div className="bg-slate-50 dark:bg-slate-900/30 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800/50">
                        <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-4 border-b border-slate-200 dark:border-slate-700 pb-2">⚽ Perfil General</h4>
                        <div className="space-y-4">
                           <div>
                              <label className={labelClass}>Tipo Portero</label>
                              <select name="flashTipo" value={formData.flashTipo} onChange={handleChange} className={`${inputClass} cursor-pointer`}>
                                 <option value="">- Seleccionar -</option>
                                 <option value="Línea">Línea</option>
                                 <option value="Dominador de área">Dominador de área</option>
                                 <option value="Moderno">Moderno</option>
                                 <option value="Reactivo">Reactivo</option>
                              </select>
                           </div>
                           <div>
                              <label className={labelClass}>Altura/Envergadura</label>
                              <select name="flashAltura" value={formData.flashAltura} onChange={handleChange} className={`${inputClass} cursor-pointer`}>
                                 <option value="">- Seleccionar -</option>
                                 <option value="Bajo">Bajo</option>
                                 <option value="Medio">Medio</option>
                                 <option value="Alto">Alto</option>
                              </select>
                           </div>
                           <div>
                              <label className={labelClass}>Nivel Actual</label>
                              <select name="flashNivel" value={formData.flashNivel} onChange={handleChange} className={`${inputClass} cursor-pointer`}>
                                 <option value="">- Seleccionar -</option>
                                 <option value="Bajo">Bajo</option>
                                 <option value="Medio">Medio</option>
                                 <option value="Alto">Alto</option>
                              </select>
                           </div>
                           <div>
                              <label className={labelClass}>Potencial</label>
                              <select name="flashPotencial" value={formData.flashPotencial} onChange={handleChange} className={`${inputClass} cursor-pointer`}>
                                 <option value="">- Seleccionar -</option>
                                 <option value="Bajo">Bajo</option>
                                 <option value="Medio">Medio</option>
                                 <option value="Alto">Alto</option>
                              </select>
                           </div>
                        </div>
                     </div>
                     
                     <div className="bg-slate-50 dark:bg-slate-900/30 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800/50">
                        <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-4 border-b border-slate-200 dark:border-slate-700 pb-2">🧠 Aspectos Psicológicos</h4>
                        <div className="space-y-4">
                           <div>
                              <label className={labelClass}>Personalidad</label>
                              <select name="flashPersonalidad" value={formData.flashPersonalidad} onChange={handleChange} className={`${inputClass} cursor-pointer`}>
                                 <option value="">- Seleccionar -</option>
                                 <option value="Valiente">Valiente</option>
                                 <option value="Tímido">Tímido</option>
                                 <option value="Líder">Líder</option>
                                 <option value="Comunicativo">Comunicativo</option>
                              </select>
                           </div>
                           <div>
                              <label className={labelClass}>Tipo de Comunicación</label>
                              <select name="flashComunicacionTipo" value={formData.flashComunicacionTipo} onChange={handleChange} className={`${inputClass} cursor-pointer`}>
                                 <option value="">- Seleccionar -</option>
                                 <option value="Efectiva">Efectiva</option>
                                 <option value="Poco Efectiva">Poco Efectiva</option>
                              </select>
                           </div>
                           <div className="pt-2">
                              {renderRadioGroup('flashComunicacionNota', 5, 'Nota Comunicación')}
                              {renderRadioGroup('flashConcentracionNota', 5, 'Nota Concentración')}
                              {renderRadioGroup('flashResilienciaNota', 5, 'Nota Resiliencia (Error)')}
                           </div>
                        </div>
                     </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div><label className={labelClass}>Valoración Ofensiva</label><textarea name="flashObsOf" value={formData.flashObsOf} onChange={handleChange} rows="4" className={`${inputClass} resize-none`} placeholder="Distribución, juego de pies..." /></div>
                     <div><label className={labelClass}>Valoración Defensiva</label><textarea name="flashObsDef" value={formData.flashObsDef} onChange={handleChange} rows="4" className={`${inputClass} resize-none`} placeholder="Blocaje, 1vs1, salidas..." /></div>
                  </div>

                  <div className="bg-slate-100 dark:bg-slate-800/50 p-6 md:p-8 rounded-[2rem] border border-slate-200 dark:border-slate-700 mt-8">
                     <h3 className="text-center font-black text-sm uppercase tracking-widest text-blue-950 dark:text-white mb-6">Estado de Seguimiento (Semáforo) *</h3>
                     <div className="flex flex-col md:flex-row justify-center gap-4 mb-8">
                       <div onClick={() => setFormData(prev => ({ ...prev, flashEstado: 'NO CONTINÚA', flashPropuesta: '' }))} className={`cursor-pointer flex-1 py-4 text-center font-black text-xs uppercase tracking-widest rounded-2xl transition-all shadow-sm ${formData.flashEstado === 'NO CONTINÚA' ? 'bg-red-600 text-white border-2 border-red-800 shadow-md scale-105' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 hover:border-red-400'}`}>🔴 NO CONTINÚA</div>
                       <div onClick={() => setFormData(prev => ({ ...prev, flashEstado: 'SEGUIMIENTO', flashPropuesta: '' }))} className={`cursor-pointer flex-1 py-4 text-center font-black text-xs uppercase tracking-widest rounded-2xl transition-all shadow-sm ${formData.flashEstado === 'SEGUIMIENTO' ? 'bg-orange-500 text-white border-2 border-orange-700 shadow-md scale-105' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 hover:border-orange-400'}`}>🟠 SEGUIMIENTO</div>
                       <div onClick={() => setFormData(prev => ({ ...prev, flashEstado: 'CONTINÚA' }))} className={`cursor-pointer flex-1 py-4 text-center font-black text-xs uppercase tracking-widest rounded-2xl transition-all shadow-sm ${formData.flashEstado === 'CONTINÚA' ? 'bg-emerald-600 text-white border-2 border-emerald-800 shadow-md scale-105' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 hover:border-emerald-400'}`}>🟢 CONTINÚA</div>
                     </div>

                     {formData.flashEstado === 'CONTINÚA' && (
                       <div className="mb-8 animate-in slide-in-from-top-4 fade-in">
                         <label className="block text-center text-[10px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-3">Propuesta para el jugador *</label>
                         <div className="flex justify-center gap-4">
                           <div onClick={() => setFormData(prev => ({ ...prev, flashPropuesta: 'ACADEMIA' }))} className={`cursor-pointer px-6 py-3 font-black text-xs uppercase tracking-widest rounded-xl transition-all border-2 ${formData.flashPropuesta === 'ACADEMIA' ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border-emerald-500' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400 hover:border-emerald-300'}`}>Academia</div>
                           <div onClick={() => setFormData(prev => ({ ...prev, flashPropuesta: 'ALTO RENDIMIENTO' }))} className={`cursor-pointer px-6 py-3 font-black text-xs uppercase tracking-widest rounded-xl transition-all border-2 ${formData.flashPropuesta === 'ALTO RENDIMIENTO' ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border-emerald-500' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400 hover:border-emerald-300'}`}>Alto Rendimiento</div>
                         </div>
                       </div>
                     )}

                     <div><label className={labelClass}>Justificación Técnica</label><textarea name="flashJustificacion" value={formData.flashJustificacion} onChange={handleChange} rows="3" className={`${inputClass} resize-none`} placeholder="Explica brevemente la decisión tomada..." /></div>
                  </div>
                </div>
              )}

            </div>

            <div className="flex flex-col sm:flex-row justify-end gap-4 pt-6 border-t border-slate-100 dark:border-slate-700/50 mt-12">
               <button type="button" onClick={(e) => handleSaveSubmit(e, true)} className="px-6 py-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-2xl font-black text-xs uppercase tracking-widest transition-all">
                 ⏳ Guardar Borrador
               </button>
               <button type="button" onClick={(e) => handleSaveSubmit(e, false)} className="flex items-center justify-center gap-2 px-8 py-4 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-lg shadow-red-900/20">
                 💾 Generar y Guardar (Final)
               </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
// ==========================================
// MODAL PRO DE PORTERO CON ATRIBUTOS PERSONALIZABLES + EVOLUCIÓN TEMPORAL (VISION OS)
// ==========================================
function GkFormModalPro({ initialData, users = [], onClose, onSave, theme, darkMode }) {
  const [step, setStep] = useState(1); // 1: IDENTIDAD | 2: FÍSICO & LIGA | 3: ATRIBUTOS
  const [skillEditMode, setSkillEditMode] = useState('actual'); // 'actual' | 'inicial'

  const [formData, setFormData] = useState(() => {
    const base = initialData || {
      name: '',
      number: '',
      birthYear: '',
      nationality: 'España',
      photoUrl: '',
      team: TEAMS_LIST[0] || 'ALEVÍN A',
      league: '',
      group: '',
      foot: 'Derecho',
      hand: 'Derecha',
      height: '',
      assignedTo: ['all'],
      skills: DUMMY_GOALKEEPER.skills.map(s => ({ ...s }))
    };

    const parsedSkills = (Array.isArray(base.skills) && base.skills.length >= 3)
      ? base.skills.map(s => ({ subject: s.subject || 'Atributo', A: Number(s.A) ?? 75, fullMark: 100 }))
      : DUMMY_GOALKEEPER.skills.map(s => ({ ...s }));

    // Si el portero aún no tenía Foto Inicial guardada, conserva sus valores previos como línea base automática
    const parsedInitialSkills = parsedSkills.map((s, idx) => {
      const prevInit = resolveInitialSkillValue(s, idx, base.initialSkills);
      return {
        subject: s.subject,
        A: prevInit !== null ? prevInit : s.A,
        fullMark: 100
      };
    });

    const normalizedAssigned = Array.isArray(base.assignedTo)
      ? base.assignedTo
      : (base.assignedTo ? [base.assignedTo] : ['all']);

    return {
      ...base,
      skills: parsedSkills,
      initialSkills: parsedInitialSkills,
      assignedTo: normalizedAssigned
    };
  });

  const handleImageUpload = useImageUploader((base64) =>
    setFormData(prev => ({ ...prev, photoUrl: base64 }))
  );

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // --- GESTIÓN DE ENTRENADORES ASIGNADOS ---
  const trainersList = users.filter(u => u.role === 'trainer');
  const isAllAssigned = (formData.assignedTo || []).includes('all');

  const toggleAssignAll = () => {
    setFormData(prev => ({
      ...prev,
      assignedTo: isAllAssigned ? [] : ['all']
    }));
  };

  const toggleAssignTrainer = (trainerId) => {
    setFormData(prev => {
      const clean = (prev.assignedTo || []).filter(id => id !== 'all');
      const exists = clean.includes(trainerId);
      const next = exists ? clean.filter(id => id !== trainerId) : [...clean, trainerId];
      return { ...prev, assignedTo: next.length === 0 ? ['all'] : next };
    });
  };

  // --- GESTIÓN LIBRE DE ATRIBUTOS + FOTO INICIAL VS ACTUAL ---
  const currentSkills = formData.skills || DUMMY_GOALKEEPER.skills;
  const baselineSkills = formData.initialSkills || currentSkills;

  const handleSkillScoreChange = (idx, val) => {
    const cleanVal = Math.max(0, Math.min(100, parseInt(val) || 0));
    const targetKey = skillEditMode === 'inicial' ? 'initialSkills' : 'skills';
    setFormData(prev => ({
      ...prev,
      [targetKey]: (prev[targetKey] || prev.skills).map((s, i) => (i === idx ? { ...s, A: cleanVal } : s))
    }));
  };

  const handleSkillNameChange = (idx, newName) => {
    setFormData(prev => ({
      ...prev,
      skills: prev.skills.map((s, i) => (i === idx ? { ...s, subject: newName } : s)),
      initialSkills: (prev.initialSkills || prev.skills).map((s, i) => (i === idx ? { ...s, subject: newName } : s))
    }));
  };

  const handleAddSkill = (customName = '') => {
    if (currentSkills.length >= 8) return;
    const label = customName || `Atributo ${currentSkills.length + 1}`;
    const newEntry = { subject: label, A: 75, fullMark: 100 };
    setFormData(prev => ({
      ...prev,
      skills: [...prev.skills, { ...newEntry }],
      initialSkills: [...(prev.initialSkills || prev.skills), { ...newEntry }]
    }));
  };

  const handleRemoveSkill = (idx) => {
    if (currentSkills.length <= 3) return;
    setFormData(prev => ({
      ...prev,
      skills: prev.skills.filter((_, i) => i !== idx),
      initialSkills: (prev.initialSkills || prev.skills).filter((_, i) => i !== idx)
    }));
  };

  const handleSnapCurrentAsInitial = () => {
    setFormData(prev => ({
      ...prev,
      initialSkills: (prev.skills || []).map(s => ({ ...s }))
    }));
    setSkillEditMode('actual');
  };

  const [syncSkillsToAll, setSyncSkillsToAll] = useState(false);

  const handleResetDefaultSkills = () => {
    setFormData(prev => ({
      ...prev,
      skills: DUMMY_GOALKEEPER.skills.map(s => ({ ...s })),
      initialSkills: DUMMY_GOALKEEPER.skills.map(s => ({ ...s }))
    }));
  };

  const handleFinalSave = () => {
    if (!String(formData.name || '').trim()) return;
    const cleanedSkills = (formData.skills || DUMMY_GOALKEEPER.skills).map((s, idx) => ({
      subject: String(s.subject || '').trim() || `Atributo ${idx + 1}`,
      A: Math.max(0, Math.min(100, parseInt(s.A) || 0)),
      fullMark: 100
    }));

    const cleanedInitialSkills = cleanedSkills.map((s, idx) => {
      const initRaw = (formData.initialSkills || [])[idx];
      return {
        subject: s.subject,
        A: Math.max(0, Math.min(100, parseInt(initRaw?.A ?? s.A) || 0)),
        fullMark: 100
      };
    });

    const parsedBirth = parseInt(formData.birthYear);
    const computedAge = (!isNaN(parsedBirth) && parsedBirth > 1950)
      ? (new Date().getFullYear() - parsedBirth)
      : (formData.age || '');

    onSave({
      ...formData,
      age: computedAge,
      skills: cleanedSkills,
      initialSkills: cleanedInitialSkills,
      _syncSkillsToAll: syncSkillsToAll
    });
  };

  const avgActual = Math.round(currentSkills.reduce((acc, s) => acc + (Number(s.A) || 0), 0) / (currentSkills.length || 1));
  const avgInicial = Math.round(baselineSkills.reduce((acc, s) => acc + (Number(s.A) || 0), 0) / (baselineSkills.length || 1));
  const avgDelta = avgActual - avgInicial;

  const inputCls = "w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm font-bold text-[#272E61] dark:text-white placeholder-slate-400 outline-none focus:border-[#272E61] dark:focus:border-sky-400 focus:ring-2 focus:ring-[#272E61]/10 transition-all";
  const labelCls = "block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 pl-1";

  const QUICK_SKILL_SUGGESTIONS = [
    'Blocaje', 'Juego de Pies', 'Salidas', 'Agilidad',
    'Comunicación', 'Posicionamiento', 'Juego Aéreo', '1 vs 1', 'Reflejos', 'Anticipación'
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1430]/80 backdrop-blur-md p-4 no-print animate-in fade-in duration-200">
      <div className={`w-full max-w-2xl rounded-[2.5rem] border ${theme.border} bg-white dark:bg-slate-800 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden`}>
        
        {/* CABECERA */}
        <div className="px-8 pt-7 pb-5 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
          <h2 className="text-2xl font-black italic tracking-tighter uppercase flex items-center gap-3 text-[#272E61] dark:text-white">
            <User className="text-[#CB3524]" size={24} />
            {initialData ? 'Editar Portero' : 'Nuevo Portero'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-400 hover:text-[#CB3524] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* PESTAÑAS DE NAVEGACIÓN DIRECTA */}
        <div className="px-8 pt-4 border-b border-slate-100 dark:border-slate-700 grid grid-cols-3 text-center">
          {[
            { id: 1, label: 'Identidad' },
            { id: 2, label: 'Físico & Liga' },
            { id: 3, label: 'Atributos & Evolución' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStep(tab.id)}
              className={`pb-3.5 text-[11px] font-black uppercase tracking-widest border-b-[3px] transition-all cursor-pointer ${
                step === tab.id
                  ? 'border-[#CB3524] text-[#CB3524]'
                  : 'border-transparent text-slate-400 hover:text-[#272E61] dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* CUERPO DEL MODAL */}
        <div className="p-7 sm:p-8 overflow-y-auto flex-1 custom-scrollbar space-y-5">
          
          {/* PESTAÑA 1: IDENTIDAD */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="flex flex-col items-center">
                <label className="w-28 h-32 rounded-[1.75rem] bg-gradient-to-b from-[#33589e] via-[#223d72] to-[#132347] border-2 border-slate-200 dark:border-slate-600 flex items-center justify-center cursor-pointer overflow-hidden relative group shadow-lg">
                  {formData.photoUrl ? (
                    <img
                      src={formData.photoUrl}
                      alt="Portero"
                      className="w-full h-full object-cover"
                      style={{ objectPosition: 'center 15%' }}
                    />
                  ) : (
                    <User size={40} className="text-sky-200/70" />
                  )}
                  <div className="absolute inset-0 bg-slate-950/60 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Upload size={20} className="text-white mb-1" />
                    <span className="text-[9px] font-black uppercase tracking-widest text-white">Subir Foto</span>
                  </div>
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-8">
                  <label className={labelCls}>Nombre Completo *</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name || ''}
                    onChange={handleChange}
                    placeholder="Ej: Roberto Pérez Olivares"
                    className={inputCls}
                    required
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className={labelCls}>Dorsal</label>
                  <input
                    type="number"
                    name="number"
                    value={formData.number ?? ''}
                    onChange={handleChange}
                    placeholder="Ej: 1"
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Año de Nacimiento</label>
                  <input
                    type="number"
                    name="birthYear"
                    value={formData.birthYear ?? ''}
                    onChange={handleChange}
                    placeholder="Ej: 2015"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Nacionalidad (Ej: España o Venezuela)</label>
                  <input
                    type="text"
                    name="nationality"
                    value={formData.nationality || ''}
                    onChange={handleChange}
                    placeholder="España / Venezuela"
                    className={inputCls}
                  />
                </div>
              </div>

              {/* ESTADO EN EL CLUB: EN PLANTILLA VS CAUSA BAJA */}
              <div className="rounded-2xl p-4 bg-slate-50 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-[#272E61] dark:text-sky-300">
                    Estado Deportivo en el Club
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, status: 'active', inactiveDate: '', inactiveReason: '' }))}
                      className={`px-3.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all cursor-pointer ${
                        formData.status !== 'inactive'
                          ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                          : 'bg-white dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      🟢 En Plantilla (Activo)
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({
                        ...prev,
                        status: 'inactive',
                        inactiveDate: prev.inactiveDate || getLocalTodayStr(),
                        inactiveReason: prev.inactiveReason || 'Baja deportiva / Salida del club'
                      }))}
                      className={`px-3.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all cursor-pointer ${
                        formData.status === 'inactive'
                          ? 'bg-[#CB3524] text-white border-[#CB3524] shadow-sm'
                          : 'bg-white dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      🔴 Causa Baja del Club
                    </button>
                  </div>
                </div>

                {formData.status === 'inactive' && (
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2 border-t border-slate-200/80 dark:border-slate-700 animate-in fade-in duration-200">
                    <div className="sm:col-span-5">
                      <label className={labelCls}>Fecha de la Baja</label>
                      <input
                        type="date"
                        name="inactiveDate"
                        value={formData.inactiveDate || getLocalTodayStr()}
                        onChange={handleChange}
                        className={inputCls}
                      />
                    </div>
                    <div className="sm:col-span-7">
                      <label className={labelCls}>Motivo de la Baja</label>
                      <input
                        type="text"
                        name="inactiveReason"
                        value={formData.inactiveReason || ''}
                        onChange={handleChange}
                        placeholder="Ej: Baja federativa, Cesión, Paso a Infantil..."
                        className={inputCls}
                      />
                    </div>
                  </div>
                )}
              </div>

              {trainersList.length > 0 && (
                <div className="pt-2">
                  <label className={labelCls}>Visibilidad para Entrenadores</label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={toggleAssignAll}
                      className={`px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all cursor-pointer ${
                        isAllAssigned
                          ? 'bg-[#272E61] text-white border-[#272E61]'
                          : 'bg-slate-50 dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      Todos los entrenadores
                    </button>
                    {trainersList.map(tr => {
                      const activeTr = !isAllAssigned && (formData.assignedTo || []).includes(tr.id);
                      return (
                        <button
                          key={tr.id}
                          type="button"
                          onClick={() => toggleAssignTrainer(tr.id)}
                          className={`px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all cursor-pointer ${
                            activeTr
                              ? 'bg-[#CB3524] text-white border-[#CB3524]'
                              : 'bg-slate-50 dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {tr.name || tr.username}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PESTAÑA 2: FÍSICO & LIGA */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Categoría / Equipo *</label>
                  <select name="team" value={formData.team || ''} onChange={handleChange} className={`${inputCls} cursor-pointer`}>
                    {TEAMS_LIST.map(t => <option key={t} value={t}>{t}</option>)}
                    {formData.team && !TEAMS_LIST.includes(formData.team) && (
                      <option value={formData.team}>{formData.team}</option>
                    )}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Competición / Liga</label>
                  <input
                    type="text"
                    name="league"
                    value={formData.league || ''}
                    onChange={handleChange}
                    placeholder="Ej: División de Honor"
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Grupo</label>
                  <input
                    type="text"
                    name="group"
                    value={formData.group || ''}
                    onChange={handleChange}
                    placeholder="Ej: Grupo 1"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Altura (Opcional)</label>
                  <input
                    type="text"
                    name="height"
                    value={formData.height || ''}
                    onChange={handleChange}
                    placeholder="Ej: 1.52 m"
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Pie Dominante</label>
                  <select name="foot" value={formData.foot || 'Derecho'} onChange={handleChange} className={`${inputCls} cursor-pointer`}>
                    <option value="Derecho">Derecho</option>
                    <option value="Izquierdo">Izquierdo</option>
                    <option value="Ambidiestro">Ambidiestro</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Mano Dominante</label>
                  <select name="hand" value={formData.hand || 'Derecha'} onChange={handleChange} className={`${inputCls} cursor-pointer`}>
                    <option value="Derecha">Derecha</option>
                    <option value="Izquierda">Izquierda</option>
                    <option value="Ambas">Ambas</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* PESTAÑA 3: ATRIBUTOS + CONTROL EVOLUTIVO (FOTO INICIAL VS. ACTUAL) */}
          {step === 3 && (
            <div className="space-y-4">
              {/* Barra Superior VisionOS: Conmutador Nota Actual vs Foto Inicial + Resumen Media */}
              <div className="rounded-2xl p-3.5 bg-gradient-to-r from-[#272E61] to-[#1c2552] text-white flex flex-wrap items-center justify-between gap-3 shadow-md">
                <div className="flex items-center gap-1.5 bg-black/25 p-1 rounded-xl border border-white/15">
                  <button
                    type="button"
                    onClick={() => setSkillEditMode('actual')}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                      skillEditMode === 'actual'
                        ? 'bg-sky-500 text-white shadow'
                        : 'text-blue-200 hover:text-white'
                    }`}
                  >
                    ● Perfil Actual ({avgActual})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSkillEditMode('inicial')}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                      skillEditMode === 'inicial'
                        ? 'bg-amber-500 text-slate-950 shadow'
                        : 'text-amber-200/85 hover:text-white'
                    }`}
                  >
                    ◌ Foto Inicial ({avgInicial})
                  </button>
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                    avgDelta > 0
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                      : avgDelta < 0
                        ? 'bg-rose-500/20 text-rose-200 border-rose-400/40'
                        : 'bg-white/10 text-blue-100 border-white/15'
                  }`}>
                    Evolución: {avgDelta > 0 ? `+${avgDelta}` : avgDelta} pts
                  </span>

                  <button
                    type="button"
                    onClick={handleSnapCurrentAsInitial}
                    className="px-3 py-1.5 rounded-xl bg-white/12 hover:bg-white/25 border border-white/20 text-[9px] font-black uppercase tracking-wider text-amber-200 transition-colors cursor-pointer"
                    title="Guardar las notas actuales como nueva Foto Inicial de referencia"
                  >
                    Fijar actual como Inicial
                  </button>
                </div>
              </div>

              {/* Acciones de añadir / restaurar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                  {skillEditMode === 'inicial'
                    ? 'Editando la FOTO INICIAL (línea punteada ámbar de referencia en la telaraña).'
                    : 'Editando el PERFIL ACTUAL (se comparará automáticamente contra la Foto Inicial).'}
                </p>
                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={handleResetDefaultSkills}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <RotateCcw size={11} /> Por defecto
                  </button>
                  {currentSkills.length < 8 && (
                    <button
                      type="button"
                      onClick={() => handleAddSkill('')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#272E61] hover:bg-[#1d2452] dark:bg-sky-500 dark:hover:bg-sky-400 text-[10px] font-black uppercase tracking-wider text-white shadow-sm transition-colors cursor-pointer"
                    >
                      <Plus size={12} /> Añadir Atributo
                    </button>
                  )}
                </div>
              </div>

              {/* Interruptor opcional: aplicar nombres/estructura de atributos a toda la plantilla */}
              <div
                onClick={() => setSyncSkillsToAll(prev => !prev)}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 select-none ${
                  syncSkillsToAll
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-400/70 shadow-sm'
                    : 'bg-slate-50/90 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 hover:border-[#272E61]/40 dark:hover:border-sky-400/40'
                }`}
              >
                <div className="min-w-0">
                  <span className={`block text-[11px] font-black uppercase tracking-wider ${
                    syncSkillsToAll ? 'text-emerald-700 dark:text-emerald-300' : 'text-[#272E61] dark:text-white'
                  }`}>
                    Aplicar nombres de atributos a todos los porteros
                  </span>
                  <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                    {syncSkillsToAll
                      ? 'Activo: al guardar se actualizarán los nombres y lista en toda la plantilla manteniendo la puntuación de cada portero.'
                      : 'Desactivado: los cambios de nombres solo afectarán a este portero.'}
                  </span>
                </div>
                <div className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                  syncSkillsToAll ? 'bg-emerald-500 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
                }`}>
                  <div className="w-5 h-5 rounded-full bg-white shadow-md" />
                </div>
              </div>

              {/* Sugerencias rápidas en 1 clic */}
              {currentSkills.length < 8 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 mr-1">Añadir rápido:</span>
                  {QUICK_SKILL_SUGGESTIONS.map((sug) => {
                    const cleanSug = sug.trim();
                    const exists = currentSkills.some(s => String(s.subject || '').trim().toLowerCase() === cleanSug.toLowerCase());
                    if (exists) return null;
                    return (
                      <button
                        key={cleanSug}
                        type="button"
                        onClick={() => handleAddSkill(cleanSug)}
                        className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-[#272E61] hover:text-white dark:bg-slate-900 dark:hover:bg-sky-500 text-[9px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 transition-colors cursor-pointer"
                      >
                        + {cleanSug}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Lista editable de Atributos con insignia de evolución en vivo */}
              <div className="space-y-2.5">
                {currentSkills.map((skill, idx) => {
                  const initVal = Number(baselineSkills[idx]?.A ?? skill.A) || 0;
                  const actVal = Number(skill.A) || 0;
                  const activeVal = skillEditMode === 'inicial' ? initVal : actVal;
                  const delta = actVal - initVal;

                  return (
                    <div
                      key={idx}
                      className={`flex flex-wrap sm:flex-nowrap items-center gap-3 px-4 py-3 rounded-2xl border transition-colors ${
                        skillEditMode === 'inicial'
                          ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-300/80 dark:border-amber-500/40'
                          : 'bg-slate-50 dark:bg-slate-900/90 border-slate-200/80 dark:border-slate-700 focus-within:border-[#272E61] dark:focus-within:border-sky-400'
                      }`}
                    >
                      {/* Nombre editable del atributo */}
                      <div className="flex items-center gap-2 w-full sm:w-40 shrink-0">
                        <Edit2 size={12} className="text-slate-400 shrink-0" />
                        <input
                          type="text"
                          value={skill.subject}
                          maxLength={22}
                          placeholder="Nombre atributo..."
                          onChange={(e) => handleSkillNameChange(idx, e.target.value)}
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-[#272E61] dark:focus:border-sky-400 rounded-xl px-2.5 py-1.5 text-xs font-black uppercase tracking-wider text-[#272E61] dark:text-white outline-none transition-colors"
                        />
                      </div>

                      {/* Barra deslizante */}
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={activeVal}
                        onChange={(e) => handleSkillScoreChange(idx, e.target.value)}
                        className={`flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer ${
                          skillEditMode === 'inicial' ? 'accent-amber-500' : 'accent-[#CB3524]'
                        }`}
                      />

                      {/* Nota numérica activa */}
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={activeVal}
                        onChange={(e) => handleSkillScoreChange(idx, e.target.value)}
                        className={`w-14 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-1 text-center text-sm font-black outline-none tabular-nums ${
                          skillEditMode === 'inicial' ? 'text-amber-600 dark:text-amber-300' : 'text-[#CB3524] dark:text-rose-400'
                        }`}
                      />

                      {/* Píldora diferencial Ini -> Act */}
                      <span
                        className={`px-2 py-1 rounded-lg text-[10px] font-black tabular-nums shrink-0 min-w-[46px] text-center ${
                          delta > 0
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : delta < 0
                              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                              : 'bg-slate-200/70 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                        }`}
                        title={`Foto Inicial: ${initVal} → Actual: ${actVal}`}
                      >
                        {delta > 0 ? `+${delta}` : delta === 0 ? '=' : delta}
                      </span>

                      {/* Eliminar atributo */}
                      <button
                        type="button"
                        disabled={currentSkills.length <= 3}
                        onClick={() => handleRemoveSkill(idx)}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:bg-red-500/15 hover:text-[#CB3524] disabled:opacity-25 disabled:pointer-events-none transition-colors shrink-0 cursor-pointer"
                        title={currentSkills.length <= 3 ? "Mínimo 3 atributos para formar la telaraña" : "Eliminar atributo"}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* PIE DEL MODAL */}
        <div className="px-8 py-5 border-t border-slate-100 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-black uppercase tracking-widest text-slate-600 dark:text-slate-300 hover:text-[#272E61] transition-colors cursor-pointer"
            >
              <ArrowLeft size={14} /> Atrás
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-black uppercase tracking-widest text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
          )}

          <div className="flex items-center gap-2.5 ml-auto">
            {step < 3 && (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#272E61] hover:bg-[#1e2552] text-white text-xs font-black uppercase tracking-widest shadow-md transition-all cursor-pointer"
              >
                Siguiente <ArrowRight size={14} />
              </button>
            )}
            <button
              type="button"
              onClick={handleFinalSave}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-gradient-to-r from-[#CB3524] to-[#E02424] hover:from-[#b52c1d] hover:to-[#CB3524] text-white text-xs font-black uppercase tracking-widest shadow-lg shadow-[#CB3524]/25 transition-all cursor-pointer"
            >
              <CheckCircle2 size={15} /> Guardar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
// ==========================================
// ASISTENTE DE PROMOCIÓN DE TEMPORADA EN 1 CLIC (VISION OS · SOLO ADMIN)
// ==========================================
function SeasonPromotionModal({ gks = [], activeSeason = '2026/27', theme, onClose, onConfirm }) {
  // Calcula automáticamente el siguiente curso (ej: 2026/27 -> 2027/28)
  const computeNextSeasonStr = (cur = '') => {
    const match = String(cur).match(/^(\d{4})[\/\-](\d{2,4})$/);
    if (!match) return '2027/28';
    const y1 = parseInt(match[1], 10) + 1;
    const y2Full = y1 + 1;
    const y2Str = match[2].length === 2 ? String(y2Full).slice(-2) : String(y2Full);
    return `${y1}/${y2Str}`;
  };

  // Sugerencia automática de salto de categoría según escalera de cantera F7 -> F11
  const suggestPromotionForTeam = (teamRaw = '') => {
    const t = String(teamRaw || '').toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
    if (t === 'PREBENJAMIN A') return { action: 'promote', targetTeam: 'BENJAMÍN B', reason: '' };
    if (t === 'BENJAMIN B') return { action: 'promote', targetTeam: 'BENJAMÍN A', reason: '' };
    if (t === 'BENJAMIN A') return { action: 'promote', targetTeam: 'ALEVÍN A', reason: '' };
    if (t === 'ALEVIN A') return { action: 'baja', targetTeam: 'ALEVÍN A', reason: `Promoción a Alevín A (F11) · Fin etapa F7 (${activeSeason})` };
    return { action: 'promote', targetTeam: TEAMS_LIST[0] || 'ALEVÍN A', reason: '' };
  };

  const [nextSeason, setNextSeason] = useState(() => computeNextSeasonStr(activeSeason));
  const [snapSkillsAsInitial, setSnapSkillsAsInitial] = useState(true);
  const [activateNewSeason, setActivateNewSeason] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const sortedGks = useMemo(() => {
    return [...gks].sort((a, b) => {
      const idxA = TEAMS_LIST.indexOf((a.team || '').toUpperCase());
      const idxB = TEAMS_LIST.indexOf((b.team || '').toUpperCase());
      const orderA = idxA === -1 ? 99 : idxA;
      const orderB = idxB === -1 ? 99 : idxB;
      if (orderA !== orderB) return orderA - orderB;
      return (a.name || '').localeCompare(b.name || '');
    });
  }, [gks]);

  const [decisions, setDecisions] = useState(() => {
    const map = {};
    sortedGks.forEach(gk => {
      map[gk.id] = suggestPromotionForTeam(gk.team);
    });
    return map;
  });

  const updateDecision = (gkId, patch) => {
    setDecisions(prev => ({
      ...prev,
      [gkId]: { ...(prev[gkId] || {}), ...patch }
    }));
  };

  const promoteCount = Object.values(decisions).filter(d => d?.action === 'promote').length;
  const bajaCount = Object.values(decisions).filter(d => d?.action === 'baja').length;

  const handleRunPromotion = async () => {
    if (!nextSeason.trim()) return;
    const msg = `¿Confirmas ejecutar la Promoción a la Temporada ${nextSeason}?\n\n• ${promoteCount} porteros promocionarán / continuarán en plantilla.\n• ${bajaCount} porteros pasarán al Histórico de Bajas.\n${snapSkillsAsInitial ? '• El Perfil Actual quedará fijado como la nueva Foto Inicial de septiembre.\n' : ''}• Todos los partidos e informes de ${activeSeason} quedarán guardados intactos en su temporada.`;
    if (!window.confirm(msg)) return;

    setIsSubmitting(true);
    await onConfirm({ nextSeason, decisions, snapSkillsAsInitial, activateNewSeason });
    setIsSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090f26]/85 backdrop-blur-md p-3 sm:p-5 no-print animate-in fade-in duration-200">
      <div className={`w-full max-w-4xl rounded-[2.25rem] border ${theme.border} bg-[#f4f6fc] dark:bg-[#16204a] shadow-2xl flex flex-col max-h-[92vh] overflow-hidden`}>
        
        {/* Cabecera Corporativa visionOS */}
        <div className="px-6 sm:px-8 py-5 bg-gradient-to-r from-[#142042] via-[#101936] to-[#1a1635] text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center text-amber-300 shrink-0 shadow-inner">
              <Zap size={21} />
            </div>
            <div>
              <h2 className="text-base sm:text-xl font-black italic tracking-tight uppercase text-white leading-none">
                Asistente de Promoción de Temporada en 1 Clic
              </h2>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-200/80 mt-1">
                Transición oficial {activeSeason} → {nextSeason} · Salto de categoría, Foto Inicial y Bajas
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-red-500/35 text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Panel Superior de Configuración Global del Nuevo Curso */}
        <div className="px-6 sm:px-8 py-4 bg-white dark:bg-[#11193b] border-b border-slate-200/80 dark:border-white/10 grid grid-cols-1 md:grid-cols-12 gap-4 items-center shrink-0">
          <div className="md:col-span-4">
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">
              Nueva Temporada Destino
            </label>
            <input
              type="text"
              value={nextSeason}
              onChange={(e) => setNextSeason(e.target.value)}
              placeholder="Ej: 2027/28"
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 rounded-xl px-3.5 py-2 text-sm font-black text-[#272E61] dark:text-white outline-none focus:border-[#272E61] dark:focus:border-sky-400"
            />
          </div>

          <div className="md:col-span-8 flex flex-col gap-2">
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={snapSkillsAsInitial}
                onChange={(e) => setSnapSkillsAsInitial(e.target.checked)}
                className="w-4 h-4 rounded accent-[#CB3524] cursor-pointer"
              />
              <span className="text-xs font-bold text-[#272E61] dark:text-blue-100">
                Fijar el <strong className="font-black">Perfil Actual</strong> de junio como nueva <strong className="font-black text-amber-600 dark:text-amber-300">Foto Inicial</strong> de septiembre
              </span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={activateNewSeason}
                onChange={(e) => setActivateNewSeason(e.target.checked)}
                className="w-4 h-4 rounded accent-[#272E61] cursor-pointer"
              />
              <span className="text-xs font-bold text-slate-600 dark:text-blue-200/85">
                Crear y dejar activa automáticamente la temporada <strong className="font-black">{nextSeason || 'nueva'}</strong> al terminar
              </span>
            </label>
          </div>
        </div>

        {/* Lista de Porteros con Destino Individual Editable */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-3 custom-scrollbar">
          {sortedGks.length === 0 ? (
            <div className="py-14 text-center text-slate-400 font-black uppercase tracking-widest text-xs">
              No hay porteros activos para promocionar.
            </div>
          ) : (
            sortedGks.map((gk) => {
              const dec = decisions[gk.id] || { action: 'promote', targetTeam: gk.team, reason: '' };
              const isBaja = dec.action === 'baja';

              return (
                <div
                  key={gk.id}
                  className={`rounded-2xl p-4 border transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 ${
                    isBaja
                      ? 'bg-rose-950/20 dark:bg-rose-950/30 border-rose-400/35'
                      : 'bg-gradient-to-r from-[#272E61] to-[#1e2759] text-white border-sky-300/25 shadow-md'
                  }`}
                >
                  {/* Identidad + Categoría Actual */}
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={gk.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${gk.name}`}
                      alt={gk.name}
                      className="w-12 h-12 rounded-xl object-cover border border-white/25 bg-slate-800 shrink-0"
                      style={{ objectPosition: 'center 15%' }}
                    />
                    <div className="min-w-0">
                      <span className={`block text-sm font-black truncate ${isBaja ? 'text-[#272E61] dark:text-rose-100 line-through opacity-80' : 'text-white'}`}>
                        {gk.number ? `#${gk.number} ` : ''}{gk.name}
                      </span>
                      <span className={`inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider mt-0.5 ${isBaja ? 'text-rose-600 dark:text-rose-300' : 'text-sky-300'}`}>
                        Actual: {gk.team || 'Sin equipo'} {gk.birthYear ? `· Nac. ${gk.birthYear}` : ''}
                      </span>
                    </div>
                  </div>

                  {/* Controles de Destino: Promociona/Continúa vs Baja */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 lg:ml-auto">
                    <div className="flex bg-black/20 p-1 rounded-xl border border-white/15 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateDecision(gk.id, { action: 'promote', targetTeam: dec.targetTeam || gk.team })}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                          !isBaja
                            ? 'bg-emerald-500 text-white shadow'
                            : 'text-slate-500 dark:text-slate-300 hover:text-white'
                        }`}
                      >
                        Continúa / Sube
                      </button>
                      <button
                        type="button"
                        onClick={() => updateDecision(gk.id, {
                          action: 'baja',
                          reason: dec.reason || `Salida / Fin etapa Temp. ${activeSeason}`
                        })}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                          isBaja
                            ? 'bg-[#CB3524] text-white shadow'
                            : 'text-blue-200/80 hover:text-white'
                        }`}
                      >
                        Archivar Baja
                      </button>
                    </div>

                    {!isBaja ? (
                      <div className="flex items-center gap-2 flex-1 sm:w-52">
                        <ArrowRight size={15} className="text-emerald-300 shrink-0" />
                        <select
                          value={dec.targetTeam || gk.team}
                          onChange={(e) => updateDecision(gk.id, { targetTeam: e.target.value })}
                          className="w-full bg-white text-[#272E61] rounded-xl px-3 py-2 text-xs font-black uppercase outline-none cursor-pointer shadow-sm"
                        >
                          {TEAMS_LIST.map(t => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <select
                        value={dec.reason || `Promoción a Alevín A (F11) · Fin etapa F7 (${activeSeason})`}
                        onChange={(e) => updateDecision(gk.id, { reason: e.target.value })}
                        className="flex-1 sm:w-64 bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-500/40 rounded-xl px-3 py-2 text-xs font-black text-[#272E61] dark:text-white outline-none cursor-pointer shadow-sm"
                      >
                        <option value={`Promoción a Alevín A (F11) · Fin etapa F7 (${activeSeason})`}>
                          ↗ Pasa a Alevín A (F11)
                        </option>
                        <option value={`Baja del club · Fin Temp. ${activeSeason}`}>
                          ✕ Causa Baja del Club
                        </option>
                      </select>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pie Resumen y Botón Ejecutar */}
        <div className="px-6 sm:px-8 py-4 bg-white dark:bg-[#11193b] border-t border-slate-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-black uppercase tracking-wider">
            <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
              {promoteCount} En Plantilla {nextSeason}
            </span>
            <span className="px-3 py-1 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30">
              {bajaCount} Pasan a Histórico / Bajas
            </span>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500 dark:text-blue-200 hover:text-[#272E61] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleRunPromotion}
              disabled={isSubmitting || sortedGks.length === 0}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl font-black text-xs uppercase tracking-widest bg-gradient-to-r from-[#CB3524] to-[#E02424] hover:from-[#b52c1d] hover:to-[#CB3524] text-white shadow-lg shadow-[#CB3524]/30 transition-all disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 size={16} />
              {isSubmitting ? 'Procesando...' : `Ejecutar Promoción ${nextSeason}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
