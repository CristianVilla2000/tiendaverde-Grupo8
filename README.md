# TiendaVerde

Aplicación con frontend React + Vite y backend Node.js + Express.

## Estructura

frontend/: código de la aplicación web.

backend/: código de la API REST.

.github/workflows/: archivos de GitHub Actions.

devsecops/sonarqube/: configuración de SonarQube.

k8s/: archivos para desplegar la aplicación en Kubernetes.

monitoring/: configuración de Grafana y sincronización de Prometheus.

Jenkinsfile: pipeline de Jenkins.

## Backend

```bash
cd backend
npm install
npm test
npm start
```

API: `http://localhost:3000`

## Frontend

```bash
cd frontend
npm install
npm run build
npm run dev
```

El frontend utiliza `VITE_API_URL` para definir la dirección de la API.
Si no se define utiliza `http://localhost:3000`.


1.Descargar el código.
2.Verificar las herramientas.
3.Ejecutar las pruebas del backend y frontend.
4.Analizar el código con SonarQube.
5.Validar el Quality Gate.
5.Construir las imágenes Docker.
6.Publicar las imágenes en Google Artifact Registry.
7.Desplegar la aplicación en GKE.


## Despliegue
La aplicación se despliega en Google Kubernetes Engine (GKE), utilizando un clúster Autopilot llamado tiendaverde-gke.

Frontend: servicio LoadBalancer.

Backend: servicio ClusterIP.

## Monitoreo
Se utiliza Google Cloud Managed Service for Prometheus para consultar métricas de Kubernetes y Grafana para visualizarlas.

El dashboard permite revisar:

Consumo de CPU.

Consumo de memoria.

Disponibilidad de los Pods.

Estado de los Pods.

Reinicios de contenedores.

## Jenkins

El pipeline está definido en el archivo Jenkinsfile.
## Validacion CI/CD
Prueba de ejecucion completa del pipeline y despliegue automatico.
