const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'HelpDeskPro API',
      version: '1.0.0',
      description: 'REST API for HelpDeskPro — support ticket management system with SLA tracking and role-based access.',
    },
    servers: [
      { url: 'http://localhost:5000', description: 'Local development' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT token from POST /api/auth/login',
        },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id:         { type: 'string', format: 'uuid' },
            name:       { type: 'string', example: 'Admin User' },
            email:      { type: 'string', format: 'email', example: 'admin@helpdesk.com' },
            role:       { type: 'string', enum: ['admin', 'agent'] },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
        Ticket: {
          type: 'object',
          properties: {
            id:               { type: 'string', format: 'uuid' },
            title:            { type: 'string', example: 'Cannot login to portal' },
            description:      { type: 'string', example: 'Users cannot login since last deployment.' },
            priority:         { type: 'string', enum: ['low', 'medium', 'high'] },
            status:           { type: 'string', enum: ['open', 'in_progress', 'resolved', 'closed'] },
            created_by:       { type: 'string', format: 'uuid' },
            created_by_name:  { type: 'string', example: 'Admin User' },
            assigned_to:      { type: 'string', format: 'uuid', nullable: true },
            assigned_to_name: { type: 'string', example: 'Agent One', nullable: true },
            created_at:       { type: 'string', format: 'date-time' },
            updated_at:       { type: 'string', format: 'date-time' },
          },
        },
        Comment: {
          type: 'object',
          properties: {
            id:          { type: 'string', format: 'uuid' },
            ticket_id:   { type: 'string', format: 'uuid' },
            author_id:   { type: 'string', format: 'uuid' },
            author_name: { type: 'string', example: 'Agent One' },
            message:     { type: 'string', example: 'Looking into this issue now.' },
            created_at:  { type: 'string', format: 'date-time' },
          },
        },
        Dashboard: {
          type: 'object',
          properties: {
            totalTickets:      { type: 'integer', example: 21 },
            openTickets:       { type: 'integer', example: 8 },
            inProgressTickets: { type: 'integer', example: 5 },
            topAgents: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  agentId:      { type: 'string', format: 'uuid' },
                  name:         { type: 'string', example: 'Agent One' },
                  resolvedCount:{ type: 'integer', example: 4 },
                },
              },
            },
          },
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string', example: 'Invalid credentials' },
          },
        },
        PaginatedTickets: {
          type: 'object',
          properties: {
            data:       { type: 'array', items: { '$ref': '#/components/schemas/Ticket' } },
            total:      { type: 'integer', example: 21 },
            page:       { type: 'integer', example: 1 },
            totalPages: { type: 'integer', example: 3 },
            limit:      { type: 'integer', example: 8 },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/routes/*.js'],
};

module.exports = swaggerJsdoc(options);
