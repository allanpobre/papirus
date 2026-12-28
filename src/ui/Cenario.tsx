import { useId, useMemo } from 'react'
import { Picture } from '../images/Picture'
import type { Scenery } from '../model/schema'

/*
 * Os cenários pintados da sessão ao vivo: atrás da cena, no celular do mestre e no do jogador. São desenhos do próprio
 * app (leves, sem internet). O que importa fica entre 120 e 460 de altura: embaixo vêm o título e os botões.
 */
type Paint = (g: string) => string

const sky = (g: string, a: string, b: string, c: string) =>
  `<defs><linearGradient id="${g}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs><rect width="400" height="800" fill="url(#${g})"/>`
/** Espalha `n` coisas sempre do mesmo jeito (x de 0 a 400, r de 0 a 1). */
const many = (n: number, f: (i: number, x: number, r: number) => string) => Array.from({ length: n }, (_, i) => f(i, Math.round((i * 137.5) % 400), Math.round((((i * 61) % 97) / 97) * 100) / 100)).join('')
const sun = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * 1.65}" fill="${c}" opacity=".28"/>`

const PAINT: Record<Scenery, Paint> = {
  campo: (g) =>
    sky(g, '#5aa7d6', '#bfe0e0', '#f6e3a1') +
    sun(296, 170, 46, '#fff3c0') +
    '<path d="M0 330q90-50 190-18t210-34v522H0z" fill="#a9bf6a"/><path d="M0 390q130-54 240-8t160-22v440H0z" fill="#d9b23f"/><path d="M0 470q110-40 210 2t190-20v348H0z" fill="#c9962c"/>' +
    many(54, (i, x, r) => `<circle cx="${x}" cy="${410 + r * 170}" r="${2.5 + r * 4}" fill="${i % 3 ? '#ffdf62' : '#fff0a8'}"/>`) +
    '<path d="M96 268l9-6 8 4 12-9-4 13-11 6z" fill="#1d2430"/>',
  floresta: (g) =>
    sky(g, '#1a2350', '#6b4270', '#d8785a') +
    '<circle cx="92" cy="170" r="34" fill="#f6e7c8"/><path d="M0 350l60-70 50 46 70-96 80 104 60-60 80 70v456H0z" fill="#3b2b52"/>' +
    many(13, (i, _x, r) => `<path d="M${i * 33} ${440 - (120 + r * 100) * 0.6}l26 ${120 + r * 100}h-52z" fill="#201c38"/>`) +
    '<path d="M0 450q200-40 400 0v350H0z" fill="#16152b"/><path d="M196 446l6-24 10-5 5-12 6 12 24 3 26 2 12-10-4 18-6 4 2 24h-6l-4-18-30-1-4 19h-6l-3-20-14-2-6 10z" fill="#0a0a16"/><circle cx="218" cy="413" r="1.8" fill="#ffd35a"/>',
  montanha: (g) =>
    sky(g, '#6f9fc7', '#c3d8e2', '#f2dfc0') +
    sun(110, 180, 30, '#fff6da') +
    '<path d="M0 420l80-120 50 60 100-190 90 150 80-90v570H0z" fill="#8298ad"/><path d="M230 170l-34 64 18-8 14 20 18-16 20 14z" fill="#f4f7fa"/><path d="M80 300l-22 34 14-4 10 10 12-10z" fill="#e6edf3"/><path d="M0 470l110-90 90 70 110-110 90 90v370H0z" fill="#566a74"/><path d="M0 520q90-60 190-20t210-40v340H0z" fill="#39493f"/>' +
    many(16, (i, _x, r) => `<path d="M${i * 27} ${500 - r * 20}l12 44h-24z" fill="#26352d"/>`) +
    '<path d="M150 250q12-10 20 0 8-10 20 0" fill="none" stroke="#2c3a44" stroke-width="3"/>',
  desfiladeiro: (g) =>
    sky(g, '#86b7bd', '#cfe0cd', '#e8dcae') +
    '<path d="M0 210l130 40-20 140 40 90-50 320H0z" fill="#5d6f5c"/><path d="M400 190l-120 60 26 130-46 100 50 320h90z" fill="#4c5e52"/><path d="M0 250l90 24-14 110 34 86-44 330H0z" fill="#3b4b41"/><path d="M400 240l-82 40 18 104-36 90 40 326h60z" fill="#2f3e38"/><path d="M96 398l214-22 4 20-214 24z" fill="#7a5232"/><path d="M96 398l214-22 1 7-214 22z" fill="#a4744a"/><path d="M140 560q60-24 120 0v240H140z" fill="#9cc3c4" opacity=".5"/>',
  castelo: (g) =>
    sky(g, '#4b3b72', '#c77a52', '#f4c765') +
    '<path d="M0 400l90-60 90 40 100-70 120 80v410H0z" fill="#a8752f"/><path d="M112 400V230h26v-34l22-30 22 30v34h26v-70l28-40 28 40v70h26v200z" fill="#e2b13c"/><path d="M208 400V160l28-40 28 40v70h26v170z" fill="#b98526"/><path d="M150 290h16v26h-16zM228 200h16v28h-16zM178 400v-42q18-26 36 0v42z" fill="#4a2c16"/><path d="M0 440q200-46 400 0v360H0z" fill="#6d4720"/>',
  cidade: (g) =>
    sky(g, '#22345e', '#8a5b7c', '#f0a46b') +
    '<circle cx="310" cy="160" r="26" fill="#fbe9c4"/><path d="M0 420V300l40-34 40 34v-60l36-40 36 40v50l44-36 44 36v-86l24-54 24 54v76l40-34 72 40v514H0z" fill="#4a3a63"/><path d="M0 470V360l54-46 54 46v-26l46-40 46 40v36l52-44 52 44v-30l48-40 48 40v460H0z" fill="#2c2746"/>' +
    many(30, (i, x, r) => `<rect x="${x}" y="${368 + r * 84}" width="9" height="13" fill="${i % 4 ? '#ffcf6b' : '#ff9d57'}" opacity="${0.55 + r * 0.45}"/>`) +
    '<path d="M0 480q200-26 400 0v320H0z" fill="#1c1a33"/><path d="M150 480l30 0 60 320H60z" fill="#33304f"/>',
  salao: (g) =>
    sky(g, '#2a1710', '#6b3d20', '#8a5226') +
    '<path d="M0 130h400v18H0zM40 130v340h16V130zM344 130v340h16V130z" fill="#1d0f09"/><path d="M130 240h140v230H130z" fill="#3a2015"/><path d="M150 470V330q50-60 100 0v140z" fill="#140a06"/><path d="M168 470q-10-50 16-76 2 24 14 30 2-40 20-54-2 34 14 46 8 30-2 54z" fill="#ff9b3d"/><path d="M182 470q-4-30 12-46 4 20 14 24 8 10 2 22z" fill="#ffe08a"/><path d="M118 226h164v18H118z" fill="#5b3420"/><circle cx="200" cy="400" r="130" fill="#ffb45a" opacity=".14"/>' +
    many(4, (i) => `<circle cx="${70 + i * 88}" cy="190" r="20" fill="#ffcf7a" opacity=".22"/><path d="M${66 + i * 88} 178h8v20h-8z" fill="#ffe3a0"/>`) +
    '<path d="M0 470h400v330H0z" fill="#4a2a17"/><path d="M24 500h150v14H24zM42 514h12v70H42zM144 514h12v70h-12zM230 510h150v14H230zM248 524h12v70h-12zM350 524h12v70h-12z" fill="#24130b"/>',
  caverna: (g) =>
    sky(g, '#0d1a24', '#1d3a42', '#2d5a5a') +
    '<ellipse cx="206" cy="330" rx="120" ry="130" fill="#6fc3b4" opacity=".5"/><ellipse cx="206" cy="340" rx="74" ry="92" fill="#c9f2de" opacity=".6"/><path d="M0 0h400v210l-30 30-22-70-26 96-24-120-34 60-22-90-30 110-26-70-32 96-28-120-30 84-26-60-30 100-28-60L0 250z" fill="#12222b"/><path d="M0 250l70 60-30 90 50 80-40 320H0zM400 230l-76 70 24 100-50 80 40 320h62z" fill="#0f1c24"/><path d="M0 480q90-50 190-16t210-22v358H0z" fill="#0b151b"/><path d="M96 470l16-70 14 70zM282 460l20-90 18 90z" fill="#1c343b"/><path d="M190 440q16-10 30 0-4 20-14 24-12-4-16-24z" fill="#081016"/>',
  mar: (g) =>
    sky(g, '#3f7fae', '#a9d2d8', '#f7d9a6') +
    sun(200, 250, 34, '#fff1cf') +
    '<path d="M0 330h400v470H0z" fill="#2f7f97"/><path d="M0 372q50-16 100 0t100 0 100 0 100 0v428H0z" fill="#22687f"/><path d="M0 430q50-20 100 0t100 0 100 0 100 0v370H0z" fill="#184f66"/><path d="M0 500q50-22 100 0t100 0 100 0 100 0v300H0z" fill="#103a4e"/><path d="M232 372l70-4-12 22h-46z" fill="#3c2416"/><path d="M264 368v-96M264 278l38 74h-38zM260 290l-26 62h26z" fill="#f6ead2" stroke="#3c2416" stroke-width="3"/><path d="M176 340h48" stroke="#ffeec2" stroke-width="4" opacity=".7"/><path d="M80 210q10-9 18 0 8-9 18 0M120 236q8-7 14 0 6-7 14 0" fill="none" stroke="#2b3f4c" stroke-width="3"/>',
  neve: (g) =>
    sky(g, '#54719b', '#a9bfd8', '#e7ecf3') +
    '<path d="M0 400l90-130 60 70 90-160 80 130 80-60v550H0z" fill="#8fa6c4"/><path d="M240 180l-40 72 24-10 14 22 20-20 24 16zM90 270l-30 44 18-6 12 14 16-14 14 2z" fill="#fff"/><path d="M0 450q110-60 220-14t180-26v390H0z" fill="#dfe8f2"/><path d="M0 520q130-50 240-6t160-16v302H0z" fill="#c3d1e2"/>' +
    many(9, (i, _x, r) => `<path d="M${20 + i * 46} ${420 - r * 24}l20 74h-40z" fill="#3e5a6b"/><path d="M${20 + i * 46} ${420 - r * 24}l9 34h-18z" fill="#f4f8fc"/>`) +
    many(46, (_i, x, r) => `<circle cx="${x}" cy="${90 + r * 420}" r="${1.4 + r * 2.4}" fill="#fff" opacity=".85"/>`),
  deserto: (g) =>
    sky(g, '#d98a4f', '#f3c583', '#f9e2b0') +
    sun(280, 190, 42, '#fff4d2') +
    '<path d="M0 380q100-60 210-10t190-40v470H0z" fill="#e0a458"/><path d="M0 430q140-80 230-10t170-34v414H0z" fill="#c98540"/><path d="M0 520q90-70 200-20t200-30v330H0z" fill="#a8672d"/><path d="M96 414v-60q0-12 9-12t9 12v18h12v-22q0-9 7-9t7 9v36h-26v28zM96 392H80v-24q0-8 6-8t6 8v12h4z" fill="#4c6b3f"/><path d="M230 370l34-70 36 70z" fill="#b87436"/><path d="M264 300l36 70h-26z" fill="#96592a"/>',
  espaco: (g) =>
    sky(g, '#05071a', '#1a1b46', '#3c2a63') +
    many(80, (i, x, r) => `<circle cx="${x}" cy="${20 + ((i * 53) % 560)}" r="${0.7 + r * 1.5}" fill="#fff" opacity="${0.45 + r * 0.55}"/>`) +
    '<circle cx="270" cy="250" r="78" fill="#c8674a"/><path d="M196 226q76 30 146-10 8 20 5 44-70 30-154 0-1-20 3-34z" fill="#e59a6a"/><path d="M270 172a78 78 0 0 1 0 156 96 96 0 0 0 0-156z" fill="#5b2438" opacity=".55"/><ellipse cx="270" cy="252" rx="126" ry="22" fill="none" stroke="#f0cf9a" stroke-width="7" opacity=".8" transform="rotate(-14 270 252)"/><circle cx="86" cy="170" r="16" fill="#d9dcef"/><path d="M0 500q200-70 400 0v300H0z" fill="#262347"/><path d="M0 540q200-50 400 0v260H0z" fill="#191735"/><ellipse cx="120" cy="560" rx="34" ry="8" fill="#0f0e24"/><ellipse cx="300" cy="590" rx="50" ry="11" fill="#0f0e24"/>',
}

/** O cenário da cena, enchendo o lugar onde for posto. `image` (um lugar do mundo) toma o lugar do pintado. */
export function Cenario({ scenery, image, className = '' }: { scenery: Scenery; image?: string | null; className?: string }) {
  const id = useId().replace(/[^\w-]/g, '')
  const art = useMemo(() => PAINT[scenery](`ceu-${id}`), [scenery, id])
  return (
    <span className={`cenario${className ? ` ${className}` : ''}`} data-cenario={image ? 'lugar' : scenery} aria-hidden="true">
      <svg key={scenery} viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" dangerouslySetInnerHTML={{ __html: art }} />
      {image && <Picture value={image} className="cenario-img" />}
    </span>
  )
}

/** O dado dourado, sem número (o número vem por cima). */
export function DadoOuro({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <path d="M50 3l41 23v48L50 97 9 74V26z" fill="#d79f2b" />
      <path d="M50 3l41 23-41-2-41 2z" fill="#ffe08a" />
      <path d="M50 24l27 46H23z" fill="#f7cb58" />
      <path d="M50 24l41 2-14 44zM9 26l41-2-27 46z" fill="#e8b23c" />
      <path d="M23 70h54L50 97z" fill="#c78c1e" />
    </svg>
  )
}
