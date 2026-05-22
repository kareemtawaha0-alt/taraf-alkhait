const SOCKET_EVENTS = {
  CREATE_ROOM: 'create_room',
  ROOM_CREATED: 'room_created',

  JOIN_ROOM: 'join_room',
  JOINED_ROOM: 'joined_room',

  JOIN_DISPLAY: 'join_display',
  DISPLAY_JOINED: 'display_joined',

  CHOOSE_ROLE: 'choose_role',
  START_GAME: 'start_game',
  SEND_CLUE: 'send_clue',
  SELECT_CARD: 'select_card',
  RENAME_TEAM: 'rename_team',
  END_TURN: 'end_turn',
  LEAVE_ROOM: 'leave_room',
  RECONNECT_PLAYER: 'reconnect_player',
  STATE_UPDATE: 'state_update',
  ERROR_MESSAGE: 'error_message',
  GAME_OVER: 'game_over',
  PLAYER_DISCONNECTED: 'player_disconnected',

  START_HINT_GAME: 'start_hint_game',
  SELECT_HINT_CATEGORY: 'select_hint_category',
  SHOW_NEXT_HINT: 'show_next_hint',
  REVEAL_HINT_ANSWER: 'reveal_hint_answer',
  RESET_HINT_TIMER: 'reset_hint_timer',
  AWARD_HINT_POINTS: 'award_hint_points'
};

module.exports = { SOCKET_EVENTS };

