// ===== DOM 元素 =====
const timerText = document.getElementById('timer-text');
const timerStatus = document.getElementById('timer-status');
const progressCircle = document.getElementById('progress-circle');
const pomodoroCountEl = document.getElementById('pomodoro-count');
const currentTaskName = document.getElementById('current-task-name');
const taskList = document.getElementById('task-list');
const tasksEmpty = document.getElementById('tasks-empty');
const taskInput = document.getElementById('task-input');

const btnStart = document.getElementById('btn-start');
const btnPause = document.getElementById('btn-pause');
const btnReset = document.getElementById('btn-reset');
const btnSkip = document.getElementById('btn-skip');
const btnAddTask = document.getElementById('btn-add-task');

const CIRCUMFERENCE = 2 * Math.PI * 88; // ~552.92

// ===== 音效（Web Audio API 生成简单提示音） =====
function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(1100, ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.3);
  } catch (_) { /* 静默忽略 */ }
}

// ===== 更新进度环 =====
function updateProgressRing(remaining, total) {
  const progress = total > 0 ? remaining / total : 1;
  const offset = CIRCUMFERENCE * (1 - progress);
  progressCircle.style.strokeDasharray = CIRCUMFERENCE;
  progressCircle.style.strokeDashoffset = offset;
}

// ===== 更新计时器显示 =====
function updateTimerDisplay(data) {
  timerText.textContent = Timer.formatTime(data.remaining);
  timerStatus.textContent = Timer.getPhaseLabel(data.state);
  updateProgressRing(data.remaining, data.total);
  updatePomodoroCount(data.pomodoroCount);

  // 根据状态更新进度环颜色
  if (data.state === Timer.STATE.WORKING) {
    progressCircle.style.stroke = '#e74c3c';
    timerStatus.style.color = '#e74c3c';
  } else if (data.state === Timer.STATE.SHORT_BREAK || data.state === Timer.STATE.LONG_BREAK) {
    progressCircle.style.stroke = '#4caf50';
    timerStatus.style.color = '#4caf50';
  } else {
    progressCircle.style.stroke = '#e74c3c';
    timerStatus.style.color = '#999';
  }
}

// ===== 更新按钮状态 =====
function updateButtons(data) {
  const isIdle = data.state === Timer.STATE.IDLE;
  const isRunning = data.state !== Timer.STATE.IDLE && data.remaining < data.total;

  btnStart.textContent = isRunning ? '▶ 继续' : '▶ 开始';
  btnStart.disabled = false;
  btnPause.disabled = isIdle || data.remaining === data.total;
  btnReset.disabled = isIdle;
}

// ===== 更新番茄计数 =====
function updatePomodoroCount(count) {
  pomodoroCountEl.textContent = count;
}

// ===== 更新当前任务显示 =====
function updateCurrentTaskDisplay(task) {
  currentTaskName.textContent = task ? task.text : '未选择';
}

// ===== 渲染任务列表 =====
function renderTasks(tasks, currentTask) {
  taskList.innerHTML = '';

  const active = tasks.filter(t => !t.completed);
  const completed = tasks.filter(t => t.completed);

  if (tasks.length === 0) {
    tasksEmpty.style.display = 'block';
    taskList.style.display = 'none';
    return;
  }

  tasksEmpty.style.display = 'none';
  taskList.style.display = 'block';

  // 活跃任务在前
  [...active, ...completed].forEach(task => {
    const li = document.createElement('li');
    li.className = 'task-item';
    if (currentTask && currentTask.id === task.id) li.classList.add('active');
    if (task.completed) li.classList.add('completed');

    li.innerHTML = `
      <div class="task-checkbox">✓</div>
      <span class="task-item-text">${escapeHtml(task.text)}</span>
      <button class="task-delete">×</button>
    `;

    // 点击任务项切换当前任务
    li.addEventListener('click', (e) => {
      if (e.target.classList.contains('task-delete')) return;
      if (!task.completed) TaskManager.setCurrent(task.id);
    });

    // 点击复选框切换完成状态
    li.querySelector('.task-checkbox').addEventListener('click', (e) => {
      e.stopPropagation();
      TaskManager.toggle(task.id);
    });

    // 删除按钮
    li.querySelector('.task-delete').addEventListener('click', (e) => {
      e.stopPropagation();
      TaskManager.remove(task.id);
    });

    taskList.appendChild(li);
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ===== 番茄完成回调 =====
window._onPomodoroComplete = async function(count) {
  playBeep();
  if (window.electronAPI) {
    await window.electronAPI.sendNotification(
      '番茄钟完成！',
      `你已完成 ${count} 个番茄，休息一下吧。`
    );
  }
};

// ===== 休息结束通知 =====
Timer.onPhaseChange(async (newState, prevState) => {
  if (newState === Timer.STATE.WORKING &&
    (prevState === Timer.STATE.SHORT_BREAK || prevState === Timer.STATE.LONG_BREAK)) {
    playBeep();
    if (window.electronAPI) {
      await window.electronAPI.sendNotification(
        '休息结束',
        '该开始新的番茄钟了！'
      );
    }
  }
});

// ===== 按钮事件 =====
btnStart.addEventListener('click', () => {
  const state = Timer.getState();
  if (state.state !== Timer.STATE.IDLE && state.remaining < state.total) {
    // 正在运行中，点击开始 = 继续（已经处理了）
  }
  Timer.start();
});

btnPause.addEventListener('click', () => { Timer.pause(); });
btnReset.addEventListener('click', () => { Timer.reset(); });
btnSkip.addEventListener('click', () => { Timer.skip(); });

// ===== 添加任务 =====
async function addTask() {
  const text = taskInput.value.trim();
  if (!text) return;
  await TaskManager.add(text);
  taskInput.value = '';
  taskInput.focus();
}

btnAddTask.addEventListener('click', addTask);
taskInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addTask();
});

// ===== 计时器 tick =====
Timer.onTick((data) => {
  updateTimerDisplay(data);
  updateButtons(data);
});

// ===== 任务变更 =====
TaskManager.onChange((tasks, currentTask) => {
  renderTasks(tasks, currentTask);
  updateCurrentTaskDisplay(currentTask);
});

// ===== 初始化 =====
async function init() {
  await TaskManager.load();
  updateTimerDisplay(Timer.getState());
  updateButtons(Timer.getState());
  renderTasks(TaskManager.getAll(), TaskManager.getCurrent());
  updateCurrentTaskDisplay(TaskManager.getCurrent());
  updatePomodoroCount(Timer.getState().pomodoroCount);
}

init();
