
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
        REGISTRY_HOST = 'us-central1-docker.pkg.dev'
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

                    echo "=== VERIFICAR CHART HELM ==="
                    test -f helm/tiendaverde/Chart.yaml
                    test -f helm/tiendaverde/values.yaml
                    test -f helm/tiendaverde/templates/backend-deployment.yaml
                    test -f helm/tiendaverde/templates/backend-service.yaml
                    test -f helm/tiendaverde/templates/frontend-deployment.yaml
                    test -f helm/tiendaverde/templates/frontend-service.yaml

                    echo "Codigo, dependencias y chart Helm verificados correctamente"
                '''

                script {
                    env.IMAGE_TAG = sh(
                        script: '''
                            set -eu
                            LAST_COMMIT_MESSAGE="$(git log -1 --pretty=%B)"

                            if printf '%s' "$LAST_COMMIT_MESSAGE" | grep -Fq '[skip ci]'; then
                                echo "Commit GitOps detectado; se reutilizan las etiquetas actuales de Helm." >&2
                                BACKEND_TAG="$(sed -n '/^  backend:/,/^  frontend:/ s/^    tag:[[:space:]]*//p' helm/tiendaverde/values.yaml | head -n 1)"
                                FRONTEND_TAG="$(sed -n '/^  frontend:/,$ s/^    tag:[[:space:]]*//p' helm/tiendaverde/values.yaml | head -n 1)"

                                if [ -z "$BACKEND_TAG" ] || [ "$BACKEND_TAG" != "$FRONTEND_TAG" ]; then
                                    echo "ERROR: las etiquetas de Backend y Frontend en Helm no coinciden." >&2
                                    exit 1
                                fi

                                printf '%s\n' "$BACKEND_TAG"
                            else
                                git rev-parse --short=12 HEAD
                            fi
                        ''',
                        returnStdout: true
                    ).trim()

                    if (!env.IMAGE_TAG) {
                        error('No fue posible determinar IMAGE_TAG.')
                    }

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

        stage('9. Actualizar Helm para Argo CD (GitOps)') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'github-https-token',
                        usernameVariable: 'GH_USER',
                        passwordVariable: 'GH_TOKEN'
                    )
                ]) {
                    sh '''
                        set -eu
                        set +x
                        umask 077

                        VALUES_FILE="helm/tiendaverde/values.yaml"

                        echo "=== ACTUALIZANDO ETIQUETAS DE IMAGEN EN HELM ==="
                        test -f "$VALUES_FILE"

                        # Actualiza solamente las etiquetas dentro de image.backend e image.frontend.
                        sed -i -E "/^  backend:/,/^  frontend:/ s/^    tag:.*/    tag: ${IMAGE_TAG}/" "$VALUES_FILE"
                        sed -i -E "/^  frontend:/,$ s/^    tag:.*/    tag: ${IMAGE_TAG}/" "$VALUES_FILE"

                        TAG_COUNT="$(grep -c '^    tag:' "$VALUES_FILE" || true)"
                        if [ "$TAG_COUNT" -ne 2 ]; then
                            echo "ERROR: se esperaban exactamente dos etiquetas de imagen en values.yaml; encontradas: $TAG_COUNT"
                            exit 1
                        fi

                        BACKEND_TAG="$(sed -n '/^  backend:/,/^  frontend:/ s/^    tag:[[:space:]]*//p' "$VALUES_FILE" | head -n 1)"
                        FRONTEND_TAG="$(sed -n '/^  frontend:/,$ s/^    tag:[[:space:]]*//p' "$VALUES_FILE" | head -n 1)"

                        if [ "$BACKEND_TAG" != "$IMAGE_TAG" ] || [ "$FRONTEND_TAG" != "$IMAGE_TAG" ]; then
                            echo "ERROR: las etiquetas de Backend y Frontend no quedaron actualizadas correctamente."
                            exit 1
                        fi

                        echo "Backend image tag: $BACKEND_TAG"
                        echo "Frontend image tag: $FRONTEND_TAG"

                        git diff --check
                        git config user.name "Jenkins TiendaVerde"
                        git config user.email "jenkins@users.noreply.github.com"
                        git add "$VALUES_FILE"

                        if git diff --cached --quiet; then
                            echo "No hay cambios en Helm. No se necesita crear otro commit GitOps."
                            exit 0
                        fi

                        git commit -m "chore(gitops): update TiendaVerde images ${IMAGE_TAG} [skip ci]"

                        ASKPASS_FILE="$(mktemp)"
                        trap 'rm -f "$ASKPASS_FILE"' EXIT

                        cat > "$ASKPASS_FILE" <<'ASKPASS_EOF'
#!/bin/sh
case "$1" in
    *sername*) printf '%s\n' "$GH_USER" ;;
    *assword*) printf '%s\n' "$GH_TOKEN" ;;
    *) exit 1 ;;
esac
ASKPASS_EOF
                        chmod 700 "$ASKPASS_FILE"

                        echo "=== PUBLICANDO CAMBIO GITOPS EN GITHUB ==="
                        GIT_ASKPASS="$ASKPASS_FILE" \
                        GIT_TERMINAL_PROMPT=0 \
                        git push https://github.com/CristianVilla2000/tiendaverde-Grupo8.git HEAD:refs/heads/main

                        echo "Cambio GitOps publicado correctamente."
                        echo "Argo CD debe sincronizar helm/tiendaverde desde main."
                    '''
                }
            }
        }
    }

    post {
        success {
            echo 'Imagenes publicadas y etiquetas Helm actualizadas en GitHub. Verificar sincronizacion de Argo CD.'
        }

        failure {
            echo 'Pipeline fallido. Revisar la etapa correspondiente.'
        }

        always {
            echo 'Proceso CI/CD finalizado.'
        }
    }
}
