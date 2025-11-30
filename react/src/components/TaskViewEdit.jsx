import { useState, useEffect } from 'react';
import '../styles/TaskManager.css';

function TaskViewEdit({ onNavigateBack }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editingTask, setEditingTask] = useState(null);
  const [message, setMessage] = useState({ text: '', type: '' });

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

  function handleEditClick(task) {
    setEditingTask({
      ...task,
      due_date: task.due_date ? new Date(task.due_date).toISOString().slice(0, 16) : ''
    });
    setMessage({ text: '', type: '' });
  }

  function handleCancelEdit() {
    setEditingTask(null);
    setMessage({ text: '', type: '' });
  }

  function handleInputChange(e) {
    const { name, value } = e.target;
    setEditingTask(prev => ({
      ...prev,
      [name]: value
    }));
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    
    try {
      const updateData = {
        title: editingTask.title,
        description: editingTask.description || null,
        status: editingTask.status || null,
        priority: editingTask.priority || null,
        assigned_to: editingTask.assigned_to || null,
        due_date: editingTask.due_date ? new Date(editingTask.due_date).toISOString() : null
      };

      const response = await fetch(`http://localhost:5000/tasks/${editingTask.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(updateData)
      });

      if (response.ok) {
        setMessage({ text: 'Task updated successfully!', type: 'success' });
        setEditingTask(null);
        await loadTasks();
      } else {
        const errBody = await response.json();
        setMessage({ text: 'Error: ' + (errBody.detail || response.statusText), type: 'error' });
      }
    } catch (err) {
      setMessage({ text: 'Network error: ' + err.message, type: 'error' });
    }
  }

  if (editingTask) {
    return (
      <div className="task-container">
        <h1>Edit Task</h1>
        
        <form className="task-form" onSubmit={handleSaveEdit}>
          <div className="form-group">
            <label htmlFor="title">Title *</label>
            <input 
              type="text" 
              id="title" 
              name="title" 
              value={editingTask.title}
              onChange={handleInputChange}
              required 
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea 
              id="description" 
              name="description" 
              rows="4"
              value={editingTask.description || ''}
              onChange={handleInputChange}
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="status">Status</label>
            <select 
              id="status" 
              name="status"
              value={editingTask.status || ''}
              onChange={handleInputChange}
            >
              <option value="">Select Status</option>
              <option value="pending">Pending</option>
              <option value="in progress">In Progress</option>
              <option value="complete">Complete</option>
            </select>
          </div>
          
          <div className="form-group">
            <label htmlFor="priority">Priority</label>
            <select 
              id="priority" 
              name="priority"
              value={editingTask.priority || ''}
              onChange={handleInputChange}
            >
              <option value="">Select Priority</option>
              <option value="low">Low</option>
              <option value="med">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          
          <div className="form-group">
            <label htmlFor="assigned_to">Assigned To</label>
            <input 
              type="text" 
              id="assigned_to" 
              name="assigned_to"
              value={editingTask.assigned_to || ''}
              onChange={handleInputChange}
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="due_date">Due Date</label>
            <input 
              type="datetime-local" 
              id="due_date" 
              name="due_date"
              value={editingTask.due_date}
              onChange={handleInputChange}
            />
          </div>
          
          <div className="form-actions">
            <button type="submit" className="primary-btn">
              Save Changes
            </button>
            <button type="button" onClick={handleCancelEdit} className="secondary-btn">
              Cancel
            </button>
          </div>
        </form>
        
        {message.text && (
          <div className={`message ${message.type}`}>
            {message.text}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="task-container">
      <h1>View/Edit Tasks</h1>
      
      <button onClick={onNavigateBack} className="secondary-btn">
        Back to Task Manager
      </button>
      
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
                <th>Created By</th>
                <th>Assigned To</th>
                <th>Due Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map(task => (
                <tr key={task.id}>
                  <td>{task.id}</td>
                  <td>{task.title}</td>
                  <td>{task.status || 'N/A'}</td>
                  <td>{task.priority || 'N/A'}</td>
                  <td>{task.created_by || 'N/A'}</td>
                  <td>{task.assigned_to || 'N/A'}</td>
                  <td>{task.due_date ? new Date(task.due_date).toLocaleDateString() : 'N/A'}</td>
                  <td>
                    <button onClick={() => handleEditClick(task)} className="primary-btn">
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      
      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}
    </div>
  );
}

export default TaskViewEdit;