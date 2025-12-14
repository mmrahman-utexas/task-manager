import { useState, useEffect } from 'react';
import '../styles/TaskManager.css';
import { BASE } from '../App';

function AddTask({ onNavigateBack, user }) {
  const [lists, setLists] = useState([]);
  const [assignableUsers, setAssignableUsers] = useState([]);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    list_id: '',
    created_by: '',
    assigned_to: '',
    priority: '',
    status: '',
    due_date: ''
  });

  useEffect(() => {
    loadLists();
    loadAssignableUsers();
  }, []);

  async function loadLists() {
    try {
      const response = await fetch(BASE + 'tasklists', {
        credentials: 'include'
      });
      if (!response.ok) {
        throw new Error('Failed to fetch lists');
      }
      
      const listsData = await response.json();
      setLists(listsData);
      
      if (listsData.length === 0) {
        setMessage({ text: 'No task lists found. A default list has been created.', type: 'error' });
      }
    } catch (error) {
      setMessage({ text: 'Failed to load task lists: ' + error.message, type: 'error' });
    }
  }

  async function loadAssignableUsers() {
    try {
      const response = await fetch(BASE + 'tasks/assignable-users', {
        credentials: 'include'
      });
      if (!response.ok) {
        throw new Error('Failed to fetch assignable users');
      }
      
      const usersData = await response.json();
      setAssignableUsers(usersData);
    } catch (error) {
      console.error('Failed to load assignable users:', error);
      setMessage({ text: 'Failed to load assignable users: ' + error.message, type: 'error' });
    }
  }

  function handleInputChange(e) {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    
    if (!formData.list_id) {
      setMessage({ text: 'Please select a task list', type: 'error' });
      return;
    }

    setIsSubmitting(true);
    setMessage({ text: '', type: '' });

    const submitData = {
      title: formData.title.trim(),
      description: formData.description.trim() || null,
      list_id: parseInt(formData.list_id, 10),
      created_by: user,
      assigned_to: formData.assigned_to.trim() || null,
      priority: formData.priority || null,
      status: formData.status || null,
      due_date: formData.due_date ? new Date(formData.due_date).toISOString() : null,
    };

    try {
      const response = await fetch(BASE + 'tasks', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(submitData)
      });

      if (response.ok) {
        setMessage({ text: 'Task created successfully!', type: 'success' });
        setFormData({
          title: '',
          description: '',
          list_id: '',
          assigned_to: '',
          priority: '',
          status: '',
          due_date: ''
        });
        setTimeout(() => onNavigateBack(), 1000);
        return;
      }

      let errBody;
      try { 
        errBody = await response.json();
      } catch (err) { 
        errBody = null; 
      }

      if (errBody && errBody.detail) {
        if (Array.isArray(errBody.detail)) {
          const messages = errBody.detail.map(d => {
            if (typeof d === 'string') return d;
            if (d.loc && d.msg) return `${d.loc.join('.')}: ${d.msg}`;
            if (d.msg) return d.msg;
            return JSON.stringify(d);
          });
          setMessage({ text: 'Error: ' + messages.join(' / '), type: 'error' });
        } else if (typeof errBody.detail === 'string') {
          setMessage({ text: 'Error: ' + errBody.detail, type: 'error' });
        } else {
          setMessage({ text: 'Error: ' + JSON.stringify(errBody.detail), type: 'error' });
        }
      } else {
        setMessage({ text: `Error: ${response.status} ${response.statusText}`, type: 'error' });
      }
    } catch (networkErr) {
      setMessage({ text: 'Network error: ' + (networkErr.message || networkErr), type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="task-container">
      <h1>Add New Task</h1>
      
      <form className="task-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="title">Title *</label>
          <input 
            type="text" 
            id="title" 
            name="title" 
            value={formData.title}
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
            value={formData.description}
            onChange={handleInputChange}
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="list_id">Task List *</label>
          <select 
            id="list_id" 
            name="list_id" 
            value={formData.list_id}
            onChange={handleInputChange}
            required
          >
            <option value="">Select a List</option>
            {lists.map(list => (
              <option key={list.id} value={list.id}>
                {list.name} (ID: {list.id})
              </option>
            ))}
          </select>
        </div>
        
        <div className="form-group">
          <label htmlFor="assigned_to">Assigned To</label>
          <select
            id="assigned_to"
            name="assigned_to"
            value={formData.assigned_to}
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
          <label htmlFor="priority">Priority</label>
          <select 
            id="priority" 
            name="priority"
            value={formData.priority}
            onChange={handleInputChange}
          >
            <option value="">Select Priority</option>
            <option value="low">Low</option>
            <option value="med">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
        
        <div className="form-group">
          <label htmlFor="status">Status</label>
          <select 
            id="status" 
            name="status"
            value={formData.status}
            onChange={handleInputChange}
          >
            <option value="">Select Status</option>
            <option value="pending">Pending</option>
            <option value="in progress">In Progress</option>
            <option value="complete">Complete</option>
          </select>
        </div>
        
        <div className="form-group">
          <label htmlFor="due_date">Due Date</label>
          <input 
            type="datetime-local" 
            id="due_date" 
            name="due_date"
            value={formData.due_date}
            onChange={handleInputChange}
          />
        </div>
        
        <div className="form-actions">
          <button type="submit" className="primary-btn" disabled={isSubmitting}>
            {isSubmitting ? 'Creating...' : 'Create Task'}
          </button>
          <button type="button" onClick={onNavigateBack} className="secondary-btn">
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

export default AddTask;