import sqlite3,pathlib,unittest,hashlib
schema=(pathlib.Path(__file__).parent.parent/'web'/'edu-schema.sql').read_text()
class TeamDB(unittest.TestCase):
 def setUp(self):
  self.db=sqlite3.connect(':memory:');self.db.executescript(schema)
  for i,r in enumerate(['teacher','teacher','student','student'],1):self.db.execute('INSERT INTO users(login,name,password,role) VALUES(?,?,?,?)',(str(i),str(i),'x',r))
  self.db.executemany('INSERT INTO classes(teacher_id,name,code) VALUES(?,?,?)',[(1,'A','A'),(2,'B','B')]);self.db.executemany('INSERT INTO members VALUES(?,?)',[(1,3),(2,4)])
  self.db.executemany('INSERT INTO team_spaces(class_id,name) VALUES(?,?)',[(1,'A'),(2,'B')]);self.db.execute("INSERT INTO team_members VALUES(1,3,'editor')");self.db.executemany('INSERT INTO team_folders(team_id,name) VALUES(?,?)',[(1,'A'),(2,'B')]);self.db.execute("INSERT INTO team_projects(team_id,folder_id,title,kind,revision) VALUES(1,1,'p','2d',1)");self.db.execute('INSERT INTO team_versions(project_id,revision,author_id,payload,bytes,checksum) VALUES(1,1,3,?,?,?)',('{}',2,hashlib.sha256(b'{}').hexdigest()))
 def test_migration(self):
  self.db.executescript(schema);self.assertEqual(self.db.execute('SELECT count(*) FROM team_versions').fetchone()[0],1);self.assertEqual(self.db.execute('SELECT count(*) FROM users').fetchone()[0],4)
 def test_cross_team_folder(self):
  with self.assertRaises(sqlite3.IntegrityError):self.db.execute('UPDATE team_projects SET folder_id=2 WHERE id=1')
 def test_member_roles(self):
  with self.assertRaises(sqlite3.IntegrityError):self.db.execute("UPDATE team_members SET role='admin'")
 def test_duplicate_revision(self):
  with self.assertRaises(sqlite3.IntegrityError):self.db.execute("INSERT INTO team_versions SELECT * FROM team_versions")
 def test_review_pinned(self):
  self.db.execute("INSERT INTO team_reviews(project_id,revision,teacher_id,decision,body) VALUES(1,1,1,'approved','ok')");self.db.execute("INSERT INTO team_versions(project_id,revision,author_id,payload,bytes,checksum) SELECT project_id,2,author_id,payload,bytes,checksum FROM team_versions WHERE revision=1");self.db.execute('UPDATE team_projects SET revision=2 WHERE id=1');self.assertIsNone(self.db.execute('SELECT r.decision FROM team_reviews r JOIN team_projects p ON p.id=r.project_id AND p.revision=r.revision').fetchone())
 def test_comment_version_fk(self):
  with self.assertRaises(sqlite3.IntegrityError):self.db.execute("INSERT INTO team_comments(project_id,revision,author_id,body) VALUES(1,8,3,'x')")
 def test_task_status(self):
  self.db.execute("INSERT INTO team_tasks(team_id,assignee_id,title,due) VALUES(1,3,'x','2026-12-07')");self.assertEqual(self.db.execute('SELECT status FROM team_tasks').fetchone()[0],'todo');
  with self.assertRaises(sqlite3.IntegrityError):self.db.execute("UPDATE team_tasks SET status='unknown'")
 def test_member_revocation(self):
  self.db.execute('DELETE FROM team_members WHERE team_id=1 AND user_id=3');self.assertIsNone(self.db.execute('SELECT 1 FROM team_members WHERE team_id=1 AND user_id=3').fetchone());self.assertEqual(self.db.execute('SELECT count(*) FROM team_versions').fetchone()[0],1)
if __name__=='__main__':unittest.main()
