import sqlite3, pathlib, unittest, hashlib
ROOT=pathlib.Path(__file__).parent.parent
SCHEMA=(ROOT/'web'/'edu-schema.sql').read_text()
class CloudSQL(unittest.TestCase):
 def setUp(self):
  self.db=sqlite3.connect(':memory:');self.db.executescript(SCHEMA)
  for login,role in [('a','admin'),('t1','teacher'),('t2','teacher'),('s1','student'),('s2','student')]:self.db.execute('INSERT INTO users(login,name,password,role) VALUES(?,?,?,?)',(login,login,'test hash',role))
  self.db.executemany('INSERT INTO classes(teacher_id,name,code) VALUES(?,?,?)',[(2,'A','ABC'),(3,'B','DEF')]);self.db.executemany('INSERT INTO members VALUES(?,?)',[(1,4),(2,5)])
  self.db.execute("INSERT INTO cloud_folders(owner_id,name) VALUES(4,'Mechanika')")
  self.db.execute("INSERT INTO cloud_projects(owner_id,folder_id,title,kind,revision) VALUES(4,1,'Tuleja','3d',1)")
  self.raw='{"format":"cad-edu-3d","version":1,"objects":[]}'
  self.db.execute('INSERT INTO cloud_versions(project_id,revision,payload,bytes,checksum) VALUES(1,1,?,?,?)',(self.raw,len(self.raw),hashlib.sha256(self.raw.encode()).hexdigest()))
 def test_migration_idempotent(self):
  self.db.executescript(SCHEMA);self.assertEqual(self.db.execute('SELECT COUNT(*) FROM users').fetchone()[0],5);self.assertEqual(self.db.execute('SELECT COUNT(*) FROM cloud_versions').fetchone()[0],1)
 def test_folder_owner(self):
  with self.assertRaises(sqlite3.IntegrityError):self.db.execute("INSERT INTO cloud_projects(owner_id,folder_id,title,kind) VALUES(5,1,'X','2d')")
 def test_private_project(self):
  self.assertIsNone(self.db.execute('SELECT * FROM cloud_projects WHERE id=? AND owner_id=?',(1,5)).fetchone())
  self.assertIsNone(self.db.execute('SELECT * FROM cloud_projects WHERE id=? AND owner_id=?',(1,1)).fetchone())
 def test_share_scope(self):
  sql="SELECT DISTINCT p.id FROM cloud_shares s JOIN cloud_projects p ON p.id=s.project_id JOIN users u ON u.id=p.owner_id AND u.active=1 JOIN members m ON m.student_id=u.id JOIN classes c ON c.id=m.class_id AND c.teacher_id=s.teacher_id WHERE s.teacher_id=?"
  self.db.executemany('INSERT INTO cloud_shares VALUES(1,?)',[(2,),(3,)])
  self.assertEqual(self.db.execute(sql,(2,)).fetchall(),[(1,)])
  self.assertEqual(self.db.execute(sql,(3,)).fetchall(),[])
  self.db.execute('DELETE FROM members WHERE class_id=1 AND student_id=4');self.assertEqual(self.db.execute(sql,(2,)).fetchall(),[])
 def test_versions_and_checksum(self):
  self.db.execute('INSERT INTO cloud_versions SELECT project_id,2,payload,bytes,checksum,created FROM cloud_versions WHERE project_id=1 AND revision=1');self.db.execute('UPDATE cloud_projects SET revision=2 WHERE id=1')
  self.assertEqual(self.db.execute('SELECT revision FROM cloud_versions WHERE project_id=1 ORDER BY revision').fetchall(),[(1,),(2,)])
  with self.assertRaises(sqlite3.IntegrityError):self.db.execute('INSERT INTO cloud_versions SELECT * FROM cloud_versions WHERE revision=1')
  self.assertEqual(self.db.execute('SELECT checksum FROM cloud_versions WHERE revision=2').fetchone()[0],hashlib.sha256(self.raw.encode()).hexdigest())
 def test_delete_cascade(self):
  self.db.execute('INSERT INTO cloud_shares VALUES(1,2)');self.db.execute('DELETE FROM cloud_projects WHERE id=1')
  for table in ('cloud_shares','cloud_versions'):self.assertEqual(self.db.execute('SELECT COUNT(*) FROM '+table).fetchone()[0],0)
 def test_quota_query(self):
  sql='SELECT COALESCE(SUM(v.bytes),0) n FROM cloud_versions v JOIN cloud_projects p ON p.id=v.project_id WHERE p.owner_id=?'
  self.assertEqual(self.db.execute(sql,(4,)).fetchone()[0],len(self.raw));self.assertEqual(self.db.execute(sql,(5,)).fetchone()[0],0)
 def test_token_revocation(self):
  sql='SELECT t.owner_id,t.auth,u.password FROM cloud_tokens t JOIN users u ON u.id=t.owner_id AND u.active=1 WHERE t.digest=? AND t.expires>?'
  self.db.execute("INSERT INTO cloud_tokens(owner_id,label,digest,auth,expires) VALUES(4,'PC','digest','auth',100)")
  self.assertIsNotNone(self.db.execute(sql,('digest',99)).fetchone());self.assertIsNone(self.db.execute(sql,('digest',100)).fetchone())
  self.db.execute('UPDATE users SET active=0 WHERE id=4');self.assertIsNone(self.db.execute(sql,('digest',99)).fetchone())
if __name__=='__main__':unittest.main()
