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
  const [selectedPriority, setSelectedPriority] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [dueDateFrom, setDueDateFrom] = useState('');
  const [dueDateTo, setDueDateTo] = useState('');

  // Sort states
  const [sortField, setSortField] = useState('id');
  const [sortDirection, setSortDirection] = useState('asc'); // 'asc' or 'desc'

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [tasks, selectedListId, selectedTagId, selectedPriority, selectedStatus, dueDateFrom, dueDateTo, sortField, sortDirection]);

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

    // Filter by priority
    if (selectedPriority) {
      filtered = filtered.filter(task => task.priority === selectedPriority);
    }

    // Filter by status
    if (selectedStatus) {
      filtered = filtered.filter(task => task.status === selectedStatus);
    }

    // Filter by due date range
    if (dueDateFrom) {
      const fromDate = new Date(dueDateFrom);
      filtered = filtered.filter(task => {
        if (!task.due_date) return false;
        return new Date(task.due_date) >= fromDate;
      });
    }

    if (dueDateTo) {
      const toDate = new Date(dueDateTo);
      toDate.setHours(23, 59, 59, 999);
      filtered = filtered.filter(task => {
        if (!task.due_date) return false;
        return new Date(task.due_date) <= toDate;
      });
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue, bValue;

      switch(sortField) {
        case 'id':
          aValue = a.id;
          bValue = b.id;
          break;
        case 'title':
          aValue = (a.title || '').toLowerCase();
          bValue = (b.title || '').toLowerCase();
          break;
        case 'list':
          aValue = (taskLists[a.list_id] || '').toLowerCase();
          bValue = (taskLists[b.list_id] || '').toLowerCase();
          break;
        case 'status':
          const statusOrder = { 'pending': 1, 'in progress': 2, 'complete': 3 };
          aValue = statusOrder[a.status] || 999;
          bValue = statusOrder[b.status] || 999;
          break;
        case 'priority':
          const priorityOrder = { 'high': 1, 'med': 2, 'low': 3 };
          aValue = priorityOrder[a.priority] || 999;
          bValue = priorityOrder[b.priority] || 999;
          break;
        case 'due_date':
          aValue = a.due_date ? new Date(a.due_date).getTime() : 0;
          bValue = b.due_date ? new Date(b.due_date).getTime() : 0;
          break;
        default:
          return 0;
      }

      if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    setFilteredTasks(filtered);
  }

  function handleSort(field) {
    if (sortField === field) {
      // Toggle direction if clicking the same field
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // New field, default to ascending
      setSortField(field);
      setSortDirection('asc');
    }
  }

  function getSortIndicator(field) {
    if (sortField !== field) return ' ⇅';
    return sortDirection === 'asc' ? ' ▲' : ' ▼';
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

  function handlePriorityFilterChange(e) {
    setSelectedPriority(e.target.value);
  }

  function handleStatusFilterChange(e) {
    setSelectedStatus(e.target.value);
  }

  function handleDueDateFromChange(e) {
    setDueDateFrom(e.target.value);
  }

  function handleDueDateToChange(e) {
    setDueDateTo(e.target.value);
  }

  function clearFilters() {
    setSelectedListId('');
    setSelectedTagId('');
    setSelectedPriority('');
    setSelectedStatus('');
    setDueDateFrom('');
    setDueDateTo('');
  }

  const hasActiveFilters = selectedListId || selectedTagId || selectedPriority || selectedStatus || dueDateFrom || dueDateTo;
  const displayTasks = filteredTasks.length > 0 || hasActiveFilters ? filteredTasks : tasks;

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
        {/* <button onClick={() => viewSetter("users")} className="primary-btn">
          Account Page
        </button> */}
      </div>

      <h2>Your Tasks</h2>

      {/* Filter Section */}
      <div className="filter-section">
        <div className="filter-group">
          <label htmlFor="listFilter">Task List:</label>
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
          <label htmlFor="tagFilter">Tag:</label>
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

        <div className="filter-group">
          <label htmlFor="priorityFilter">Priority:</label>
          <select 
            id="priorityFilter" 
            value={selectedPriority}
            onChange={handlePriorityFilterChange}
            className="filter-select"
          >
            <option value="">All Priorities</option>
            <option value="low">Low</option>
            <option value="med">Medium</option>
            <option value="high">High</option>
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="statusFilter">Status:</label>
          <select 
            id="statusFilter" 
            value={selectedStatus}
            onChange={handleStatusFilterChange}
            className="filter-select"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="in progress">In Progress</option>
            <option value="complete">Complete</option>
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="dueDateFrom">Due Date From:</label>
          <input 
            type="date" 
            id="dueDateFrom" 
            value={dueDateFrom}
            onChange={handleDueDateFromChange}
            className="filter-input"
          />
        </div>

        <div className="filter-group">
          <label htmlFor="dueDateTo">Due Date To:</label>
          <input 
            type="date" 
            id="dueDateTo" 
            value={dueDateTo}
            onChange={handleDueDateToChange}
            className="filter-input"
          />
        </div>

        {hasActiveFilters && (
          <button onClick={clearFilters} className="clear-filters-btn">
            Clear All Filters
          </button>
        )}
      </div>
      
      {loading && <div className="loading">Loading tasks...</div>}
      {error && <div className="message error">Failed to load tasks: {error}</div>}
      
      {!loading && !error && displayTasks.length === 0 && (
        <div className="no-tasks">
          {hasActiveFilters
            ? 'No tasks match the selected filters.' 
            : 'No tasks found.'}
        </div>
      )}
      
      {!loading && !error && displayTasks.length > 0 && (
        <div className="tasks-table">
          <table>
            <thead>
              <tr>
                <th onClick={() => handleSort('id')} className="sortable-header">
                  ID{getSortIndicator('id')}
                </th>
                <th onClick={() => handleSort('title')} className="sortable-header">
                  Title{getSortIndicator('title')}
                </th>
                <th onClick={() => handleSort('list')} className="sortable-header">
                  Task List{getSortIndicator('list')}
                </th>
                <th onClick={() => handleSort('status')} className="sortable-header">
                  Status{getSortIndicator('status')}
                </th>
                <th onClick={() => handleSort('priority')} className="sortable-header">
                  Priority{getSortIndicator('priority')}
                </th>
                <th onClick={() => handleSort('due_date')} className="sortable-header">
                  Due Date{getSortIndicator('due_date')}
                </th>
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
                  <td>
                    <span className={`status-badge status-${task.status ? task.status.replace(' ', '-') : 'none'}`}>
                      {task.status || 'N/A'}
                    </span>
                  </td>
                  <td>
                    <span className={`priority-badge priority-${task.priority || 'none'}`}>
                      {task.priority || 'N/A'}
                    </span>
                  </td>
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