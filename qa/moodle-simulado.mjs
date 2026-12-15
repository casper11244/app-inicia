import assert from 'node:assert/strict';
import { createCampus } from '../api/campus.js';
const admin={email:'admin@example.test',password:'test-admin-password'};
const student={name:'Cuenta de prueba',email:'student@example.test',password:'test-student-password'};
const env={CAMPUS_DB:':memory:',ADMIN_EMAIL:admin.email,ADMIN_PASSWORD:admin.password};
for(const demo of [true,false]){
 const moodleCalls=[];
 globalThis.fetch=async (_,options)=>{
  const op=options.body.get('wsfunction');moodleCalls.push(op);
  return Response.json({
   core_user_get_users_by_field:[],
   core_user_create_users:[{id:42}],
   enrol_manual_enrol_users:null,
   core_enrol_get_users_courses:[{id:7,fullname:'Curso de prueba'}]
  }[op]);
 };
 const campus=createCampus({...env,CAMPUS_DEMO:String(demo),MOODLE_URL:'https://moodle.example.test',MOODLE_TOKEN:'test',MOODLE_COURSE_ID:'7',MOODLE_STUDENT_ROLE_ID:'5'});
 const user=campus.register(student);
 assert.throws(()=>campus.register(student),{status:409});
 const learner=campus.login(student).token;
 const operator=campus.login(admin).token;
 assert.deepEqual(await campus.courses(learner),[]);
 await assert.rejects(campus.approve(learner,user.id),{status:403});
 await Promise.all([campus.approve(operator,user.id),campus.approve(operator,user.id)]);
 assert.equal(campus.me(learner).role,'student');
 assert.equal((await campus.courses(learner)).length,1);
 assert.equal(moodleCalls.filter(op=>op==='core_user_create_users').length,demo?0:1);
 campus.logout(learner);
 assert.throws(()=>campus.me(learner),{status:401});
}
console.log('Demostración local y Moodle simulado: OK');
