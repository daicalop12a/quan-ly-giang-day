const {test}=require('node:test');
const assert=require('node:assert/strict');
const {fixture}=require('./testing/helpers');
const {policies,validatePayload,withDeadlockRetry}=require('./operations');
const base='/api/v1/nghiep-vu/';
test('Deadlock victim retries only rolled-back deadlocks, at most three attempts',async()=>{
 let count=0;const result=await withDeadlockRetry(async()=>{count++;if(count<3)throw {number:1205};return 'ok';});assert.equal(result,'ok');assert.equal(count,3);
 count=0;await assert.rejects(()=>withDeadlockRetry(async()=>{count++;throw {number:1205};}),e=>e.status===503);assert.equal(count,3);
 count=0;await assert.rejects(()=>withDeadlockRetry(async()=>{count++;throw new Error('Other error');}));assert.equal(count,1);
});
test('Business input rejects malformed IDs, bulk lists, scores and version tokens',()=>{
 for(const value of [null,[],{items:[]},{items:[null]},{maBuoiHoc:'1'},{maBuoiHoc:1.5},{maLopHocPhan:'../x'},{items:[{diemQuaTrinh:10.1}]},{items:[{diemCuoiKy:7.25}]},{items:[{phienBanHex:'x'}]},{canDuyet:'true'}])assert.throws(()=>validatePayload(value));
 assert.equal(JSON.parse(validatePayload({batDau:'2026-12-25T08:00'})).batDau,'2026-12-25T08:00:00');
 assert.doesNotThrow(()=>validatePayload({items:[{maDangKy:1,diemQuaTrinh:7.5,diemCuoiKy:null,phienBanHex:'0x0000000000000001'}]}));
});
test('Every business endpoint enforces role matrix for reads and writes',async t=>{
 const f=await fixture(t);const cookies={};for(const role of ['QTV','CANBO','GIANGVIEN','SINHVIEN'])cookies[role]=(await f.login(role.toLowerCase())).cookie;
 for(const [module,policy]of Object.entries(policies)){
  assert.equal((await f.request(base+module)).status,401);
  for(const [role,cookie]of Object.entries(cookies)){
   assert.equal((await f.request(base+module,'GET',undefined,cookie)).status,policy.list.includes(role)?200:403,module+' '+role);
   for(const [action,roles]of Object.entries(policy.actions)){
    const payload=action==='dat-lai-mat-khau'?{maNguoiDung:3,matKhau:'Temporary-password-2026!'}:{};
    assert.equal((await f.request(base+module+'/'+action,'POST',payload,cookie)).status,roles.includes(role)?200:403,module+'/'+action+' '+role);
   }
  }
 }
});
test('Server actor comes from session, procedure names are fixed and business errors map correctly',async t=>{
 const f=await fixture(t),{cookie}=await f.login();
 await f.request(base+'lich-hoc/xep-lich','POST',{maNguoiThucHien:999,maLopHocPhan:'L01'},cookie);
 const call=f.calls.findLast(c=>c.name==='dbo.usp_GhiLichHoc');assert.equal(call.params.maNguoiThucHien,2);assert.equal(call.params.thaoTac,'xep-lich');
 for(const [number,status]of [[50100,400],[50103,403],[50104,404],[50109,409]]){f.state.operationError={number,message:'Business rule'};assert.equal((await f.request(base+'lich-hoc/xep-lich','POST',{},cookie)).status,status);}
 f.state.operationError=null;assert.equal((await f.request(base+'lich-hoc/not-real','POST',{},cookie)).status,404);
 assert.equal((await f.request(base+'lich-hoc?maBuoiHoc=x','GET',undefined,cookie)).status,400);
 assert.equal((await f.request(base+'lich-hoc/xep-lich','POST',{},cookie,{Origin:'https://untrusted.invalid'})).status,403);
});
test('Account password reset hashes before SQL and rejects weak input',async t=>{
 const f=await fixture(t),{cookie}=await f.login('qtv');
 assert.equal((await f.request(base+'tai-khoan/dat-lai-mat-khau','POST',{maNguoiDung:3,matKhau:'x'},cookie)).status,400);
 const pass='Temporary-password-2026!';assert.equal((await f.request(base+'tai-khoan/dat-lai-mat-khau','POST',{maNguoiDung:3,matKhau:pass,matKhauHash:'fake'},cookie)).status,200);
 const p=JSON.parse(f.calls.findLast(c=>c.name==='dbo.usp_GhiTaiKhoan').params.duLieu);
 assert.equal('matKhau' in p,false);assert.notEqual(p.matKhauHash,'fake');assert.equal(await require('bcryptjs').compare(pass,p.matKhauHash),true);
});
