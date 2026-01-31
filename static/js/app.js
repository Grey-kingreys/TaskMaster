// ========================================
// Variables globales et initialisation
// ========================================

// Stocker l'ID de la tâche en cours de modification/suppression
let currentTaskId = null;

// Filtre actuel (all, pending, completed)
let currentFilter = 'all';

// ========================================
// Initialisation au chargement de la page
// ========================================
document.addEventListener('DOMContentLoaded', function () {
    console.log('Application TaskMaster initialisée');

    // Charger toutes les tâches au démarrage
    loadTasks();

    // Attacher les écouteurs d'événements
    attachEventListeners();
});

// ========================================
// Fonction pour attacher tous les écouteurs d'événements
// ========================================
function attachEventListeners() {
    // Formulaire de création de tâche
    const createForm = document.getElementById('create-form');
    createForm.addEventListener('submit', handleCreateTask);

    // Boutons de filtrage
    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach(btn => {
        btn.addEventListener('click', function () {
            // Retirer la classe active de tous les boutons
            filterButtons.forEach(b => b.classList.remove('active'));
            // Ajouter la classe active au bouton cliqué
            this.classList.add('active');

            // Mettre à jour le filtre et recharger les tâches
            currentFilter = this.dataset.filter;
            loadTasks();
        });
    });

    // Modal de suppression
    document.getElementById('cancel-delete').addEventListener('click', closeDeleteModal);
    document.getElementById('confirm-delete').addEventListener('click', handleDeleteTask);

    // Modal de modification
    document.getElementById('cancel-edit').addEventListener('click', closeEditModal);
    document.getElementById('edit-form').addEventListener('submit', handleUpdateTask);
}

// ========================================
// Fonction pour charger toutes les tâches depuis l'API
// ========================================
async function loadTasks() {
    try {
        // Requête GET vers l'API pour récupérer toutes les tâches
        const response = await fetch('/api/tasks');

        if (!response.ok) {
            throw new Error('Erreur lors du chargement des tâches');
        }

        const tasks = await response.json();

        // Afficher les tâches dans l'interface
        displayTasks(tasks);

        // Mettre à jour les statistiques
        updateStats(tasks);

    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors du chargement des tâches', 'error');
    }
}

// ========================================
// Fonction pour afficher les tâches dans l'interface
// ========================================
function displayTasks(tasks) {
    const container = document.getElementById('tasks-container');
    const emptyState = document.getElementById('empty-state');

    // Filtrer les tâches selon le filtre actuel
    let filteredTasks = tasks;
    if (currentFilter === 'pending') {
        filteredTasks = tasks.filter(task => task.Status === 'En cours');
    } else if (currentFilter === 'completed') {
        filteredTasks = tasks.filter(task => task.Status === 'Terminée');
    }

    // Si aucune tâche, afficher le message vide
    if (filteredTasks.length === 0) {
        container.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }

    // Cacher le message vide
    emptyState.classList.add('hidden');

    // Créer le HTML pour chaque tâche
    container.innerHTML = filteredTasks.map(task => createTaskHTML(task)).join('');

    // Attacher les événements aux boutons de chaque tâche
    attachTaskEventListeners();
}

// ========================================
// Fonction pour créer le HTML d'une tâche
// ========================================
function createTaskHTML(task) {
    const isCompleted = task.Status === 'Terminée';
    const statusClass = isCompleted ? 'status-completed' : 'status-pending';
    const completedClass = isCompleted ? 'completed' : '';

    return `
        <div class="task-card ${completedClass}" data-task-id="${task.ID}">
            <input 
                type="checkbox" 
                class="task-checkbox" 
                ${isCompleted ? 'checked' : ''}
                data-task-id="${task.ID}"
            >
            <div class="task-content">
                <div class="task-text">${escapeHtml(task.Task)}</div>
                <div class="task-meta">
                    <span class="task-id">ID: ${task.ID}</span>
                    <span class="task-date">
                        <i class="far fa-calendar"></i> ${task.Created || 'N/A'}
                    </span>
                    <span class="task-status ${statusClass}">${task.Status}</span>
                </div>
            </div>
            <div class="task-actions">
                <button class="action-btn edit-btn" data-task-id="${task.ID}" data-task-text="${escapeHtml(task.Task)}">
                    <i class="fas fa-edit"></i> Modifier
                </button>
                <button class="action-btn delete-btn" data-task-id="${task.ID}">
                    <i class="fas fa-trash"></i> Supprimer
                </button>
            </div>
        </div>
    `;
}

// ========================================
// Fonction pour échapper le HTML (sécurité XSS)
// ========================================
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ========================================
// Fonction pour attacher les événements aux tâches
// ========================================
function attachTaskEventListeners() {
    // Checkboxes pour changer le statut
    document.querySelectorAll('.task-checkbox').forEach(checkbox => {
        checkbox.addEventListener('change', function () {
            const taskId = parseInt(this.dataset.taskId);
            toggleTaskStatus(taskId);
        });
    });

    // Boutons de modification
    document.querySelectorAll('.edit-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            const taskId = parseInt(this.dataset.taskId);
            const taskText = this.dataset.taskText;
            openEditModal(taskId, taskText);
        });
    });

    // Boutons de suppression
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            const taskId = parseInt(this.dataset.taskId);
            openDeleteModal(taskId);
        });
    });
}

// ========================================
// Fonction pour créer une nouvelle tâche
// ========================================
async function handleCreateTask(event) {
    event.preventDefault(); // Empêcher le rechargement de la page

    const input = document.getElementById('task-input');
    const taskText = input.value.trim();

    // Validation
    if (!taskText) {
        showNotification('Veuillez entrer une tâche', 'error');
        return;
    }

    try {
        // Requête POST vers l'API
        const response = await fetch('/api/tasks', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ task: taskText })
        });

        if (!response.ok) {
            throw new Error('Erreur lors de la création de la tâche');
        }

        const newTask = await response.json();

        // Réinitialiser le formulaire
        input.value = '';

        // Recharger les tâches
        await loadTasks();

        // Afficher une notification de succès
        showNotification('Tâche créée avec succès', 'success');

    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la création de la tâche', 'error');
    }
}

// ========================================
// Fonction pour changer le statut d'une tâche
// ========================================
async function toggleTaskStatus(taskId) {
    try {
        // Requête PATCH vers l'API
        const response = await fetch(`/api/tasks/${taskId}/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Erreur lors de la mise à jour du statut');
        }

        // Recharger les tâches
        await loadTasks();

        showNotification('Statut mis à jour', 'success');

    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la mise à jour', 'error');
        // Recharger pour rétablir l'état correct
        loadTasks();
    }
}

// ========================================
// Fonctions pour la modal de modification
// ========================================
function openEditModal(taskId, taskText) {
    currentTaskId = taskId;

    const modal = document.getElementById('edit-modal');
    const input = document.getElementById('edit-input');

    // Remplir l'input avec le texte actuel
    input.value = taskText;

    // Afficher la modal
    modal.classList.add('active');

    // Focus sur l'input
    input.focus();
}

function closeEditModal() {
    const modal = document.getElementById('edit-modal');
    modal.classList.remove('active');
    currentTaskId = null;
}

async function handleUpdateTask(event) {
    event.preventDefault();

    const input = document.getElementById('edit-input');
    const newText = input.value.trim();

    // Validation
    if (!newText) {
        showNotification('Le texte ne peut pas être vide', 'error');
        return;
    }

    try {
        // Requête PUT vers l'API
        const response = await fetch(`/api/tasks/${currentTaskId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ task: newText })
        });

        if (!response.ok) {
            throw new Error('Erreur lors de la mise à jour');
        }

        // Fermer la modal
        closeEditModal();

        // Recharger les tâches
        await loadTasks();

        showNotification('Tâche mise à jour avec succès', 'success');

    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la mise à jour', 'error');
    }
}

// ========================================
// Fonctions pour la modal de suppression
// ========================================
function openDeleteModal(taskId) {
    currentTaskId = taskId;

    const modal = document.getElementById('delete-modal');
    modal.classList.add('active');
}

function closeDeleteModal() {
    const modal = document.getElementById('delete-modal');
    modal.classList.remove('active');
    currentTaskId = null;
}

async function handleDeleteTask() {
    try {
        // Requête DELETE vers l'API
        const response = await fetch(`/api/tasks/${currentTaskId}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            throw new Error('Erreur lors de la suppression');
        }

        // Fermer la modal
        closeDeleteModal();

        // Recharger les tâches
        await loadTasks();

        showNotification('Tâche supprimée avec succès', 'success');

    } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la suppression', 'error');
    }
}

// ========================================
// Fonction pour mettre à jour les statistiques
// ========================================
function updateStats(tasks) {
    const total = tasks.length;
    const pending = tasks.filter(task => task.Status === 'En cours').length;
    const completed = tasks.filter(task => task.Status === 'Terminée').length;

    document.getElementById('total-tasks').textContent = total;
    document.getElementById('pending-tasks').textContent = pending;
    document.getElementById('completed-tasks').textContent = completed;
}

// ========================================
// Fonction pour afficher les notifications
// ========================================
function showNotification(message, type = 'success') {
    const notification = document.getElementById('notification');

    // Définir le message et le type
    notification.textContent = message;
    notification.className = `notification ${type}`;

    // Afficher la notification
    notification.classList.add('show');

    // Masquer automatiquement après 3 secondes
    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}

// ========================================
// Fermer les modals en cliquant à l'extérieur
// ========================================
document.addEventListener('click', function (event) {
    // Modal de suppression
    const deleteModal = document.getElementById('delete-modal');
    if (event.target === deleteModal) {
        closeDeleteModal();
    }

    // Modal de modification
    const editModal = document.getElementById('edit-modal');
    if (event.target === editModal) {
        closeEditModal();
    }
});

// ========================================
// Gestion de la touche Escape pour fermer les modals
// ========================================
document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
        closeDeleteModal();
        closeEditModal();
    }
});