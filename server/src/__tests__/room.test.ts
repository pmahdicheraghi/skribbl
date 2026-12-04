import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../room.js';

test('Room adds players and assigns host correctly', () => {
  const room = new Room('TEST1', 'Ali', 'socket_1');
  assert.equal(room.roomId, 'TEST1');
  assert.equal(room.players.length, 1);
  assert.equal(room.players[0].name, 'Ali');
  assert.equal(room.players[0].isHost, true);

  const player2 = room.addPlayer('Sara', 'socket_2');
  assert.equal(room.players.length, 2);
  assert.equal(player2.isHost, false);
});

test('Room starts game and rotates to word selection', () => {
  const room = new Room('TEST2', 'Ali', 'socket_1');
  room.addPlayer('Sara', 'socket_2');

  const started = room.startGame('socket_1');
  assert.equal(started, true);
  assert.equal(room.state, 'SELECTING_WORD');
  assert.equal(room.currentDrawerId, 'socket_1');
  assert.equal(room.wordOptions.length, 3);
});

test('Room processes guess matching and scoring', () => {
  const room = new Room('TEST3', 'Ali', 'socket_1');
  room.addPlayer('Sara', 'socket_2');
  room.startGame('socket_1');
  room.selectWord('socket_1', 'هواپیما');
  assert.equal(room.state, 'DRAWING');

  // Guesser types guess with Arabic Yeh
  const result = room.processGuess('socket_2', 'هواپيما');
  assert.equal(result.isCorrect, true);

  const guesser = room.players.find(p => p.id === 'socket_2');
  const drawer = room.players.find(p => p.id === 'socket_1');

  assert.ok(guesser!.score > 0);
  assert.ok(drawer!.score > 0);
  assert.equal(guesser!.hasGuessedCorrectly, true);
  // Since Sara was the only guesser, all non-drawers guessed correctly -> round ends
  assert.equal(result.allGuessed, true);
});

test('Room detects near miss when guess is 1 edit distance away', () => {
  const room = new Room('TEST4', 'Ali', 'socket_1');
  room.addPlayer('Sara', 'socket_2');
  room.startGame('socket_1');
  room.selectWord('socket_1', 'گربه');

  const result = room.processGuess('socket_2', 'بربه');
  assert.equal(result.isCorrect, false);
  assert.equal(result.isClose, true);
});

test('Room masks word for guessers and reveals for drawer', () => {
  const room = new Room('TEST5', 'Ali', 'socket_1');
  room.addPlayer('Sara', 'socket_2');
  room.startGame('socket_1');
  room.selectWord('socket_1', 'سیب سرخ'); // 3 chars, space, 3 chars

  const drawerState = room.getPublicState('socket_1');
  assert.equal(drawerState.wordMask, 'سیب سرخ');
  assert.equal(drawerState.wordLength, 6); // Space is NOT counted

  const guesserState = room.getPublicState('socket_2');
  assert.equal(guesserState.wordMask, '_ _ _   _ _ _'); // Space is placed, not word mask
  assert.equal(guesserState.wordLength, 6);

  // Test word with ZWNJ / half-space in separate room
  const roomZwnj = new Room('TEST_ZWNJ', 'Ali', 'socket_1');
  roomZwnj.addPlayer('Sara', 'socket_2');
  roomZwnj.startGame('socket_1');
  roomZwnj.selectWord('socket_1', 'لوله\u200cکش');
  const zwngState = roomZwnj.getPublicState('socket_2');
  assert.equal(zwngState.wordLength, 6); // ZWNJ is not counted as a letter
  assert.equal(zwngState.wordMask, '_ _ _ _   _ _'); // Mask has space, not '_' for ZWNJ
});

test('Room gradually reveals hint letters as secondsLeft decreases', () => {
  const room = new Room('TEST6', 'Ali', 'socket_1', { roundDurationSec: 80 });
  room.addPlayer('Sara', 'socket_2');
  room.startGame('socket_1');
  room.selectWord('socket_1', 'دایناسور'); // 8 chars, max 3 hints

  assert.equal(room.hintIndicesToReveal.length, 3);
  assert.equal(room.revealedHintIndices.size, 0);

  // Initially, all letters are masked
  let state = room.getPublicState('socket_2');
  assert.equal(state.wordMask.split(' ').filter(c => c === '_').length, 8);

  // First hint threshold: 80 * (1 - 1/4) = 60s
  room.secondsLeft = 60;
  room.checkHintReveal();
  assert.equal(room.revealedHintIndices.size, 1);
  state = room.getPublicState('socket_2');
  assert.equal(state.wordMask.split(' ').filter(c => c === '_').length, 7);

  // Second hint threshold: 80 * (1 - 2/4) = 40s
  room.secondsLeft = 40;
  room.checkHintReveal();
  assert.equal(room.revealedHintIndices.size, 2);
  state = room.getPublicState('socket_2');
  assert.equal(state.wordMask.split(' ').filter(c => c === '_').length, 6);

  // Third hint threshold: 80 * (1 - 3/4) = 20s
  room.secondsLeft = 20;
  room.checkHintReveal();
  assert.equal(room.revealedHintIndices.size, 3);
  state = room.getPublicState('socket_2');
  assert.equal(state.wordMask.split(' ').filter(c => c === '_').length, 5);
});

test('Player who guessed correctly sees full secret word while others see mask', () => {
  const room = new Room('TEST7', 'Ali', 'socket_1');
  room.addPlayer('Sara', 'socket_2');
  room.addPlayer('Reza', 'socket_3');
  room.startGame('socket_1');
  room.selectWord('socket_1', 'هویج');

  // Sara guesses correctly
  room.processGuess('socket_2', 'هویج');

  // Sara now sees the full word
  const saraState = room.getPublicState('socket_2');
  assert.equal(saraState.wordMask, 'هویج');

  // Reza (hasn't guessed) still sees the masked word
  const rezaState = room.getPublicState('socket_3');
  assert.equal(rezaState.wordMask, '_ _ _ _');
});

test('Room reconnects host preserving isHost status and score', () => {
  const room = new Room('R_RECON', 'Ali', 'socket_old', 'token_host_123');
  room.addPlayer('Sara', 'socket_2', 'token_sara_456');

  // Mark host disconnected
  room.markPlayerDisconnected('socket_old');
  assert.equal(room.players[0].disconnected, true);

  // Host reconnects with new socket ID
  const reconnected = room.reconnectPlayer('token_host_123', 'socket_new');
  assert.ok(reconnected);
  assert.equal(reconnected.id, 'socket_new');
  assert.equal(reconnected.isHost, true);
  assert.equal(reconnected.disconnected, false);
});

test('Room restartToLobby resets scores and round while keeping players', () => {
  const room = new Room('R_RESET', 'Ali', 'socket_1');
  room.addPlayer('Sara', 'socket_2');
  room.players[0].score = 250;
  room.players[1].score = 180;
  room.state = 'GAME_OVER';

  const nonHostSuccess = room.restartToLobby('socket_2');
  assert.equal(nonHostSuccess, false);

  const hostSuccess = room.restartToLobby('socket_1');
  assert.equal(hostSuccess, true);
  assert.equal(room.state, 'LOBBY');
  assert.equal(room.currentRound, 1);
  assert.equal(room.players[0].score, 0);
  assert.equal(room.players[1].score, 0);
  assert.equal(room.players.length, 2);
});

test('Room smart scoring: 1v1 game breaks ties by rewarding faster guesser more than drawer', () => {
  const room = new Room('R_SCORE2', 'Ali', 'socket_1', undefined, { roundDurationSec: 100 });
  room.addPlayer('Sara', 'socket_2');
  room.startGame('socket_1');

  // Turn 1: Ali draws, Sara guesses fast (80s left, 0 hints)
  // Sara = 100 + 280 = 380, Ali = round(380 * 0.6) = 228
  room.selectWord('socket_1', 'درخت');
  room.secondsLeft = 80;
  const res1 = room.processGuess('socket_2', 'درخت');
  assert.equal(res1.isCorrect, true);
  assert.equal(res1.scoreEarned, 380);
  assert.equal(res1.drawerScoreEarned, 228);

  // Turn 2: Sara draws, Ali guesses slow (20s left, 1 hint)
  // Ali = 100 + 70 - 20 = 150, Sara = round(150 * 0.6) = 90
  room.endRound();
  room.advanceTurn();
  room.selectWord('socket_2', 'کتاب');
  room.secondsLeft = 20;
  room.revealedHintIndices.add(0);
  const res2 = room.processGuess('socket_1', 'کتاب');
  assert.equal(res2.isCorrect, true);
  assert.equal(res2.scoreEarned, 150);
  assert.equal(res2.drawerScoreEarned, 90);

  const ali = room.players.find(p => p.id === 'socket_1')!;
  const sara = room.players.find(p => p.id === 'socket_2')!;
  assert.equal(sara.score, 470);
  assert.equal(ali.score, 378);
  assert.ok(sara.score > ali.score, 'Faster guesser should lead in 1v1 instead of tying');
});

test('Room smart scoring: multiplayer order bonus, hint penalty, and drawer all-guessed bonus', () => {
  const room = new Room('R_SCORE4', 'Drawer', 'sock_d', undefined, { roundDurationSec: 100 });
  room.addPlayer('Guesser1', 'sock_g1');
  room.addPlayer('Guesser2', 'sock_g2');
  room.addPlayer('Guesser3', 'sock_g3');
  room.startGame('sock_d');
  room.selectWord('sock_d', 'پرتقال');

  // G1 guesses 1st at 80s left, 0 hints -> 100 + 280 + 50 = 430; Drawer += round(430 * 0.6 / 3) = 86
  room.secondsLeft = 80;
  const res1 = room.processGuess('sock_g1', 'پرتقال');
  assert.equal(res1.scoreEarned, 430);
  assert.equal(res1.drawerScoreEarned, 86);

  // G2 guesses 2nd at 50s left, 0 hints -> 100 + 175 + 25 = 300; Drawer += round(300 * 0.6 / 3) = 60
  room.secondsLeft = 50;
  const res2 = room.processGuess('sock_g2', 'پرتقال');
  assert.equal(res2.scoreEarned, 300);
  assert.equal(res2.drawerScoreEarned, 60);

  // G3 guesses 3rd at 20s left, 2 hints -> 100 + 70 + 0 - 40 = 130
  // All guessed -> Drawer += round(130 * 0.6 / 3) + 50 = 26 + 50 = 76
  room.secondsLeft = 20;
  room.revealedHintIndices.add(0);
  room.revealedHintIndices.add(2);
  const res3 = room.processGuess('sock_g3', 'پرتقال');
  assert.equal(res3.scoreEarned, 130);
  assert.equal(res3.drawerScoreEarned, 76);

  const drawer = room.players.find(p => p.id === 'sock_d')!;
  assert.equal(drawer.score, 222);
});

test('Room resets canvasHistory on selectWord and turn advance', () => {
  const room = new Room('R_CANVAS', 'Ali', 'sock_1');
  room.addPlayer('Sara', 'sock_2');
  room.startGame('sock_1');

  // Simulate strokes added
  room.selectWord('sock_1', 'کتاب');
  room.addStroke({ points: [{ x: 0.1, y: 0.1 }], color: '#000', size: 3 });
  assert.equal(room.canvasHistory.length, 1);

  // Advance turn to next player
  room.endRound();
  room.advanceTurn();
  assert.equal(room.state, 'SELECTING_WORD');
  assert.equal(room.canvasHistory.length, 0);
});

test('Room maintains canvas strokes during hint reveals and player events in DRAWING state', () => {
  const room = new Room('R_PRESERVE', 'Ali', 'sock_1', undefined, { roundDurationSec: 80 });
  room.addPlayer('Sara', 'sock_2');
  room.startGame('sock_1');
  room.selectWord('sock_1', 'فیل');

  // Add stroke during drawing
  room.addStroke({ points: [{ x: 0.2, y: 0.2 }, { x: 0.3, y: 0.3 }], color: '#ff0000', size: 5 });
  assert.equal(room.canvasHistory.length, 1);

  // Trigger hint reveals as timer counts down
  room.secondsLeft = 30;
  room.checkHintReveal();
  assert.equal(room.canvasHistory.length, 1);

  // Add another stroke
  room.addStroke({ points: [{ x: 0.5, y: 0.5 }], color: '#000000', size: 3 });
  assert.equal(room.canvasHistory.length, 2);

  // Disconnect/reconnect guesser
  room.markPlayerDisconnected('sock_2');
  assert.equal(room.canvasHistory.length, 2);
  room.reconnectPlayer('sock_2', 'sock_2_new');
  assert.equal(room.canvasHistory.length, 2);
});

test('Room never repeats a word in a game session or suggests duplicate words to a player', () => {
  const room = new Room('R_NODUP', 'Ali', 'sock_1', undefined, { maxRounds: 20, wordDifficulty: 'easy' });
  room.addPlayer('Sara', 'sock_2');
  room.startGame('sock_1');

  const playedWords = new Set<string>();
  const suggestedByPlayer = new Map<string, Set<string>>();

  // Play through 20 rounds (40 turns total, 20 turns per player)
  for (let turn = 0; turn < 40; turn++) {
    assert.equal(room.state, 'SELECTING_WORD');
    const drawerId = room.currentDrawerId!;
    const options = [...room.wordOptions];
    assert.equal(options.length, 3);
    assert.equal(new Set(options).size, 3);

    const playerSet = suggestedByPlayer.get(drawerId) ?? new Set<string>();
    for (const w of options) {
      assert.ok(!playedWords.has(w), `Played word "${w}" was suggested again in the same session`);
      assert.ok(!playerSet.has(w), `Word "${w}" was suggested twice to player ${drawerId}`);
      playerSet.add(w);
    }
    suggestedByPlayer.set(drawerId, playerSet);

    const chosen = options[0];
    assert.ok(!playedWords.has(chosen), `Word "${chosen}" appeared twice in the same session`);
    playedWords.add(chosen);

    room.selectWord(drawerId, chosen);
    room.endRound();
    room.advanceTurn();
  }
});

test('Room.getPublicState strips secret player tokens', () => {
  const room = new Room('R_SEC', 'Ali', 'sock_1', 'secret_tok_1');
  room.addPlayer('Sara', 'sock_2', 'secret_tok_2');

  const publicState = room.getPublicState('sock_1');
  assert.equal(publicState.players.length, 2);
  for (const p of publicState.players) {
    assert.equal('token' in p, false, 'Player token must not be exposed in public state');
  }
});

test('Room excludes disconnected players from allGuessed and drawer rotation', () => {
  const room = new Room('R_DISC', 'Ali', 'sock_1', 't1', { maxRounds: 2 });
  room.addPlayer('Sara', 'sock_2', 't2');
  room.addPlayer('Reza', 'sock_3', 't3');
  room.startGame('sock_1');

  // Ali is drawing, Sara disconnects
  room.selectWord('sock_1', 'کتاب');
  room.markPlayerDisconnected('sock_2');

  // Reza guesses correctly -> all connected non-drawers guessed
  const res = room.processGuess('sock_3', 'کتاب');
  assert.equal(res.isCorrect, true);
  assert.equal(res.allGuessed, true);

  // Advancing turn should skip disconnected Sara (index 1) and pick Reza (sock_3)
  room.endRound();
  room.advanceTurn();
  assert.equal(room.currentDrawerId, 'sock_3');
});





