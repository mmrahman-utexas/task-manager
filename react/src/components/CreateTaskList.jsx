import { useState, useEffect } from 'react';
import '../styles/TaskManager.css';

function CreateTaskList({ onNavigateBack }) {
  const [message, setMessage] = useState({ text: '', type: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [taskLists, setTaskLists] = useState([]);
  const [groups, setGroups] = useState([]); // For easier selection of groups
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    created_by: '',
    group_id: ''
  });

  useEffect(() => {
    loadTaskLists();
  }, []);
  useEffect(() => {loadGroups();},[]);

  async function loadTaskLists() {
    try {
      const response = await fetch('http://localhost:5000/tasklists', {
        credentials: 'include'
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch task lists');
      }
      
      const lists = await response.json();
      setTaskLists(lists);
      setLoading(false);
    } catch (err) {
      setMessage({ text: 'Failed to load task lists: ' + err.message, type: 'error' });
      setLoading(false);
    }
  }

  async function loadGroups() {
    try {
      const url = "http://localhost:5000/groups";
      const response = await fetch(url, {credentials : 'include'});
      const groups_json = await response.json();
      const groups = [];
      for (let group of groups_json) {
        groups.push(group);
      }
      setGroups(groups);
    } catch (error) {
      console.log(error)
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
    
    setIsSubmitting(true);
    setMessage({ text: '', type: '' });

    const submitData = {
      name: formData.name.trim(),
      created_by: formData.created_by.trim(),
      group_id: formData.group_id ? parseInt(formData.group_id, 10) : null
    };

    try {
      const response = await fetch('http://localhost:5000/tasklists', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(submitData)
      });

      if (response.ok) {
        const result = await response.json();
        setMessage({ text: `Task list created successfully! ID: ${result.id}`, type: 'success' });
        setFormData({
          name: '',
          created_by: '',
          group_id: ''
        });
        await loadTaskLists();
        setTimeout(() => onNavigateBack(), 1500);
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
      <h1>Create Task List</h1>
      
      <form className="task-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="name">List Name *</label>
          <input 
            type="text" 
            id="name" 
            name="name" 
            value={formData.name}
            onChange={handleInputChange}
            placeholder="Enter task list name"
            required 
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="created_by">Created By *</label>
          <input 
            type="text" 
            id="created_by" 
            name="created_by"
            value={formData.created_by}
            onChange={handleInputChange}
            placeholder="Enter your username"
            required 
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="group_id">Group ID (Optional)</label>
          <select 
            id="group_id" 
            name="group_id"
            value={formData.group_id}
            onChange={handleInputChange}
          >
            <option key="0" value={null}></option>
            {groups.map((group) => 
              (<option key={group.id} value={group.id}>{group.name}</option>)
            )}
          </select>
          {/* <small style={{ color: '#666', display: 'block', marginTop: '5px' }}>
            If this list belongs to a group, enter the group ID
          </small> */}
        </div>
        
        <div className="form-actions">
          <button type="submit" className="primary-btn" disabled={isSubmitting}>
            {isSubmitting ? 'Creating...' : 'Create Task List'}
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

      <h2>Existing Task Lists</h2>
      
      {loading && <div className="loading">Loading task lists...</div>}
      
      {!loading && taskLists.length === 0 && (
        <div className="no-tasks">No task lists found.</div>
      )}
      
      {!loading && taskLists.length > 0 && (
        <div className="tasks-table">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Created By</th>
                <th>Group ID</th>
              </tr>
            </thead>
            <tbody>
              {taskLists.map(list => (
                <tr key={list.id}>
                  <td>{list.id}</td>
                  <td>{list.name}</td>
                  <td>{list.created_by}</td>
                  <td>{list.group_id || 'N/A'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default CreateTaskList;