import { useState, useEffect } from 'react';
import '../styles/TaskManager.css';

function TaskManager({ onNavigateToAddTask, onNavigateToViewEdit, viewSetter }) {

  return (
    <div className="task-container">
      <h1>Task Manager</h1>
      <button onClick={onNavigateToAddTask} className="primary-btn">
        Add Task
      </button>
      <button onClick={onNavigateToViewEdit} className="primary-btn">
        Task View/Edit
      </button>
      <button onClick={() => viewSetter("users")} className="primary-btn">
        Account Page
      </button>
    </div>
  );
}

export default TaskManager;