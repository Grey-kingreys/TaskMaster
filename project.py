"""
TaskMaster - Application Web de Gestion de Tâches
Application Flask avec opérations CRUD complètes
"""

from flask import Flask, render_template, request, jsonify, redirect, url_for
from datetime import datetime

# Initialisation de l'application Flask
app = Flask(__name__)

# Base de données en mémoire (liste de dictionnaires)
# En production, utilisez une vraie base de données (SQLite, PostgreSQL, etc.)
database = []
task_counter = 0


@app.route('/')
def index():
    """
    Route principale - Affiche la page d'accueil avec toutes les tâches
    """
    return render_template('index.html', tasks=database)


@app.route('/api/tasks', methods=['GET'])
def get_tasks():
    """
    API GET - Récupère toutes les tâches au format JSON
    Utilisé pour les mises à jour dynamiques sans rechargement de page
    """
    return jsonify(database)


@app.route('/api/tasks', methods=['POST'])
def create_task():
    """
    API POST - Crée une nouvelle tâche
    Attend un JSON avec le champ 'task'
    Retourne la tâche créée avec son ID
    """
    global task_counter
    
    # Récupération des données JSON de la requête
    data = request.get_json()
    
    # Validation: vérifier que le champ 'task' existe et n'est pas vide
    if not data or 'task' not in data or not data['task'].strip():
        return jsonify({'error': 'Le champ task est requis'}), 400
    
    # Incrémentation du compteur pour générer un ID unique
    task_counter += 1
    
    # Création de la nouvelle tâche
    new_task = {
        'ID': task_counter,
        'Task': data['task'].strip(),
        'Created': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
        'Status': 'En cours'  # Statut par défaut
    }
    
    # Ajout de la tâche à la base de données
    database.append(new_task)
    
    # Retour de la tâche créée avec code HTTP 201 (Created)
    return jsonify(new_task), 201


@app.route('/api/tasks/<int:task_id>', methods=['PUT'])
def update_task(task_id):
    """
    API PUT - Met à jour une tâche existante
    :param task_id: ID de la tâche à modifier
    Attend un JSON avec le champ 'task'
    """
    # Récupération des données JSON
    data = request.get_json()
    
    # Validation des données
    if not data or 'task' not in data or not data['task'].strip():
        return jsonify({'error': 'Le champ task est requis'}), 400
    
    # Recherche de la tâche dans la base de données
    for task in database:
        if task['ID'] == task_id:
            # Mise à jour de la tâche
            task['Task'] = data['task'].strip()
            
            # Mise à jour du statut si fourni
            if 'status' in data:
                task['Status'] = data['status']
            
            # Retour de la tâche mise à jour
            return jsonify(task)
    
    # Si la tâche n'est pas trouvée, retour erreur 404
    return jsonify({'error': 'Tâche non trouvée'}), 404


@app.route('/api/tasks/<int:task_id>', methods=['DELETE'])
def delete_task(task_id):
    """
    API DELETE - Supprime une tâche
    :param task_id: ID de la tâche à supprimer
    """
    global database
    
    # Recherche et suppression de la tâche
    for i, task in enumerate(database):
        if task['ID'] == task_id:
            # Suppression de la tâche par son index
            deleted_task = database.pop(i)
            
            # Retour de confirmation avec la tâche supprimée
            return jsonify({'message': 'Tâche supprimée', 'task': deleted_task})
    
    # Si la tâche n'est pas trouvée
    return jsonify({'error': 'Tâche non trouvée'}), 404


@app.route('/api/tasks/<int:task_id>/status', methods=['PATCH'])
def toggle_status(task_id):
    """
    API PATCH - Change le statut d'une tâche (En cours / Terminée)
    :param task_id: ID de la tâche
    """
    for task in database:
        if task['ID'] == task_id:
            # Basculer entre les statuts
            task['Status'] = 'Terminée' if task['Status'] == 'En cours' else 'En cours'
            return jsonify(task)
    
    return jsonify({'error': 'Tâche non trouvée'}), 404


# Point d'entrée de l'application
if __name__ == '__main__':
    # Mode debug activé pour le développement
    # En production, utilisez debug=False
    app.run(debug=True, host='0.0.0.0', port=5000)