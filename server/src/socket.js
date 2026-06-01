const { SOCKET_EVENTS, GAME_TYPES } = require('@almokhber/shared');
const engine = require('./services/gameEngine');
const {
  consumePremiumGameCredit,
  getAuthUserFromToken,
  getUsedPremiumQuestionIds,
  markPremiumQuestionUsed,
  getUsedPremiumWordKeys,
  reservePremiumGameCreditForAuthUser,
  markPremiumWordsUsedInBackground
} = require('./services/premiumWallet');

function emitState(io, game) {
  io.to(game.lobbyCode).emit(SOCKET_EVENTS.STATE_UPDATE, engine.publicState(game));
}

function emitError(socket, error) {
  const message = error.publicMessage || error.message || 'حدث خطأ غير متوقع.';
  socket.emit(SOCKET_EVENTS.ERROR_MESSAGE, {
    message,
    rejoinCandidates: Array.isArray(error.rejoinCandidates) ? error.rejoinCandidates : []
  });
}

function registerSocketHandlers(io) {
  const cleanupInterval = setInterval(() => {
    try {
      const stats = engine.cleanupOldRooms?.();

      if (stats?.removed) {
        console.log('[room-cleanup] removed old rooms', stats);
      }
    } catch (error) {
      console.error('[room-cleanup] failed:', error);
    }
  }, 10 * 60 * 1000);

  cleanupInterval.unref?.();

  io.on('connection', (socket) => {
    socket.on(SOCKET_EVENTS.CREATE_ROOM, (payload = {}) => {
      try {
        const game = engine.createRoom(payload, socket.id);

        socket.join(game.lobbyCode);
        socket.emit(SOCKET_EVENTS.ROOM_CREATED, engine.publicState(game));
        emitState(io, game);
      } catch (error) {
        emitError(socket, error);
      }
    });

    socket.on(SOCKET_EVENTS.JOIN_ROOM, (payload = {}) => {
      try {
        const game = engine.joinRoom(payload, socket.id);

        socket.join(game.lobbyCode);
        socket.emit(SOCKET_EVENTS.JOINED_ROOM, engine.publicState(game));
        emitState(io, game);
      } catch (error) {
        emitError(socket, error);
      }
    });

    socket.on(SOCKET_EVENTS.RECONNECT_PLAYER, (payload = {}) => {
      try {
        const game = engine.reconnectPlayer(payload, socket.id);

        socket.join(game.lobbyCode);
        emitState(io, game);
      } catch (error) {
        emitError(socket, error);
      }
    });

    socket.on(SOCKET_EVENTS.CHOOSE_ROLE, (payload = {}) => {
      try {
        const game = engine.chooseRole(payload);
        emitState(io, game);
      } catch (error) {
        emitError(socket, error);
      }
    });

    socket.on('select_word_pack', (payload = {}) => {
      try {
        const game = engine.selectWordPack(payload);
        emitState(io, game);
      } catch (error) {
        emitError(socket, error);
      }
    });

    socket.on(SOCKET_EVENTS.RENAME_TEAM, (payload = {}) => {
      try {
        const game = engine.renameTeam(payload);
        emitState(io, game);
      } catch (error) {
        emitError(socket, error);
      }
    });

    socket.on(SOCKET_EVENTS.START_GAME, async (payload = {}) => {
      const contentTier = String(payload.contentTier || 'FREE').trim().toUpperCase() === 'PREMIUM'
        ? 'PREMIUM'
        : 'FREE';

      const code = String(payload.lobbyCode || '').trim().toUpperCase();
      const previousGame = code ? engine.games.get(code) : null;
      const previousSnapshot = previousGame ? JSON.parse(JSON.stringify(previousGame)) : null;

      try {
        let premiumUserId = null;
        let premiumAuthUser = null;
        let premiumUsedWordKeys = [];
        let reservedPremium = null;

        if (contentTier === 'PREMIUM') {
          premiumAuthUser = await getAuthUserFromToken(payload.authToken);
          premiumUserId = String(premiumAuthUser.id);
          const packId = previousGame?.wordPack || 'random';

          const [reserved, usedKeys] = await Promise.all([
            reservePremiumGameCreditForAuthUser(premiumAuthUser),
            getUsedPremiumWordKeys(premiumUserId, packId)
          ]);

          reservedPremium = reserved;
          premiumUsedWordKeys = usedKeys;
        }

        const game = engine.startGame({
          ...payload,
          contentTier,
          premiumHostUserId: premiumUserId,
          premiumUsedWordKeys
        });

        if (contentTier === 'PREMIUM') {
          game.premiumHostUserId = reservedPremium?.user?.id || premiumUserId;
          game.contentTier = 'PREMIUM';
        }

        emitState(io, game);
        if (game.gameType === GAME_TYPES.CODENAMES) {
          engine.startTimer(game.lobbyCode, (updatedGame) => emitState(io, updatedGame));
        }

        if (contentTier === 'PREMIUM') {
          const selectedWords = (game.gameWords || []).map((word) => word.text).filter(Boolean);

          markPremiumWordsUsedInBackground({
            userId: game.premiumHostUserId,
            packId: game.wordPack || 'random',
            words: selectedWords,
            gameId: game.id,
            lobbyCode: game.lobbyCode
          });
        }
      } catch (error) {
        if (previousSnapshot && code) {
          engine.games.set(code, previousSnapshot);
        }

        emitError(socket, error);
      }
    });

    socket.on('restart_game', (payload = {}) => {
      try {
        const game = engine.restartGame(payload);
        emitState(io, game);
      } catch (error) {
        emitError(socket, error);
      }
    });

    socket.on(SOCKET_EVENTS.START_HINT_GAME, async (payload = {}) => {
      const contentTier = String(payload.contentTier || 'FREE').trim().toUpperCase() === 'PREMIUM'
        ? 'PREMIUM'
        : 'FREE';

      const code = String(payload.lobbyCode || '').trim().toUpperCase();
      const previousGame = code ? engine.games.get(code) : null;
      const previousSnapshot = previousGame ? JSON.parse(JSON.stringify(previousGame)) : null;

      try {
        const game = engine.startHintGame({
          ...payload,
          contentTier,
          premiumHostUserId: null,
          premiumUsedQuestionIds: []
        });

        if (contentTier === 'PREMIUM') {
          const consumed = await consumePremiumGameCredit(payload.authToken);
          const premiumUserId = consumed?.user?.id || null;
          const usedQuestionIds = premiumUserId
            ? await getUsedPremiumQuestionIds(premiumUserId)
            : [];

          game.hint.premiumHostUserId = premiumUserId;
          game.hint.premiumUsedQuestionIds = usedQuestionIds;
        }

        emitState(io, game);
      } catch (error) {
        // إذا صار خطأ بعد أي تعديل على حالة اللعبة، نرجع الغرفة مثل ما كانت.
        if (previousSnapshot && code) {
          engine.games.set(code, previousSnapshot);
        }

        emitError(socket, error);
      }
    });

    socket.on(SOCKET_EVENTS.SELECT_HINT_CATEGORY, async (payload = {}) => {
      try {
        if (payload?.action === 'usePowerUp' || (payload?.powerUp && !payload?.category)) {
          const game = engine.useHintPowerUp(payload);
          emitState(io, game);
          return;
        }

        const game = engine.selectHintCategory(payload);

        if (
          game?.hint?.contentTier === 'PREMIUM' &&
          game?.hint?.premiumHostUserId &&
          game?.hint?.currentQuestion?.id
        ) {
          const questionId = String(game.hint.currentQuestion.id);
          const categoryId = String(game.hint.sourceCategory || game.hint.currentCategory || payload.category || '');

          await markPremiumQuestionUsed({
            userId: game.hint.premiumHostUserId,
            questionId,
            categoryId,
            gameId: game.id,
            lobbyCode: game.lobbyCode
          });

          if (!Array.isArray(game.hint.premiumUsedQuestionIds)) {
            game.hint.premiumUsedQuestionIds = [];
          }

          if (!game.hint.premiumUsedQuestionIds.includes(questionId)) {
            game.hint.premiumUsedQuestionIds.push(questionId);
          }
        }

        emitState(io, game);
      } catch (error) {
        emitError(socket, error);
      }
    });

    socket.on(SOCKET_EVENTS.SHOW_NEXT_HINT, (payload = {}) => {
      try {
        const game = engine.showNextHint(payload);
        emitState(io, game);
      } catch (error) {
        emitError(socket, error);
      }
    });

    socket.on(SOCKET_EVENTS.REVEAL_HINT_ANSWER, (payload = {}) => {
      try {
        const game = engine.revealHintAnswer(payload);
        emitState(io, game);
      } catch (error) {
        emitError(socket, error);
      }
    });

    socket.on('reset_hint_timer', (payload = {}) => {
      try {
        const game = engine.resetHintTimer(payload);
        emitState(io, game);
      } catch (error) {
        emitError(socket, error);
      }
    });


    socket.on('finish_hint_game', (payload = {}) => {
      try {
        const game = engine.finishHintGameNow(payload);
        emitState(io, game);
        io.to(game.lobbyCode).emit(SOCKET_EVENTS.GAME_OVER, engine.publicState(game));
      } catch (error) {
        emitError(socket, error);
      }
    });

    socket.on(SOCKET_EVENTS.AWARD_HINT_POINTS, (payload = {}) => {
      try {
        const game = engine.awardHintPoints(payload);
        emitState(io, game);

        if (game.status === 'FINISHED') {
          io.to(game.lobbyCode).emit(SOCKET_EVENTS.GAME_OVER, engine.publicState(game));
        }
      } catch (error) {
        emitError(socket, error);
      }
    });

    socket.on(SOCKET_EVENTS.SEND_CLUE, (payload = {}) => {
      try {
        const game = engine.sendClue(payload);
        emitState(io, game);
      } catch (error) {
        emitError(socket, error);
      }
    });

    socket.on('claim_selector', (payload = {}) => {
      try {
        const game = engine.claimSelector(payload);
        emitState(io, game);
      } catch (error) {
        emitError(socket, error);
      }
    });

    socket.on(SOCKET_EVENTS.SELECT_CARD, (payload = {}) => {
      try {
        const game = engine.selectCard(payload);

        emitState(io, game);

        if (game.status === 'FINISHED') {
          io.to(game.lobbyCode).emit(SOCKET_EVENTS.GAME_OVER, engine.publicState(game));
        }
      } catch (error) {
        emitError(socket, error);
      }
    });

    socket.on(SOCKET_EVENTS.END_TURN, (payload = {}) => {
      try {
        const game = engine.endTurn(payload);
        emitState(io, game);
      } catch (error) {
        emitError(socket, error);
      }
    });

    socket.on(SOCKET_EVENTS.LEAVE_ROOM, (payload = {}) => {
      try {
        const game = engine.leaveRoom(payload);

        if (payload.lobbyCode) {
          socket.leave(payload.lobbyCode);
        }

        if (game && game.lobbyCode) {
          emitState(io, game);
        }
      } catch (error) {
        emitError(socket, error);
      }
    });

    socket.on('disconnect', () => {
      const game = engine.markDisconnected(socket.id);

      if (game) {
        io.to(game.lobbyCode).emit(SOCKET_EVENTS.PLAYER_DISCONNECTED, engine.publicState(game));
        emitState(io, game);
      }
    });
  });
}

module.exports = { registerSocketHandlers };
