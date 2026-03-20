import type { App } from '../index.js';
import type { FastifyRequest, FastifyReply } from 'fastify';
import { eq, and } from 'drizzle-orm';
import * as schema from '../db/schema/schema.js';

interface CreateEntryBody {
  title: string;
  body: string;
  photo_url?: string | null;
  entry_date: string;
}

interface UpdateEntryBody {
  title?: string;
  body?: string;
  photo_url?: string | null;
  entry_date?: string;
}

export function registerEntryRoutes(app: App) {
  const requireAuth = app.requireAuth();

  // GET /api/entries - List all entries for authenticated user
  app.fastify.get('/api/entries', {
    schema: {
      description: 'Get all journal entries for authenticated user',
      tags: ['entries'],
      response: {
        200: {
          type: 'object',
          properties: {
            entries: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  user_id: { type: 'string' },
                  title: { type: 'string' },
                  body: { type: 'string' },
                  photo_url: { type: ['string', 'null'] },
                  entry_date: { type: 'string', format: 'date' },
                  created_at: { type: 'string', format: 'date-time' },
                  updated_at: { type: 'string', format: 'date-time' },
                },
              },
            },
          },
        },
        401: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
      },
    },
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const session = await requireAuth(request, reply);
    if (!session) return;

    app.logger.info({ userId: session.user.id }, 'Fetching entries');

    const entries = await app.db
      .select()
      .from(schema.journal_entries)
      .where(eq(schema.journal_entries.user_id, session.user.id));

    app.logger.info({ userId: session.user.id, count: entries.length }, 'Entries fetched');

    return { entries };
  });

  // GET /api/entries/stats - Get stats for authenticated user
  app.fastify.get('/api/entries/stats', {
    schema: {
      description: 'Get statistics for authenticated user entries',
      tags: ['entries'],
      response: {
        200: {
          type: 'object',
          properties: {
            total_entries: { type: 'integer' },
            entries_with_photos: { type: 'integer' },
          },
        },
        401: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
      },
    },
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const session = await requireAuth(request, reply);
    if (!session) return;

    app.logger.info({ userId: session.user.id }, 'Fetching entry stats');

    const entries = await app.db
      .select()
      .from(schema.journal_entries)
      .where(eq(schema.journal_entries.user_id, session.user.id));

    const total_entries = entries.length;
    const entries_with_photos = entries.filter((e) => e.photo_url).length;

    app.logger.info(
      { userId: session.user.id, total_entries, entries_with_photos },
      'Entry stats retrieved'
    );

    return { total_entries, entries_with_photos };
  });

  // POST /api/entries - Create new entry
  app.fastify.post('/api/entries', {
    schema: {
      description: 'Create a new journal entry',
      tags: ['entries'],
      body: {
        type: 'object',
        required: ['title', 'body', 'entry_date'],
        properties: {
          title: { type: 'string' },
          body: { type: 'string' },
          photo_url: { type: ['string', 'null'] },
          entry_date: { type: 'string', format: 'date' },
        },
      },
      response: {
        201: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            user_id: { type: 'string' },
            title: { type: 'string' },
            body: { type: 'string' },
            photo_url: { type: ['string', 'null'] },
            entry_date: { type: 'string', format: 'date' },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' },
          },
        },
        401: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
      },
    },
  }, async (request: FastifyRequest<{ Body: CreateEntryBody }>, reply: FastifyReply) => {
    const session = await requireAuth(request, reply);
    if (!session) return;

    const { title, body, photo_url, entry_date } = request.body;

    app.logger.info(
      { userId: session.user.id, title, entry_date },
      'Creating journal entry'
    );

    const [created] = await app.db
      .insert(schema.journal_entries)
      .values({
        user_id: session.user.id,
        title,
        body,
        photo_url: photo_url || null,
        entry_date,
      })
      .returning();

    app.logger.info({ userId: session.user.id, entryId: created.id }, 'Journal entry created');

    return reply.status(201).send(created);
  });

  // GET /api/entries/:id - Get single entry
  app.fastify.get('/api/entries/:id', {
    schema: {
      description: 'Get a specific journal entry',
      tags: ['entries'],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string', format: 'uuid' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            user_id: { type: 'string' },
            title: { type: 'string' },
            body: { type: 'string' },
            photo_url: { type: ['string', 'null'] },
            entry_date: { type: 'string', format: 'date' },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' },
          },
        },
        401: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
        403: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
        404: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
      },
    },
  }, async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const session = await requireAuth(request, reply);
    if (!session) return;

    const { id } = request.params;

    app.logger.info({ userId: session.user.id, entryId: id }, 'Fetching entry');

    const entry = await app.db
      .select()
      .from(schema.journal_entries)
      .where(eq(schema.journal_entries.id, id));

    if (entry.length === 0) {
      app.logger.warn({ userId: session.user.id, entryId: id }, 'Entry not found');
      return reply.status(404).send({ error: 'Entry not found' });
    }

    const entryData = entry[0];

    if (entryData.user_id !== session.user.id) {
      app.logger.warn(
        { userId: session.user.id, entryId: id, ownerId: entryData.user_id },
        'User does not own entry'
      );
      return reply.status(403).send({ error: 'Forbidden' });
    }

    app.logger.info({ userId: session.user.id, entryId: id }, 'Entry fetched');

    return entryData;
  });

  // PUT /api/entries/:id - Update entry
  app.fastify.put('/api/entries/:id', {
    schema: {
      description: 'Update a journal entry',
      tags: ['entries'],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string', format: 'uuid' },
        },
      },
      body: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          body: { type: 'string' },
          photo_url: { type: ['string', 'null'] },
          entry_date: { type: 'string', format: 'date' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            user_id: { type: 'string' },
            title: { type: 'string' },
            body: { type: 'string' },
            photo_url: { type: ['string', 'null'] },
            entry_date: { type: 'string', format: 'date' },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' },
          },
        },
        401: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
        403: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
        404: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
      },
    },
  }, async (
    request: FastifyRequest<{ Params: { id: string }; Body: UpdateEntryBody }>,
    reply: FastifyReply
  ) => {
    const session = await requireAuth(request, reply);
    if (!session) return;

    const { id } = request.params;
    const updateData = request.body;

    app.logger.info({ userId: session.user.id, entryId: id }, 'Updating entry');

    const entry = await app.db
      .select()
      .from(schema.journal_entries)
      .where(eq(schema.journal_entries.id, id));

    if (entry.length === 0) {
      app.logger.warn({ userId: session.user.id, entryId: id }, 'Entry not found');
      return reply.status(404).send({ error: 'Entry not found' });
    }

    const entryData = entry[0];

    if (entryData.user_id !== session.user.id) {
      app.logger.warn(
        { userId: session.user.id, entryId: id, ownerId: entryData.user_id },
        'User does not own entry'
      );
      return reply.status(403).send({ error: 'Forbidden' });
    }

    const [updated] = await app.db
      .update(schema.journal_entries)
      .set({
        title: updateData.title ?? entryData.title,
        body: updateData.body ?? entryData.body,
        photo_url: updateData.photo_url !== undefined ? updateData.photo_url : entryData.photo_url,
        entry_date: updateData.entry_date ?? entryData.entry_date,
        updated_at: new Date(),
      })
      .where(eq(schema.journal_entries.id, id))
      .returning();

    app.logger.info({ userId: session.user.id, entryId: id }, 'Entry updated');

    return updated;
  });

  // DELETE /api/entries/:id - Delete entry
  app.fastify.delete('/api/entries/:id', {
    schema: {
      description: 'Delete a journal entry',
      tags: ['entries'],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string', format: 'uuid' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
          },
        },
        401: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
        403: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
        404: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
      },
    },
  }, async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const session = await requireAuth(request, reply);
    if (!session) return;

    const { id } = request.params;

    app.logger.info({ userId: session.user.id, entryId: id }, 'Deleting entry');

    const entry = await app.db
      .select()
      .from(schema.journal_entries)
      .where(eq(schema.journal_entries.id, id));

    if (entry.length === 0) {
      app.logger.warn({ userId: session.user.id, entryId: id }, 'Entry not found');
      return reply.status(404).send({ error: 'Entry not found' });
    }

    const entryData = entry[0];

    if (entryData.user_id !== session.user.id) {
      app.logger.warn(
        { userId: session.user.id, entryId: id, ownerId: entryData.user_id },
        'User does not own entry'
      );
      return reply.status(403).send({ error: 'Forbidden' });
    }

    await app.db.delete(schema.journal_entries).where(eq(schema.journal_entries.id, id));

    app.logger.info({ userId: session.user.id, entryId: id }, 'Entry deleted');

    return { success: true };
  });
}
