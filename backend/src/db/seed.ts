import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { randomUUID } from 'crypto';
import * as authSchema from './schema/auth-schema.js';
import * as appSchema from './schema/schema.js';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const db = drizzle(pool, {
  schema: { ...authSchema, ...appSchema },
});

async function seed() {
  try {
    console.log('Starting seed...');

    // Create demo user
    const userId = randomUUID();
    const email = 'marta@demo.com';
    const name = 'Marta';

    const userExists = await db.query.user.findFirst({
      where: (users, { eq }) => eq(users.email, email),
    });

    if (userExists) {
      console.log('Demo user already exists, skipping user creation');
    } else {
      await db.insert(authSchema.user).values({
        id: userId,
        name,
        email,
        emailVerified: true,
      });
      console.log(`Created user: ${email}`);

      // Create account with password using a simple hash (in production, use proper password hashing)
      // For now, we'll store a placeholder. The user can use password reset to set actual password.
      // Actually, let's use bcrypt properly
      const bcrypt = await import('bcrypt');
      const hashedPassword = await bcrypt.hash('demo1234', 10);

      await db.insert(authSchema.account).values({
        id: randomUUID(),
        accountId: email,
        providerId: 'credential',
        userId,
        password: hashedPassword,
      });
      console.log(`Created account for user`);
    }

    // Get the user ID for seeding entries
    const user = await db.query.user.findFirst({
      where: (users, { eq }) => eq(users.email, email),
    });

    if (!user) {
      throw new Error('User not found after creation');
    }

    // Define base date (today: 2026-03-20) and calculate entry dates
    const baseDate = new Date('2026-03-20');

    const entries = [
      {
        title: 'First morning in Lisbon',
        body: 'Woke up to the sound of trams and the smell of pastel de nata from the bakery downstairs. I can\'t believe I\'m finally here — I\'ve been dreaming of this trip for two years. The light here is unlike anything I\'ve ever seen, golden and soft even at 8am.',
        photo_url: 'https://picsum.photos/seed/journal1/800/600',
        daysAgo: 55,
      },
      {
        title: 'Sunday farmers market',
        body: 'Spent the whole morning wandering the market with my tote bag, picking up heirloom tomatoes, fresh basil, and a little pot of lavender for the kitchen windowsill. Made a big caprese salad for lunch and ate it on the balcony. Simple days like this are my favourite.',
        photo_url: null,
        daysAgo: 48,
      },
      {
        title: 'Rainy afternoon thoughts',
        body: 'It\'s been raining all day and I\'ve done nothing but read, make tea, and watch the drops race down the window. I needed this. Sometimes the best thing you can do is absolutely nothing at all.',
        photo_url: null,
        daysAgo: 42,
      },
      {
        title: 'Hiking the coastal trail',
        body: 'My legs are completely done but my heart is so full. We did the full 14km coastal trail today — the views were breathtaking, all cliffs and turquoise water. Stopped halfway for sandwiches and sat on a rock with our feet dangling over the edge.',
        photo_url: 'https://picsum.photos/seed/journal4/800/600',
        daysAgo: 35,
      },
      {
        title: 'Dinner with old friends',
        body: 'Hadn\'t seen Clara and Bea in almost a year. We sat at that little Italian place on the corner for four hours, ordered way too much wine, and laughed until we cried. I forgot how much I needed that kind of connection.',
        photo_url: 'https://picsum.photos/seed/journal5/800/600',
        daysAgo: 28,
      },
      {
        title: 'Starting my morning routine',
        body: 'Decided to try waking up at 6:30 and spending the first hour just for myself — journaling, stretching, a proper breakfast. Day three and I already feel different. Calmer. More like myself before the day even starts.',
        photo_url: null,
        daysAgo: 21,
      },
      {
        title: 'Afternoon at the art museum',
        body: 'Went alone, which I was nervous about, but it turned out to be one of the best decisions I\'ve made in a while. Spent two hours in the impressionist wing and barely looked at my phone. There was a Morisot painting that made me stop and just stand there.',
        photo_url: 'https://picsum.photos/seed/journal7/800/600',
        daysAgo: 10,
      },
      {
        title: 'Gratitude on a Tuesday',
        body: 'Nothing special happened today. Work was fine, I cooked pasta, called mum. But I went for a walk after dinner and the sky was this incredible shade of pink and orange, and I thought — this is enough. This is really enough.',
        photo_url: null,
        daysAgo: 3,
      },
    ];

    // Create journal entries
    for (const entry of entries) {
      const entryDate = new Date(baseDate);
      entryDate.setDate(entryDate.getDate() - entry.daysAgo);
      const dateString = entryDate.toISOString().split('T')[0];

      const existingEntry = await db.query.journal_entries.findFirst({
        where: (entries, { eq, and }) =>
          and(eq(entries.user_id, user.id), eq(entries.title, entry.title)),
      });

      if (!existingEntry) {
        await db.insert(appSchema.journal_entries).values({
          id: randomUUID(),
          user_id: user.id,
          title: entry.title,
          body: entry.body,
          photo_url: entry.photo_url,
          entry_date: dateString,
        });
        console.log(`Created entry: ${entry.title}`);
      }
    }

    console.log('Seed completed successfully');
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

seed();
