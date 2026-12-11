const db = require('../db/db');

class NotificationRepository {
  async create({ userId, jobId, message }) {
    const uid = Number(userId);
    const jid = Number(jobId);
    if (db.isMySql()) {
      const res = await db.query(
        'INSERT INTO Notifications (user_id, job_id, message, is_read) VALUES (?, ?, ?, FALSE)',
        [uid, jid, message]
      );
      const rows = await db.query('SELECT * FROM Notifications WHERE notification_id = ?', [res.insertId]);
      return rows[0];
    }
    const row = {
      notification_id: db.nextId('Notifications'),
      user_id: uid,
      job_id: jid,
      message,
      is_read: false,
      created_at: new Date().toISOString()
    };
    db.store.Notifications.push(row);
    db.persistLocal();
    return row;
  }

  async listByUser(userId) {
    const uid = Number(userId);
    if (db.isMySql()) {
      return db.query(
        `SELECT n.*, j.title AS job_title, j.company
         FROM Notifications n
         LEFT JOIN Jobs j ON j.job_id = n.job_id
         WHERE n.user_id = ?
         ORDER BY n.created_at DESC LIMIT 30`,
        [uid]
      );
    }
    const jobMap = new Map(db.store.Jobs.map((j) => [j.job_id, j]));
    return db.store.Notifications
      .filter((n) => n.user_id === uid)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 30)
      .map((n) => {
        const job = jobMap.get(n.job_id);
        return {
          ...n,
          is_read: Boolean(n.is_read),
          job_title: job ? job.title : null,
          company: job ? job.company : null
        };
      });
  }

  async markRead(notificationId, userId) {
    const id = Number(notificationId);
    const uid = Number(userId);
    if (db.isMySql()) {
      await db.query('UPDATE Notifications SET is_read = TRUE WHERE notification_id = ? AND user_id = ?', [id, uid]);
      return;
    }
    const notif = db.store.Notifications.find((n) => n.notification_id === id && n.user_id === uid);
    if (notif) {
      notif.is_read = true;
      db.persistLocal();
    }
  }

  async markAllRead(userId) {
    const uid = Number(userId);
    if (db.isMySql()) {
      await db.query('UPDATE Notifications SET is_read = TRUE WHERE user_id = ?', [uid]);
      return;
    }
    for (const n of db.store.Notifications) {
      if (n.user_id === uid) n.is_read = true;
    }
    db.persistLocal();
  }
}

module.exports = new NotificationRepository();
