const $ = (s) => document.querySelector(s);
const api = (p, o={}) => fetch(p, Object.assign({ headers:{'Content-Type':'application/json'} }, o));
let currentUser = null;
let currentPoints = 0;

// ウェルカム画面
window.addEventListener('load', () => {
  setTimeout(() => {
    const w = document.getElementById('welcome');
    w.style.opacity = '0';
    setTimeout(() => w
