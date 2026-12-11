const STORAGE_KEY = 'taskflow_tasks_v1';
const THEME_KEY = 'taskflow_theme_v1';

const state = {
  tasks: loadTasks(),
  filter: 'all',
};

const elements = {
  form: document.getElementById('task-form'),
  input: document.getElementById('task-input'),
  list: document.getElementById('task-list'),
  counter: document.getElementById('tasks-counter'),
  emptyState: document.getElementById('empty-state'),
  clearCompletedBtn: document.getElementById('clear-completed'),
  filterBtns: document.querySelectorAll('.filter-btn'),
  themeToggle: document.getElementById('theme-toggle'),
};

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
}

function createTask(text) {
  const trimmed = text.trim();
  if (!trimmed) return;

  state.tasks.unshift({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    text: trimmed,
    completed: false,
    createdAt: Date.now(),
  });

  saveTasks();
  render();
}

function toggleTask(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) return;

  task.completed = !task.completed;
  saveTasks();
  render();
}

function deleteTask(id) {
  state.tasks = state.tasks.filter((item) => item.id !== id);
  saveTasks();
  render();
}

function updateTaskText(id, newText) {
  const trimmed = newText.trim();
  if (!trimmed) {
    deleteTask(id);
    return;
  }

  const task = state.tasks.find((item) => item.id === id);
  if (!task) return;

  task.text = trimmed;
  saveTasks();
  render();
}

function clearCompleted() {
  state.tasks = state.tasks.filter((item) => !item.completed);
  saveTasks();
  render();
}

function getFilteredTasks() {
  if (state.filter === 'active') {
    return state.tasks.filter((task) => !task.completed);
  }
  if (state.filter === 'completed') {
    return state.tasks.filter((task) => task.completed);
  }
  return state.tasks;
}

function formatActiveCount(count) {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 === 1 && mod100 !== 11) return `${count} активная задача`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} активные задачи`;
  }
  return `${count} активных задач`;
}

function startEditing(li, task) {
  const textEl = li.querySelector('.task-item__text');
  if (!textEl) return;

  const editInput = document.createElement('input');
  editInput.type = 'text';
  editInput.className = 'task-item__edit-input';
  editInput.value = task.text;
  editInput.maxLength = 140;

  textEl.replaceWith(editInput);
  editInput.focus();
  editInput.setSelectionRange(editInput.value.length, editInput.value.length);

  let finished = false;
  const finish = (save) => {
    if (finished) return;
    finished = true;
    if (save) {
      updateTaskText(task.id, editInput.value);
    } else {
      render();
    }
  };

  editInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') finish(true);
    if (e.key === 'Escape') finish(false);
  });

  editInput.addEventListener('blur', () => finish(true));
}

function render() {
  const visibleTasks = getFilteredTasks();
  const activeCount = state.tasks.filter((t) => !t.completed).length;
  const completedCount = state.tasks.length - activeCount;

  elements.counter.textContent = formatActiveCount(activeCount);
  elements.clearCompletedBtn.disabled = completedCount === 0;
  elements.list.innerHTML = '';

  if (visibleTasks.length === 0) {
    elements.emptyState.hidden = false;
  } else {
    elements.emptyState.hidden = true;

    visibleTasks.forEach((task) => {
      const li = document.createElement('li');
      li.className = `task-item${task.completed ? ' is-completed' : ''}`;

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'task-item__checkbox';
      checkbox.checked = task.completed;
      checkbox.setAttribute('aria-label', 'Отметить задачу выполненной');
      checkbox.addEventListener('change', () => toggleTask(task.id));

      const span = document.createElement('span');
      span.className = 'task-item__text';
      span.textContent = task.text;
      span.title = 'Двойной клик для редактирования';
      span.addEventListener('dblclick', () => startEditing(li, task));

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'task-item__delete';
      deleteBtn.textContent = '×';
      deleteBtn.setAttribute('aria-label', 'Удалить задачу');
      deleteBtn.addEventListener('click', () => deleteTask(task.id));

      li.append(checkbox, span, deleteBtn);
      elements.list.appendChild(li);
    });
  }
}

function initTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY) || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
  elements.themeToggle.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
}

elements.themeToggle.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem(THEME_KEY, next);
  elements.themeToggle.textContent = next === 'dark' ? '☀️' : '🌙';
});

elements.form.addEventListener('submit', (e) => {
  e.preventDefault();
  createTask(elements.input.value);
  elements.input.value = '';
  elements.input.focus();
});

elements.filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    elements.filterBtns.forEach((b) => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    state.filter = btn.dataset.filter;
    render();
  });
});

elements.clearCompletedBtn.addEventListener('click', clearCompleted);

initTheme();
render();
