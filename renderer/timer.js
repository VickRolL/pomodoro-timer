const Timer = (() => {
  const WORK = 25 * 60;
  const SHORT_BREAK = 5 * 60;
  const LONG_BREAK = 15 * 60;

  const STATE = { IDLE: 'idle', WORKING: 'working', SHORT_BREAK: 'short_break', LONG_BREAK: 'long_break' };

  let state = STATE.IDLE;
  let remaining = WORK;
  let total = WORK;
  let intervalId = null;
  let pomodoroCount = 0;
  let tickCallback = null;
  let phaseCallback = null;

  function getDuration(phase) {
    switch (phase) {
      case STATE.WORKING: return WORK;
      case STATE.SHORT_BREAK: return SHORT_BREAK;
      case STATE.LONG_BREAK: return LONG_BREAK;
      default: return WORK;
    }
  }

  function getPhaseLabel(phase) {
    switch (phase) {
      case STATE.WORKING: return '专注中';
      case STATE.SHORT_BREAK: return '短休息';
      case STATE.LONG_BREAK: return '长休息';
      default: return '准备开始';
    }
  }

  function nextPhase() {
    if (state === STATE.WORKING) {
      pomodoroCount++;
      if (pomodoroCount % 4 === 0) {
        return STATE.LONG_BREAK;
      }
      return STATE.SHORT_BREAK;
    }
    return STATE.WORKING;
  }

  function tick() {
    if (remaining <= 0) {
      const completed = state;

      if (completed === STATE.WORKING) {
        // 工作完成 → 自动进入休息
        pomodoroCount++;
        state = nextPhase();
        remaining = getDuration(state);
        total = remaining;
        if (window._onPomodoroComplete) window._onPomodoroComplete(pomodoroCount);
      } else {
        // 休息结束 → 停止，等用户开始
        clearInterval(intervalId);
        intervalId = null;
        state = STATE.IDLE;
        remaining = WORK;
        total = WORK;
      }

      if (phaseCallback) phaseCallback(state, completed);
      if (tickCallback) tickCallback({ remaining, total, state, pomodoroCount });
      return;
    }

    remaining--;
    if (tickCallback) tickCallback({ remaining, total, state, pomodoroCount });
  }

  return {
    STATE,

    getState() {
      return { state, remaining, total, pomodoroCount };
    },

    onTick(cb) { tickCallback = cb; },
    onPhaseChange(cb) { phaseCallback = cb; },

    start() {
      if (state === STATE.IDLE) {
        state = STATE.WORKING;
        remaining = WORK;
        total = WORK;
      }
      if (intervalId) return;
      intervalId = setInterval(tick, 1000);
    },

    pause() {
      clearInterval(intervalId);
      intervalId = null;
    },

    reset() {
      clearInterval(intervalId);
      intervalId = null;
      state = STATE.IDLE;
      remaining = WORK;
      total = WORK;
      if (tickCallback) tickCallback({ remaining, total, state, pomodoroCount });
    },

    skip() {
      clearInterval(intervalId);
      intervalId = null;
      const prevState = state;
      state = nextPhase();
      remaining = getDuration(state);
      total = remaining;
      if (phaseCallback) phaseCallback(state, prevState);
      if (tickCallback) tickCallback({ remaining, total, state, pomodoroCount });
    },

    formatTime(seconds) {
      const m = Math.floor(seconds / 60);
      const s = seconds % 60;
      return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    },

    getPhaseLabel
  };
})();
