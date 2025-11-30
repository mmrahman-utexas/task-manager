import { useState, useEffect } from 'react';
import '../styles/TaskManager.css';

function TaskManager({ onNavigateToAddTask, onNavigateToTaskDetail, viewSetter }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadTasks();
  }, []);

  async function loadTasks() {
    try {
      const response = await fetch('http://localhost:5000/tasks', { credentials: 'include' });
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

  function handleTaskClick(taskId) {
    onNavigateToTaskDetail(taskId);
  }

  return (
    <div className="task-container">
      <h1>Task Manager</h1>
      
      <div className="button-group">
        <button onClick={onNavigateToAddTask} className="primary-btn">
          Add Task
        </button>
        <button onClick={() => viewSetter("users")} className="primary-btn">
          Account Page
        </button>
      </div>

      <h2>Your Tasks</h2>
      
      {loading && <div className="loading">Loading tasks...</div>}
      {error && <div className="message error">Failed to load tasks: {error}</div>}
      
      {!loading && !error && tasks.length === 0 && (
        <div className="no-tasks">No tasks found.</div>
      )}
      
      {!loading && !error && tasks.length > 0 && (
        <div className="tasks-table">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Due Date</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map(task => (
                <tr 
                  key={task.id} 
                  onClick={() => handleTaskClick(task.id)}
                  className="clickable-row"
                >
                  <td>{task.id}</td>
                  <td>{task.title}</td>
                  <td>{task.status || 'N/A'}</td>
                  <td>{task.priority || 'N/A'}</td>
                  <td>{task.due_date ? new Date(task.due_date).toLocaleDateString() : 'N/A'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default TaskManager;