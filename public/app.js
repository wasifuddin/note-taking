const API_URL = 'http://localhost:3000/api';

let currentUser = null;
let authToken = null;

document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    loadNotes();
    
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                searchNotes();
            }
        });
    }
    
    const subjectFilter = document.getElementById('subjectFilter');
    if (subjectFilter) {
        subjectFilter.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                searchNotes();
            }
        });
    }

    const fileInput = document.getElementById('uploadFile');
    if (fileInput) {
        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            updateFileDisplay(file);
        });

        const uploadArea = document.getElementById('fileUploadArea');
        if (uploadArea) {
            uploadArea.addEventListener('dragover', (e) => {
                e.preventDefault();
                uploadArea.classList.add('dragover');
            });

            uploadArea.addEventListener('dragleave', () => {
                uploadArea.classList.remove('dragover');
            });

            uploadArea.addEventListener('drop', (e) => {
                e.preventDefault();
                uploadArea.classList.remove('dragover');
                const files = e.dataTransfer.files;
                if (files.length > 0) {
                    fileInput.files = files;
                    updateFileDisplay(files[0]);
                }
            });
        }
    }
});

async function checkAuth() {
    const token = localStorage.getItem('token');
    if (token) {
        authToken = token;
        try {
            const response = await fetch(`${API_URL}/auth/me`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            if (response.ok) {
                const data = await response.json();
                currentUser = data.user;
                updateUI();
            } else {
                localStorage.removeItem('token');
                authToken = null;
            }
        } catch (error) {
            console.error('Auth check failed:', error);
        }
    }
    updateUI();
}

function updateUI() {
    const authLinks = document.getElementById('authLinks');
    const userLinks = document.getElementById('userLinks');
    const adminLink = document.getElementById('adminLink');

    if (currentUser) {
        authLinks.style.display = 'none';
        userLinks.style.display = 'inline';
        if (currentUser.role === 'admin') {
            adminLink.style.display = 'inline';
        }
    } else {
        authLinks.style.display = 'inline';
        userLinks.style.display = 'none';
        adminLink.style.display = 'none';
    }
}

function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(pageId).classList.add('active');

    if (pageId === 'home' || pageId === 'search') {
        loadNotes();
    } else if (pageId === 'myNotes') {
        loadMyNotes();
    } else if (pageId === 'profile') {
        loadProfile();
    } else if (pageId === 'admin') {
        loadAdminDashboard();
    }
}

async function handleLogin(event) {
    event.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('token', data.token);
            authToken = data.token;
            currentUser = data.user;
            updateUI();
            showMessage('Login successful!', 'success');
            showPage('home');
            document.getElementById('loginForm').reset();
        } else {
            showMessage(data.message || 'Login failed', 'error');
        }
    } catch (error) {
        showMessage('Network error. Please try again.', 'error');
    }
}

async function handleRegister(event) {
    event.preventDefault();
    const username = document.getElementById('registerUsername').value;
    const fullName = document.getElementById('registerFullName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;

    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, fullName, email, password })
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('token', data.token);
            authToken = data.token;
            currentUser = data.user;
            updateUI();
            showMessage('Registration successful!', 'success');
            showPage('home');
            document.getElementById('registerForm').reset();
        } else {
            showMessage(data.message || 'Registration failed', 'error');
        }
    } catch (error) {
        showMessage('Network error. Please try again.', 'error');
    }
}

function logout() {
    localStorage.removeItem('token');
    authToken = null;
    currentUser = null;
    updateUI();
    showPage('home');
    showMessage('Logged out successfully', 'success');
}

async function loadNotes() {
    try {
        const response = await fetch(`${API_URL}/notes`);
        const data = await response.json();

        if (response.ok) {
            displayNotes(data.notes || []);
        }
    } catch (error) {
        console.error('Failed to load notes:', error);
    }
}

async function searchNotes() {
    const search = document.getElementById('searchInput').value.trim();
    const subject = document.getElementById('subjectFilter').value.trim();

    if (!search && !subject) {
        showMessage('Please enter a search term or select a subject filter', 'error');
        return;
    }

    try {
        const params = new URLSearchParams();
        if (search) params.append('search', search);
        if (subject) params.append('subject', subject);

        const response = await fetch(`${API_URL}/notes?${params}`);
        const data = await response.json();

        if (response.ok) {
            displayNotes(data.notes || [], 'searchResults');
            if (data.notes && data.notes.length > 0) {
                showMessage(`Found ${data.notes.length} note(s)`, 'success');
            }
        }
    } catch (error) {
        console.error('Search failed:', error);
        showMessage('Search failed. Please try again.', 'error');
    }
}

function clearSearch() {
    document.getElementById('searchInput').value = '';
    document.getElementById('subjectFilter').value = '';
    document.getElementById('searchResults').innerHTML = '';
    document.querySelectorAll('.filter-chip').forEach(chip => chip.classList.remove('active'));
}

function applyQuickFilter(subject) {
    document.getElementById('subjectFilter').value = subject;
    document.querySelectorAll('.filter-chip').forEach(chip => chip.classList.remove('active'));
    event.target.classList.add('active');
    searchNotes();
}

function displayNotes(notes, containerId = 'notesList') {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (notes.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <h3>No Notes Found</h3>
                <p>Be the first to upload a note!</p>
            </div>
        `;
        return;
    }

    container.innerHTML = notes.map(note => `
        <div class="note-card">
            <div class="note-card-header">
                <div class="note-title-wrapper">
                    <h3>${escapeHtml(note.title)}</h3>
                </div>
                <div class="note-meta">
                    <span class="note-meta-item">
                        <span class="meta-label">Subject:</span>
                        <span class="meta-value">${escapeHtml(note.subject)}</span>
                    </span>
                    <span class="note-meta-item">
                        <span class="meta-label">Uploaded by:</span>
                        <span class="meta-value">${escapeHtml(note.uploaderName)}</span>
                    </span>
                    <span class="note-meta-item">
                        <span class="meta-label">Downloads:</span>
                        <span class="meta-value">${note.downloadCount}</span>
                    </span>
                </div>
            </div>
            <div class="note-card-body">
                ${note.description ? `<div class="note-description">${escapeHtml(note.description)}</div>` : '<div class="note-description empty">No description provided</div>'}
                ${note.tags && note.tags.length > 0 ? `
                    <div class="note-tags">
                        ${note.tags.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}
                    </div>
                ` : ''}
            </div>
            <div class="note-card-footer">
                <div class="note-actions">
                    <a href="${API_URL}/notes/${note._id}/download" class="btn btn-primary btn-small" download>
                        <span>Download</span>
                    </a>
                    ${currentUser && (currentUser.id === note.uploadedBy?._id || currentUser.role === 'admin') ? `
                        <button onclick="deleteNote('${note._id}')" class="btn btn-danger btn-small">
                            <span>Delete</span>
                        </button>
                    ` : ''}
                </div>
            </div>
        </div>
    `).join('');
}

async function loadMyNotes() {
    if (!authToken) {
        showMessage('Please login to view your notes', 'error');
        showPage('login');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/notes/user/my-notes`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        const data = await response.json();

        if (response.ok) {
            displayNotes(data, 'myNotesList');
        }
    } catch (error) {
        console.error('Failed to load my notes:', error);
    }
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

function updateFileDisplay(file) {
    if (file) {
        document.getElementById('fileName').textContent = file.name;
        document.getElementById('fileSize').textContent = formatFileSize(file.size);
        document.getElementById('fileSelected').style.display = 'flex';
        document.getElementById('fileUploadArea').style.display = 'none';
    } else {
        document.getElementById('fileSelected').style.display = 'none';
        document.getElementById('fileUploadArea').style.display = 'block';
    }
}

function removeSelectedFile() {
    document.getElementById('uploadFile').value = '';
    updateFileDisplay(null);
}

document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    loadNotes();
    
    const fileInput = document.getElementById('uploadFile');
    if (fileInput) {
        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            updateFileDisplay(file);
        });

        const uploadArea = document.getElementById('fileUploadArea');
        if (uploadArea) {
            uploadArea.addEventListener('dragover', (e) => {
                e.preventDefault();
                uploadArea.classList.add('dragover');
            });

            uploadArea.addEventListener('dragleave', () => {
                uploadArea.classList.remove('dragover');
            });

            uploadArea.addEventListener('drop', (e) => {
                e.preventDefault();
                uploadArea.classList.remove('dragover');
                const files = e.dataTransfer.files;
                if (files.length > 0) {
                    fileInput.files = files;
                    updateFileDisplay(files[0]);
                }
            });
        }
    }
    
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                searchNotes();
            }
        });
    }
    
    const subjectFilter = document.getElementById('subjectFilter');
    if (subjectFilter) {
        subjectFilter.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                searchNotes();
            }
        });
    }
});

async function handleUpload(event) {
    event.preventDefault();
    
    if (!authToken) {
        showMessage('Please login to upload notes', 'error');
        showPage('login');
        return;
    }

    const fileInput = document.getElementById('uploadFile');
    const file = fileInput.files[0];
    
    if (!file) {
        showMessage('Please select a file to upload', 'error');
        return;
    }

    const submitBtn = document.getElementById('uploadSubmitBtn');
    const btnText = document.getElementById('uploadBtnText');
    const progressDiv = document.getElementById('uploadProgress');
    const progressFill = document.getElementById('progressFill');
    const progressText = document.getElementById('progressText');

    submitBtn.disabled = true;
    btnText.textContent = 'Uploading...';
    progressDiv.classList.add('active');
    progressFill.style.width = '0%';

    const formData = new FormData();
    formData.append('title', document.getElementById('uploadTitle').value);
    formData.append('subject', document.getElementById('uploadSubject').value);
    formData.append('description', document.getElementById('uploadDescription').value);
    formData.append('tags', document.getElementById('uploadTags').value);
    formData.append('file', file);

    try {
        const xhr = new XMLHttpRequest();

        xhr.upload.addEventListener('progress', (e) => {
            if (e.lengthComputable) {
                const percentComplete = (e.loaded / e.total) * 100;
                progressFill.style.width = percentComplete + '%';
                progressText.textContent = `Uploading... ${Math.round(percentComplete)}%`;
            }
        });

        xhr.addEventListener('load', () => {
            if (xhr.status === 201) {
                const data = JSON.parse(xhr.responseText);
                progressFill.style.width = '100%';
                progressText.textContent = 'Upload complete!';
                showMessage('Note uploaded successfully!', 'success');
                document.getElementById('uploadForm').reset();
                updateFileDisplay(null);
                setTimeout(() => {
                    loadNotes();
                    showPage('home');
                }, 1500);
            } else {
                const data = JSON.parse(xhr.responseText);
                showMessage(data.message || 'Upload failed', 'error');
            }
            submitBtn.disabled = false;
            btnText.textContent = 'Upload Note';
            progressDiv.classList.remove('active');
        });

        xhr.addEventListener('error', () => {
            showMessage('Network error. Please try again.', 'error');
            submitBtn.disabled = false;
            btnText.textContent = 'Upload Note';
            progressDiv.classList.remove('active');
        });

        xhr.open('POST', `${API_URL}/notes/upload`);
        xhr.setRequestHeader('Authorization', `Bearer ${authToken}`);
        xhr.send(formData);

    } catch (error) {
        showMessage('Network error. Please try again.', 'error');
        submitBtn.disabled = false;
        btnText.textContent = 'Upload Note';
        progressDiv.classList.remove('active');
    }
}

async function deleteNote(noteId) {
    if (!confirm('Are you sure you want to delete this note?')) return;

    if (!authToken) {
        showMessage('Please login', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/notes/${noteId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('Note deleted successfully', 'success');
            loadNotes();
            loadMyNotes();
        } else {
            showMessage(data.message || 'Delete failed', 'error');
        }
    } catch (error) {
        showMessage('Network error. Please try again.', 'error');
    }
}

async function loadProfile() {
    if (!authToken) {
        showMessage('Please login', 'error');
        showPage('login');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/user/profile`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        const data = await response.json();

        if (response.ok) {
            document.getElementById('profileUsername').value = data.user.username;
            document.getElementById('profileEmail').value = data.user.email;
            document.getElementById('profileFullName').value = data.user.profile?.fullName || '';
            document.getElementById('profileBio').value = data.user.profile?.bio || '';
            document.getElementById('notesCount').textContent = data.stats.notesUploaded;
            document.getElementById('downloadsCount').textContent = data.stats.totalDownloads;
        }
    } catch (error) {
        console.error('Failed to load profile:', error);
    }
}

async function updateProfile() {
    if (!authToken) return;

    const fullName = document.getElementById('profileFullName').value;
    const bio = document.getElementById('profileBio').value;

    try {
        const response = await fetch(`${API_URL}/user/profile`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ fullName, bio })
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('Profile updated successfully!', 'success');
        } else {
            showMessage(data.message || 'Update failed', 'error');
        }
    } catch (error) {
        showMessage('Network error. Please try again.', 'error');
    }
}

async function changePassword() {
    if (!authToken) return;

    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;

    if (!currentPassword || !newPassword) {
        showMessage('Please fill all fields', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/user/change-password`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ currentPassword, newPassword })
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('Password changed successfully!', 'success');
            document.getElementById('currentPassword').value = '';
            document.getElementById('newPassword').value = '';
        } else {
            showMessage(data.message || 'Password change failed', 'error');
        }
    } catch (error) {
        showMessage('Network error. Please try again.', 'error');
    }
}

function showAdminTab(tab) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.admin-tab-content').forEach(content => content.classList.remove('active'));
    
    event.target.classList.add('active');
    document.getElementById(`admin${tab.charAt(0).toUpperCase() + tab.slice(1)}`).classList.add('active');

    if (tab === 'users') {
        loadAdminUsers();
    } else {
        loadAdminNotes();
    }
}

async function loadAdminDashboard() {
    if (!authToken || currentUser?.role !== 'admin') {
        showMessage('Admin access required', 'error');
        showPage('home');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/admin/stats`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        const data = await response.json();

        if (response.ok) {
            document.getElementById('adminTotalUsers').textContent = data.totalUsers;
            document.getElementById('adminTotalNotes').textContent = data.totalNotes;
            document.getElementById('adminTotalDownloads').textContent = data.totalDownloads;
        }

        loadAdminUsers();
    } catch (error) {
        console.error('Failed to load admin dashboard:', error);
    }
}

async function loadAdminUsers() {
    if (!authToken) return;

    try {
        const response = await fetch(`${API_URL}/admin/users`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        const data = await response.json();

        if (response.ok) {
            const container = document.getElementById('usersList');
            container.innerHTML = data.map(user => `
                <div class="user-item">
                    <div class="user-info">
                        <h4>${escapeHtml(user.username)}</h4>
                        <p>${escapeHtml(user.email)} | Role: ${user.role} | Joined: ${new Date(user.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div class="user-actions">
                        <button onclick="changeUserRole('${user._id}', '${user.role === 'admin' ? 'student' : 'admin'}')" class="btn btn-primary btn-small">
                            Make ${user.role === 'admin' ? 'Student' : 'Admin'}
                        </button>
                        <button onclick="deleteUser('${user._id}')" class="btn btn-danger btn-small">Delete</button>
                    </div>
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Failed to load users:', error);
    }
}

async function loadAdminNotes() {
    if (!authToken) return;

    try {
        const response = await fetch(`${API_URL}/admin/notes`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        const data = await response.json();

        if (response.ok) {
            displayNotes(data, 'adminNotesList');
        }
    } catch (error) {
        console.error('Failed to load admin notes:', error);
    }
}

async function changeUserRole(userId, newRole) {
    if (!authToken) return;

    try {
        const response = await fetch(`${API_URL}/admin/users/${userId}/role`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ role: newRole })
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('User role updated successfully', 'success');
            loadAdminUsers();
        } else {
            showMessage(data.message || 'Failed to update role', 'error');
        }
    } catch (error) {
        showMessage('Network error. Please try again.', 'error');
    }
}

async function deleteUser(userId) {
    if (!confirm('Are you sure you want to delete this user? All their notes will also be deleted.')) return;

    if (!authToken) return;

    try {
        const response = await fetch(`${API_URL}/admin/users/${userId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('User deleted successfully', 'success');
            loadAdminUsers();
            loadAdminDashboard();
        } else {
            showMessage(data.message || 'Delete failed', 'error');
        }
    } catch (error) {
        showMessage('Network error. Please try again.', 'error');
    }
}

function showMessage(message, type) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = message;
    
    const activePage = document.querySelector('.page.active');
    const container = activePage.querySelector('.container');
    
    container.insertBefore(messageDiv, container.firstChild);
    
    setTimeout(() => {
        messageDiv.remove();
    }, 5000);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

