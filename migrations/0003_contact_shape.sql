-- Contact messages in the platform shape: opaque id, path, payload JSON, ISO created_at.
CREATE TABLE shipsite_contact_messages_new (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL
);
INSERT INTO shipsite_contact_messages_new (id, path, payload, created_at)
  SELECT 'msg_' || lower(hex(randomblob(8))),
         COALESCE(page, '/contact/'),
         json_object('email', email, 'message', message),
         created_at
  FROM shipsite_contact_messages;
DROP TABLE shipsite_contact_messages;
ALTER TABLE shipsite_contact_messages_new RENAME TO shipsite_contact_messages;
