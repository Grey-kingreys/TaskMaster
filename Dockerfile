# ========================================
# Dockerfile pour l'application TaskMaster
# ========================================

# Utiliser l'image officielle Python 3.11 comme base
# Version slim pour réduire la taille de l'image
FROM python:3.12-slim

# Définir le mainteneur de l'image (optionnel)
LABEL maintainer="souleymane@example.com"
LABEL version="1.0"
LABEL description="Application de gestion de tâches simple avec interface en ligne de commande"

# Définir le répertoire de travail dans le conteneur
WORKDIR /app

# Copier le fichier requirements.txt en premier
# Cela permet de profiter du cache Docker si les dépendances ne changent pas
COPY requirements.txt .

# Installer les dépendances Python
# --no-cache-dir réduit la taille de l'image en n'enregistrant pas le cache pip
RUN pip install --no-cache-dir -r requirements.txt

# Copier tous les fichiers de l'application dans le conteneur
COPY . .

# Créer un utilisateur non-root pour la sécurité
# Évite d'exécuter l'application en tant que root
RUN useradd -m -u 1000 appuser && \
    chown -R appuser:appuser /app

# Basculer vers l'utilisateur non-root
USER appuser

# Exposer le port 5000 (port par défaut de Flask)
# Ce port sera accessible depuis l'extérieur du conteneur
EXPOSE 5000

# Définir les variables d'environnement
# PYTHONUNBUFFERED=1 permet d'afficher les logs en temps réel
ENV PYTHONUNBUFFERED=1

# Commande pour démarrer l'application
# 0.0.0.0 permet d'accepter les connexions de l'extérieur du conteneur
CMD ["python", "project.py"]

# Alternative avec Gunicorn pour la production (décommenter si besoin) :
# RUN pip install gunicorn
# CMD ["gunicorn", "--bind", "0.0.0.0:5000", "--workers", "4", "project:app"]