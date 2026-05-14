const { Pool } = require('pg');
const bcrypt = require('bcrypt');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'helpdeskpro',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'yourpassword',
});

async function seed() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    await client.query('DELETE FROM ticket_comments');
    await client.query('DELETE FROM tickets');
    await client.query('DELETE FROM users');

    const passwordHash = await bcrypt.hash('password123', 10);

    const adminRes = await client.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id`,
      ['Admin User', 'admin@helpdesk.com', passwordHash, 'admin']
    );
    const agent1Res = await client.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id`,
      ['Agent One', 'agent1@helpdesk.com', passwordHash, 'agent']
    );
    const agent2Res = await client.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id`,
      ['Agent Two', 'agent2@helpdesk.com', passwordHash, 'agent']
    );

    const adminId = adminRes.rows[0].id;
    const agent1Id = agent1Res.rows[0].id;
    const agent2Id = agent2Res.rows[0].id;

    const ticketsData = [
      { title: 'Cannot login to portal', description: 'Users are reporting they cannot login to the customer portal. Error says invalid credentials even with correct password.', priority: 'high', status: 'open', assignedTo: null },
      { title: 'Email notifications not working', description: 'Email notifications for order confirmations stopped working yesterday after the deployment. Customers are not receiving any emails.', priority: 'high', status: 'in_progress', assignedTo: agent1Id },
      { title: 'Dashboard loading very slowly', description: 'The analytics dashboard takes over 30 seconds to load for all users. Multiple complaints received about performance degradation.', priority: 'medium', status: 'in_progress', assignedTo: agent2Id },
      { title: 'Export to CSV produces malformed files', description: 'The export to CSV feature is producing malformed files. Special characters and UTF-8 content are not escaped properly.', priority: 'medium', status: 'resolved', assignedTo: agent1Id },
      { title: 'Mobile app crashes on iOS 16', description: 'iOS version of the app crashes immediately on startup for devices running iOS 16 or higher. Android is unaffected.', priority: 'high', status: 'closed', assignedTo: agent2Id },
      { title: 'Password reset email not received', description: 'Multiple users report not receiving password reset emails. They have checked spam folders and confirmed emails are not arriving.', priority: 'medium', status: 'open', assignedTo: null },
      { title: 'Invoice PDF footer overlap', description: 'Generated PDF invoices have overlapping text in the footer section when the company name is longer than 40 characters.', priority: 'low', status: 'open', assignedTo: agent1Id },
      { title: 'Search results pagination broken', description: 'After navigating to page 2 of search results, clicking on any item returns a 404 error. Only affects paginated results.', priority: 'medium', status: 'resolved', assignedTo: agent2Id },
      { title: 'Two-factor auth settings not saving', description: 'Users cannot enable two-factor authentication. Settings appear to save but revert on next login without any error message.', priority: 'high', status: 'in_progress', assignedTo: agent1Id },
      { title: 'Dark mode toggle missing from settings', description: 'The dark mode toggle that was previously in user settings is no longer visible after the recent UI update was deployed.', priority: 'low', status: 'open', assignedTo: null },
    ];

    const ticketIds = [];
    for (const t of ticketsData) {
      const res = await client.query(
        `INSERT INTO tickets (title, description, priority, status, created_by, assigned_to)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [t.title, t.description, t.priority, t.status, adminId, t.assignedTo]
      );
      ticketIds.push({ id: res.rows[0].id, status: t.status });
    }

    // Map indices for non-closed tickets (index 4 is closed)
    const openIds = ticketIds.filter(t => t.status !== 'closed').map(t => t.id);
    // openIds: [0]=portal login [1]=email [2]=dashboard [3]=csv [4]=password reset [5]=invoice [6]=pagination [7]=2fa [8]=dark mode

    const comments = [
      { idx: 0, author: adminId, msg: 'Looking into this now. Can you provide the affected usernames?' },
      { idx: 0, author: agent1Id, msg: 'I reproduced the issue. It appears related to the recent authentication middleware update.' },
      { idx: 1, author: agent1Id, msg: 'Traced the issue to the SMTP configuration that changed during last deployment.' },
      { idx: 1, author: adminId, msg: 'Can you provide an ETA for the fix? We are getting customer complaints.' },
      { idx: 1, author: agent1Id, msg: 'Should be resolved within 2 hours. Testing the config fix now.' },
      { idx: 2, author: agent2Id, msg: 'Running performance profiling. Found several N+1 query issues in the data layer.' },
      { idx: 2, author: adminId, msg: 'Let me know if you need extra database access for the analysis.' },
      { idx: 3, author: agent1Id, msg: 'Found the root cause. The CSV encoder was not handling UTF-8 special characters correctly.' },
      { idx: 3, author: adminId, msg: 'Great work! Please update the ticket when the fix is deployed to production.' },
      { idx: 4, author: adminId, msg: 'Checked mail server logs. Emails are being queued but not delivered to recipients.' },
      { idx: 4, author: agent2Id, msg: 'Looks like a rate limiting issue with the email provider. Investigating workarounds.' },
      { idx: 5, author: agent1Id, msg: 'Confirmed this is a CSS overflow issue in the PDF renderer. Working on a fix.' },
      { idx: 6, author: agent2Id, msg: 'Fixed the pagination token issue. Results now maintain proper context across pages.' },
      { idx: 6, author: adminId, msg: 'Confirmed fixed in production. Thank you for the quick turnaround.' },
      { idx: 7, author: agent1Id, msg: 'The issue is in the session persistence layer for 2FA tokens after login.' },
      { idx: 7, author: adminId, msg: 'Is this a regression from the security patch deployed last week?' },
      { idx: 7, author: agent1Id, msg: 'Yes, the patch introduced a bug in session serialization. Preparing a hotfix now.' },
      { idx: 8, author: adminId, msg: 'Confirmed. The dark mode toggle was accidentally removed during the component library migration.' },
      { idx: 8, author: agent2Id, msg: 'Adding the toggle back to the settings page. Should be a quick fix.' },
      { idx: 8, author: adminId, msg: 'Thanks! Please make sure to test in both themes before merging.' },
    ];

    for (const c of comments) {
      await client.query(
        `INSERT INTO ticket_comments (ticket_id, author_id, message) VALUES ($1, $2, $3)`,
        [openIds[c.idx], c.author, c.msg]
      );
    }

    await client.query('COMMIT');

    console.log('Seed completed successfully!');
    console.log(`  Users:    3 (1 admin, 2 agents)`);
    console.log(`  Tickets:  ${ticketsData.length} (mixed statuses and priorities)`);
    console.log(`  Comments: ${comments.length}`);
    console.log('\nTest credentials:');
    console.log('  Admin:  admin@helpdesk.com  / password123');
    console.log('  Agent1: agent1@helpdesk.com / password123');
    console.log('  Agent2: agent2@helpdesk.com / password123');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
