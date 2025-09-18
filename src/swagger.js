// src/swagger.js
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Move37 Real-time Polling API',
      version: '1.0.0',
      description: 'API documentation for the real-time polling backend challenge'
    },
    servers: [
      {
        url: 'http://localhost:4000',
        description: 'Local server'
      }
    ]
  },
  apis: ['./src/routes/*.js'], // scans route files for JSDoc comments
};

const specs = swaggerJsdoc(options);

function setupSwagger(app) {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));
}

module.exports = setupSwagger;
