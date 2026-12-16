// Qartopu Döyüşü — onlayn otaq serveri
// Oyunu (public/index.html) verir və otaqlar arasında mesajları ötürür.
// Otağı yaradan oyunçu "host" olur: botları və vuruşları onun brauzeri hesablayır.
// Host çıxsa, otaqdakı növbəti oyunçu avtomatik host olur.
const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 3000;
const MAX_PLAYERS = 10;

const app = express();
app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_req, res) => res.send('ok'));

const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 64 * 1024 });

const rooms = new Map();
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newCode() {
  let c;
  do { c = ''; for (let i = 0; i < 5; i++) c += ALPHA[Math.floor(Math.random() * ALPHA.length)]; } while (rooms.has(c));
  return c;
}
const cleanName = n => String(n || 'Oyunçu').replace(/[<>&"'`]/g, '').trim().slice(0, 14) || 'Oyunçu';
const cleanChar = c => Math.max(0, Math.min(9, parseInt(c, 10) || 0));
const pub = r => ({ code: r.code, hostId: r.hostId, state: r.state, settings: r.settings, players: [...r.players.values()] });
const broadcast = r => io.to(r.code).emit('room', pub(r));
const roomOf = s => (s.data.room ? rooms.get(s.data.room) : null);

function addPlayer(r, s, d) {
  const t0 = [...r.players.values()].filter(p => p.team === 0).length;
  const team = t0 <= r.players.size - t0 ? 0 : 1;
  r.players.set(s.id, { id: s.id, name: cleanName(d && d.name), char: cleanChar(d && d.char), team });
  s.join(r.code); s.data.room = r.code;
  broadcast(r);
}
function leaveRoom(s) {
  const r = roomOf(s); if (!r) return;
  r.players.delete(s.id); s.leave(r.code); s.data.room = null;
  if (r.players.size === 0) { rooms.delete(r.code); return; }
  if (r.hostId === s.id) r.hostId = r.players.keys().next().value;
  broadcast(r);
}

io.on('connection', s => {
  s.on('pi', ack => { if (typeof ack === 'function') ack(); });

  s.on('list', (_d, ack) => {
    if (typeof ack !== 'function') return;
    ack([...rooms.values()].filter(r => r.players.size < MAX_PLAYERS).slice(0, 20).map(r => ({
      code: r.code, host: (r.players.get(r.hostId) || {}).name || '?', n: r.players.size, state: r.state,
    })));
  });

  s.on('create', (d, ack) => {
    leaveRoom(s);
    const r = { code: newCode(), hostId: s.id, state: 'lobby', settings: { size: 4, diff: 1, goal: 25 }, players: new Map() };
    rooms.set(r.code, r); addPlayer(r, s, d);
    if (typeof ack === 'function') ack({ ok: true, code: r.code });
  });

  s.on('join', (d, ack) => {
    const reply = typeof ack === 'function' ? ack : () => {};
    const r = rooms.get(String((d && d.code) || '').toUpperCase().trim());
    if (!r) return reply({ ok: false, err: 'Bu kodla otaq tapılmadı' });
    if (r.players.has(s.id)) return reply({ ok: true, code: r.code });
    if (r.players.size >= MAX_PLAYERS) return reply({ ok: false, err: 'Otaq doludur (10 nəfər)' });
    leaveRoom(s); addPlayer(r, s, d);
    reply({ ok: true, code: r.code });
    if (r.state === 'play') s.emit('start', { settings: r.settings, players: [...r.players.values()] });
  });

  s.on('set', d => {
    const r = roomOf(s); if (!r || !d) return; const p = r.players.get(s.id); if (!p) return;
    if (d.name != null) p.name = cleanName(d.name);
    if (r.state === 'lobby') {
      if (d.char != null) p.char = cleanChar(d.char);
      if (d.team === 0 || d.team === 1) p.team = d.team;
    }
    broadcast(r);
  });

  s.on('settings', d => {
    const r = roomOf(s); if (!r || r.hostId !== s.id || r.state !== 'lobby' || !d) return;
    if ([2, 3, 4, 5].includes(d.size)) r.settings.size = d.size;
    if ([0, 1, 2].includes(d.diff)) r.settings.diff = d.diff;
    if ([15, 25, 40].includes(d.goal)) r.settings.goal = d.goal;
    broadcast(r);
  });

  s.on('start', () => {
    const r = roomOf(s); if (!r || r.hostId !== s.id || r.state !== 'lobby') return;
    r.state = 'play';
    io.to(r.code).emit('start', { settings: r.settings, players: [...r.players.values()] });
    broadcast(r);
  });

  s.on('end', () => {
    const r = roomOf(s); if (!r || r.hostId !== s.id) return;
    r.state = 'lobby'; broadcast(r);
  });

  // oyun mesajları: oyunçunun öz vəziyyəti, hostun snapshot-u, hadisələr
  s.on('st', d => { const r = roomOf(s); if (!r || !d) return; d.i = s.id; s.to(r.code).emit('st', d); });
  s.on('snap', d => { const r = roomOf(s); if (!r || r.hostId !== s.id || !d) return; s.to(r.code).emit('snap', d); });
  s.on('ev', d => { const r = roomOf(s); if (!r || !d || typeof d.k !== 'string') return; d.from = s.id; s.to(r.code).emit('ev', d); });

  s.on('leave', () => leaveRoom(s));
  s.on('disconnect', () => leaveRoom(s));
});

server.listen(PORT, () => console.log(`Qartopu serveri işləyir: http://localhost:${PORT}`));
