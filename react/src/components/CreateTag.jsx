import { useState, useEffect } from 'react';
import '../styles/TaskManager.css';
import { BASE } from '../App';

function CreateTag({ onNavigateBack }) {
  const [message, setMessage] = useState({ text: '', type: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    color: '#888888'
  });

  useEffect(() => {
    loadTags();
  }, []);

  async function loadTags() {
    try {
      const response = await fetch(BASE + 'tags', {
        credentials: 'include'
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch tags');
      }
      
      const tagsData = await response.json();
      setTags(tagsData);
      setLoading(false);
    } catch (err) {
      setMessage({ text: 'Failed to load tags: ' + err.message, type: 'error' });
      setLoading(false);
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
      color: formData.color || null
    };

    try {
      const response = await fetch(BASE + 'tags', {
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
        setMessage({ text: `Tag created successfully! ID: ${result.id}`, type: 'success' });
        setFormData({
          name: '',
          color: '#888888'
        });
        await loadTags();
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
      <h1>Create Tag</h1>
      
      <form className="task-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="name">Tag Name *</label>
          <input 
            type="text" 
            id="name" 
            name="name" 
            value={formData.name}
            onChange={handleInputChange}
            placeholder="Enter tag name"
            required 
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="color">Tag Color</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <input 
              type="color" 
              id="color" 
              name="color"
              value={formData.color}
              onChange={handleInputChange}
              style={{ width: '60px', height: '40px', cursor: 'pointer' }}
            />
            <input 
              type="text" 
              value={formData.color}
              onChange={handleInputChange}
              name="color"
              placeholder="#888888"
              pattern="^#[0-9A-Fa-f]{6}$"
              style={{ width: '100px' }}
            />
            <span style={{ color: '#666' }}>Hex color code</span>
          </div>
        </div>
        
        <div className="form-actions">
          <button type="submit" className="primary-btn" disabled={isSubmitting}>
            {isSubmitting ? 'Creating...' : 'Create Tag'}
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

      <h2>Existing Tags</h2>
      
      {loading && <div className="loading">Loading tags...</div>}
      
      {!loading && tags.length === 0 && (
        <div className="no-tasks">No tags found.</div>
      )}
      
      {!loading && tags.length > 0 && (
        <div className="tasks-table">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Color</th>
                <th>Preview</th>
              </tr>
            </thead>
            <tbody>
              {tags.map(tag => (
                <tr key={tag.id}>
                  <td>{tag.id}</td>
                  <td>{tag.name}</td>
                  <td>{tag.color || 'N/A'}</td>
                  <td>
                    {tag.color && (
                      <div 
                        style={{
                          backgroundColor: tag.color,
                          width: '50px',
                          height: '25px',
                          borderRadius: '4px',
                          border: '1px solid #ccc'
                        }}
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default CreateTag;