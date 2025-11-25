import { useState, useEffect } from 'react';
import '../styles/TaskManager.css';

function TaskManager({ onNavigateToAddTask, viewSetter }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadTasks();
  }, []);

  async function loadTasks() {
    try {
      const response = await fetch('http://localhost:5000/tasks', { credentials : "include" });
      if (!response.ok) {
        throw new Error('Failed to fetch tasks');
      }
      
      const tasksData = await response.json();
      setTasks(tasksData);
      setLoading(false);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  return (
    <div className="task-container">
      <h1>Task Manager</h1>
      <button onClick={onNavigateToAddTask} className="primary-btn">
        Add Task
      </button>
      
      <div className="task-list">
        <h2>Your Tasks</h2>
        <div className="tasks-container">
          {loading && <div className="loading">Loading tasks...</div>}
          {error && <div className="message error">Failed to load tasks: {error}</div>}
          {!loading && !error && tasks.length === 0 && (
            <div className="no-tasks">No tasks yet. Click "Add Task" to create one!</div>
          )}
          {!loading && !error && tasks.length > 0 && tasks.map(task => (
            <div key={task.id} className="task-item">
              <h3>{task.title}</h3>
              <p><strong>Description:</strong> {task.description || 'N/A'}</p>
              <p><strong>Status:</strong> {task.status || 'N/A'}</p>
              <p><strong>Priority:</strong> {task.priority || 'N/A'}</p>
              <p><strong>Created by:</strong> {task.created_by || 'N/A'}</p>
              {task.assigned_to && <p><strong>Assigned to:</strong> {task.assigned_to}</p>}
              {task.due_date && <p><strong>Due:</strong> {new Date(task.due_date).toLocaleDateString()}</p>}
            </div>
          ))}
        </div>
      </div>
      <button onClick={() => viewSetter("users")} className="primary-btn">
        Account Page
      </button>
    </div>
  );
}

export default TaskManager;