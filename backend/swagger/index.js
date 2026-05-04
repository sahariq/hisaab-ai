/**
 * Swagger Documentation Entry Point
 * @module swagger/index
 */

import { swaggerUi, specs } from './swaggerConfig.js';

/**
 * Setup Swagger documentation route
 * @param {Express.Application} app - Express application
 */
export const setupSwagger = (app) => {
  // Serve Swagger UI
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, {
    explorer: true,
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'HisaabAI API Documentation',
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'list',
      filter: true,
      tagsSorter: 'alpha'
    }
  }));
  
  // Serve raw swagger JSON
  app.get('/api-docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(specs);
  });
  
  console.log('📚 Swagger documentation available at /api-docs');
};

export default setupSwagger;