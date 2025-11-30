import { useState, useEffect } from 'react';
import '../styles/TaskManager.css';

function TaskManager({ onNavigateToAddTask, onNavigateToTaskDetail, onNavigateToCreateList, onNavigateToCreateTag, viewSetter }) {
  const [tasks, setTasks] = useState([]);
  const [taskLists, setTaskLists] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      // Load tasks
      const tasksResponse = await fetch('http://localhost:5000/tasks', { credentials: 'include' });
      if (!tasksResponse.ok) {
        throw new Error('Failed to fetch tasks');
      }
      const tasksData = await tasksResponse.json();
      
      // Load task lists
      const listsResponse = await fetch('http://localhost:5000/tasklists', { credentials: 'include' });
      if (!listsResponse.ok) {
        throw new Error('Failed to fetch task lists');
      }
      const listsData = await listsResponse.json();
      
      // Create a map of list_id -> list_name
      const listsMap = {};
      listsData.forEach(list => {
        listsMap[list.id] = list.name;
      });
      
      setTasks(tasksData);
      setTaskLists(listsMap);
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
        <button onClick={onNavigateToCreateList} className="primary-btn">
          Create Tasklist
        </button>
        <button onClick={onNavigateToCreateTag} className="primary-btn">
          Create Tag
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
                <th>Task List</th>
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
                  <td>{taskLists[task.list_id] || 'Unknown'}</td>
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