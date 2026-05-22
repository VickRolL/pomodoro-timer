const TaskManager = (() => {
  let tasks = [];
  let currentTaskId = null;
  let changeCallback = null;

  async function load() {
    if (window.electronAPI) {
      tasks = await window.electronAPI.storeGet('tasks') || [];
      currentTaskId = await window.electronAPI.storeGet('currentTaskId') || null;
    } else {
      // Fallback for browser testing
      const saved = localStorage.getItem('pomodoro_tasks');
      tasks = saved ? JSON.parse(saved) : [];
      currentTaskId = localStorage.getItem('pomodoro_currentTaskId') || null;
    }
  }

  async function save() {
    if (window.electronAPI) {
      await window.electronAPI.storeSet('tasks', tasks);
      await window.electronAPI.storeSet('currentTaskId', currentTaskId);
    } else {
      localStorage.setItem('pomodoro_tasks', JSON.stringify(tasks));
      if (currentTaskId) {
        localStorage.setItem('pomodoro_currentTaskId', currentTaskId);
      } else {
        localStorage.removeItem('pomodoro_currentTaskId');
      }
    }
  }

  async function add(text) {
    const task = {
      id: Date.now().toString(),
      text: text.trim(),
      completed: false,
      createdAt: new Date().toISOString()
    };
    tasks.unshift(task);
    await save();
    if (changeCallback) changeCallback(getAll(), getCurrent());
    return task;
  }

  async function toggle(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
      task.completed = !task.completed;
      if (task.completed && currentTaskId === id) {
        currentTaskId = null;
      }
      await save();
      if (changeCallback) changeCallback(getAll(), getCurrent());
    }
  }

  async function remove(id) {
    tasks = tasks.filter(t => t.id !== id);
    if (currentTaskId === id) currentTaskId = null;
    await save();
    if (changeCallback) changeCallback(getAll(), getCurrent());
  }

  async function setCurrent(id) {
    const task = tasks.find(t => t.id === id && !t.completed);
    currentTaskId = task ? id : null;
    await save();
    if (changeCallback) changeCallback(getAll(), getCurrent());
  }

  function getCurrent() {
    return tasks.find(t => t.id === currentTaskId) || null;
  }

  function getAll() {
    return tasks;
  }

  function activeTasks() {
    return tasks.filter(t => !t.completed);
  }

  function onChange(cb) { changeCallback = cb; }

  return { load, add, toggle, remove, setCurrent, getCurrent, getAll, activeTasks, onChange };
})();
