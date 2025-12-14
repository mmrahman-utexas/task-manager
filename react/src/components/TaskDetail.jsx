import { useState, useEffect } from 'react';
import '../styles/TaskManager.css';
import { BASE } from '../App';

function TaskDetail({ taskId, onNavigateBack }) {
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState(null);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [taskLists, setTaskLists] = useState([]);
  const [availableTags, setAvailableTags] = useState([]);
  const [selectedTags, setSelectedTags] = useState([]);
  const [assignableUsers, setAssignableUsers] = useState([]);

  useEffect(() => {
    loadTask();
    loadTaskLists();
    loadTags();
    loadAssignableUsers();
  }, [taskId]);

  async function loadTask() {
    try {
      const response = await fetch(BASE + `tasks/${taskId}`, { 
        credentials: 'include' 
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch task');
      }
      
      const taskData = await response.json();
      setTask(taskData);
      
      // Set selected tags if they exist
      if (taskData.tags && Array.isArray(taskData.tags)) {
        setSelectedTags(taskData.tags.map(tag => tag.id || tag));
      }
      
      setLoading(false);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  async function loadTaskLists() {
    try {
      const response = await fetch(BASE + 'tasklists', {
        credentials: 'include'
      });
      if (response.ok) {
        const lists = await response.json();
        setTaskLists(lists);
      }
    } catch (err) {
      console.error('Failed to load task lists:', err);
    }
  }

  async function loadTags() {
    try {
      const response = await fetch(BASE + 'tags', {
        credentials: 'include'
      });
      if (response.ok) {
        const tags = await response.json();
        setAvailableTags(tags);
      }
    } catch (err) {
      console.error('Failed to load tags:', err);
    }
  }

  async function loadAssignableUsers() {
    try {
      const response = await fetch(BASE + 'tasks/assignable-users', {
        credentials: 'include'
      });
      if (response.ok) {
        const users = await response.json();
        setAssignableUsers(users);
      }
    } catch (err) {
      console.error('Failed to load assignable users:', err);
    }
  }

  function handleEditClick() {
    setEditData({
      ...task,
      due_date: task.due_date ? new Date(task.due_date).toISOString().slice(0, 16) : ''
    });
    setIsEditing(true);
    setMessage({ text: '', type: '' });
  }

  function handleCancelEdit() {
    setIsEditing(false);
    setEditData(null);
    // Reset selected tags
    if (task.tags && Array.isArray(task.tags)) {
      setSelectedTags(task.tags.map(tag => tag.id || tag));
    }
    setMessage({ text: '', type: '' });
  }

  function handleInputChange(e) {
    const { name, value } = e.target;
    setEditData(prev => ({
      ...prev,
      [name]: value
    }));
  }

  function handleTagToggle(tagId) {
    setSelectedTags(prev => {
      if (prev.includes(tagId)) {
        return prev.filter(id => id !== tagId);
      } else {
        return [...prev, tagId];
      }
    });
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    
    try {
      const updateData = {
        title: editData.title,
        description: editData.description || null,
        list_id: editData.list_id ? parseInt(editData.list_id) : null,
        status: editData.status || null,
        priority: editData.priority || null,
        assigned_to: editData.assigned_to || null,
        due_date: editData.due_date ? new Date(editData.due_date).toISOString() : null,
        tags: selectedTags
      };

      const response = await fetch(BASE + `tasks/${taskId}`, {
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
        setIsEditing(false);
        await loadTask();
      } else {
        const errBody = await response.json();
        setMessage({ text: 'Error: ' + (errBody.detail || response.statusText), type: 'error' });
      }
    } catch (err) {
      setMessage({ text: 'Network error: ' + err.message, type: 'error' });
    }
  }

  if (loading) {
    return (
      <div className="task-container">
        <div className="loading">Loading task details...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="task-container">
        <div className="message error">Failed to load task: {error}</div>
        <button onClick={onNavigateBack} className="secondary-btn">
          Back to Tasks
        </button>
      </div>
    );
  }

  if (isEditing && editData) {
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
              value={editData.title}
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
              value={editData.description || ''}
              onChange={handleInputChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="list_id">Task List *</label>
            <select 
              id="list_id" 
              name="list_id" 
              value={editData.list_id || ''}
              onChange={handleInputChange}
              required
            >
              <option value="">Select a List</option>
              {taskLists.map(list => (
                <option key={list.id} value={list.id}>
                  {list.name} (ID: {list.id})
                </option>
              ))}
            </select>
          </div>
          
          <div className="form-group">
            <label htmlFor="status">Status</label>
            <select 
              id="status" 
              name="status"
              value={editData.status || ''}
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
              value={editData.priority || ''}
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
            <select
              id="assigned_to"
              name="assigned_to"
              value={editData.assigned_to || ''}
              onChange={handleInputChange}
            >
              <option value="">Unassigned</option>
              {assignableUsers.map(user => (
                <option key={user.username} value={user.username}>
                  {user.username} ({user.email})
                </option>
              ))}
            </select>
            <small style={{ color: '#666', display: 'block', marginTop: '5px' }}>
              You can only assign to yourself or members of groups you manage
            </small>
          </div>
          
          <div className="form-group">
            <label htmlFor="due_date">Due Date</label>
            <input 
              type="datetime-local" 
              id="due_date" 
              name="due_date"
              value={editData.due_date}
              onChange={handleInputChange}
            />
          </div>

          <div className="form-group">
            <label>Tags</label>
            <div className="tags-selection">
              {availableTags.map(tag => (
                <div key={tag.id} className="tag-checkbox">
                  <input
                    type="checkbox"
                    id={`tag-${tag.id}`}
                    checked={selectedTags.includes(tag.id)}
                    onChange={() => handleTagToggle(tag.id)}
                  />
                  <label htmlFor={`tag-${tag.id}`} style={{ marginLeft: '8px' }}>
                    <span 
                      className="tag-color-indicator"
                      style={{ 
                        backgroundColor: tag.color || '#888888',
                        display: 'inline-block',
                        width: '20px',
                        height: '20px',
                        borderRadius: '4px',
                        marginRight: '8px',
                        verticalAlign: 'middle',
                        border: '1px solid #ccc'
                      }}
                    />
                    {tag.name}
                  </label>
                </div>
              ))}
            </div>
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

  // Get task list name
  const taskListName = taskLists.find(list => list.id === task.list_id)?.name || 'Unknown';

  return (
    <div className="task-container">
      <h1>Task Details</h1>
      
      <div className="task-details">
        <div className="detail-row">
          <span className="detail-label">ID:</span>
          <span className="detail-value">{task.id}</span>
        </div>
        
        <div className="detail-row">
          <span className="detail-label">Title:</span>
          <span className="detail-value">{task.title}</span>
        </div>
        
        <div className="detail-row">
          <span className="detail-label">Description:</span>
          <span className="detail-value">{task.description || 'N/A'}</span>
        </div>

        <div className="detail-row">
          <span className="detail-label">Task List:</span>
          <span className="detail-value">{taskListName}</span>
        </div>
        
        <div className="detail-row">
          <span className="detail-label">Status:</span>
          <span className="detail-value">{task.status || 'N/A'}</span>
        </div>
        
        <div className="detail-row">
          <span className="detail-label">Priority:</span>
          <span className="detail-value">{task.priority || 'N/A'}</span>
        </div>
        
        <div className="detail-row">
          <span className="detail-label">Created By:</span>
          <span className="detail-value">{task.created_by || 'N/A'}</span>
        </div>
        
        <div className="detail-row">
          <span className="detail-label">Assigned To:</span>
          <span className="detail-value">{task.assigned_to || 'N/A'}</span>
        </div>
        
        <div className="detail-row">
          <span className="detail-label">Created At:</span>
          <span className="detail-value">
            {task.created_at ? new Date(task.created_at).toLocaleString() : 'N/A'}
          </span>
        </div>
        
        <div className="detail-row">
          <span className="detail-label">Due Date:</span>
          <span className="detail-value">
            {task.due_date ? new Date(task.due_date).toLocaleString() : 'N/A'}
          </span>
        </div>

        <div className="detail-row">
          <span className="detail-label">Tags:</span>
          <span className="detail-value">
            {task.tags && task.tags.length > 0 ? (
              <div className="tags-display">
                {task.tags.map(tag => (
                  <span 
                    key={tag.id} 
                    className="tag-badge"
                    style={{ 
                      backgroundColor: tag.color || '#888888',
                      color: 'white',
                      padding: '4px 12px',
                      borderRadius: '12px',
                      marginRight: '8px',
                      display: 'inline-block',
                      fontSize: '14px'
                    }}
                  >
                    {tag.name}
                  </span>
                ))}
              </div>
            ) : (
              'No tags'
            )}
          </span>
        </div>
      </div>
      
      <div className="form-actions">
        <button onClick={handleEditClick} className="primary-btn">
          Edit Task
        </button>
        <button onClick={onNavigateBack} className="secondary-btn">
          Back to Tasks
        </button>
      </div>
      
      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}
    </div>
  );
}

export default TaskDetail;