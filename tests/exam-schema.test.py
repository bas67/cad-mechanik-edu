import sqlite3,pathlib,unittest
schema=(pathlib.Path(__file__).parent.parent/'web'/'edu-schema.sql').read_text()
class ExamDB(unittest.TestCase):
 def setUp(self):
  self.db=sqlite3.connect(':memory:');self.db.executescript(schema)
  for i,r in enumerate(['teacher','teacher','student','student'],1):self.db.execute('INSERT INTO users(login,name,password,role) VALUES(?,?,?,?)',(str(i),str(i),'x',r))
  self.db.executemany('INSERT INTO classes(teacher_id,name,code) VALUES(?,?,?)',[(1,'A','A'),(2,'B','B')]);self.db.executemany('INSERT INTO members VALUES(?,?)',[(1,3),(2,4)])
  self.db.execute("INSERT INTO exam_definitions(class_id,title,topic,difficulty,question_count,duration,pass_percent,practical,created) VALUES(1,'X','mixed','mixed',4,30,70,'',0)")
  self.db.execute("INSERT INTO exam_attempts(exam_id,student_id,started,deadline,question_set,status) VALUES(1,3,100,200,'[]','running')")
 def test_migration(self):
  self.db.executescript(schema);self.assertEqual(self.db.execute('SELECT count(*) FROM exam_attempts').fetchone()[0],1)
 def test_single_attempt(self):
  with self.assertRaises(sqlite3.IntegrityError):self.db.execute("INSERT INTO exam_attempts(exam_id,student_id,started,deadline,question_set,status) VALUES(1,3,100,200,'[]','running')")
 def test_teacher_and_student_scope(self):
  self.assertIsNone(self.db.execute('SELECT e.id FROM exam_definitions e JOIN classes c ON c.id=e.class_id WHERE e.id=1 AND c.teacher_id=2').fetchone());self.assertIsNone(self.db.execute('SELECT a.id FROM exam_attempts a JOIN exam_definitions e ON e.id=a.exam_id JOIN members m ON m.class_id=e.class_id AND m.student_id=a.student_id WHERE a.id=1 AND a.student_id=4').fetchone())
 def test_deadline_and_submission(self):
  sql="UPDATE exam_attempts SET status='submitted',percent=90 WHERE id=1 AND status='running' AND deadline>?"
  self.assertEqual(self.db.execute(sql,(200,)).rowcount,0);self.assertEqual(self.db.execute(sql,(199,)).rowcount,1);self.assertEqual(self.db.execute(sql,(199,)).rowcount,0)
 def test_certificate_unique(self):
  self.db.execute("INSERT INTO exam_certificates(code,attempt_id,issued,student_name,exam_title,percent) VALUES('a',1,201,'s','x',90)")
  with self.assertRaises(sqlite3.IntegrityError):self.db.execute("INSERT INTO exam_certificates(code,attempt_id,issued,student_name,exam_title,percent) VALUES('b',1,201,'s','x',90)")
  self.db.execute('UPDATE exam_certificates SET revoked=202 WHERE attempt_id=1');self.assertEqual(self.db.execute('SELECT revoked FROM exam_certificates').fetchone()[0],202)
if __name__=='__main__':unittest.main()
