# TiendaVerde

Aplicación con frontend React + Vite y backend Node.js + Express.

## Estructura

- `frontend/`: interfaz web.
- `backend/`: API REST.
- `frontend/Dockerfile`: imagen Docker del frontend.
- `backend/Dockerfile`: imagen Docker del backend.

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
