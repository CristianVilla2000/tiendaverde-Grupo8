pipeline {
    agent any

    environment {
        DOCKERHUB_USER = 'tiendaubosque'
        BACKEND_IMAGE = "${DOCKERHUB_USER}/tiendaverde-backend"
        FRONTEND_IMAGE = "${DOCKERHUB_USER}/tiendaverde-frontend"
    }

    stages {

        stage('1. Verificar archivos') {
            steps {
                sh '''
                    echo "========================================"
                    echo "VERSION DEL CODIGO"
                    echo "========================================"
                    git log -1 --oneline

                    echo ""
                    echo "========================================"
                    echo "VERIFICAR PACKAGE-LOCK"
                    echo "========================================"

                    test -f backend/package-lock.json
                    test -f frontend/package-lock.json

                    echo "Backend package-lock.json encontrado"
                    echo "Frontend package-lock.json encontrado"

                    echo ""
                    echo "Archivos principales:"
                    ls -la backend
                    ls -la frontend
                '''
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
                sh '''
                    echo "Construyendo entorno temporal para pruebas del backend..."

                    docker build \
                      --target test \
                      -t tiendaverde-backend-test \
                      ./backend

                    echo "Ejecutando pruebas del backend..."

                    docker run --rm \
                      tiendaverde-backend-test
                '''
            }
        }

        stage('4. Probar Frontend') {
            steps {
                sh '''
                    echo "Construyendo entorno temporal para pruebas del frontend..."

                    docker build \
                      --target test \
                      -t tiendaverde-frontend-test \
                      ./frontend

                    echo "Ejecutando pruebas del frontend..."

                    docker run --rm \
                      tiendaverde-frontend-test
                '''
            }
        }

        stage('5. Construir imagen Backend') {
            steps {
                sh '''
                    echo "Construyendo imagen final del backend..."

                    docker build \
                      -t ${BACKEND_IMAGE}:latest \
                      ./backend
                '''
            }
        }

        stage('6. Construir imagen Frontend') {
            steps {
                sh '''
                    echo "Construyendo imagen final del frontend..."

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
                        echo "Iniciando sesión en DockerHub..."

                        echo "$DOCKER_TOKEN" | docker login \
                          -u "$DOCKER_USER" \
                          --password-stdin

                        echo "Publicando backend..."
                        docker push ${BACKEND_IMAGE}:latest

                        echo "Publicando frontend..."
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