pipeline {
    agent any

    environment {
        DOCKERHUB_USER = 'tiendaubosque'
        BACKEND_IMAGE = "${DOCKERHUB_USER}/tiendaverde-backend"
        FRONTEND_IMAGE = "${DOCKERHUB_USER}/tiendaverde-frontend"
    }

    stages {

        stage('1. Descargar código') {
            steps {
                // Jenkins obtiene la versión actual del proyecto desde GitHub.
                checkout scm
            }
        }

        stage('2. Verificar Docker') {
            steps {
                sh '''
                    echo "Verificando Docker..."
                    docker --version
                    docker ps
                '''
            }
        }

        stage('3. Probar Backend') {
            steps {
                // Usamos Node dentro de un contenedor.
                // Jenkins no necesita tener Node instalado directamente.
                sh '''
                    docker run --rm \
                      -v "$PWD/backend:/app" \
                      -w /app \
                      node:20-alpine \
                      sh -c "npm ci && npm test"
                '''
            }
        }

        stage('4. Probar Frontend') {
            steps {
                // Ejecutamos las pruebas del frontend dentro de Node.
                sh '''
                    docker run --rm \
                      -v "$PWD/frontend:/app" \
                      -w /app \
                      node:20-alpine \
                      sh -c "npm ci && npm test"
                '''
            }
        }

        stage('5. Construir imagen Backend') {
            steps {
                sh '''
                    docker build \
                      -t ${BACKEND_IMAGE}:latest \
                      ./backend
                '''
            }
        }

        stage('6. Construir imagen Frontend') {
            steps {
                sh '''
                    docker build \
                      -t ${FRONTEND_IMAGE}:latest \
                      ./frontend
                '''
            }
        }

        stage('7. Publicar en DockerHub') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'dockerhub-credentials',
                        usernameVariable: 'DOCKER_USER',
                        passwordVariable: 'DOCKER_TOKEN'
                    )
                ]) {
                    sh '''
                        echo "$DOCKER_TOKEN" | docker login \
                          -u "$DOCKER_USER" \
                          --password-stdin

                        docker push ${BACKEND_IMAGE}:latest
                        docker push ${FRONTEND_IMAGE}:latest

                        docker logout
                    '''
                }
            }
        }
    }

    post {
        success {
            echo 'Pipeline completado correctamente.'
        }

        failure {
            echo 'El pipeline fallo. Revisar la etapa indicada en Jenkins.'
        }

        always {
            echo 'Proceso Jenkins finalizado.'
        }
    }
}