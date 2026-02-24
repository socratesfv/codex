# API REST de ventas con JWT (Node.js + Express)

API para gestionar productos y ventas con autenticación JWT.

## Requisitos

- Node.js 18+

## Instalación

```bash
npm install
```

## Ejecutar

```bash
npm run dev
```

o

```bash
npm start
```

Servidor en `http://localhost:3000`.

## Variables de entorno

- `PORT`: puerto del servidor (default `3000`)
- `JWT_SECRET`: secreto para firmar tokens JWT

## Endpoints

### Salud
- `GET /health`

### Autenticación
- `POST /auth/register`
  - body: `{ "username": "admin", "password": "123456" }`
- `POST /auth/login`
  - body: `{ "username": "admin", "password": "123456" }`
  - response: `{ "token": "..." }`

### Productos (requiere Bearer token)
- `GET /products`
- `POST /products`
  - body: `{ "name": "Laptop", "price": 1200, "stock": 10 }`
- `PUT /products/:id`
- `DELETE /products/:id`

### Ventas (requiere Bearer token)
- `POST /sales`
  - body:
    ```json
    {
      "items": [
        { "productId": 1, "quantity": 2 }
      ]
    }
    ```
- `GET /sales`

## Pruebas

```bash
npm test
```
