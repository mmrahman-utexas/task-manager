document.addEventListener('DOMContentLoaded', function() {
    const addTaskForm = document.getElementById('addTaskForm');
    const createTaskBtn = document.getElementById('createTaskBtn');
    const cancelBtn = document.getElementById('cancelBtn');
    const messageDiv = document.getElementById('message');

    // Cancel button - go back to main page
    cancelBtn.addEventListener('click', function() {
        window.location.href = 'index.html';
    });

    function showMessage(text, type = 'error') {
        messageDiv.textContent = text;
        messageDiv.className = 'message ' + (type === 'success' ? 'success' : 'error');
        messageDiv.style.display = 'block';
        if (type === 'success') messageDiv.style.color = '';
        else messageDiv.style.color = '';
    }

    // Handle form submission
    addTaskForm.addEventListener('submit', async function(e) {
        e.preventDefault();

        // Disable button and show loading state
        createTaskBtn.disabled = true;
        const originalText = createTaskBtn.textContent;
        createTaskBtn.textContent = 'Creating...';
        messageDiv.style.display = 'none';
        messageDiv.textContent = '';

        // Collect all form fields expected by the API
        const title = document.getElementById('title').value.trim();
        const description = document.getElementById('description').value.trim() || null;
        const list_id_raw = document.getElementById('list_id').value;
        const created_by = document.getElementById('created_by').value.trim();
        const assigned_to = document.getElementById('assigned_to').value.trim() || null;
        const priority = document.getElementById('priority').value || null;
        const status = document.getElementById('status').value || null;
        const due_date_raw = document.getElementById('due_date').value || null;

        const list_id = list_id_raw ? parseInt(list_id_raw, 10) : null;
        const due_date = due_date_raw ? new Date(due_date_raw).toISOString() : null;

        const formData = {
            title: title,
            description: description,
            list_id: list_id,
            created_by: created_by,
            assigned_to: assigned_to,
            priority: priority,
            status: status,
            due_date: due_date,
        };

        try {
            const resp = await fetch('/tasks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });

            if (resp.ok) {
                showMessage('Task created successfully!', 'success');
                // Reset and redirect after short delay
                addTaskForm.reset();
                setTimeout(() => window.location.href = 'index.html', 10);
                return;
            }

            // Try to parse error details (FastAPI returns structured 422/400 JSON)
            let errBody;
            try { errBody = await resp.json(); } catch (err) { errBody = null; }

            if (errBody && errBody.detail) {
                // If validation errors (list), stringify useful bits
                if (Array.isArray(errBody.detail)) {
                    const messages = errBody.detail.map(d => {
                        if (typeof d === 'string') return d;
                        if (d.loc && d.msg) return `${d.loc.join('.')}: ${d.msg}`;
                        if (d.msg) return d.msg;
                        return JSON.stringify(d);
                    });
                    showMessage('Error: ' + messages.join(' / '), 'error');
                } else if (typeof errBody.detail === 'string') {
                    showMessage('Error: ' + errBody.detail, 'error');
                } else {
                    showMessage('Error: ' + JSON.stringify(errBody.detail), 'error');
                }
            } else {
                showMessage(`Error: ${resp.status} ${resp.statusText}`, 'error');
            }
        } catch (networkErr) {
            showMessage('Network error: ' + (networkErr.message || networkErr), 'error');
        } finally {
            // Restore button state
            createTaskBtn.disabled = false;
            createTaskBtn.textContent = originalText || 'Create Task';
        }
    });
});