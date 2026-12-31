'use strict';
// ---------- The Premium shop: comfort and looks only. Never XP, gear, gold or dungeon drops. Alchemy is the one skill that needs the membership ----------
const SKIP_MINUTES = 30, BUILD_SKIP_MINUTES = 60;
// Every place that offers a video, and how many times a day. They never give XP or Gold Plated gear, so the leaderboards stay fair
const VIDEOS = { skip: 3, cont: 3, chest: 3, quest: 3, build: 3, heal: 3, daily: 3, burnt: 3, bonus: 3, away: 1 };
const PREMIUM = [ // price: what we plan to charge. In the Android app the price shown has to be the one Google gives
  { id: 'night_shift', name: 'Guild Membership', price: '$4.99', kind: 'help', text: 'Opens the Alchemy House, where you brew potions from monster drops. All your buildings also keep working while the game is closed.' },
  { id: 'time_skip', name: 'Time Skip', price: 'Free', kind: 'skip', text: `Watch a short video to take ${SKIP_MINUTES} minutes off everything you are making. ${VIDEOS.skip} times a day.` },
  { id: 'daily', name: 'Daily chest', price: 'Free', kind: 'daily', text: 'A bronze chest every day for free. Watch a short video for another one, up to 3 more a day.' },
  { id: 'outfit_violet', name: 'Violet Knight', price: '$2.99', kind: 'outfit', look: 9, text: 'Shows over any armor. Only changes your look.' },
  { id: 'outfit_crimson', name: 'Crimson Knight', price: '$2.99', kind: 'outfit', look: 10, text: 'Shows over any armor. Only changes your look.' },
  { id: 'outfit_frost', name: 'Frost Knight', price: '$2.99', kind: 'outfit', look: 11, text: 'Shows over any armor. Only changes your look.' },
  { id: 'base_autumn', name: 'Autumn camp', price: '$1.99', kind: 'base', look: 'autumn', text: 'Turns the trees and grass around your camp to autumn.' },
  { id: 'base_winter', name: 'Winter camp', price: '$1.99', kind: 'base', look: 'winter', text: 'Covers your camp in snow.' }
];
const member = () => shop.has('night_shift'); // Guild Membership. The id stays the same, so nobody who has it loses it
// What this player owns belongs to the player, not the hero, so starting again keeps it
const shop = (() => {
  const KEY = 'oqowned'; let own = []; try { own = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { own = []; }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(own)); } catch (e) { /* no storage here */ } };
  const testing = () => typeof TESTING !== 'undefined' && TESTING;
  return {
    has: (id) => own.includes(id),
    canBuy: testing, canWatch: testing, // real buying and real videos get connected here, inside the Android app
    async buy(id) { if (!testing()) return false; if (!own.includes(id)) own.push(id); keep(); return true; },
    async cancel(id) { if (!testing()) return false; own = own.filter((q) => q !== id); keep(); return true; }, // for real, this opens the player's subscriptions in Google Play
    async watch() { if (!testing()) return false; await new Promise((r) => setTimeout(r, window.__fast ? 100 : 3000)); return true; },
    clear() { own = []; keep(); }
  };
})();
