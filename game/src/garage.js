// Neon Rush — the garage: eighteen cars in four classes, plus the parts
// bench. The player picks one on the title screen; the AI takes three
// of the rest. topSpeed is px/s, accel is px/s^2, grip is the slide
// decay rate. Classes run STREET < SPORT < SUPER < HYPER; a class is a
// speed band, so rivals stay competitive with the player's pick.
//
// Parts: 24 bolt-ons (8 ENGINE, 8 TYRE, 8 AERO). The player owns one
// part per medal earned (first N parts, N = medals earned, capped at
// 24) and every owned part is fitted: ENGINE parts add top speed,
// TYRE parts add grip, AERO parts add acceleration, each capped, so a
// decorated driver is faster but never breaks the balance.
import { medalCount } from './medals.js';

export const CLASSES = ['STREET', 'SPORT', 'SUPER', 'HYPER'];

export const GARAGE = [
  { id: 'bolt', name: 'BOLT', color: '#19d3ff', number: 1, topSpeed: 520, accel: 430, grip: 8, class: 'STREET', desc: 'Balanced all-rounder' },
  { id: 'dart', name: 'DART', color: '#ffb020', number: 3, topSpeed: 490, accel: 500, grip: 8, class: 'STREET', desc: 'Rocket acceleration' },
  { id: 'pulse', name: 'PULSE', color: '#ff9f1c', number: 9, topSpeed: 485, accel: 490, grip: 8, class: 'STREET', desc: 'Steady starter' },
  { id: 'volt', name: 'VOLT', color: '#c8ff2d', number: 13, topSpeed: 500, accel: 480, grip: 8, class: 'STREET', desc: 'Quick starter' },
  { id: 'spark', name: 'SPARK', color: '#ff6b9d', number: 14, topSpeed: 495, accel: 470, grip: 9, class: 'STREET', desc: 'Sticky tyres' },
  { id: 'viper', name: 'VIPER', color: '#7dff2d', number: 4, topSpeed: 510, accel: 440, grip: 9, class: 'SPORT', desc: 'Grips like glue' },
  { id: 'ember', name: 'EMBER', color: '#ff5a3d', number: 6, topSpeed: 500, accel: 460, grip: 7, class: 'SPORT', desc: 'Drift-happy' },
  { id: 'surge', name: 'SURGE', color: '#00e5ff', number: 10, topSpeed: 505, accel: 470, grip: 8, class: 'SPORT', desc: 'Mid-pack charger' },
  { id: 'tempest', name: 'TEMPEST', color: '#2dffa8', number: 15, topSpeed: 508, accel: 450, grip: 8, class: 'SPORT', desc: 'Storm chaser' },
  { id: 'comet', name: 'COMET', color: '#ff2d95', number: 2, topSpeed: 560, accel: 380, grip: 7, class: 'SUPER', desc: 'Top speed monster, loose grip' },
  { id: 'ghost', name: 'GHOST', color: '#b26bff', number: 5, topSpeed: 540, accel: 410, grip: 8, class: 'SUPER', desc: 'Slippery fast' },
  { id: 'nova', name: 'NOVA', color: '#ffe14d', number: 11, topSpeed: 555, accel: 390, grip: 7, class: 'SUPER', desc: 'Bright and rapid' },
  { id: 'meteor', name: 'METEOR', color: '#ff8c42', number: 16, topSpeed: 565, accel: 385, grip: 7, class: 'SUPER', desc: 'Falling star' },
  { id: 'phantom', name: 'PHANTOM', color: '#d0d8ff', number: 17, topSpeed: 545, accel: 405, grip: 8, class: 'SUPER', desc: 'Silent speed' },
  { id: 'frost', name: 'FROST', color: '#e8f4ff', number: 7, topSpeed: 515, accel: 430, grip: 9, class: 'HYPER', desc: 'Ice-cold precision' },
  { id: 'onyx', name: 'ONYX', color: '#8a93a6', number: 8, topSpeed: 530, accel: 420, grip: 8, class: 'HYPER', desc: 'Heavy hitter' },
  { id: 'zenith', name: 'ZENITH', color: '#ff3d71', number: 12, topSpeed: 575, accel: 400, grip: 8, class: 'HYPER', desc: 'The fastest car in the game' },
  { id: 'apex', name: 'APEX', color: '#ff2d2d', number: 18, topSpeed: 570, accel: 415, grip: 8, class: 'HYPER', desc: 'Peak machine' },
];

export const PARTS = [
  // ENGINE: +5 top speed each.
  { id: 'eng-1', name: 'Turbo I', type: 'ENGINE', bonus: 5, desc: '+5 top speed' },
  { id: 'eng-2', name: 'Turbo II', type: 'ENGINE', bonus: 5, desc: '+5 top speed' },
  { id: 'eng-3', name: 'Turbo III', type: 'ENGINE', bonus: 5, desc: '+5 top speed' },
  { id: 'eng-4', name: 'Turbo IV', type: 'ENGINE', bonus: 5, desc: '+5 top speed' },
  { id: 'eng-5', name: 'Nitro I', type: 'ENGINE', bonus: 5, desc: '+5 top speed' },
  { id: 'eng-6', name: 'Nitro II', type: 'ENGINE', bonus: 5, desc: '+5 top speed' },
  { id: 'eng-7', name: 'Nitro III', type: 'ENGINE', bonus: 5, desc: '+5 top speed' },
  { id: 'eng-8', name: 'Overdrive', type: 'ENGINE', bonus: 5, desc: '+5 top speed' },
  // TYRE: +0.15 grip each.
  { id: 'tyr-1', name: 'Softs I', type: 'TYRE', bonus: 0.15, desc: '+0.15 grip' },
  { id: 'tyr-2', name: 'Softs II', type: 'TYRE', bonus: 0.15, desc: '+0.15 grip' },
  { id: 'tyr-3', name: 'Softs III', type: 'TYRE', bonus: 0.15, desc: '+0.15 grip' },
  { id: 'tyr-4', name: 'Softs IV', type: 'TYRE', bonus: 0.15, desc: '+0.15 grip' },
  { id: 'tyr-5', name: 'Wets I', type: 'TYRE', bonus: 0.15, desc: '+0.15 grip' },
  { id: 'tyr-6', name: 'Wets II', type: 'TYRE', bonus: 0.15, desc: '+0.15 grip' },
  { id: 'tyr-7', name: 'Wets III', type: 'TYRE', bonus: 0.15, desc: '+0.15 grip' },
  { id: 'tyr-8', name: 'Slicks', type: 'TYRE', bonus: 0.15, desc: '+0.15 grip' },
  // AERO: +8 acceleration each.
  { id: 'aer-1', name: 'Wing I', type: 'AERO', bonus: 8, desc: '+8 acceleration' },
  { id: 'aer-2', name: 'Wing II', type: 'AERO', bonus: 8, desc: '+8 acceleration' },
  { id: 'aer-3', name: 'Wing III', type: 'AERO', bonus: 8, desc: '+8 acceleration' },
  { id: 'aer-4', name: 'Wing IV', type: 'AERO', bonus: 8, desc: '+8 acceleration' },
  { id: 'aer-5', name: 'Diffuser I', type: 'AERO', bonus: 8, desc: '+8 acceleration' },
  { id: 'aer-6', name: 'Diffuser II', type: 'AERO', bonus: 8, desc: '+8 acceleration' },
  { id: 'aer-7', name: 'Diffuser III', type: 'AERO', bonus: 8, desc: '+8 acceleration' },
  { id: 'aer-8', name: 'Splitter', type: 'AERO', bonus: 8, desc: '+8 acceleration' },
];

// The parts the player owns: one per medal earned, in list order.
export function ownedParts() {
  return PARTS.slice(0, Math.min(medalCount(), PARTS.length));
}

// Total fitted bonus, capped so the balance holds: +40 top speed,
// +1.2 grip, +60 acceleration at most.
export function partBonuses() {
  let top = 0;
  let grip = 0;
  let acc = 0;
  for (const p of ownedParts()) {
    if (p.type === 'ENGINE') top += p.bonus;
    else if (p.type === 'TYRE') grip += p.bonus;
    else acc += p.bonus;
  }
  return {
    topSpeed: Math.min(top, 40),
    grip: Math.min(grip, 1.2),
    accel: Math.min(acc, 60),
  };
}
