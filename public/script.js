document.addEventListener('DOMContentLoaded', function() {
    const addTaskBtn = document.getElementById('addTaskBtn');
    const tasksContainer = document.getElementById('tasksContainer');

    // Navigate to add task page
    addTaskBtn.addEventListener('click', function() {
        window.location.href = 'add-task.html';
    });

    // Load tasks on page load
    loadTasks();

    async function loadTasks() {
        try {
            const response = await fetch('http://localhost:5000/tasks');
            if (!response.ok) {
                throw new Error('Failed to fetch tasks');
            }
            
            const tasks = await response.json();
            
            if (tasks.length === 0) {
                tasksContainer.innerHTML = '<div class="no-tasks">No tasks yet. Click "Add Task" to create one!</div>';
                return;
            }
            
            tasksContainer.innerHTML = tasks.map(task => `
                <div class="task-item">
                    <h3>${escapeHtml(task.title)}</h3>
                    <p><strong>Description:</strong> ${escapeHtml(task.description || 'N/A')}</p>
                    <p><strong>Status:</strong> ${escapeHtml(task.status || 'N/A')}</p>
                    <p><strong>Priority:</strong> ${escapeHtml(task.priority || 'N/A')}</p>
                    <p><strong>Created by:</strong> ${escapeHtml(task.created_by || 'N/A')}</p>
                    ${task.assigned_to ? `<p><strong>Assigned to:</strong> ${escapeHtml(task.assigned_to)}</p>` : ''}
                    ${task.due_date ? `<p><strong>Due:</strong> ${new Date(task.due_date).toLocaleDateString()}</p>` : ''}
                </div>
            `).join('');
        } catch (error) {
            console.error('Error loading tasks:', error);
            tasksContainer.innerHTML = '<div class="message error">Failed to load tasks. Please try again later.</div>';
        }
    }

    function escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
});