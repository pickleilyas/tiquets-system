const { z } = require('zod');

const createTicketSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  priority: z.enum(['low', 'medium', 'high'], {
    errorMap: () => ({ message: 'Priority must be low, medium, or high' }),
  }),
});

const updateTicketSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').optional(),
  description: z.string().min(10, 'Description must be at least 10 characters').optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
});

const statusSchema = z.object({
  status: z.enum(['open', 'in_progress', 'resolved', 'closed'], {
    errorMap: () => ({ message: 'Invalid status value' }),
  }),
});

const assignSchema = z.object({
  assignedTo: z.string().uuid('Invalid agent ID'),
});

module.exports = { createTicketSchema, updateTicketSchema, statusSchema, assignSchema };
