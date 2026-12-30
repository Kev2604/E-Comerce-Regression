# ShopQA · Proyecto 05 de Kevyn Silva

## Inicio rápido en Windows

1. Extrae el ZIP completo. Instala Node.js 24 LTS con npm y reinicia Visual Studio. Comprueba la instalación con node -v.
2. En Visual Studio 2026 con la carga de trabajo de Node.js abre ShopQA.slnx. Si el SDK de JavaScript no está disponible, selecciona Archivo > Abrir > Carpeta y elige ShopQA. En Visual Studio Code abre la misma carpeta.
3. En la terminal integrada, desde la carpeta que contiene package.json, ejecuta npm start. También puedes hacer doble clic en Start-ShopQA.cmd en Windows. Para la tienda local con SQLite no necesitas instalar paquetes. Mantén la terminal abierta.
4. Abre http://127.0.0.1:4175 y pulsa Acceder. Usa Cliente demo o Admin demo. Para detener la tienda pulsa Ctrl+C. Si PowerShell bloquea npm, usa npm.cmd.
5. Prueba Agregar en Aura Pro, entra al carrito y aplica SAVE10. El total esperado es RD$ 3,598.40. Introduce una dirección inventada, elige pago aprobado y confirma. En Pedidos puedes devolver la compra. En Administración revisa que se restituyó el inventario. Para recuperar una contraseña, solicita una clave y revisa la terminal local del servidor.

## Automatización

En otra terminal, dentro del proyecto, ejecuta cada comando por separado.

    npm test
    npm ci
    npx cypress install
    npm run lint
    npm run cy:open

En Cypress selecciona E2E Testing, luego un navegador y smoke.cy.js. Para ejecutar sin interfaz usa npm run regression. La descarga de Cypress requiere internet. La suite de API de npm test funciona sin Cypress y usa una base temporal. Las pruebas de navegador crean clientes y pedidos en la tienda abierta. Usa una base de laboratorio nueva o con inventario disponible. No uses datos reales.

## Docker Desktop

Detén primero la tienda local para liberar el puerto. Con Docker Desktop activo ejecuta docker compose up --build --wait y abre la misma dirección. Para detenerlo usa docker compose down. Los datos se conservan en un volumen PostgreSQL independiente de shop.db.

## Publicación

Crea un repositorio vacío con el nombre Proyecto-05-Ecommerce-Regression-Framework. Sube el contenido de ShopQA, incluida .github, sin node_modules ni bases locales. Revisa Actions después del primer push y configura las comprobaciones como obligatorias en la protección de rama si deseas bloquear fusiones. Revisa los artefactos antes de compartirlos.

Las credenciales públicas y los códigos de recuperación en pantalla son intencionales para prácticas locales. No publiques la aplicación como tienda real ni expongas el puerto a internet.
