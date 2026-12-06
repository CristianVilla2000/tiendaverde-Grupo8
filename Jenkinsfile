
pipeline {
    agent {
        label 'tiendaverde-gke'
    }

    options {
        timestamps()
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '15'))
    }

    environment {
        PROJECT_ID = 'norse-wavelet-514500-i1'
        GKE_REGION = 'us-central1'
        CLUSTER_NAME = 'tiendaverde-gke'

        REGISTRY_HOST = 'us-central1-docker.pkg.dev'
        REPOSITORY = 'tiendaverde'

        GCP_SERVICE_ACCOUNT = 'jenkins-gke-deployer@norse-wavelet-514500-i1.iam.gserviceaccount.com'

        BACKEND_IMAGE = 'us-central1-docker.pkg.dev/norse-wavelet-514500-i1/tiendaverde/tiendaverde-backend'
        FRONTEND_IMAGE = 'us-central1-docker.pkg.dev/norse-wavelet-514500-i1/tiendaverde/tiendaverde-frontend'
    }

    stages {

        stage('1. Verificar archivos') {
            steps {
                sh '''
                    set -eu

                    echo "=== VERSION DEL CODIGO ==="
                    git log -1 --oneline

                    echo "=== VERIFICAR DEPENDENCIAS ==="
                    test -f backend/package-lock.json
                    test -f frontend/package-lock.json

                    echo "=== VERIFICAR MANIFIESTOS ==="
                    test -f k8s/00-namespace.yaml
                    test -f k8s/10-backend.yaml
                    test -f k8s/20-frontend.yaml

                    echo "Archivos verificados correctamente"
                '''

                script {
                    env.IMAGE_TAG = sh(
                        script: 'git rev-parse --short=12 HEAD',
                        returnStdout: true
                    ).trim()

                    echo "Version de imagen: ${env.IMAGE_TAG}"
                }
            }
        }

        stage('2. Verificar Docker') {
            steps {
                sh '''
                    set -eu

                    docker --version
                    docker info --format "Docker Engine: {{.ServerVersion}}"
                '''
            }
        }

        stage('3. Probar Backend') {
            steps {
                sh '''
                    set -eu

                    docker build \
                      --target test \
                      -t tiendaverde-backend-test \
                      ./backend

                    docker run --rm tiendaverde-backend-test
                '''
            }
        }

        stage('4. Probar Frontend') {
            steps {
                sh '''
                    set -eu

                    docker build \
                      --target test \
                      -t tiendaverde-frontend-test \
                      ./frontend

                    docker run --rm tiendaverde-frontend-test
                '''
            }
        }

        stage('5. Analisis estatico SonarQube') {
            steps {
                script {
                    def scannerHome = tool 'SonarScanner'

                    withSonarQubeEnv(
                        installationName: 'SonarQube-TiendaVerde',
                        credentialsId: 'sonarqube-token'
                    ) {
                        sh """
                            set -eu

                            echo "=== ANALISIS ESTATICO SONARQUBE ==="

                            "${scannerHome}/bin/sonar-scanner" \
                              -Dsonar.projectKey=TiendaVerde \
                              -Dsonar.projectName=TiendaVerde \
                              -Dsonar.projectVersion=${env.IMAGE_TAG} \
                              -Dsonar.sources=backend/src,frontend/src \
                              -Dsonar.exclusions='**/node_modules/**,**/dist/**,**/coverage/**' \
                              -Dsonar.sourceEncoding=UTF-8

                            echo "Analisis SonarQube enviado correctamente"
                        """
                    }
                }
            }
        }

        stage('6. Quality Gate') {
            steps {
                timeout(time: 10, unit: 'MINUTES') {
                    waitForQualityGate abortPipeline: true
                }
            }
        }

        stage('7. Construir imagenes Docker') {
            steps {
                sh '''
                    set -eu

                    echo "Construyendo Backend..."

                    docker build \
                      -t "$BACKEND_IMAGE:$IMAGE_TAG" \
                      ./backend

                    echo "Construyendo Frontend..."

                    docker build \
                      -t "$FRONTEND_IMAGE:$IMAGE_TAG" \
                      ./frontend

                    echo "Imagenes construidas correctamente"
                '''
            }
        }

        stage('8. Publicar en Artifact Registry') {
            steps {
                withCredentials([
                    file(
                        credentialsId: 'gcp-jenkins-key',
                        variable: 'GCP_KEY_FILE'
                    )
                ]) {
                    sh '''
                        set -eu
                        set +x

                        export CLOUDSDK_CONFIG="$(mktemp -d)"
                        export DOCKER_CONFIG="$(mktemp -d)"

                        cleanup() {
                            docker logout "$REGISTRY_HOST" >/dev/null 2>&1 || true
                            rm -rf "$CLOUDSDK_CONFIG" "$DOCKER_CONFIG"
                        }

                        trap cleanup EXIT

                        echo "Autenticando en Google Cloud..."

                        gcloud auth activate-service-account \
                          "$GCP_SERVICE_ACCOUNT" \
                          --key-file="$GCP_KEY_FILE" \
                          --project="$PROJECT_ID" \
                          --quiet

                        echo "Autenticando Docker en Artifact Registry..."

                        gcloud auth print-access-token | \
                          docker login \
                            --username oauth2accesstoken \
                            --password-stdin \
                            "https://$REGISTRY_HOST"

                        echo "Publicando Backend..."

                        docker push "$BACKEND_IMAGE:$IMAGE_TAG"

                        echo "Publicando Frontend..."

                        docker push "$FRONTEND_IMAGE:$IMAGE_TAG"

                        echo "Publicacion completada"
                    '''
                }
            }
        }

        stage('9. Desplegar en GKE') {
            steps {
                withCredentials([
                    file(
                        credentialsId: 'gcp-jenkins-key',
                        variable: 'GCP_KEY_FILE'
                    )
                ]) {
                    sh '''
                        set -eu
                        set +x

                        export CLOUDSDK_CONFIG="$(mktemp -d)"
                        export KUBECONFIG="$CLOUDSDK_CONFIG/kubeconfig"

                        TMP_MANIFESTS="$(mktemp -d)"

                        cleanup() {
                            rm -rf "$CLOUDSDK_CONFIG" "$TMP_MANIFESTS"
                        }

                        trap cleanup EXIT

                        echo "Autenticando cuenta de servicio..."

                        gcloud auth activate-service-account \
                          "$GCP_SERVICE_ACCOUNT" \
                          --key-file="$GCP_KEY_FILE" \
                          --project="$PROJECT_ID" \
                          --quiet

                        echo "Obteniendo credenciales de GKE..."

                        gcloud container clusters get-credentials \
                          "$CLUSTER_NAME" \
                          --region="$GKE_REGION" \
                          --project="$PROJECT_ID" \
                          --quiet

                        echo "Creando Namespace..."

                        kubectl apply \
                          -f "$WORKSPACE/k8s/00-namespace.yaml"

                        echo "Verificando permisos Kubernetes..."

                        kubectl auth can-i create deployments \
                          --namespace=tiendaverde

                        kubectl auth can-i create services \
                          --namespace=tiendaverde

                        echo "Preparando manifiestos con version Git..."

                        cp "$WORKSPACE/k8s/10-backend.yaml" \
                           "$TMP_MANIFESTS/10-backend.yaml"

                        cp "$WORKSPACE/k8s/20-frontend.yaml" \
                           "$TMP_MANIFESTS/20-frontend.yaml"

                        sed -i \
                          "s|tiendaverde-backend:latest|tiendaverde-backend:$IMAGE_TAG|g" \
                          "$TMP_MANIFESTS/10-backend.yaml"

                        sed -i \
                          "s|tiendaverde-frontend:latest|tiendaverde-frontend:$IMAGE_TAG|g" \
                          "$TMP_MANIFESTS/20-frontend.yaml"

                        echo "Aplicando recursos Kubernetes..."

                        kubectl apply \
                          -f "$TMP_MANIFESTS/10-backend.yaml"

                        kubectl apply \
                          -f "$TMP_MANIFESTS/20-frontend.yaml"

                        echo "Esperando disponibilidad del Backend..."

                        kubectl rollout status \
                          deployment/tiendaverde-backend \
                          --namespace=tiendaverde \
                          --timeout=600s

                        echo "Esperando disponibilidad del Frontend..."

                        kubectl rollout status \
                          deployment/tiendaverde-frontend \
                          --namespace=tiendaverde \
                          --timeout=600s

                        echo "=== DEPLOYMENTS ==="

                        kubectl get deployments \
                          --namespace=tiendaverde

                        echo "=== PODS ==="

                        kubectl get pods \
                          --namespace=tiendaverde \
                          -o wide

                        echo "=== SERVICES ==="

                        kubectl get services \
                          --namespace=tiendaverde

                        echo "Despliegue completado correctamente"
                    '''
                }
            }
        }
    }

    post {
        success {
            echo 'TiendaVerde desplegada correctamente en GKE.'
        }

        failure {
            echo 'Pipeline fallido. Revisar la etapa correspondiente.'
        }

        always {
            echo 'Proceso CI/CD finalizado.'
        }
    }
}
