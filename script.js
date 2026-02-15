/**
 * ============================================================
 * PRODUCTIVITY HUB - MAIN APPLICATION LOGIC
 * Two Separate Containers: Tasks and Ideas
 * ============================================================
 */

class ProductivityApp {
  constructor() {
    // Load all data from localStorage
    this.allTasks = this.loadDataFromStorage('todos') || [];
    this.allHabits = this.loadDataFromStorage('habits') || [];
    this.habitProgressData = this.loadDataFromStorage('habitData') || {};
    this.taskIdeasNotes = this.loadDataFromStorage('taskIdeas') || {};
    
    // Theme and UI state
    this.isDarkThemeEnabled = this.loadDataFromStorage('theme') === 'dark';
    this.currentlySelectedTaskId = null;
    this.tasksAlreadyAlerted = new Set();
    this.habitChartInstances = {};

    this.initializeApplication();
  }

  initializeApplication() {
    this.setupCurrentTheme();
    this.attachEventListeners();
    this.displayAllTasks();
    this.displayAllHabits();
    this.startRealtimeTimers();
    this.setupMidnightHabitReset();
  }

  setupCurrentTheme() {
    const htmlElement = document.documentElement;
    if (this.isDarkThemeEnabled) {
      htmlElement.classList.add('dark');
    } else {
      htmlElement.classList.remove('dark');
    }
    this.updateThemeButtonIcons();
  }

  updateThemeButtonIcons() {
    const sunIcon = document.getElementById('sunIcon');
    const moonIcon = document.getElementById('moonIcon');
    
    if (this.isDarkThemeEnabled) {
      sunIcon.classList.remove('hidden');
      moonIcon.classList.add('hidden');
    } else {
      sunIcon.classList.add('hidden');
      moonIcon.classList.remove('hidden');
    }
  }

  attachEventListeners() {
    // Theme toggle
    document.getElementById('themeToggleButton').addEventListener('click', () => this.switchThemeMode());

    // Tab navigation
    document.getElementById('tasksTab').addEventListener('click', () => this.displayTasksTab());
    document.getElementById('habitsTab').addEventListener('click', () => this.displayHabitsTab());

    // Task form
    document.getElementById('addTaskButton').addEventListener('click', () => this.addNewTask());
    document.getElementById('taskTitleInput').addEventListener('keypress', (event) => {
      if (event.key === 'Enter') this.addNewTask();
    });

    // Habit form
    document.getElementById('addHabitButton').addEventListener('click', () => this.addNewHabit());
    document.getElementById('habitNameInput').addEventListener('keypress', (event) => {
      if (event.key === 'Enter') this.addNewHabit();
    });
  }

  switchThemeMode() {
    this.isDarkThemeEnabled = !this.isDarkThemeEnabled;
    this.saveDataToStorage('theme', this.isDarkThemeEnabled ? 'dark' : 'light');
    this.setupCurrentTheme();
  }

  displayTasksTab() {
    const tasksView = document.getElementById('tasksView');
    const habitsView = document.getElementById('habitsView');
    const tasksTab = document.getElementById('tasksTab');
    const habitsTab = document.getElementById('habitsTab');

    tasksView.classList.add('active');
    habitsView.classList.remove('active');
    tasksTab.classList.add('nav-tab-active');
    habitsTab.classList.remove('nav-tab-active');
  }

  displayHabitsTab() {
    const tasksView = document.getElementById('tasksView');
    const habitsView = document.getElementById('habitsView');
    const tasksTab = document.getElementById('tasksTab');
    const habitsTab = document.getElementById('habitsTab');

    habitsView.classList.add('active');
    tasksView.classList.remove('active');
    habitsTab.classList.add('nav-tab-active');
    tasksTab.classList.remove('nav-tab-active');
  }

  /**
   * Add a new task
   */
  addNewTask() {
    const taskTitle = document.getElementById('taskTitleInput').value.trim();
    const taskDescription = document.getElementById('taskDescriptionInput').value.trim();
    const taskDeadlineDateTime = document.getElementById('taskDeadlineInput').value;

    if (!taskTitle || !taskDescription || !taskDeadlineDateTime) {
      this.showNotificationAlert('⚠️ Please fill all fields (Title, Description, and Deadline)', 'error');
      return;
    }

    const newTaskObject = {
      id: Date.now(),
      title: taskTitle,
      description: taskDescription,
      deadlineDateTime: taskDeadlineDateTime,
      isCompleted: false,
      createdAtDateTime: new Date().toISOString(),
    };

    this.allTasks.push(newTaskObject);
    this.saveDataToStorage('todos', this.allTasks);
    this.displayAllTasks();

    document.getElementById('taskTitleInput').value = '';
    document.getElementById('taskDescriptionInput').value = '';
    document.getElementById('taskDeadlineInput').value = '';

    this.showNotificationAlert('✨ Task added successfully!', 'success');
  }

  /**
   * Select a task and show ideas container
   */
  selectTaskForIdeas(taskId) {
    const foundTask = this.allTasks.find(task => task.id === taskId);
    if (!foundTask) return;

    this.currentlySelectedTaskId = taskId;

    // Update ideas container with selected task info
    document.getElementById('selectedTaskTitleDisplay').textContent = foundTask.title;
    document.getElementById('selectedTaskDescDisplay').textContent = foundTask.description;
    
    // Load saved ideas
    const taskIdeasTextarea = document.getElementById('taskIdeasTextarea');
    taskIdeasTextarea.value = this.taskIdeasNotes[taskId] || '';

    // Show ideas container
    const ideasContainer = document.getElementById('ideasContainer');
    ideasContainer.classList.add('visible');

    // Update task item styling
    document.querySelectorAll('.task-item').forEach(item => {
      item.classList.remove('selected');
    });
    const selectedElement = document.querySelector(`[data-task-id="${taskId}"]`);
    if (selectedElement) {
      selectedElement.classList.add('selected');
    }

    // Update button text
    const completeBtn = document.getElementById('completeTaskBtn');
    completeBtn.textContent = foundTask.isCompleted ? '↩️ Undo Complete' : '✓ Complete';
  }

  /**
   * Close ideas container
   */
  closeIdeasContainer() {
    const ideasContainer = document.getElementById('ideasContainer');
    ideasContainer.classList.remove('visible');
    this.currentlySelectedTaskId = null;

    // Remove selected styling from all task items
    document.querySelectorAll('.task-item').forEach(item => {
      item.classList.remove('selected');
    });
  }

  /**
   * Auto-save task ideas
   */
  autoSaveTaskIdeas() {
    if (!this.currentlySelectedTaskId) return;

    const taskIdeasContent = document.getElementById('taskIdeasTextarea').value;
    this.taskIdeasNotes[this.currentlySelectedTaskId] = taskIdeasContent;
    this.saveDataToStorage('taskIdeas', this.taskIdeasNotes);
  }

  /**
   * Delete selected task from ideas container
   */
  deleteSelectedTask() {
    if (!this.currentlySelectedTaskId) return;
    
    if (confirm('Are you sure you want to delete this task?')) {
      this.allTasks = this.allTasks.filter(task => task.id !== this.currentlySelectedTaskId);
      this.saveDataToStorage('todos', this.allTasks);

      delete this.taskIdeasNotes[this.currentlySelectedTaskId];
      this.saveDataToStorage('taskIdeas', this.taskIdeasNotes);

      this.closeIdeasContainer();
      this.displayAllTasks();
      this.showNotificationAlert('🗑️ Task deleted', 'success');
    }
  }

  /**
   * Toggle task completion from ideas container
   */
  toggleTaskCompletion() {
    if (!this.currentlySelectedTaskId) return;

    const foundTask = this.allTasks.find(task => task.id === this.currentlySelectedTaskId);
    if (foundTask) {
      foundTask.isCompleted = !foundTask.isCompleted;
      this.saveDataToStorage('todos', this.allTasks);

      // Update button text
      const completeBtn = document.getElementById('completeTaskBtn');
      completeBtn.textContent = foundTask.isCompleted ? '↩️ Undo Complete' : '✓ Complete';

      this.displayAllTasks();
      this.showNotificationAlert(
        foundTask.isCompleted ? '🎉 Task completed!' : '🔄 Task marked incomplete.', 
        'success'
      );
    }
  }

  /**
   * Display all tasks in the list
   */
  displayAllTasks() {
    const tasksListContainer = document.getElementById('tasksList');

    if (this.allTasks.length === 0) {
      tasksListContainer.innerHTML = `
        <div class="empty-state rounded-2xl p-8 sm:p-12 border-2 border-dashed text-center">
          <p class="text-opacity-color text-sm sm:text-base">No tasks yet. Add one to get started! 🚀</p>
        </div>
      `;
      return;
    }

    tasksListContainer.innerHTML = this.allTasks.map((task, index) => {
      const timeRemainingData = this.calculateTimeRemaining(task.deadlineDateTime, task.isCompleted);
      const isTaskUrgent = !task.isCompleted && timeRemainingData.minutesRemaining !== null && timeRemainingData.minutesRemaining < 5;
      const isTaskSelected = this.currentlySelectedTaskId === task.id;

      return `
        <div class="task-item ${task.isCompleted ? 'completed' : ''} ${isTaskUrgent ? 'urgent' : ''} ${isTaskSelected ? 'selected' : ''}" 
             onclick="app.selectTaskForIdeas(${task.id})"
             data-task-id="${task.id}"
             style="animation-delay: ${index * 0.05}s">
          
          <div class="flex gap-3 items-start">
            <!-- Task Icon/Status -->
            <div class="flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-200 mt-1
                    ${task.isCompleted ? 'bg-green-500 border-green-500' : 'border-blue-400'}">
              ${task.isCompleted ? '✓' : ''}
            </div>
            
            <!-- Task Details -->
            <div class="flex-1 min-w-0">
              <h3 class="task-title font-semibold text-sm sm:text-base">${this.sanitizeHtmlContent(task.title)}</h3>
              <p class="text-xs sm:text-sm text-opacity-color line-clamp-2">${this.sanitizeHtmlContent(task.description)}</p>
              <p class="text-xs font-mono mt-2 ${timeRemainingData.colorClass}">
                ⏱️ ${timeRemainingData.displayText}
              </p>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  /**
   * Add a new habit
   */
  addNewHabit() {
    const habitName = document.getElementById('habitNameInput').value.trim();
    const habitTargetValue = document.getElementById('habitTargetInput').value.trim();
    const habitUnit = document.getElementById('habitUnitInput').value.trim();

    if (!habitName || !habitTargetValue || !habitUnit) {
      this.showNotificationAlert('⚠️ Please fill all fields (Name, Target, and Unit)', 'error');
      return;
    }

    const newHabitObject = {
      id: Date.now(),
      name: habitName,
      targetValue: parseFloat(habitTargetValue),
      unit: habitUnit,
    };

    this.allHabits.push(newHabitObject);
    this.saveDataToStorage('habits', this.allHabits);

    this.habitProgressData[newHabitObject.id] = {
      dailyCount: 0,
      weeklyHistory: {},
    };
    this.saveDataToStorage('habitData', this.habitProgressData);

    this.displayAllHabits();

    document.getElementById('habitNameInput').value = '';
    document.getElementById('habitTargetInput').value = '';
    document.getElementById('habitUnitInput').value = '';

    this.showNotificationAlert('🎯 Habit added successfully!', 'success');
  }

  /**
   * Delete a habit
   */
  deleteHabit(habitIdToDelete) {
    this.allHabits = this.allHabits.filter(habit => habit.id !== habitIdToDelete);
    this.saveDataToStorage('habits', this.allHabits);

    delete this.habitProgressData[habitIdToDelete];
    this.saveDataToStorage('habitData', this.habitProgressData);

    if (this.habitChartInstances[habitIdToDelete]) {
      this.habitChartInstances[habitIdToDelete].destroy();
      delete this.habitChartInstances[habitIdToDelete];
    }

    this.displayAllHabits();
    this.showNotificationAlert('🗑️ Habit deleted', 'success');
  }

  /**
   * Increment habit progress
   */
  incrementHabitProgress(habitIdToIncrement) {
    const todayDateString = new Date().toDateString();
    
    if (!this.habitProgressData[habitIdToIncrement]) {
      this.habitProgressData[habitIdToIncrement] = { dailyCount: 0, weeklyHistory: {} };
    }

    this.habitProgressData[habitIdToIncrement].dailyCount++;
    this.habitProgressData[habitIdToIncrement].weeklyHistory[todayDateString] = 
      (this.habitProgressData[habitIdToIncrement].weeklyHistory[todayDateString] || 0) + 1;

    this.saveDataToStorage('habitData', this.habitProgressData);
    this.displayAllHabits();
    this.showNotificationAlert('🚀 Great! Keep up the good work!', 'success');
  }

  /**
   * Display all habits
   */
  displayAllHabits() {
    const habitsListContainer = document.getElementById('habitsList');

    if (this.allHabits.length === 0) {
      habitsListContainer.innerHTML = `
        <div class="empty-state rounded-2xl p-8 sm:p-12 border-2 border-dashed text-center md:col-span-2">
          <p class="text-opacity-color text-sm sm:text-base">No habits yet. Create one to start building better routines! 💪</p>
        </div>
      `;
      return;
    }

    habitsListContainer.innerHTML = this.allHabits.map((habit, index) => {
      const habitProgressInfo = this.habitProgressData[habit.id] || { dailyCount: 0, weeklyHistory: {} };
      const currentDayCount = habitProgressInfo.dailyCount || 0;
      const chartElementId = `habitChart-${habit.id}`;

      return `
        <div class="habit-item" style="animation-delay: ${index * 0.05}s">
          <div class="flex justify-between items-start mb-4">
            <div>
              <h3 class="text-lg sm:text-xl font-bold main-text-color">${this.sanitizeHtmlContent(habit.name)}</h3>
              <p class="text-xs sm:text-sm text-opacity-color mt-1">
                Today: <span class="font-semibold text-purple-400">${currentDayCount}</span> / 
                <span class="font-semibold">${habit.targetValue}</span> 
                <span>${habit.unit}</span>
              </p>
            </div>
            <button onclick="app.deleteHabit(${habit.id})"
                    class="text-red-400 hover:text-red-600 text-lg transition-colors duration-200">
              🗑️
            </button>
          </div>

          <button onclick="app.incrementHabitProgress(${habit.id})"
                  class="w-full btn-primary rounded-lg py-3 mb-4 font-bold text-sm sm:text-base">
            ✓ Mark Done Today
          </button>

          <div class="chart-container">
            <canvas id="${chartElementId}"></canvas>
          </div>
        </div>
      `;
    }).join('');

    setTimeout(() => {
      this.allHabits.forEach(habit => {
        this.renderHabitChart(habit.id);
      });
    }, 0);
  }

  /**
   * Render habit chart
   */
  renderHabitChart(habitIdToChart) {
    const chartElementId = `habitChart-${habitIdToChart}`;
    const canvasElement = document.getElementById(chartElementId);
    
    if (!canvasElement) return;

    const weekChartData = this.getWeeklyHabitData(habitIdToChart);
    const foundHabit = this.allHabits.find(h => h.id === habitIdToChart);

    if (this.habitChartInstances[habitIdToChart]) {
      this.habitChartInstances[habitIdToChart].destroy();
    }

    const isDarkMode = this.isDarkThemeEnabled;
    const textColor = isDarkMode ? '#cbd5e1' : '#475569';
    const gridColor = isDarkMode ? '#334155' : '#e2e8f0';

    const chartContext = canvasElement.getContext('2d');
    this.habitChartInstances[habitIdToChart] = new Chart(chartContext, {
      type: 'line',
      data: {
        labels: weekChartData.map(dayData => dayData.dayName),
        datasets: [{
          label: `${foundHabit.name} (${foundHabit.unit})`,
          data: weekChartData.map(dayData => dayData.count),
          borderColor: '#8b5cf6',
          backgroundColor: 'rgba(139, 92, 246, 0.1)',
          borderWidth: 3,
          tension: 0.4,
          fill: true,
          pointRadius: 5,
          pointBackgroundColor: '#8b5cf6',
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
          pointHoverRadius: 7,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: {
            labels: {
              color: textColor,
              font: { size: 12 },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { color: textColor, font: { size: 12 } },
            grid: { color: gridColor, drawBorder: false },
          },
          x: {
            ticks: { color: textColor, font: { size: 12 } },
            grid: { color: gridColor, drawBorder: false },
          },
        },
      },
    });
  }

  /**
   * Get weekly habit data
   */
  getWeeklyHabitData(habitId) {
    const weekData = [];
    
    for (let dayOffset = 6; dayOffset >= 0; dayOffset--) {
      const dateForDay = new Date();
      dateForDay.setDate(dateForDay.getDate() - dayOffset);
      const dateStringKey = dateForDay.toDateString();
      
      const countForDay = this.habitProgressData[habitId]?.weeklyHistory?.[dateStringKey] || 0;
      
      weekData.push({
        dayName: dateForDay.toLocaleDateString('en-US', { weekday: 'short' }),
        count: countForDay,
      });
    }
    
    return weekData;
  }

  /**
   * Calculate time remaining
   */
  calculateTimeRemaining(deadlineDateTime, isTaskCompleted = false) {
    if (isTaskCompleted) {
      return {
        displayText: 'Completed ✓',
        colorClass: 'text-green-500',
        minutesRemaining: null,
      };
    }

    const deadlineDate = new Date(deadlineDateTime);
    const currentTime = new Date();
    const timeDifferenceMs = deadlineDate - currentTime;

    if (timeDifferenceMs <= 0) {
      return {
        displayText: 'Expired ❌',
        colorClass: 'text-red-500',
        minutesRemaining: 0,
      };
    }

    const totalDays = Math.floor(timeDifferenceMs / (1000 * 60 * 60 * 24));
    const totalHours = Math.floor((timeDifferenceMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const totalMinutes = Math.floor((timeDifferenceMs % (1000 * 60 * 60)) / (1000 * 60));

    let displayTextFormatted = '';
    if (totalDays > 0) {
      displayTextFormatted = `${totalDays}d ${totalHours}h ${totalMinutes}m`;
    } else if (totalHours > 0) {
      displayTextFormatted = `${totalHours}h ${totalMinutes}m`;
    } else {
      displayTextFormatted = `${totalMinutes}m`;
    }

    let urgencyColor = 'text-green-500';
    if (totalHours < 2 && totalDays === 0) {
      urgencyColor = 'text-orange-500';
    }
    if (totalMinutes < 5 && totalHours === 0 && totalDays === 0) {
      urgencyColor = 'text-red-500';
    }

    return {
      displayText: displayTextFormatted,
      colorClass: urgencyColor,
      minutesRemaining: totalHours * 60 + totalMinutes,
    };
  }

  /**
   * Start real-time timers
   */
  startRealtimeTimers() {
    setInterval(() => {
      this.checkForUrgentTasks();
      this.displayAllTasks();
    }, 10000);
  }

  /**
   * Check for urgent tasks
   */
  checkForUrgentTasks() {
    this.allTasks.forEach(task => {
      if (task.isCompleted) return;

      const timeData = this.calculateTimeRemaining(task.deadlineDateTime, task.isCompleted);

      if (timeData.minutesRemaining !== null && timeData.minutesRemaining < 5 && !this.tasksAlreadyAlerted.has(task.id)) {
        this.tasksAlreadyAlerted.add(task.id);
        this.showNotificationAlert(
          `⚠️ URGENT: "${task.title}" must be completed in ${timeData.displayText}!`,
          'urgent'
        );
      }

      if (timeData.minutesRemaining !== null && timeData.minutesRemaining >= 5) {
        this.tasksAlreadyAlerted.delete(task.id);
      }
    });
  }

  /**
   * Setup midnight habit reset
   */
  setupMidnightHabitReset() {
    const checkAndResetAtMidnight = () => {
      const currentDate = new Date();
      const lastResetDate = this.loadDataFromStorage('lastHabitReset');
      const todayDateString = currentDate.toDateString();

      if (lastResetDate !== todayDateString) {
        this.allHabits.forEach(habit => {
          if (!this.habitProgressData[habit.id]) {
            this.habitProgressData[habit.id] = { dailyCount: 0, weeklyHistory: {} };
          }
          this.habitProgressData[habit.id].dailyCount = 0;
        });
        this.saveDataToStorage('habitData', this.habitProgressData);
        this.saveDataToStorage('lastHabitReset', todayDateString);
        this.displayAllHabits();
      }
    };

    checkAndResetAtMidnight();
    setInterval(checkAndResetAtMidnight, 60000);
  }

  /**
   * Show notification alert
   */
  showNotificationAlert(messageText, alertType = 'info') {
    const alertContainer = document.getElementById('alertContainer');
    const alertElement = document.createElement('div');
    alertElement.className = `alert ${alertType}`;

    const iconForType = {
      success: '✓',
      error: '✕',
      urgent: '⚠️',
      info: 'ℹ',
    }[alertType];

    alertElement.innerHTML = `
      <span class="text-xl">${iconForType}</span>
      <span>${messageText}</span>
    `;

    alertContainer.appendChild(alertElement);

    const dismissDelay = alertType === 'urgent' ? 6000 : 3000;
    setTimeout(() => {
      alertElement.style.animation = 'fadeOut 0.4s ease forwards';
      setTimeout(() => alertElement.remove(), 400);
    }, dismissDelay);
  }

  /**
   * Save data to localStorage
   */
  saveDataToStorage(storageKey, dataToSave) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(dataToSave));
    } catch (error) {
      console.error('Storage error:', error);
    }
  }

  /**
   * Load data from localStorage
   */
  loadDataFromStorage(storageKey) {
    try {
      const storedItem = localStorage.getItem(storageKey);
      return storedItem ? JSON.parse(storedItem) : null;
    } catch (error) {
      console.error('Storage error:', error);
      return null;
    }
  }

  /**
   * Sanitize HTML content
   */
  sanitizeHtmlContent(textContent) {
    const divElement = document.createElement('div');
    divElement.textContent = textContent;
    return divElement.innerHTML;
  }
}

/**
 * Initialize app
 */
let app;

document.addEventListener('DOMContentLoaded', () => {
  app = new ProductivityApp();
});
