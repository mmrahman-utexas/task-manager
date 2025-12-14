import { useState, useEffect } from 'react';
import '../styles/TaskManager.css';
import { BASE } from '../App';

function ManageTags({ onNavigateBack }) {
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [deletingTagId, setDeletingTagId] = useState(null);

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

  async function handleDeleteTag(tagId, tagName) {
    if (!window.confirm(`Are you sure you want to delete the tag "${tagName}"? This will remove it from all tasks.`)) {
      return;
    }

    setDeletingTagId(tagId);
    setMessage({ text: '', type: '' });

    try {
      const response = await fetch(BASE + `tags/${tagId}`, {
        method: 'DELETE',
        credentials: 'include'
      });

      if (response.ok) {
        setMessage({ text: `Tag "${tagName}" deleted successfully!`, type: 'success' });
        await loadTags(); // Reload the tags list
      } else {
        let errBody;
        try {
          errBody = await response.json();
        } catch (err) {
          errBody = null;
        }

        if (errBody && errBody.detail) {
          setMessage({ text: 'Error: ' + errBody.detail, type: 'error' });
        } else {
          setMessage({ text: `Error: ${response.status} ${response.statusText}`, type: 'error' });
        }
      }
    } catch (networkErr) {
      setMessage({ text: 'Network error: ' + (networkErr.message || networkErr), type: 'error' });
    } finally {
      setDeletingTagId(null);
    }
  }

  return (
    <div className="task-container">
      <h1>Manage Tags</h1>
      
      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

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
                <th>Actions</th>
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
                  <td>
                    <button
                      onClick={() => handleDeleteTag(tag.id, tag.name)}
                      className="delete-btn"
                      disabled={deletingTagId === tag.id}
                    >
                      {deletingTagId === tag.id ? 'Deleting...' : 'Delete'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="form-actions" style={{ marginTop: '20px' }}>
        <button onClick={onNavigateBack} className="secondary-btn">
          Back
        </button>
      </div>
    </div>
  );
}

export default ManageTags;