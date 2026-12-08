import sqlite3,pathlib,unittest
SCHEMA=(pathlib.Path(__file__).parent.parent/'web'/'edu-schema.sql').read_text()
class SyncSQL(unittest.TestCase):
 def setUp(self):
  self.db=sqlite3.connect(':memory:');self.db.executescript(SCHEMA)
  for i in [1,2]:self.db.execute('INSERT INTO users(id,login,name,password,role) VALUES(?,?,?,?,?)',(i,str(i),str(i),'x','student'))
 def test_receipt_key_scope(self):
  for i in [1,2]:self.db.execute('INSERT INTO cloud_sync_receipts VALUES(?,?,?,?,?)',(i,'key','digest','response',1))
  with self.assertRaises(sqlite3.IntegrityError):self.db.execute('INSERT INTO cloud_sync_receipts VALUES(1,"key","changed","response",1)')
  self.assertEqual(self.db.execute('SELECT COUNT(*) FROM cloud_sync_receipts').fetchone()[0],2)
 def test_atomic_rollback(self):
  self.db.commit();self.db.execute('BEGIN IMMEDIATE');self.db.execute('INSERT INTO cloud_projects(owner_id,title,kind) VALUES(1,"test","2d")');self.db.execute('INSERT INTO cloud_sync_receipts VALUES(1,"key","digest","response",1)');self.db.rollback();self.assertEqual(self.db.execute('SELECT COUNT(*) FROM cloud_projects').fetchone()[0],0);self.assertEqual(self.db.execute('SELECT COUNT(*) FROM cloud_sync_receipts').fetchone()[0],0)
 def test_best_progress(self):
  sql='INSERT INTO progress(student_id,mission,best) VALUES(?,?,?) ON CONFLICT(student_id,mission) DO UPDATE SET best=MAX(best,excluded.best),updated=CURRENT_TIMESTAMP'
  for value in [90,20,80]:self.db.execute(sql,(1,1,value))
  self.db.execute(sql,(2,1,100));self.assertEqual(self.db.execute('SELECT best FROM progress WHERE student_id=1').fetchone()[0],90)
 def test_additive_migration(self):
  self.db.execute('INSERT INTO progress(student_id,mission,best) VALUES(1,1,50)');self.db.executescript(SCHEMA);self.assertEqual(self.db.execute('SELECT best FROM progress').fetchone()[0],50)
if __name__=='__main__':unittest.main()
