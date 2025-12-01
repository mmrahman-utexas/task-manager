import { useState, useEffect } from 'react';
import '../styles/TaskManager.css';

function TaskManager({ onNavigateToAddTask, onNavigateToTaskDetail, onNavigateToCreateList, onNavigateToCreateTag, viewSetter }) {
  const [tasks, setTasks] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  const [taskLists, setTaskLists] = useState({});
  const [taskListsArray, setTaskListsArray] = useState([]);
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Filter states
  const [selectedListId, setSelectedListId] = useState('');
  const [selectedTagId, setSelectedTagId] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [tasks, selectedListId, selectedTagId]);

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
      
      // Load tags
      const tagsResponse = await fetch('http://localhost:5000/tags', { credentials: 'include' });
      if (!tagsResponse.ok) {
        throw new Error('Failed to fetch tags');
      }
      const tagsData = await tagsResponse.json();
      
      // Create a map of list_id -> list_name
      const listsMap = {};
      listsData.forEach(list => {
        listsMap[list.id] = list.name;
      });
      
      setTasks(tasksData);
      setTaskLists(listsMap);
      setTaskListsArray(listsData);
      setTags(tagsData);
      setLoading(false);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  function applyFilters() {
    let filtered = [...tasks];

    // Filter by task list
    if (selectedListId) {
      filtered = filtered.filter(task => task.list_id === parseInt(selectedListId));
    }

    // Filter by tag
    if (selectedTagId) {
      filtered = filtered.filter(task => {
        if (!task.tags || !Array.isArray(task.tags)) return false;
        return task.tags.some(tag => tag.id === parseInt(selectedTagId));
      });
    }

    setFilteredTasks(filtered);
  }

  function handleTaskClick(taskId) {
    onNavigateToTaskDetail(taskId);
  }

  function handleListFilterChange(e) {
    setSelectedListId(e.target.value);
  }

  function handleTagFilterChange(e) {
    setSelectedTagId(e.target.value);
  }

  function clearFilters() {
    setSelectedListId('');
    setSelectedTagId('');
  }

  const displayTasks = filteredTasks.length > 0 || selectedListId || selectedTagId ? filteredTasks : tasks;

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

      {/* Filter Section */}
      <div className="filter-section">
        <div className="filter-group">
          <label htmlFor="listFilter">Filter by Task List:</label>
          <select 
            id="listFilter" 
            value={selectedListId}
            onChange={handleListFilterChange}
            className="filter-select"
          >
            <option value="">All Lists</option>
            {taskListsArray.map(list => (
              <option key={list.id} value={list.id}>
                {list.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="tagFilter">Filter by Tag:</label>
          <select 
            id="tagFilter" 
            value={selectedTagId}
            onChange={handleTagFilterChange}
            className="filter-select"
          >
            <option value="">All Tags</option>
            {tags.map(tag => (
              <option key={tag.id} value={tag.id}>
                {tag.name}
              </option>
            ))}
          </select>
        </div>

        {(selectedListId || selectedTagId) && (
          <button onClick={clearFilters} className="clear-filters-btn">
            Clear Filters
          </button>
        )}
      </div>
      
      {loading && <div className="loading">Loading tasks...</div>}
      {error && <div className="message error">Failed to load tasks: {error}</div>}
      
      {!loading && !error && displayTasks.length === 0 && (
        <div className="no-tasks">
          {selectedListId || selectedTagId 
            ? 'No tasks match the selected filters.' 
            : 'No tasks found.'}
        </div>
      )}
      
      {!loading && !error && displayTasks.length > 0 && (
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
              {displayTasks.map(task => (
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